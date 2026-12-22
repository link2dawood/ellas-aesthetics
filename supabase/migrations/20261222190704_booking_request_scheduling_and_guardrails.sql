-- Booking preferences and rate limits. No customer data is migrated or exposed.
alter table public.booking_intake
  add column preferred_date date,
  add column preferred_time text check (preferred_time is null or preferred_time in ('11 AM – 2 PM','2 PM – 5 PM','5 PM – 8 PM','8 PM – 10 PM')),
  add column treatment text check (treatment is null or char_length(treatment) between 1 and 100),
  add column network_rate_key text,
  add column contact_rate_key text;

create table ell_aesthetics_private.booking_rate_limit (
  key text not null check (key ~ '^[a-f0-9]{64}$'),
  window_start timestamptz not null,
  attempts integer not null check (attempts > 0),
  primary key(key, window_start)
);
alter table ell_aesthetics_private.booking_rate_limit enable row level security;
revoke all on ell_aesthetics_private.booking_rate_limit from public, anon, authenticated, service_role;

create function ell_aesthetics_private.guard_booking_intake() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  attempts_count integer;
  network_window timestamptz := date_bin(interval '15 minutes', now(), '2020-01-01 00:00:00+00'::timestamptz);
  contact_window timestamptz := date_trunc('day', now(), 'UTC');
begin
  if new.network_rate_key is null or new.contact_rate_key is null or
     new.network_rate_key !~ '^[a-f0-9]{64}$' or new.contact_rate_key !~ '^[a-f0-9]{64}$' then
    raise exception 'Booking guard required' using errcode = '22023';
  end if;
  insert into ell_aesthetics_private.booking_rate_limit as r (key, window_start, attempts)
    values (new.network_rate_key, network_window, 1)
    on conflict (key, window_start) do update set attempts = r.attempts + 1
    returning attempts into attempts_count;
  if attempts_count > 6 then raise exception 'Booking rate limit' using errcode = 'P0001'; end if;
  insert into ell_aesthetics_private.booking_rate_limit as r (key, window_start, attempts)
    values (new.contact_rate_key, contact_window, 1)
    on conflict (key, window_start) do update set attempts = r.attempts + 1
    returning attempts into attempts_count;
  if attempts_count > 3 then raise exception 'Booking rate limit' using errcode = 'P0001'; end if;
  -- Never retain network/contact hashes in the booking row itself.
  new.network_rate_key := null;
  new.contact_rate_key := null;
  if new.state = 'draft' then
    new.preferred_date := null; new.preferred_time := null; new.treatment := null;
  end if;
  return new;
end;
$$;
revoke all on function ell_aesthetics_private.guard_booking_intake() from public, anon, authenticated, service_role;
create trigger guard_booking_intake before insert on public.booking_intake
for each row execute function ell_aesthetics_private.guard_booking_intake();

-- Execute via a private scheduled administrator job before the draft feature is enabled.
create function ell_aesthetics_private.purge_booking_ephemera() returns void
language sql security definer set search_path = '' as $$
  delete from public.booking_intake where state = 'draft' and expires_at <= now();
  delete from ell_aesthetics_private.booking_rate_limit where window_start < now() - interval '2 days';
$$;
revoke all on function ell_aesthetics_private.purge_booking_ephemera() from public, anon, authenticated, service_role;
