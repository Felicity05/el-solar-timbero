begin;

create or replace function public.admin_save_event(p_event_id uuid,p_config jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_event_id uuid; existing public.events%rowtype; type_id uuid;
  zone text:=p_config->>'timezone'; start_time timestamptz; end_time timestamptz; publication timestamptz;
begin
 if not exists(select 1 from pg_catalog.pg_timezone_names where name=zone) then
   raise exception 'Invalid timezone' using errcode='22023';
 end if;
 start_time:=(p_config->>'starts_at_local')::timestamp at time zone zone;
 end_time:=(p_config->>'ends_at_local')::timestamp at time zone zone;
 publication:=(p_config->>'publish_at_local')::timestamp at time zone zone;
 if (start_time at time zone zone)<>(p_config->>'starts_at_local')::timestamp
 or (end_time at time zone zone)<>(p_config->>'ends_at_local')::timestamp
 or (publication at time zone zone)<>(p_config->>'publish_at_local')::timestamp then
  raise exception 'Nonexistent daylight-saving time' using errcode='22023';
 end if;
 if p_config->>'publication_mode'='scheduled' and publication<=clock_timestamp() then
  raise exception 'Scheduled publication must be in the future' using errcode='P2001'; end if;
 if p_config->>'publication_mode'='published' and publication>clock_timestamp() then
  raise exception 'Choose Scheduled for a future publication' using errcode='P2002'; end if;
 if p_config->>'publication_mode' in('published','scheduled') and p_config->>'admission_mode'='ticketed'
 and (p_config->>'ticket_active')::boolean is distinct from true then
  raise exception 'Activate ticket type before publication' using errcode='P2004'; end if;
 if p_event_id is not null then
  select * into strict existing from public.events where id=p_event_id for update;
  if existing.admission_mode<>(p_config->>'admission_mode') and (
    exists(select 1 from public.orders where event_id=p_event_id) or exists(select 1 from public.rsvps where event_id=p_event_id)) then
    raise exception 'Cannot change admission mode after registrations' using errcode='22023';
  end if;
  v_event_id:=existing.id;
 else
  insert into public.events(slug,name,event_date,description,venue_name,venue_address,starts_at,ends_at,timezone,publish_at,status,admission_mode)
  values(p_config->>'slug',p_config->>'name',(p_config->>'event_date')::date,nullif(p_config->>'description',''),
   p_config->>'venue_name',p_config->>'venue_address',start_time,end_time,zone,publication,'draft',p_config->>'admission_mode') returning id into v_event_id;
 end if;
 update public.events set slug=p_config->>'slug',name=p_config->>'name',description=nullif(p_config->>'description',''),
 event_date=(p_config->>'event_date')::date,venue_name=p_config->>'venue_name',venue_address=p_config->>'venue_address',
 starts_at=start_time,ends_at=end_time,timezone=zone,publish_at=publication,status=p_config->>'status',admission_mode=p_config->>'admission_mode',
 rsvp_open=(p_config->>'rsvp_open')::boolean,ticket_sales_open=(p_config->>'ticket_sales_open')::boolean,
 gift_card_disclaimer_version=nullif(p_config->>'gift_card_disclaimer_version',''),
 -- Older clients omit the key. An explicit JSON null clears a saved price.
 door_price_cents=case
   when p_config->>'admission_mode'='rsvp' then null
   when p_config?'door_price_cents' then (p_config->>'door_price_cents')::integer
   else door_price_cents
 end,
 ticket_capacity=case when p_config?'ticket_capacity' then (p_config->>'ticket_capacity')::integer else ticket_capacity end where id=v_event_id;
 if (select ticket_capacity is not null from public.events where id=v_event_id) then
  update public.orders set reservation_expires_at=clock_timestamp()+interval '5 minutes'
   where event_id=v_event_id and status='pending' and reservation_released_at is null and reservation_expires_at is null;
 end if;
 if p_config->>'admission_mode'='ticketed' then
  select id into type_id from public.ticket_types where ticket_types.event_id=v_event_id order by active desc,created_at desc,id limit 1 for update;
  if type_id is null then
   insert into public.ticket_types(event_id,name,price_cents,currency,active) values(v_event_id,p_config->>'ticket_name',(p_config->>'price_cents')::integer,'usd',false) returning id into type_id;
  end if;
  update public.ticket_types set name=p_config->>'ticket_name',description=nullif(p_config->>'ticket_description',''),price_cents=(p_config->>'price_cents')::integer,
   currency='usd',active=(p_config->>'ticket_active')::boolean,
   sales_start_at=nullif(p_config->>'sales_start_local','')::timestamp at time zone zone,
   sales_end_at=nullif(p_config->>'sales_end_local','')::timestamp at time zone zone where id=type_id;
 end if;
 return v_event_id;
end;
$$;

create or replace function public.admin_duplicate_event(p_event_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare source public.events%rowtype; copy_id uuid;
begin
 select * into strict source from public.events where id=p_event_id for share;
 insert into public.events(slug,name,description,event_date,venue_name,venue_address,starts_at,ends_at,timezone,status,rsvp_open,
 admission_mode,ticket_sales_open,gift_card_disclaimer_version,publish_at,ticket_capacity,door_price_cents)
 values('draft-'||replace(gen_random_uuid()::text,'-',''),source.name,source.description,source.event_date,
 source.venue_name,source.venue_address,source.starts_at,source.ends_at,source.timezone,'draft',false,source.admission_mode,false,
 source.gift_card_disclaimer_version,(date_trunc('minute',statement_timestamp() at time zone source.timezone)+interval '2 days') at time zone source.timezone,source.ticket_capacity,source.door_price_cents) returning id into copy_id;
 insert into public.ticket_types(event_id,name,description,price_cents,currency,active,sales_start_at,sales_end_at)
 select copy_id,name,description,price_cents,currency,active,sales_start_at,sales_end_at from public.ticket_types where event_id=p_event_id;
 -- No PIN/hash, people, registrations, payment IDs, email state or tickets are copied.
 return copy_id;
end;
$$;

create or replace function public.get_available_rsvp_events()
returns jsonb language sql stable security definer set search_path='' as $$
 with listed as (
 select e.*,public.event_ticket_allocated(e.id) allocated,exists(select 1 from public.orders o where o.event_id=e.id and o.status='pending' and o.reservation_released_at is null and o.reservation_expires_at<=clock_timestamp()) needs_cleanup,tt.sales_start_at ticket_sales_start_at,tt.price_cents,tt.currency,tt.name ticket_type_name,
 (e.admission_mode='rsvp' or (e.ticket_sales_open and (tt.sales_start_at is null or tt.sales_start_at<=clock_timestamp()) and e.starts_at>clock_timestamp()
 and clock_timestamp()<((e.event_date+time '17:00') at time zone 'America/New_York')
 and (tt.sales_end_at is null or tt.sales_end_at>clock_timestamp()))) sale_open
 from public.events e left join public.ticket_types tt on tt.event_id=e.id and tt.active
 where e.status='published' and e.publish_at<=clock_timestamp() and (
 (e.admission_mode='rsvp' and e.rsvp_open and e.starts_at>statement_timestamp()) or
 (e.admission_mode='ticketed' and e.ends_at>clock_timestamp() and tt.id is not null
 ))
 )
 select coalesce(jsonb_agg(jsonb_build_object(
 'slug',slug,'name',name,'event_date',event_date,'starts_at',starts_at,'ends_at',ends_at,
 'timezone',timezone,'venue_name',venue_name,'venue_address',venue_address,'open',sale_open and (ticket_capacity is null or allocated<ticket_capacity),
 'sold_out',admission_mode='ticketed' and ticket_capacity is not null and allocated>=ticket_capacity,
 'needs_reservation_cleanup',ticket_capacity is not null and needs_cleanup,
 'sales_closed',admission_mode='ticketed' and not sale_open and (ticket_sales_start_at is null or ticket_sales_start_at<=clock_timestamp()),
 'sales_not_started',admission_mode='ticketed' and coalesce(ticket_sales_start_at>clock_timestamp(),false),
 'disclaimer_version',gift_card_disclaimer_version,'admission_mode',admission_mode,
 'door_price_cents',case when admission_mode='ticketed' then door_price_cents end,
 'price_cents',price_cents,'currency',currency,'ticket_type_name',ticket_type_name
 ) order by starts_at,id),'[]'::jsonb) from listed;
$$;

notify pgrst,'reload schema';
commit;
