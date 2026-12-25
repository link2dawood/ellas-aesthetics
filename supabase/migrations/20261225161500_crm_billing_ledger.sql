-- Private operational ledger only. Contains no payment processor or payment credentials.
create table ell_aesthetics_private.crm_billing_roles (
 staff_id uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 access_role text not null check(access_role in ('viewer','operator')),
 primary key(staff_id,branch)
);
create table ell_aesthetics_private.crm_invoices (
 id uuid primary key, branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 client_id uuid not null references ell_aesthetics_private.crm_clients(id),
 issued_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 issued_at timestamptz not null default now(),
 due_date date not null,
 total numeric(12,2) not null check(total>0),
 currency text not null default 'PKR' check(currency='PKR')
);
create table ell_aesthetics_private.crm_invoice_items (
 invoice_id uuid not null references ell_aesthetics_private.crm_invoices(id),
 line_no integer not null check(line_no between 1 and 30),
 service_slug text not null references ell_aesthetics_private.crm_services(slug),
 service_name text not null, quantity integer not null check(quantity between 1 and 100),
 unit_amount numeric(12,2) not null check(unit_amount>0),
 primary key(invoice_id,line_no)
);
create table ell_aesthetics_private.crm_payments (
 id uuid primary key,
 invoice_id uuid not null references ell_aesthetics_private.crm_invoices(id),
 amount numeric(12,2) not null check(amount>0),
 method text not null check(method in ('cash','bank_transfer','card','online_transfer','other')),
 recorded_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 recorded_at timestamptz not null default now()
);
create table ell_aesthetics_private.crm_expense_categories (name text primary key);
insert into ell_aesthetics_private.crm_expense_categories values ('Rent'),('Salaries'),('Equipment'),('Products'),('Utilities'),('Marketing'),('Other');
create table ell_aesthetics_private.crm_expenses (
 id uuid primary key, branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 category text not null references ell_aesthetics_private.crm_expense_categories(name),
 amount numeric(12,2) not null check(amount>0),
 recorded_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 recorded_at timestamptz not null default now()
);
create table ell_aesthetics_private.crm_billing_events (
 event_id bigint generated always as identity primary key,
 subject_id uuid not null, branch text not null,
 staff_id uuid not null, operation text not null check(operation in ('issue','record_payment','record_expense')),
 occurred_at timestamptz not null default now()
);
create index crm_invoices_branch_time on ell_aesthetics_private.crm_invoices(branch,issued_at desc);
create index crm_payments_invoice_time on ell_aesthetics_private.crm_payments(invoice_id,recorded_at);
create index crm_expenses_branch_time on ell_aesthetics_private.crm_expenses(branch,recorded_at);
alter table ell_aesthetics_private.crm_billing_roles enable row level security;
alter table ell_aesthetics_private.crm_invoices enable row level security;
alter table ell_aesthetics_private.crm_invoice_items enable row level security;
alter table ell_aesthetics_private.crm_payments enable row level security;
alter table ell_aesthetics_private.crm_expenses enable row level security;
alter table ell_aesthetics_private.crm_expense_categories enable row level security;
alter table ell_aesthetics_private.crm_billing_events enable row level security;
revoke all on ell_aesthetics_private.crm_billing_roles,ell_aesthetics_private.crm_invoices,ell_aesthetics_private.crm_invoice_items,
 ell_aesthetics_private.crm_payments,ell_aesthetics_private.crm_expenses,ell_aesthetics_private.crm_expense_categories,ell_aesthetics_private.crm_billing_events
 from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_billing_role(p_branch text) returns text
language sql stable security invoker set search_path='' as $$
 select b.access_role from ell_aesthetics_private.crm_billing_roles b
 join ell_aesthetics_private.crm_staff_branches s using(staff_id,branch)
 where b.staff_id=auth.uid() and b.branch=p_branch and ell_aesthetics_private.crm_aal2()
$$;
revoke all on function ell_aesthetics_private.crm_billing_role(text) from public,anon,authenticated,service_role,ellas_booking_mail;
create function ell_aesthetics_private.crm_money(p_amount text) returns numeric
language sql immutable set search_path='' as $$
 select case when p_amount ~ '^[0-9]{1,10}([.][0-9]{1,2})?$' then p_amount::numeric else null end
