create table ell_aesthetics_private.booking_bridge_nonce (
  nonce text primary key check (nonce ~ '^[a-f0-9]{32}$'),
  created_at timestamptz not null default now()
);
create index booking_bridge_nonce_expiry on ell_aesthetics_private.booking_bridge_nonce(created_at);
alter table ell_aesthetics_private.booking_bridge_nonce enable row level security;
revoke all on ell_aesthetics_private.booking_bridge_nonce from public, anon, authenticated, service_role, ellas_booking_mail;
create function ell_aesthetics_private.consume_booking_bridge_nonce(p_nonce text) returns boolean
language plpgsql security definer set search_path='' as $$
declare inserted boolean;
begin
  if p_nonce is null or p_nonce !~ '^[a-f0-9]{32}$' then return false; end if;
  delete from ell_aesthetics_private.booking_bridge_nonce where created_at < now() - interval '5 minutes';
  insert into ell_aesthetics_private.booking_bridge_nonce(nonce) values(p_nonce)
    on conflict do nothing returning true into inserted;
  return coalesce(inserted,false);
end $$;
revoke all on function ell_aesthetics_private.consume_booking_bridge_nonce(text) from public, anon, authenticated, service_role;
grant execute on function ell_aesthetics_private.consume_booking_bridge_nonce(text) to ellas_booking_mail;

-- Administrative cleanup for low-traffic / paused workers. Only random nonces are stored.
create function ell_aesthetics_private.purge_booking_bridge_nonces() returns void
language sql security invoker set search_path='' as $$
  delete from ell_aesthetics_private.booking_bridge_nonce where created_at < now() - interval '5 minutes';
$$;
revoke all on function ell_aesthetics_private.purge_booking_bridge_nonces() from public, anon, authenticated, service_role, ellas_booking_mail;
