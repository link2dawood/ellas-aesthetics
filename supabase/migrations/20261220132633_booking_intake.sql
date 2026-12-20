create table public.booking_intake (
  id uuid not null,
  state text not null check (state in ('draft','submitted')),
  branch text not null check (branch in ('Multan','Karachi','Bahawalpur')),
  name text not null check (char_length(name) between 1 and 100),
  phone text check (phone ~ '^\+?[0-9]{10,15}$'),
  email text check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@.]+([.][^[:space:]@.]+)+$'),
  check (phone is not null or email is not null),
  created_at timestamptz not null default now(),
  consent_version text not null check (consent_version = 'booking-v1'),
  expires_at timestamptz generated always as (
    case when state = 'draft' then ((created_at at time zone 'UTC') + interval '24 hours') at time zone 'UTC' else null end
  ) stored,
  primary key (id, state)
);
alter table public.booking_intake enable row level security;
revoke all on public.booking_intake from public, anon, authenticated, service_role;
grant insert on public.booking_intake to service_role;
-- PostgREST uses these columns to resolve duplicate references.
grant select (id, state) on public.booking_intake to service_role;
create index booking_draft_expiry on public.booking_intake (expires_at) where state = 'draft';
create index booking_branch_queue on public.booking_intake (branch, created_at desc) where state = 'submitted';

create schema ell_aesthetics_private;
revoke all on schema ell_aesthetics_private from public, anon, authenticated;
create table ell_aesthetics_private.booking_email_outbox (
  booking_id uuid primary key,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table ell_aesthetics_private.booking_email_outbox enable row level security;
revoke all on ell_aesthetics_private.booking_email_outbox from public, anon, authenticated;
create function ell_aesthetics_private.queue_booking_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.state = 'submitted' then
    insert into ell_aesthetics_private.booking_email_outbox (booking_id)
    values (new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function ell_aesthetics_private.queue_booking_notice() from public, anon, authenticated;
create trigger queue_booking_notice after insert on public.booking_intake
for each row execute function ell_aesthetics_private.queue_booking_notice();
