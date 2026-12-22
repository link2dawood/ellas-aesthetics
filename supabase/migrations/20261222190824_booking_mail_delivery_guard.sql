-- Private worker with no login/password until explicitly provisioned.
create role ellas_booking_mail nologin noinherit;
grant usage on schema ell_aesthetics_private to ellas_booking_mail;
alter table ell_aesthetics_private.booking_email_outbox
 add column delivery_state text not null default 'pending' check (delivery_state in ('pending','claimed','sent','needs_review')),
 add column claimed_at timestamptz;
create table ell_aesthetics_private.booking_mail_delivery (
 booking_id uuid not null references ell_aesthetics_private.booking_email_outbox(booking_id),
 recipient_key text not null check (recipient_key ~ '^[a-f0-9]{64}$'),
 state text not null check (state in ('sending','sent','needs_review')),
 created_at timestamptz not null default now(),
 primary key (booking_id,recipient_key)
);
alter table ell_aesthetics_private.booking_mail_delivery enable row level security;
revoke all on ell_aesthetics_private.booking_mail_delivery from public, anon, authenticated, service_role, ellas_booking_mail;
create function ell_aesthetics_private.claim_booking_mail() returns table(booking_id uuid, customer_email text)
language sql security definer set search_path = '' as $$
  with selected as (
    select o.booking_id from ell_aesthetics_private.booking_email_outbox o
    where o.delivery_state='pending' and o.sent_at is null
    order by o.created_at limit 1 for update skip locked
  ), claimed as (
    update ell_aesthetics_private.booking_email_outbox o set delivery_state='claimed', claimed_at=now()
    from selected s where o.booking_id=s.booking_id returning o.booking_id
  ) select c.booking_id,b.email from claimed c join public.booking_intake b on b.id=c.booking_id and b.state='submitted';
$$;
create function ell_aesthetics_private.begin_booking_delivery(p_id uuid,p_key text) returns boolean
language sql security definer set search_path = '' as $$
  with inserted as (insert into ell_aesthetics_private.booking_mail_delivery (booking_id,recipient_key,state)
    select p_id,p_key,'sending' from ell_aesthetics_private.booking_email_outbox where booking_id=p_id and delivery_state='claimed'
    on conflict do nothing returning 1) select exists (select 1 from inserted);
$$;
create function ell_aesthetics_private.end_booking_delivery(p_id uuid,p_key text,p_success boolean) returns void
language sql security definer set search_path = '' as $$
  update ell_aesthetics_private.booking_mail_delivery set state=case when p_success then 'sent' else 'needs_review' end
  where booking_id=p_id and recipient_key=p_key and state='sending';
$$;
create function ell_aesthetics_private.finish_booking_mail(p_id uuid,p_success boolean) returns void
language sql security definer set search_path = '' as $$
  update ell_aesthetics_private.booking_email_outbox set delivery_state=case when p_success then 'sent' else 'needs_review' end,
  sent_at=case when p_success then now() else null end where booking_id=p_id and delivery_state='claimed';
$$;
revoke all on function ell_aesthetics_private.claim_booking_mail(), ell_aesthetics_private.begin_booking_delivery(uuid,text), ell_aesthetics_private.end_booking_delivery(uuid,text,boolean), ell_aesthetics_private.finish_booking_mail(uuid,boolean) from public, anon, authenticated, service_role;
grant execute on function ell_aesthetics_private.claim_booking_mail(), ell_aesthetics_private.begin_booking_delivery(uuid,text), ell_aesthetics_private.end_booking_delivery(uuid,text,boolean), ell_aesthetics_private.finish_booking_mail(uuid,boolean) to ellas_booking_mail;
