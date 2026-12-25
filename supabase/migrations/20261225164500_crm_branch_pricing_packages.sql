-- Depends on 20261225161500_crm_billing_ledger.sql. No prices, package offers, identities or clinic records seeded.
create table ell_aesthetics_private.crm_branch_service_prices (
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 service_slug text not null references ell_aesthetics_private.crm_services(slug),
 effective_on date not null,
 available boolean not null,
 duration_minutes integer not null check(duration_minutes between 1 and 1440),
 price numeric(12,2) check(price>0),
 internal_cost numeric(12,2) check(internal_cost>=0),
 changed_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 recorded_at timestamptz not null default now(),
 check(not available or price is not null),
 primary key(branch,service_slug,effective_on)
);
create table ell_aesthetics_private.crm_package_versions (
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 package_id text not null check(package_id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
 effective_on date not null,
 service_slug text not null references ell_aesthetics_private.crm_services(slug),
 name text not null check(char_length(name) between 1 and 100),
 session_count integer not null check(session_count between 1 and 100),
 validity_days integer not null check(validity_days between 1 and 730),
 list_price numeric(12,2) not null check(list_price>0),
 discount numeric(12,2) not null check(discount>=0 and discount<list_price),
 available boolean not null,
 changed_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 recorded_at timestamptz not null default now(),
 primary key(branch,package_id,effective_on)
);
create table ell_aesthetics_private.crm_purchased_packages (
 id uuid primary key,
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 client_id uuid not null references ell_aesthetics_private.crm_clients(id),
 invoice_id uuid unique not null references ell_aesthetics_private.crm_invoices(id),
 package_id text not null,
 effective_on date not null,
 package_name text not null,
 service_slug text not null references ell_aesthetics_private.crm_services(slug),
 session_count integer not null check(session_count between 1 and 100),
 validity_days integer not null check(validity_days between 1 and 730),
 list_price numeric(12,2) not null check(list_price>0),
 discount numeric(12,2) not null check(discount>=0 and discount<list_price),
 purchased_at timestamptz not null default now(),
 expires_on date not null,
 purchased_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 foreign key(branch,package_id,effective_on) references ell_aesthetics_private.crm_package_versions(branch,package_id,effective_on),
 check(id=invoice_id)
);
create table ell_aesthetics_private.crm_package_session_uses (
 id uuid primary key,
 package_purchase_id uuid not null references ell_aesthetics_private.crm_purchased_packages(id),
 recorded_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 recorded_at timestamptz not null default now()
);
create index crm_package_purchase_branch_client on ell_aesthetics_private.crm_purchased_packages(branch,client_id,purchased_at desc);
create index crm_package_session_uses_purchase on ell_aesthetics_private.crm_package_session_uses(package_purchase_id);
create table ell_aesthetics_private.crm_billing_report_owners (
 staff_id uuid primary key references ell_aesthetics_private.crm_admins(staff_id)
);
create table ell_aesthetics_private.crm_pricing_events (
 id bigint generated always as identity primary key,
 branch text not null,
 actor uuid not null,
 operation text not null check(operation in ('service_price','package_version','package_purchase','package_session')),
 resource_key text not null,
 occurred_at timestamptz not null default now()
);
alter table ell_aesthetics_private.crm_branch_service_prices enable row level security;
alter table ell_aesthetics_private.crm_package_versions enable row level security;
alter table ell_aesthetics_private.crm_purchased_packages enable row level security;
alter table ell_aesthetics_private.crm_package_session_uses enable row level security;
alter table ell_aesthetics_private.crm_billing_report_owners enable row level security;
alter table ell_aesthetics_private.crm_pricing_events enable row level security;
revoke all on ell_aesthetics_private.crm_branch_service_prices,ell_aesthetics_private.crm_package_versions,
 ell_aesthetics_private.crm_purchased_packages,ell_aesthetics_private.crm_package_session_uses,
 ell_aesthetics_private.crm_billing_report_owners,ell_aesthetics_private.crm_pricing_events
 from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_service_price_version(p_branch text,p_service text,p_effective date,p_available boolean,p_duration integer,p_price text,p_cost text)
returns boolean language plpgsql security definer set search_path='' as $$
declare day date:=(now() at time zone 'Asia/Karachi')::date; new_price numeric:=ell_aesthetics_private.crm_money(p_price); new_cost numeric:=ell_aesthetics_private.crm_money(p_cost);
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_effective is null or p_effective<day or p_effective>day+365 or
 p_available is null or p_duration is null or p_duration not between 1 and 1440 or
 (p_price is not null and (new_price is null or new_price<=0)) or (p_available and new_price is null) or
 (p_cost is not null and new_cost is null) or not exists(select 1 from ell_aesthetics_private.crm_services where slug=p_service) then return false; end if;
 insert into ell_aesthetics_private.crm_branch_service_prices(branch,service_slug,effective_on,available,duration_minutes,price,internal_cost,changed_by)
 values(p_branch,p_service,p_effective,p_available,p_duration,new_price,new_cost,auth.uid()) on conflict do nothing;
 if not found then return exists(select 1 from ell_aesthetics_private.crm_branch_service_prices s
  where branch=p_branch and service_slug=p_service and effective_on=p_effective and available=p_available and duration_minutes=p_duration
  and s.price is not distinct from new_price and internal_cost is not distinct from new_cost and changed_by=auth.uid()); end if;
 insert into ell_aesthetics_private.crm_pricing_events(branch,actor,operation,resource_key)
 values(p_branch,auth.uid(),'service_price',p_service||':'||p_effective::text);
 return true;
end $$;
create function ell_aesthetics_private.crm_package_version(p_branch text,p_package text,p_effective date,p_service text,p_name text,p_sessions integer,p_validity integer,p_price text,p_discount text,p_available boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare day date:=(now() at time zone 'Asia/Karachi')::date; price numeric:=ell_aesthetics_private.crm_money(p_price); off numeric:=ell_aesthetics_private.crm_money(p_discount);
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_effective is null or p_effective<day or p_effective>day+365 or
 p_package is null or p_package !~ '^[a-z0-9][a-z0-9_-]{0,63}$' or p_name is null or char_length(trim(p_name)) not between 1 and 100 or
 p_sessions is null or p_sessions not between 1 and 100 or p_validity is null or p_validity not between 1 and 730 or
 price is null or price<=0 or off is null or off>=price or p_available is null or not exists(select 1 from ell_aesthetics_private.crm_services where slug=p_service) then return false; end if;
 insert into ell_aesthetics_private.crm_package_versions(branch,package_id,effective_on,service_slug,name,session_count,validity_days,list_price,discount,available,changed_by)
 values(p_branch,p_package,p_effective,p_service,trim(p_name),p_sessions,p_validity,price,off,p_available,auth.uid()) on conflict do nothing;
 if not found then return exists(select 1 from ell_aesthetics_private.crm_package_versions v
 where branch=p_branch and package_id=p_package and effective_on=p_effective and service_slug=p_service and name=trim(p_name) and session_count=p_sessions
 and validity_days=p_validity and list_price=price and discount=off and available=p_available and changed_by=auth.uid()); end if;
 insert into ell_aesthetics_private.crm_pricing_events(branch,actor,operation,resource_key)
 values(p_branch,auth.uid(),'package_version',p_package||':'||p_effective::text);
 return true;
end $$;

create function ell_aesthetics_private.crm_pricing_catalog(p_branch text,p_day date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is null or p_day is null then return null; end if;
 return jsonb_build_object(
 'services',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from (
 select distinct on (service_slug) service_slug,effective_on,available,duration_minutes,price::text,internal_cost::text
 from ell_aesthetics_private.crm_branch_service_prices where branch=p_branch and effective_on<=p_day order by service_slug,effective_on desc)s),
 'packages',(select coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) from (
 select distinct on (package_id) package_id,effective_on,service_slug,name,session_count,validity_days,list_price::text,discount::text,(list_price-discount)::text as net_price,available
 from ell_aesthetics_private.crm_package_versions where branch=p_branch and effective_on<=p_day order by package_id,effective_on desc)v));
end $$;

create function ell_aesthetics_private.crm_package_purchase(p_branch text,p_id uuid,p_client uuid,p_package text,p_expected_effective date,p_due date) returns boolean
language plpgsql security definer set search_path='' as $$
declare day date:=(now() at time zone 'Asia/Karachi')::date; candidate record; prior record; bill record;
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_id is null or p_expected_effective is null or p_due is null or
 not exists(select 1 from ell_aesthetics_private.crm_clients where branch=p_branch and id=p_client) then return false; end if;
 -- An existing purchase is a successful retry only for the exact same actor, clinic, client, version and due date.
 select * into prior from ell_aesthetics_private.crm_purchased_packages where id=p_id;
 if found then
 select * into bill from ell_aesthetics_private.crm_invoices where id=prior.invoice_id;
 return prior.branch=p_branch and prior.client_id=p_client and prior.package_id=p_package and prior.effective_on=p_expected_effective
 and prior.purchased_by=auth.uid() and bill.due_date=p_due;
 end if;
 if p_due<day or p_due>day+365 then return false; end if;
 select * into candidate from ell_aesthetics_private.crm_package_versions where branch=p_branch and package_id=p_package and effective_on<=day order by effective_on desc limit 1;
 if not found or not candidate.available or candidate.effective_on is distinct from p_expected_effective then return false; end if;
 if not coalesce((select available from ell_aesthetics_private.crm_branch_service_prices where branch=p_branch and service_slug=candidate.service_slug and effective_on<=day order by effective_on desc limit 1),false) then return false; end if;
 -- No charge occurs; issue a private invoice and snapshot together in one database transaction.
 insert into ell_aesthetics_private.crm_invoices(id,branch,client_id,issued_by,due_date,total)
 values(p_id,p_branch,p_client,auth.uid(),p_due,candidate.list_price-candidate.discount) on conflict(id) do nothing;
 if not found then
 select * into prior from ell_aesthetics_private.crm_purchased_packages where id=p_id;
 if not found then return false; end if;
 select * into bill from ell_aesthetics_private.crm_invoices where id=p_id;
 return prior.branch=p_branch and prior.client_id=p_client and prior.package_id=p_package and prior.effective_on=p_expected_effective and prior.purchased_by=auth.uid() and bill.due_date=p_due;
 end if;
 insert into ell_aesthetics_private.crm_invoice_items(invoice_id,line_no,service_slug,service_name,quantity,unit_amount)
 values(p_id,1,candidate.service_slug,candidate.name,1,candidate.list_price-candidate.discount);
 insert into ell_aesthetics_private.crm_purchased_packages(id,branch,client_id,invoice_id,package_id,effective_on,package_name,service_slug,session_count,validity_days,list_price,discount,expires_on,purchased_by)
 values(p_id,p_branch,p_client,p_id,candidate.package_id,candidate.effective_on,candidate.name,candidate.service_slug,candidate.session_count,candidate.validity_days,
 candidate.list_price,candidate.discount,day+candidate.validity_days-1,auth.uid());
 insert into ell_aesthetics_private.crm_billing_events(subject_id,branch,staff_id,operation) values(p_id,p_branch,auth.uid(),'issue');
 insert into ell_aesthetics_private.crm_pricing_events(branch,actor,operation,resource_key) values(p_branch,auth.uid(),'package_purchase',p_id::text);
 return true;
end $$;

create function ell_aesthetics_private.crm_package_use(p_branch text,p_id uuid,p_purchase uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare entitlement record; prior record; paid numeric; used_count integer;
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_id is null then return false; end if;
 select * into entitlement from ell_aesthetics_private.crm_purchased_packages where id=p_purchase and branch=p_branch for update;
 if not found then return false; end if;
 select * into prior from ell_aesthetics_private.crm_package_session_uses where id=p_id;
 if found then return prior.package_purchase_id=p_purchase and prior.recorded_by=auth.uid(); end if;
 if entitlement.expires_on<(now() at time zone 'Asia/Karachi')::date then return false; end if;
 select coalesce(sum(amount),0) into paid from ell_aesthetics_private.crm_payments where invoice_id=entitlement.invoice_id;
 if paid<>entitlement.list_price-entitlement.discount then return false; end if;
 select count(*) into used_count from ell_aesthetics_private.crm_package_session_uses where package_purchase_id=p_purchase;
 if used_count>=entitlement.session_count then return false; end if;
 insert into ell_aesthetics_private.crm_package_session_uses(id,package_purchase_id,recorded_by) values(p_id,p_purchase,auth.uid()) on conflict(id) do nothing;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_pricing_events(branch,actor,operation,resource_key) values(p_branch,auth.uid(),'package_session',p_id::text);
 return true;
end $$;

create function ell_aesthetics_private.crm_package_balances(p_branch text,p_client uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is null or not exists(select 1 from ell_aesthetics_private.crm_clients where branch=p_branch and id=p_client) then return null; end if;
 return (select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (
 select m.id,m.package_id,m.package_name,m.service_slug,m.purchased_at,m.expires_on,m.session_count,m.list_price::text,m.discount::text,
 coalesce((select sum(amount) from ell_aesthetics_private.crm_payments where invoice_id=m.invoice_id),0)::text as paid_amount,
 (select count(*) from ell_aesthetics_private.crm_package_session_uses where package_purchase_id=m.id) as used_sessions,
 m.session_count-(select count(*) from ell_aesthetics_private.crm_package_session_uses where package_purchase_id=m.id) as remaining_sessions
 from ell_aesthetics_private.crm_purchased_packages m where branch=p_branch and client_id=p_client order by purchased_at desc limit 100)x);
end $$;

create function ell_aesthetics_private.crm_financial_rollup(p_branches text[],p_start date,p_end date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare b text; start_at timestamptz; end_at timestamptz; result jsonb:='[]'::jsonb; row_data jsonb; total_issued numeric:=0; total_receipts numeric:=0; total_expenses numeric:=0; total_outstanding numeric:=0; a numeric; r numeric; e numeric; o numeric;
begin
 if not ell_aesthetics_private.crm_aal2() or not exists(select 1 from ell_aesthetics_private.crm_billing_report_owners where staff_id=auth.uid()) or
 p_start is null or p_end is null or p_end<p_start or p_end-p_start>92 or cardinality(p_branches) is null or cardinality(p_branches) not between 1 and 3 or
 (select count(distinct x) from unnest(p_branches) x)<>cardinality(p_branches) then return null; end if;
 foreach b in array p_branches loop
  if ell_aesthetics_private.crm_billing_role(b) is null then return null; end if;
 end loop;
 start_at:=p_start::timestamp at time zone 'Asia/Karachi'; end_at:=(p_end+1)::timestamp at time zone 'Asia/Karachi';
 foreach b in array p_branches loop
  select coalesce(sum(total),0) into a from ell_aesthetics_private.crm_invoices where branch=b and issued_at>=start_at and issued_at<end_at;
  select coalesce(sum(p.amount),0) into r from ell_aesthetics_private.crm_payments p join ell_aesthetics_private.crm_invoices i on i.id=p.invoice_id where i.branch=b and p.recorded_at>=start_at and p.recorded_at<end_at;
  select coalesce(sum(amount),0) into e from ell_aesthetics_private.crm_expenses where branch=b and recorded_at>=start_at and recorded_at<end_at;
  select coalesce(sum(i.total-coalesce((select sum(amount) from ell_aesthetics_private.crm_payments where invoice_id=i.id),0)),0) into o from ell_aesthetics_private.crm_invoices i where branch=b;
  row_data:=jsonb_build_object('branch',b,'issued',a::text,'receipts',r::text,'expenses',e::text,'outstanding',o::text);
  result:=result||jsonb_build_array(row_data); total_issued:=total_issued+a; total_receipts:=total_receipts+r; total_expenses:=total_expenses+e; total_outstanding:=total_outstanding+o;
 end loop;
 return jsonb_build_object('currency','PKR','branches',result,'issued',total_issued::text,'receipts',total_receipts::text,'expenses',total_expenses::text,'outstanding',total_outstanding::text);
end $$;

create function public.crm_pricing_catalog(p_branch text,p_day date) returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_pricing_catalog(p_branch,p_day) $$;
revoke all on function public.crm_pricing_catalog(text,date),ell_aesthetics_private.crm_pricing_catalog(text,date) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_pricing_catalog(text,date),ell_aesthetics_private.crm_pricing_catalog(text,date) to authenticated;

create function public.crm_package_purchase(p_branch text,p_id uuid,p_client uuid,p_package text,p_expected_effective date,p_due date) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_package_purchase(p_branch,p_id,p_client,p_package,p_expected_effective,p_due) $$;
revoke all on function public.crm_package_purchase(text,uuid,uuid,text,date,date),ell_aesthetics_private.crm_package_purchase(text,uuid,uuid,text,date,date) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_package_purchase(text,uuid,uuid,text,date,date),ell_aesthetics_private.crm_package_purchase(text,uuid,uuid,text,date,date) to authenticated;

create function public.crm_package_use(p_branch text,p_id uuid,p_purchase uuid) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_package_use(p_branch,p_id,p_purchase) $$;
revoke all on function public.crm_package_use(text,uuid,uuid),ell_aesthetics_private.crm_package_use(text,uuid,uuid) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_package_use(text,uuid,uuid),ell_aesthetics_private.crm_package_use(text,uuid,uuid) to authenticated;

create function public.crm_package_balances(p_branch text,p_client uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_package_balances(p_branch,p_client) $$;
revoke all on function public.crm_package_balances(text,uuid),ell_aesthetics_private.crm_package_balances(text,uuid) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_package_balances(text,uuid),ell_aesthetics_private.crm_package_balances(text,uuid) to authenticated;

create function public.crm_financial_rollup(p_branches text[],p_start date,p_end date) returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_financial_rollup(p_branches,p_start,p_end) $$;
revoke all on function public.crm_financial_rollup(text[],date,date),ell_aesthetics_private.crm_financial_rollup(text[],date,date) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_financial_rollup(text[],date,date),ell_aesthetics_private.crm_financial_rollup(text[],date,date) to authenticated;

create function public.crm_service_price_version(p_branch text,p_service text,p_effective date,p_available boolean,p_duration integer,p_price text,p_cost text) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_service_price_version(p_branch,p_service,p_effective,p_available,p_duration,p_price,p_cost) $$;
revoke all on function public.crm_service_price_version(text,text,date,boolean,integer,text,text),ell_aesthetics_private.crm_service_price_version(text,text,date,boolean,integer,text,text) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_service_price_version(text,text,date,boolean,integer,text,text),ell_aesthetics_private.crm_service_price_version(text,text,date,boolean,integer,text,text) to authenticated;

create function public.crm_package_version(p_branch text,p_package text,p_effective date,p_service text,p_name text,p_sessions integer,p_validity integer,p_price text,p_discount text,p_available boolean) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_package_version(p_branch,p_package,p_effective,p_service,p_name,p_sessions,p_validity,p_price,p_discount,p_available) $$;
revoke all on function public.crm_package_version(text,text,date,text,text,integer,integer,text,text,boolean),ell_aesthetics_private.crm_package_version(text,text,date,text,text,integer,integer,text,text,boolean) from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_package_version(text,text,date,text,text,integer,integer,text,text,boolean),ell_aesthetics_private.crm_package_version(text,text,date,text,text,integer,integer,text,text,boolean) to authenticated;
