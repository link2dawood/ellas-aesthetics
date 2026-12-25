-- Branch inventory foundation. No stock, products, suppliers, balances, role assignments or costs are seeded.
-- Private schema must remain outside the exposed Data API. Public RPC wrappers contain no security-definer SQL.
create table ell_aesthetics_private.crm_inventory_roles (
 staff_id uuid not null, branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 access_role text not null check(access_role in ('viewer','operator')),
 primary key(staff_id,branch),
 foreign key(staff_id,branch) references ell_aesthetics_private.crm_staff_branches(staff_id,branch)
);
create table ell_aesthetics_private.crm_inventory_cost_roles (
 staff_id uuid not null, branch text not null,
 primary key(staff_id,branch),
 foreign key(staff_id,branch) references ell_aesthetics_private.crm_inventory_roles(staff_id,branch)
);
create table ell_aesthetics_private.crm_inventory_catalog_admins (
 staff_id uuid primary key references ell_aesthetics_private.crm_admins(staff_id)
);
create table ell_aesthetics_private.crm_inventory_products (
 id uuid primary key,
 sku text not null unique check(sku ~ '^[A-Z0-9][A-Z0-9._-]{0,39}$'),
 name text not null check(char_length(btrim(name)) between 1 and 100 and name=btrim(name)),
 unit text not null check(unit in ('unit','ml','g','bottle','pack','box','pair','kit')),
 created_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 created_at timestamptz not null default now()
);
create table ell_aesthetics_private.crm_inventory_suppliers (
 id uuid primary key,
 name text not null check(char_length(btrim(name)) between 1 and 100 and name=btrim(name)),
 created_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 created_at timestamptz not null default now()
);
create unique index crm_inventory_supplier_name_unique on ell_aesthetics_private.crm_inventory_suppliers(lower(name));
create table ell_aesthetics_private.crm_inventory_branch_suppliers (
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 supplier_id uuid not null references ell_aesthetics_private.crm_inventory_suppliers(id),
 linked_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 linked_at timestamptz not null default now(),
 primary key(branch,supplier_id)
);
create index crm_inventory_branch_supplier_by_supplier on ell_aesthetics_private.crm_inventory_branch_suppliers(supplier_id);
create table ell_aesthetics_private.crm_inventory_stock (
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 product_id uuid not null references ell_aesthetics_private.crm_inventory_products(id),
 quantity numeric(12,3) not null check(quantity>=0 and quantity<1000000000),
 updated_at timestamptz not null default now(),
 primary key(branch,product_id)
);
create index crm_inventory_stock_by_product on ell_aesthetics_private.crm_inventory_stock(product_id);
create table ell_aesthetics_private.crm_inventory_movements (
 id uuid primary key,
 branch text not null,
 product_id uuid not null,
 kind text not null check(kind in ('receipt','usage','adjustment_in','adjustment_out')),
 reason text not null,
 quantity numeric(12,3) not null check(quantity>0 and quantity<1000000000),
 supplier_id uuid,
 recorded_cost_pkr numeric(14,2) check(recorded_cost_pkr>=0 and recorded_cost_pkr<1000000000000),
 balance_after numeric(12,3) not null check(balance_after>=0 and balance_after<1000000000),
 recorded_by uuid not null references ell_aesthetics_private.crm_admins(staff_id),
 occurred_at timestamptz not null default now(),
 foreign key(branch,product_id) references ell_aesthetics_private.crm_inventory_stock(branch,product_id),
 foreign key(branch,supplier_id) references ell_aesthetics_private.crm_inventory_branch_suppliers(branch,supplier_id),
 check(supplier_id is null or kind='receipt'),
 check(recorded_cost_pkr is null or kind in ('receipt','usage')),
 check((kind='receipt' and reason='delivery') or (kind='usage' and reason='clinic-consumption') or
       (kind='adjustment_in' and reason='stock-count') or
       (kind='adjustment_out' and reason in ('stock-count','damage','expiry','supplier-return')))
);
create index crm_inventory_movements_branch_time on ell_aesthetics_private.crm_inventory_movements(branch,occurred_at desc,id);
create index crm_inventory_movements_branch_product on ell_aesthetics_private.crm_inventory_movements(branch,product_id,occurred_at desc);
create index crm_inventory_movements_branch_supplier on ell_aesthetics_private.crm_inventory_movements(branch,supplier_id) where supplier_id is not null;

