# Private branch inventory foundation

Migration: `20261225170100_crm_branch_inventory.sql`
SHA-256: `e83685ce1c7f7e02cfb2d96126d0e34c0fd8a3cef284cb2092759502da47a863`

Dependency: previously reviewed base through `20261225161500_crm_billing_ledger.sql`, in particular private `crm_admins` (active staff identity), `crm_staff_branches`, and the existing `crm_aal2()` session check. The inventory migration does not change the already-deployed source, migration history, billing ledger, patient records, appointments, clinical data, or public website. No extension is required. Run as part of the root operator's reviewed incremental migration transaction after checking earlier applied hashes. Do not independently mark the migration as applied before successful database execution and checks.

## Objects and role boundaries

All eight new tables are in the existing non-exposed `ell_aesthetics_private` schema, have RLS enabled without direct client policies, explicitly revoke table access from PUBLIC, anon, authenticated, service_role and the booking mail role, and begin empty:

- `crm_inventory_roles`: assigned branch viewer or operator, with an existing branch staff membership.
- `crm_inventory_cost_roles`: explicit additional per-branch cost authorization; quantity access does not imply financial access.
- `crm_inventory_catalog_admins`: separate trusted catalog authorizer. No ordinary operator can create global catalog entries.
- `crm_inventory_products`: immutable product ID, unique canonical SKU, non-personal product label, explicit unit, created-by/time.
- `crm_inventory_suppliers`: business-name-only catalog, case-insensitive name uniqueness, created-by/time. No supplier contact details, payment details or accounts.
- `crm_inventory_branch_suppliers`: explicit branch-supplier association, with actor/time; supplier data is enumerated only through a branch report or branch-linked catalog.
- `crm_inventory_stock`: branch-product key; nonnegative exact three-decimal units; updated atomically and never directly accessible to staff.
- `crm_inventory_movements`: append-only audited receipt/usage/adjustment ledger with actor/time, positive quantity, bounded optional actual PKR cost and post-movement quantity. UPDATE, DELETE and TRUNCATE triggers reject history rewriting.

The central item catalog is shared as intended but has no global stock or costs. Every branch operation validates the active staff identity, unexpired matching authenticated MFA session and specific branch inventory role. Global catalog additions require separate explicit catalog-administrator mapping. Creating a branch-specific supplier link additionally requires inventory operator access for that branch. User-controlled JWT metadata is not trusted. Cost input requires branch operator **and** branch cost authorization; cost reporting requires branch read authorization **and** branch cost authorization. No staff role mapping is seeded or exposed via an API. Trusted operator provisioning and revocation are separate, owner-authorized actions. No patient or medical data, free-form clinical notes, supplier contacts, or external send feature is present.

## Authenticated RPC contract for later dashboard work

Only public security-invoker wrappers are exposed, with corresponding protected private definer functions and fixed empty search paths; helper functions have no caller grants. Every operation checks database-assigned authorizations.

| RPC | Parameters | Purpose |
|---|---|---|
| `crm_inventory_add_product` | id, SKU, non-personal name, unit | Explicit catalog-admin creates central product; valid units unit/ml/g/bottle/pack/box/pair/kit. |
| `crm_inventory_add_supplier` | id, business name | Explicit catalog-admin creates business-name-only supplier. |
| `crm_inventory_link_supplier` | branch, supplier UUID | Catalog admin with branch operator role links supplier to selected branch. |
| `crm_inventory_record` | branch, operation UUID, product UUID, kind, reason, exact decimal quantity as text, optional supplier UUID, optional exact recorded total movement cost in PKR as text | Transactional branch inventory adjustment. |
| `crm_inventory_catalog` | branch, optional last SKU, optional last supplier UUID | Lists central products and *only* branch-linked suppliers, paging up to 100 each and more flags. |
| `crm_inventory_report` | branch, inclusive start date, inclusive end date, optional last SKU | Current on-hand stock and usage per product, up to 100 stock rows, recent 200 matching movement rows plus total count. |

Writes return boolean success/denial; unauthorized queries return null. Calling role restrictions also deny anon and service_role at function privilege level. The operation ID must be reused for a retry; only a matching branch, product, movement amount/type/reason, supplier/cost and actor is considered idempotent. A conflicting UUID returns false, with no stock mutation.

Valid kind/reason pairs: receipt/delivery; usage/clinic-consumption; adjustment_in/stock-count; adjustment_out/stock-count, damage, expiry or supplier-return. Supplier is optional on receipt only and must be linked to the branch. Record no costs for adjustments; actual total receipt or usage cost (not a calculated unit valuation) is optional, bounded nonnegative exact PKR cents, and only enabled for the explicit cost role. Zero cost is distinguished from no value; unknown cost counts are separately reported. Inventory cost reporting is not a posted accounting expense; existing billing ledger remains the financial system of record. No automatic duplication of Expenses occurs.

Each stock change locks its branch-product row, rechecks the movement ID after waiting, enforces nonnegative **and** upper quantity bounds, writes immutable audited movement and updates the stock in one transaction. Negative adjustments on non-existent stock are denied. A conflicting movement ID and a bounds failure roll back the subtransaction, including any initial zero stock row. Errors after the movement insert roll back both writes. Branch staff cannot see another branch by changing parameters; reports are limited to a 92-day span in Asia/Karachi local dates, with exact-decimal quantities/costs encoded as strings, cost fields null without authorization, and no cross-branch consolidated or clinical/customer records. Report quantities are grouped by product/unit, never added across incompatible units.

## Verification

The synthetic test in `tests/crm-inventory.test.cjs` runs against disposable PGlite only. It applies the prior migration source and this migration; checks all eight tables empty and RLS-enabled; probes anonymous, authenticated, mail and service-role direct access; denies forged role metadata, AAL1, wrong/expired session and unassigned branches; checks supplier-link and explicit cost isolation; verifies catalog/movement idempotence, complete rollback of a forced mid-update failure, single-engine queued collision (one winner), invalid quantity/cost/period and negative balances, append-only protections, and zero billing expense side effect. No production data or credentials are used.

`node --test tests/crm-inventory.test.cjs`

Before enabling anything later, separately stage true simultaneous writes in two PostgreSQL connections, real MFA enrollment/revocation, permission removal, production Supabase advisor results, and branch operational review. PGlite queued execution is not a true independent-connection concurrency test, even though row locking/unique/check constraints and transaction rollback supply database-level guards. No frontend, payment processor, batch supplier order, stock transfer, valuation algorithm, invoice integration, role provisioning or public price was activated by this migration.

Post-deployment aggregate read-only checks (no record details):

```sql
select c.relname,c.relrowsecurity,
       has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') anon_direct,
       has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') auth_direct,
       has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') service_direct
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='ell_aesthetics_private' and c.relkind='r'
  and c.relname like 'crm_inventory_%'
order by c.relname;
select (select count(*) from ell_aesthetics_private.crm_inventory_roles) as branch_role_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_cost_roles) as cost_role_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_catalog_admins) as catalog_role_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_products) as product_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_suppliers) as supplier_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_branch_suppliers) as branch_supplier_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_stock) as stock_rows,
       (select count(*) from ell_aesthetics_private.crm_inventory_movements) as movement_rows;
```

Expected initial outcome: exactly eight RLS=true tables, all direct privileges false, all eight counts zero. Resolve any discrepancy before staff access or dashboard activation.