$$;
revoke all on function ell_aesthetics_private.crm_money(text) from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_billing_issue(p_branch text,p_id uuid,p_client uuid,p_due date,p_items jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); item jsonb; total numeric:=0; q integer; amt numeric; i int:=0; existing record; candidate jsonb:='[]'::jsonb; old_items jsonb;
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_id is null or
  p_due is null or p_due<(now() at time zone 'Asia/Karachi')::date or p_due>(now() at time zone 'Asia/Karachi')::date+365 or
  jsonb_typeof(p_items) is distinct from 'array' then return false; end if;
 if jsonb_array_length(p_items) not between 1 and 30 or not exists(
  select 1 from ell_aesthetics_private.crm_clients where id=p_client and branch=p_branch) then return false; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(item) is distinct from 'object' or coalesce(item->>'quantity','') !~ '^[0-9]{1,3}$' then return false; end if;
  q:=(item->>'quantity')::int; amt:=ell_aesthetics_private.crm_money(item->>'unit_amount');
  if q not between 1 and 100 or amt is null or amt<=0 or not exists(select 1 from ell_aesthetics_private.crm_services where slug=item->>'service_slug') then return false; end if;
  total:=total+q*amt;
  candidate:=candidate || jsonb_build_array(jsonb_build_object('service_slug',item->>'service_slug','quantity',q,'unit_amount',amt));
 end loop;
 if total>9999999999.99 then return false; end if;
 insert into ell_aesthetics_private.crm_invoices(id,branch,client_id,issued_by,due_date,total)
 values(p_id,p_branch,p_client,actor,p_due,total) on conflict(id) do nothing;
 if not found then
  select * into existing from ell_aesthetics_private.crm_invoices where id=p_id;
  if existing.branch is distinct from p_branch or existing.client_id is distinct from p_client or existing.issued_by is distinct from actor or existing.due_date is distinct from p_due then return false; end if;
  select jsonb_agg(jsonb_build_object('service_slug',service_slug,'quantity',quantity,'unit_amount',unit_amount) order by line_no)
   into old_items from ell_aesthetics_private.crm_invoice_items where invoice_id=p_id;
  return old_items=candidate;
 end if;
 for item in select value from jsonb_array_elements(candidate) loop
  i:=i+1;
  insert into ell_aesthetics_private.crm_invoice_items select p_id,i,s.slug,s.name,(item->>'quantity')::int,(item->>'unit_amount')::numeric
   from ell_aesthetics_private.crm_services s where s.slug=item->>'service_slug';
 end loop;
 insert into ell_aesthetics_private.crm_billing_events(subject_id,branch,staff_id,operation) values(p_id,p_branch,actor,'issue');
 return true;
end $$;

create function ell_aesthetics_private.crm_billing_payment(p_branch text,p_id uuid,p_invoice uuid,p_amount text,p_method text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); amt numeric:=ell_aesthetics_private.crm_money(p_amount); bill record; existing record; paid numeric;
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_id is null or amt is null or amt<=0 or
 p_method is null or p_method not in ('cash','bank_transfer','card','online_transfer','other') then return false; end if;
 -- Serialize all payment writes for this invoice before checking balance.
 select * into bill from ell_aesthetics_private.crm_invoices where id=p_invoice and branch=p_branch for update;
 if not found then return false; end if;
 select * into existing from ell_aesthetics_private.crm_payments where id=p_id;
 if found then return existing.invoice_id=p_invoice and existing.amount=amt and existing.method=p_method and existing.recorded_by=actor; end if;
 select coalesce(sum(amount),0) into paid from ell_aesthetics_private.crm_payments where invoice_id=p_invoice;
 if amt>bill.total-paid then return false; end if;
 insert into ell_aesthetics_private.crm_payments(id,invoice_id,amount,method,recorded_by)
 values(p_id,p_invoice,amt,p_method,actor) on conflict(id) do nothing;
 if not found then return false; end if;
 insert into ell_aesthetics_private.crm_billing_events(subject_id,branch,staff_id,operation) values(p_id,p_branch,actor,'record_payment');
 return true;
end $$;

create function ell_aesthetics_private.crm_billing_expense(p_branch text,p_id uuid,p_category text,p_amount text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); amt numeric:=ell_aesthetics_private.crm_money(p_amount); existing record;
begin
 if ell_aesthetics_private.crm_billing_role(p_branch) is distinct from 'operator' or p_id is null or amt is null or amt<=0 or
 not exists(select 1 from ell_aesthetics_private.crm_expense_categories where name=p_category) then return false; end if;
 insert into ell_aesthetics_private.crm_expenses(id,branch,category,amount,recorded_by)
 values(p_id,p_branch,p_category,amt,actor) on conflict(id) do nothing;
 if not found then
  select * into existing from ell_aesthetics_private.crm_expenses where id=p_id;
  return existing.branch=p_branch and existing.category=p_category and existing.amount=amt and existing.recorded_by=actor;
 end if;
 insert into ell_aesthetics_private.crm_billing_events(subject_id,branch,staff_id,operation) values(p_id,p_branch,actor,'record_expense');
 return true;
end $$;

create function ell_aesthetics_private.crm_billing_branches() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('branch',b.branch,'role',b.access_role) order by b.branch),'[]'::jsonb)
 from ell_aesthetics_private.crm_billing_roles b join ell_aesthetics_private.crm_staff_branches s using(staff_id,branch)
 where b.staff_id=auth.uid() and ell_aesthetics_private.crm_aal2()
$$;