alter table ell_aesthetics_private.crm_inventory_roles enable row level security;
alter table ell_aesthetics_private.crm_inventory_cost_roles enable row level security;
alter table ell_aesthetics_private.crm_inventory_catalog_admins enable row level security;
alter table ell_aesthetics_private.crm_inventory_products enable row level security;
alter table ell_aesthetics_private.crm_inventory_suppliers enable row level security;
alter table ell_aesthetics_private.crm_inventory_branch_suppliers enable row level security;
alter table ell_aesthetics_private.crm_inventory_stock enable row level security;
alter table ell_aesthetics_private.crm_inventory_movements enable row level security;
revoke all on ell_aesthetics_private.crm_inventory_roles,ell_aesthetics_private.crm_inventory_cost_roles,
 ell_aesthetics_private.crm_inventory_catalog_admins,ell_aesthetics_private.crm_inventory_products,
 ell_aesthetics_private.crm_inventory_suppliers,ell_aesthetics_private.crm_inventory_branch_suppliers,
 ell_aesthetics_private.crm_inventory_stock,ell_aesthetics_private.crm_inventory_movements
 from public,anon,authenticated,service_role,ellas_booking_mail;

create function ell_aesthetics_private.crm_inventory_immutable() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 raise exception 'Inventory movements are append-only; record a correcting movement';
end $$;
revoke all on function ell_aesthetics_private.crm_inventory_immutable() from public,anon,authenticated,service_role,ellas_booking_mail;
create trigger crm_inventory_movement_immutable before update or delete on ell_aesthetics_private.crm_inventory_movements
for each row execute function ell_aesthetics_private.crm_inventory_immutable();
create trigger crm_inventory_movement_no_truncate before truncate on ell_aesthetics_private.crm_inventory_movements
for each statement execute function ell_aesthetics_private.crm_inventory_immutable();

create function ell_aesthetics_private.crm_inventory_role(p_branch text) returns text
language sql stable security invoker set search_path='' as $$
 select r.access_role from ell_aesthetics_private.crm_inventory_roles r
 join ell_aesthetics_private.crm_staff_branches s using(staff_id,branch)
 where r.staff_id=auth.uid() and r.branch=p_branch and ell_aesthetics_private.crm_aal2()
$$;
create function ell_aesthetics_private.crm_inventory_cost_ok(p_branch text) returns boolean
language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_inventory_role(p_branch) is not null
 and exists(select 1 from ell_aesthetics_private.crm_inventory_cost_roles c where c.staff_id=auth.uid() and c.branch=p_branch)
$$;
create function ell_aesthetics_private.crm_inventory_catalog_ok() returns boolean
language sql stable security invoker set search_path='' as $$
 select ell_aesthetics_private.crm_aal2()
 and exists(select 1 from ell_aesthetics_private.crm_inventory_catalog_admins c where c.staff_id=auth.uid())
$$;
revoke all on function ell_aesthetics_private.crm_inventory_role(text),ell_aesthetics_private.crm_inventory_cost_ok(text),
 ell_aesthetics_private.crm_inventory_catalog_ok() from public,anon,authenticated,service_role,ellas_booking_mail;

