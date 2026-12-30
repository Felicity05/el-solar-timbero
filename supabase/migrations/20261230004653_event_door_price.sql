alter table public.events
  add column door_price_cents integer check (door_price_cents > 0);
