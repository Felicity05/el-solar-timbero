-- Preserve the original order's offer even if the event is edited later.
create or replace function public.get_ticket_by_token(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
 select jsonb_build_object('ticket_token',t.ticket_token,'ticket_code',t.ticket_code,
 'event_name',e.name,'event_date',e.event_date,'starts_at',e.starts_at,'ends_at',e.ends_at,
 'timezone',e.timezone,'venue_name',e.venue_name,'venue_address',e.venue_address,
 'gift_card_included',o.amount_cents > 0 and o.gift_card_disclaimer_accepted is true,
 'ticket_type',tt.name,'amount_cents',o.amount_cents,'currency',o.currency)
 from public.tickets t join public.orders o on o.id=t.order_id
 join public.events e on e.id=t.event_id join public.ticket_types tt on tt.id=t.ticket_type_id
 where p_token ~ '^[a-f0-9]{64}$' and t.ticket_token=p_token
 and t.status='valid' and o.status='paid';
$$;
notify pgrst,'reload schema';