-- Global catalog writes require a separate trusted assignment, not any branch operator.
create function ell_aesthetics_private.crm_inventory_add_product(p_id uuid,p_sku text,p_name text,p_unit text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not ell_aesthetics_private.crm_inventory_catalog_ok() or p_id is null or p_sku is null or p_sku !~ '^[A-Z0-9][A-Z0-9._-]{0,39}$'
 or p_name is null or char_length(btrim(p_name)) not between 1 and 100 or p_unit is null
 or p_unit not in ('unit','ml','g','bottle','pack','box','pair','kit') then return false; end if;
 insert into ell_aesthetics_private.crm_inventory_products(id,sku,name,unit,created_by) values(p_id,p_sku,btrim(p_name),p_unit,actor)
 on conflict do nothing;
 if found then return true; end if;
 return exists(select 1 from ell_aesthetics_private.crm_inventory_products p where p.id=p_id and p.sku=p_sku and p.name=btrim(p_name) and p.unit=p_unit and p.created_by=actor);
end $$;
create function ell_aesthetics_private.crm_inventory_add_supplier(p_id uuid,p_name text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not ell_aesthetics_private.crm_inventory_catalog_ok() or p_id is null or p_name is null
 or char_length(btrim(p_name)) not between 1 and 100 then return false; end if;
 insert into ell_aesthetics_private.crm_inventory_suppliers(id,name,created_by) values(p_id,btrim(p_name),actor) on conflict do nothing;
 if found then return true; end if;
 return exists(select 1 from ell_aesthetics_private.crm_inventory_suppliers s where s.id=p_id and s.name=btrim(p_name) and s.created_by=actor);
end $$;
create function ell_aesthetics_private.crm_inventory_link_supplier(p_branch text,p_supplier uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not ell_aesthetics_private.crm_inventory_catalog_ok() or ell_aesthetics_private.crm_inventory_role(p_branch) is distinct from 'operator'
 or p_supplier is null or not exists(select 1 from ell_aesthetics_private.crm_inventory_suppliers s where s.id=p_supplier) then return false; end if;
 insert into ell_aesthetics_private.crm_inventory_branch_suppliers(branch,supplier_id,linked_by) values(p_branch,p_supplier,auth.uid())
 on conflict (branch,supplier_id) do nothing;
 return true;
end $$;

create function ell_aesthetics_private.crm_inventory_record(p_branch text,p_id uuid,p_product uuid,p_kind text,p_reason text,
 p_quantity text,p_supplier uuid,p_recorded_cost_pkr text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); q numeric; cost_value numeric; delta numeric; old_balance numeric; next_balance numeric; existing record;
begin
 if ell_aesthetics_private.crm_inventory_role(p_branch) is distinct from 'operator' or p_id is null or p_product is null
 or p_quantity is null or p_quantity !~ '^[0-9]{1,9}([.][0-9]{1,3})?$' or p_kind is null or p_reason is null
 or not ((p_kind='receipt' and p_reason='delivery') or (p_kind='usage' and p_reason='clinic-consumption')
      or (p_kind='adjustment_in' and p_reason='stock-count') or (p_kind='adjustment_out' and p_reason in ('stock-count','damage','expiry','supplier-return')))
 or (p_supplier is not null and p_kind<>'receipt') then return false; end if;
 q:=p_quantity::numeric;
 if q<=0 then return false; end if;
 if p_recorded_cost_pkr is not null then
  if not ell_aesthetics_private.crm_inventory_cost_ok(p_branch) or p_kind not in ('receipt','usage')
  or p_recorded_cost_pkr !~ '^[0-9]{1,12}([.][0-9]{1,2})?$' then return false; end if;
  cost_value:=p_recorded_cost_pkr::numeric;
 end if;
 -- Retry is idempotent only for the same actor and exact payload. No cross-branch existence/details are returned.
 select * into existing from ell_aesthetics_private.crm_inventory_movements where id=p_id;
 if found then
  return existing.branch=p_branch and existing.product_id=p_product and existing.kind=p_kind and existing.reason=p_reason
  and existing.quantity=q and existing.supplier_id is not distinct from p_supplier
  and existing.recorded_cost_pkr is not distinct from cost_value and existing.recorded_by=actor;
 end if;
 if not exists(select 1 from ell_aesthetics_private.crm_inventory_products p where p.id=p_product)
 or (p_supplier is not null and not exists(select 1 from ell_aesthetics_private.crm_inventory_branch_suppliers bs
   where bs.branch=p_branch and bs.supplier_id=p_supplier)) then return false; end if;
 delta:=case when p_kind in ('receipt','adjustment_in') then q else -q end;
 -- A subtransaction ensures that insufficient stock or a conflicting global id never leaves a new empty stock row.
 begin
  if delta>0 then
   insert into ell_aesthetics_private.crm_inventory_stock(branch,product_id,quantity) values(p_branch,p_product,0)
   on conflict (branch,product_id) do nothing;
  end if;
  select quantity into old_balance from ell_aesthetics_private.crm_inventory_stock
  where branch=p_branch and product_id=p_product for update;
  if not found then raise exception 'Missing stock' using errcode='P0401'; end if;
  -- Check again after waiting on the branch-product lock; a simultaneous retry may have committed.
  select * into existing from ell_aesthetics_private.crm_inventory_movements where id=p_id;
  if found then
   if existing.branch=p_branch and existing.product_id=p_product and existing.kind=p_kind and existing.reason=p_reason
   and existing.quantity=q and existing.supplier_id is not distinct from p_supplier
   and existing.recorded_cost_pkr is not distinct from cost_value and existing.recorded_by=actor then return true; end if;
   raise exception 'Conflicting stock movement' using errcode='P0401';
  end if;
  next_balance:=old_balance+delta;
  if next_balance<0 or next_balance>=1000000000 then raise exception 'Stock bounds' using errcode='P0401'; end if;
  insert into ell_aesthetics_private.crm_inventory_movements(id,branch,product_id,kind,reason,quantity,supplier_id,recorded_cost_pkr,balance_after,recorded_by)
  values(p_id,p_branch,p_product,p_kind,p_reason,q,p_supplier,cost_value,next_balance,actor) on conflict(id) do nothing;
  if not found then
   -- A concurrent conflicting UUID on another product or branch won; rollback before touching its balance.
   raise exception 'Conflicting movement id' using errcode='P0401';
  end if;
  update ell_aesthetics_private.crm_inventory_stock set quantity=next_balance,updated_at=now()
   where branch=p_branch and product_id=p_product;
  return true;
 exception when sqlstate 'P0401' then return false;
 end;
end $$;

-- Only branch-linked suppliers appear in branch catalog results. Multiple pages avoid a global supplier directory.
create function ell_aesthetics_private.crm_inventory_catalog(p_branch text,p_after_sku text,p_after_supplier uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if ell_aesthetics_private.crm_inventory_role(p_branch) is null or (p_after_sku is not null and p_after_sku !~ '^[A-Z0-9][A-Z0-9._-]{0,39}$') then return null; end if;
 return jsonb_build_object('role',ell_aesthetics_private.crm_inventory_role(p_branch),'cost_access',ell_aesthetics_private.crm_inventory_cost_ok(p_branch),
 'catalog_admin',ell_aesthetics_private.crm_inventory_catalog_ok(),
 'products',(select coalesce(jsonb_agg(to_jsonb(p) order by sku),'[]'::jsonb) from
 (select id,sku,name,unit from ell_aesthetics_private.crm_inventory_products
 where p_after_sku is null or sku>p_after_sku order by sku limit 100)p),
 'has_more_products',(select count(*)>100 from (select sku from ell_aesthetics_private.crm_inventory_products
 where p_after_sku is null or sku>p_after_sku limit 101)p),
 'suppliers',(select coalesce(jsonb_agg(to_jsonb(s) order by id),'[]'::jsonb) from
 (select s.id,s.name from ell_aesthetics_private.crm_inventory_branch_suppliers bs join ell_aesthetics_private.crm_inventory_suppliers s on s.id=bs.supplier_id
 where bs.branch=p_branch and (p_after_supplier is null or s.id>p_after_supplier) order by s.id limit 100)s),
 'has_more_suppliers',(select count(*)>100 from (select supplier_id from ell_aesthetics_private.crm_inventory_branch_suppliers
 where branch=p_branch and (p_after_supplier is null or supplier_id>p_after_supplier) limit 101)s));
end $$;

-- Branch-specific report; bounded, Asia/Karachi dates, no assumed cost valuation and no billing side effect.
create function ell_aesthetics_private.crm_inventory_report(p_branch text,p_start date,p_end date,p_after_sku text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare see_cost boolean; start_at timestamptz; end_at timestamptz;
begin
 if ell_aesthetics_private.crm_inventory_role(p_branch) is null or p_start is null or p_end is null
 or not isfinite(p_start) or not isfinite(p_end)
 or p_start<'2000-01-01'::date or p_start>'2100-01-01'::date
 or p_end<'2000-01-01'::date or p_end>'2100-01-01'::date
 or (p_after_sku is not null and p_after_sku !~ '^[A-Z0-9][A-Z0-9._-]{0,39}$') then return null; end if;
 if p_end<p_start or p_end-p_start>92 then return null; end if;
 see_cost:=ell_aesthetics_private.crm_inventory_cost_ok(p_branch);
 start_at:=p_start::timestamp at time zone 'Asia/Karachi'; end_at:=(p_end+1)::timestamp at time zone 'Asia/Karachi';
 return jsonb_build_object('role',ell_aesthetics_private.crm_inventory_role(p_branch),'cost_access',see_cost,
 'stock',(select coalesce(jsonb_agg(to_jsonb(x) order by sku),'[]'::jsonb) from
 (select p.id,p.sku,p.name,p.unit,s.quantity::text as on_hand,s.updated_at,
 coalesce((select sum(m.quantity) from ell_aesthetics_private.crm_inventory_movements m
 where m.branch=p_branch and m.product_id=p.id and m.kind='usage' and m.occurred_at>=start_at and m.occurred_at<end_at),0)::text as used_in_period
 from ell_aesthetics_private.crm_inventory_stock s join ell_aesthetics_private.crm_inventory_products p on p.id=s.product_id
 where s.branch=p_branch and (p_after_sku is null or p.sku>p_after_sku) order by p.sku limit 100)x),
 'has_more_stock',(select count(*)>100 from (select s.product_id from ell_aesthetics_private.crm_inventory_stock s
 join ell_aesthetics_private.crm_inventory_products p on p.id=s.product_id where s.branch=p_branch and (p_after_sku is null or p.sku>p_after_sku) limit 101)x),
 'recent_movements',(select coalesce(jsonb_agg(to_jsonb(x) order by occurred_at desc,id),'[]'::jsonb) from
 (select m.id,m.product_id,p.sku,p.unit,m.kind,m.reason,m.quantity::text,m.balance_after::text,
 m.supplier_id,s.name as supplier_name,m.occurred_at,
 case when see_cost then m.recorded_cost_pkr::text else null end as recorded_cost_pkr
 from ell_aesthetics_private.crm_inventory_movements m join ell_aesthetics_private.crm_inventory_products p on p.id=m.product_id
 left join ell_aesthetics_private.crm_inventory_suppliers s on s.id=m.supplier_id
 where m.branch=p_branch and m.occurred_at>=start_at and m.occurred_at<end_at order by m.occurred_at desc,m.id limit 200)x),
 'movement_count',(select count(*) from ell_aesthetics_private.crm_inventory_movements m where m.branch=p_branch and m.occurred_at>=start_at and m.occurred_at<end_at),
 'recorded_costs',case when see_cost then (select jsonb_build_object(
 'known_receipt_cost_pkr',coalesce(sum(m.recorded_cost_pkr) filter(where m.kind='receipt'),0)::text,
 'known_usage_cost_pkr',coalesce(sum(m.recorded_cost_pkr) filter(where m.kind='usage'),0)::text,
 'unpriced_receipt_count',count(*) filter(where m.kind='receipt' and m.recorded_cost_pkr is null),
 'unpriced_usage_count',count(*) filter(where m.kind='usage' and m.recorded_cost_pkr is null))
 from ell_aesthetics_private.crm_inventory_movements m where m.branch=p_branch and m.occurred_at>=start_at and m.occurred_at<end_at) else null end);
end $$;

create function public.crm_inventory_add_product(p_id uuid,p_sku text,p_name text,p_unit text) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_inventory_add_product(p_id,p_sku,p_name,p_unit) $$;
create function public.crm_inventory_add_supplier(p_id uuid,p_name text) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_inventory_add_supplier(p_id,p_name) $$;
create function public.crm_inventory_link_supplier(p_branch text,p_supplier uuid) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_inventory_link_supplier(p_branch,p_supplier) $$;
create function public.crm_inventory_record(p_branch text,p_id uuid,p_product uuid,p_kind text,p_reason text,p_quantity text,p_supplier uuid,p_recorded_cost_pkr text) returns boolean
language sql security invoker set search_path='' as $$ select ell_aesthetics_private.crm_inventory_record(p_branch,p_id,p_product,p_kind,p_reason,p_quantity,p_supplier,p_recorded_cost_pkr) $$;
create function public.crm_inventory_catalog(p_branch text,p_after_sku text,p_after_supplier uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_inventory_catalog(p_branch,p_after_sku,p_after_supplier) $$;
create function public.crm_inventory_report(p_branch text,p_start date,p_end date,p_after_sku text) returns jsonb
language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.crm_inventory_report(p_branch,p_start,p_end,p_after_sku) $$;

revoke all on function ell_aesthetics_private.crm_inventory_add_product(uuid,text,text,text),public.crm_inventory_add_product(uuid,text,text,text),
 ell_aesthetics_private.crm_inventory_add_supplier(uuid,text),public.crm_inventory_add_supplier(uuid,text),
 ell_aesthetics_private.crm_inventory_link_supplier(text,uuid),public.crm_inventory_link_supplier(text,uuid),
 ell_aesthetics_private.crm_inventory_record(text,uuid,uuid,text,text,text,uuid,text),public.crm_inventory_record(text,uuid,uuid,text,text,text,uuid,text),
 ell_aesthetics_private.crm_inventory_catalog(text,text,uuid),public.crm_inventory_catalog(text,text,uuid),
 ell_aesthetics_private.crm_inventory_report(text,date,date,text),public.crm_inventory_report(text,date,date,text)
 from public,anon,authenticated,service_role,ellas_booking_mail;
grant execute on function ell_aesthetics_private.crm_inventory_add_product(uuid,text,text,text),public.crm_inventory_add_product(uuid,text,text,text),
 ell_aesthetics_private.crm_inventory_add_supplier(uuid,text),public.crm_inventory_add_supplier(uuid,text),
 ell_aesthetics_private.crm_inventory_link_supplier(text,uuid),public.crm_inventory_link_supplier(text,uuid),
 ell_aesthetics_private.crm_inventory_record(text,uuid,uuid,text,text,text,uuid,text),public.crm_inventory_record(text,uuid,uuid,text,text,text,uuid,text),
 ell_aesthetics_private.crm_inventory_catalog(text,text,uuid),public.crm_inventory_catalog(text,text,uuid),
 ell_aesthetics_private.crm_inventory_report(text,date,date,text),public.crm_inventory_report(text,date,date,text)
 to authenticated;
