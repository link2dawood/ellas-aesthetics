-- Private appointment operations foundation. No website visitor or email worker gains access.
create table ell_aesthetics_private.booking_ops (
  booking_id uuid primary key,
  intake_state text not null default 'submitted' check (intake_state = 'submitted'),
  status text not null default 'new' check (status in ('new','contacted','confirmed','cancelled','closed')),
  updated_at timestamptz not null default now(),
  foreign key (booking_id,intake_state) references public.booking_intake(id,state)
);
alter table ell_aesthetics_private.booking_ops enable row level security;
revoke all on ell_aesthetics_private.booking_ops from public, anon, authenticated, service_role, ellas_booking_mail;

create table ell_aesthetics_private.booking_ops_events (
  event_id bigint generated always as identity primary key,
  booking_id uuid not null references ell_aesthetics_private.booking_ops(booking_id),
  previous_status text not null,
  next_status text not null,
  changed_at timestamptz not null default now(),
  changed_by text not null
);
alter table ell_aesthetics_private.booking_ops_events enable row level security;
revoke all on ell_aesthetics_private.booking_ops_events from public, anon, authenticated, service_role, ellas_booking_mail;

create function ell_aesthetics_private.queue_booking_ops() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.state = 'submitted' then
    insert into ell_aesthetics_private.booking_ops(booking_id) values(new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function ell_aesthetics_private.queue_booking_ops() from public, anon, authenticated, service_role, ellas_booking_mail;
create trigger queue_booking_ops after insert on public.booking_intake
for each row execute function ell_aesthetics_private.queue_booking_ops();

-- Backfill only genuine submissions, never an abandoned contact draft.
insert into ell_aesthetics_private.booking_ops(booking_id)
select id from public.booking_intake where state='submitted' on conflict do nothing;

create view ell_aesthetics_private.booking_ops_queue with (security_invoker = true) as
select b.id as reference, b.branch, b.name, b.phone, b.email, b.treatment,
       b.preferred_date, b.preferred_time, b.created_at, o.status, o.updated_at,
       m.delivery_state as notification_status
from ell_aesthetics_private.booking_ops o
join public.booking_intake b on b.id=o.booking_id and b.state='submitted'
left join ell_aesthetics_private.booking_email_outbox m on m.booking_id=o.booking_id;
revoke all on ell_aesthetics_private.booking_ops_queue from public, anon, authenticated, service_role, ellas_booking_mail;

-- The restricted operator may deliberately record an outcome, never automating availability or clinical decisions.
-- Lock and compare the expected state so concurrent operators cannot overwrite each other.
create function ell_aesthetics_private.transition_booking_ops(p_id uuid,p_expected text,p_next text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare current_status text;
begin
  select status into current_status from ell_aesthetics_private.booking_ops where booking_id=p_id for update;
  if not found or current_status is distinct from p_expected then return false; end if;
  if not ((current_status='new' and p_next in ('contacted','cancelled')) or
          (current_status='contacted' and p_next in ('confirmed','cancelled','closed')) or
          (current_status='confirmed' and p_next in ('cancelled','closed'))) then
    return false;
  end if;
  update ell_aesthetics_private.booking_ops set status=p_next,updated_at=now() where booking_id=p_id;
  insert into ell_aesthetics_private.booking_ops_events(booking_id,previous_status,next_status,changed_by)
    values(p_id,current_status,p_next,current_user);
  return true;
end;
$$;
revoke all on function ell_aesthetics_private.transition_booking_ops(uuid,text,text) from public, anon, authenticated, service_role, ellas_booking_mail;