create function ell_aesthetics_private.crm_billing_dashboard(p_branch text,p_start date,p_end date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare role text:=ell_aesthetics_private.crm_billing_role(p_branch); start_at timestamptz; end_at timestamptz;
begin
 if role is null or p_start is null or p_end is null or p_end<p_start or p_end-p_start>92 then return null; end if;
 start_at:=p_start::timestamp at time zone 'Asia/Karachi'; end_at:=(p_end+1)::timestamp at time zone 'Asia/Karachi';
 return jsonb_build_object('role',role,
  'receipts',(select coalesce(sum(p.amount),0)::text from ell_aesthetics_private.crm_payments p join ell_aesthetics_private.crm_invoices i on i.id=p.invoice_id where i.branch=p_branch and p.recorded_at>=start_at and p.recorded_at<end_at),
  'issued',(select coalesce(sum(i.total),0)::text from ell_aesthetics_private.crm_invoices i where branch=p_branch and issued_at>=start_at and issued_at<end_at),
  'expenses',(select coalesce(sum(e.amount),0)::text from ell_aesthetics_private.crm_expenses e where branch=p_branch and recorded_at>=start_at and recorded_at<end_at),
  'outstanding',(select coalesce(sum(i.total-coalesce((select sum(p.amount) from ell_aesthetics_private.crm_payments p where p.invoice_id=i.id),0)),0)::text from ell_aesthetics_private.crm_invoices i where i.branch=p_branch),
  'clients',case when role='operator' then (select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) from (select id,name from ell_aesthetics_private.crm_clients where branch=p_branch order by created_at desc limit 100)c) else '[]'::jsonb end,
  'services',(select jsonb_agg(to_jsonb(s) order by name) from (select slug,name from ell_aesthetics_private.crm_services)s),
  'categories',(select jsonb_agg(name order by name) from ell_aesthetics_private.crm_expense_categories),
  'recent_expenses',(select coalesce(jsonb_agg(to_jsonb(e)),'[]'::jsonb) from (
    select id,category,amount::text,recorded_at from ell_aesthetics_private.crm_expenses where branch=p_branch order by recorded_at desc limit 100)e),
  'invoices',(select coalesce(jsonb_agg(to_jsonb(i)),'[]'::jsonb) from (
   select i.id,i.total::text,i.issued_at,i.due_date,
   case when role='operator' then c.name end as client_name,
   case when role='operator' then c.source_booking_id end as booking_reference,
   (select jsonb_agg(jsonb_build_object('service',it.service_name,'quantity',it.quantity,'unit_amount',it.unit_amount::text) order by it.line_no) from ell_aesthetics_private.crm_invoice_items it where it.invoice_id=i.id) as items,
   (select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from (select id,amount::text,method,recorded_at from ell_aesthetics_private.crm_payments where invoice_id=i.id order by recorded_at desc limit 100)p) as receipts,
   (i.total-coalesce((select sum(p.amount) from ell_aesthetics_private.crm_payments p where p.invoice_id=i.id),0))::text as due
   from ell_aesthetics_private.crm_invoices i join ell_aesthetics_private.crm_clients c on c.id=i.client_id and c.branch=i.branch where i.branch=p_branch order by i.issued_at desc limit 100)i)
 );
end $$;
-- Security-invoker public wrappers; authenticated callers cannot access private tables or helpers.
create function public.crm_billing_issue(p_branch text,p_id uuid,p_client uuid,p_due date,p_items jsonb) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_billing_issue(p_branch,p_id,p_client,p_due,p_items) $$;
create function public.crm_billing_payment(p_branch text,p_id uuid,p_invoice uuid,p_amount text,p_method text) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_billing_payment(p_branch,p_id,p_invoice,p_amount,p_method) $$;
create function public.crm_billing_expense(p_branch text,p_id uuid,p_category text,p_amount text) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_billing_expense(p_branch,p_id,p_category,p_amount) $$;
create function public.crm_billing_branches() returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_billing_branches() $$;
create function public.crm_billing_dashboard(p_branch text,p_start date,p_end date) returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_billing_dashboard(p_branch,p_start,p_end) $$;
revoke all on function public.crm_billing_issue(text,uuid,uuid,date,jsonb),ell_aesthetics_private.crm_billing_issue(text,uuid,uuid,date,jsonb),
 public.crm_billing_payment(text,uuid,uuid,text,text),ell_aesthetics_private.crm_billing_payment(text,uuid,uuid,text,text),
 public.crm_billing_expense(text,uuid,text,text),ell_aesthetics_private.crm_billing_expense(text,uuid,text,text),
 public.crm_billing_branches(),ell_aesthetics_private.crm_billing_branches(),
 public.crm_billing_dashboard(text,date,date),ell_aesthetics_private.crm_billing_dashboard(text,date,date)
 from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function public.crm_billing_issue(text,uuid,uuid,date,jsonb),ell_aesthetics_private.crm_billing_issue(text,uuid,uuid,date,jsonb),
 public.crm_billing_payment(text,uuid,uuid,text,text),ell_aesthetics_private.crm_billing_payment(text,uuid,uuid,text,text),
 public.crm_billing_expense(text,uuid,text,text),ell_aesthetics_private.crm_billing_expense(text,uuid,text,text),
 public.crm_billing_branches(),ell_aesthetics_private.crm_billing_branches(),
 public.crm_billing_dashboard(text,date,date),ell_aesthetics_private.crm_billing_dashboard(text,date,date)
 to authenticated;
