const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('inventory keeps branch stocks, suppliers and costs isolated with append-only idempotent movements',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),db=new PGlite({extensions:{btree_gist:(await import("@electric-sql/pglite/contrib/btree_gist")).btree_gist}});
 const ids=Array.from({length:25},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 const [owner,viewer,operator,other,reception,ownerSession,viewerSession,operatorSession,otherSession,receptionSession,
 product,product2,supplier,supplier2,receipt,useA,useB,unused,otherReceipt,adjustment,zero,over,huge,bad]=ids;
 const tables=['roles','cost_roles','catalog_admins','products','suppliers','branch_suppliers','stock','movements'].map(n=>'crm_inventory_'+n);
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')&&x<='20261225170100_crm_branch_inventory.sql').sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  for(const table of tables){
   assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.'+table)).rows[0].n,0,'no seeded data');
   assert.equal((await db.query("select relrowsecurity from pg_class where oid=($1::regclass)",['ell_aesthetics_private.'+table])).rows[0].relrowsecurity,true);
  }
  await db.query("insert into ell_aesthetics_private.crm_admins(staff_id) values($1),($2),($3),($4),($5)",[owner,viewer,operator,other,reception]);
  await db.query("insert into ell_aesthetics_private.crm_staff_branches values ($1,'Multan','operator'),($2,'Multan','viewer'),($3,'Multan','operator'),($4,'Karachi','operator'),($5,'Multan','operator'),($1,'Karachi','operator')",[owner,viewer,operator,other,reception]);
  await db.query("insert into ell_aesthetics_private.crm_inventory_roles values($1,'Multan','operator'),($2,'Multan','viewer'),($3,'Multan','operator'),($4,'Karachi','operator'),($1,'Karachi','operator')",[owner,viewer,operator,other]);
  await db.query("insert into ell_aesthetics_private.crm_inventory_catalog_admins values($1)",[owner]);
  await db.query("insert into ell_aesthetics_private.crm_inventory_cost_roles values($1,'Multan'),($1,'Karachi')",[owner]);
  await db.query("insert into auth.sessions(id,user_id) values($1,$2),($3,$4),($5,$6),($7,$8),($9,$10)",[ownerSession,owner,viewerSession,viewer,operatorSession,operator,otherSession,other,receptionSession,reception]);
  const login=async(uid,sid,aal='aal2')=>db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[uid,JSON.stringify({aal,session_id:sid,user_metadata:{role:'operator',branch:'Multan',cost_access:true,catalog_admin:true}})]);
  const call=async(fn,args)=>(await db.query('select public.crm_inventory_'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') r',args)).rows[0].r;
  const catalog=(branch='Multan')=>call('catalog',[branch,null,null]);
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const report=(branch='Multan')=>call('report',[branch,day,day,null]);
  const add=(id=product,sku='SYN-1',name='Synthetic consumable',unit='ml')=>call('add_product',[id,sku,name,unit]);
  const supplierAdd=(id=supplier,name='Synthetic supplier')=>call('add_supplier',[id,name]);
  const link=(branch='Multan',id=supplier)=>call('link_supplier',[branch,id]);
  const movement=(id,qty,kind='receipt',branch='Multan',prod=product,supp=null,cost=null,reason=kind==='receipt'?'delivery':kind==='usage'?'clinic-consumption':'stock-count')=>call('record',[branch,id,prod,kind,reason,qty,supp,cost]);

  for(const role of ['anon','service_role','ellas_booking_mail']){
   await db.exec('set role '+role);
   await assert.rejects(catalog(),/permission denied/);
   await assert.rejects(add(),/permission denied/);
   for(const table of tables)await assert.rejects(db.query('select * from ell_aesthetics_private.'+table),/permission denied/);
   await db.exec('reset role');
  }
  await db.exec('set role authenticated');
  await login(reception,receptionSession);
  assert.equal(await catalog(),null);assert.equal(await report(),null);assert.equal(await add(),false);
  await login(owner,viewerSession);assert.equal(await add(),false,'wrong session user');
  await login(owner,ownerSession,'aal1');assert.equal(await add(),false);assert.equal(await catalog(),null);
  await login(operator,operatorSession);
  assert.equal(await add(),false);assert.equal(await supplierAdd(),false);assert.equal(await link(),false);
  await login(owner,ownerSession);
  assert.equal(await add(),true);assert.equal(await add(),true);
  assert.equal(await add(product,'SYN-DIFFERENT'),false);assert.equal(await add(product2,'SYN-1'),false);
  assert.equal(await add(product2,'SYN-2','Synthetic package','pack'),true);
  assert.equal(await add(bad,'SYN-BAD','Invalid unit','unknown'),false);
  assert.equal(await supplierAdd(),true);assert.equal(await supplierAdd(),true);
  assert.equal(await supplierAdd(supplier2,'synthetic supplier'),false);
  assert.equal(await supplierAdd(supplier2,'Second synthetic supplier'),true);
  assert.equal(await link('Bahawalpur'),false);assert.equal(await link(),true);assert.equal(await link(),true);
  assert.equal(await link('Karachi',supplier2),true);
  assert.deepEqual((await catalog()).suppliers.map(s=>s.id),[supplier]);assert.deepEqual((await catalog('Karachi')).suppliers.map(s=>s.id),[supplier2]);
  assert.equal((await catalog()).products.length,2);
  assert.equal((await call('catalog',['Multan','SYN-1',null])).products[0].id,product2);

  assert.equal(await movement(unused,'1','usage'),false,'missing stock cannot move negative');
  assert.equal(await movement(receipt,'5.500','receipt','Multan',product,supplier2,'10.00'),false,'supplier belongs to another branch');
  for(const q of ['0','-1','NaN','1e4','0.0001','1000000000','Infinity'])assert.equal(await movement(bad,q),false);
  for(const cost of ['-1','NaN','1.001','1000000000000'])assert.equal(await movement(bad,'1','receipt','Multan',product,null,cost),false);
  assert.equal(await movement(receipt,'5.500','receipt','Multan',product,supplier,'10.50'),true);
  assert.equal(await movement(receipt,'5.5','receipt','Multan',product,supplier,'10.5'),true);
  assert.equal(await movement(receipt,'5.501','receipt','Multan',product,supplier,'10.50'),false);
  assert.equal(await movement(receipt,'1','receipt','Karachi',product2,supplier2,'1'),false,'cross-branch UUID conflict');
  assert.equal(await movement(useA,'1.250','usage','Multan',product,null,'2.25'),true);
  assert.equal(await movement(over,'5','usage'),false);
  assert.equal(await movement(useB,'4.250','usage'),true);
  assert.equal(await movement(over,'0.001','usage'),false);
  assert.equal(await movement(zero,'1','adjustment_in','Multan',product,null,'0'),false,'adjustment cannot book cost');
  let r=await report();
  assert.equal(r.stock[0].on_hand,'0.000');assert.equal(r.stock[0].used_in_period,'5.500');assert.equal(r.movement_count,3);
  assert.equal(r.recorded_costs.known_receipt_cost_pkr,'10.50');assert.equal(r.recorded_costs.known_usage_cost_pkr,'2.25');
  assert.equal(r.recorded_costs.unpriced_usage_count,1);
  assert.equal((await report('Karachi')).stock.length,0,'conflicting movement left no stock row');
  assert.equal(await movement(otherReceipt,'2.000','receipt','Karachi',product,supplier2,'20.00'),true);
  assert.equal(await movement(adjustment,'1','adjustment_in'),true);
  assert.equal(await movement(huge,'999999999.999','receipt','Multan',product),false);
  assert.equal(await call('report',['Multan','2020-01-01','2022-01-01',null]),null);
  assert.equal(await call('report',['Multan','infinity','infinity',null]),null);
  assert.equal(await report('Bahawalpur'),null);

  await login(operator,operatorSession);
  assert.equal((await catalog()).catalog_admin,false);assert.equal((await catalog()).cost_access,false);
  assert.equal(await movement(zero,'1','receipt','Multan',product,null,'0'),false,'operator without explicit cost role denied cost input');
  assert.equal(await movement(zero,'1','receipt'),true);
  assert.equal(await movement(receipt,'5.5','receipt','Multan',product,supplier),false,'different actor cannot replay');
  r=await report();assert.equal(r.stock[0].on_hand,'2.000');
  assert.equal(r.recorded_costs,null);assert.ok(r.recent_movements.every(m=>m.recorded_cost_pkr===null));
  assert.equal(await report('Karachi'),null);assert.equal(await movement(over,'1','usage','Karachi'),false);
  await login(viewer,viewerSession);
  assert.equal((await report()).role,'viewer');assert.equal(await movement(over,'1'),false);
  assert.equal(await add(),false);assert.equal(await report('Karachi'),null);
  await login(other,otherSession);
  assert.equal(await report('Multan'),null);assert.equal((await report('Karachi')).stock[0].on_hand,'2.000');
  assert.deepEqual((await catalog('Karachi')).suppliers.map(s=>s.id),[supplier2]);
  assert.equal(await movement(over,'1','receipt','Karachi',product,supplier),false);
  for(const table of tables){
   await assert.rejects(db.query('select * from ell_aesthetics_private.'+table),/permission denied/);
   await assert.rejects(db.query('delete from ell_aesthetics_private.'+table),/permission denied/);
  }
  await db.exec('reset role');
  const {rows}=await db.query('select branch,quantity::text from ell_aesthetics_private.crm_inventory_stock order by branch');
  assert.deepEqual(rows,[{branch:'Karachi',quantity:'2.000'},{branch:'Multan',quantity:'2.000'}]);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_inventory_movements')).rows[0].n,6);
  await assert.rejects(db.query('delete from ell_aesthetics_private.crm_inventory_movements where id=$1',[receipt]),/append-only/i);
  await assert.rejects(db.query('update ell_aesthetics_private.crm_inventory_movements set quantity=1 where id=$1',[receipt]),/append-only/i);
  await assert.rejects(db.query('truncate ell_aesthetics_private.crm_inventory_movements'),/append-only/i);
  await assert.rejects(db.query("update ell_aesthetics_private.crm_inventory_stock set quantity=-1 where branch='Multan'"),/check constraint/);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_expenses')).rows[0].n,0,'no duplicate financial expenses');
  // A fault between the append-only insert and stock update rolls back both writes.
  await db.exec("create function public.inventory_test_fail() returns trigger language plpgsql as $$ begin raise exception 'synthetic fault'; end $$; create trigger inventory_test_fail before update on ell_aesthetics_private.crm_inventory_stock for each row execute function public.inventory_test_fail()");
  await db.exec('set role authenticated');await login(owner,ownerSession);
  await assert.rejects(movement(bad,'1','receipt','Multan',product2),/synthetic fault/);
  await db.exec('reset role;drop trigger inventory_test_fail on ell_aesthetics_private.crm_inventory_stock;drop function public.inventory_test_fail()');
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_inventory_movements where id=$1',[bad])).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_inventory_stock where product_id=$1',[product2])).rows[0].n,0);
  // PGlite queues operations on one SQL engine; this is not a substitute for separate-connection staging.
  await db.exec('set role authenticated');
  const attempts=await Promise.all([movement(bad,'1.5','usage'),movement(over,'1.5','usage')]);
  assert.equal(attempts.filter(Boolean).length,1);assert.equal((await report()).stock[0].on_hand,'0.500');
  await db.exec('reset role');
  // Explicit cost assignment is independent of read/write inventory permissions.
  await db.query("insert into ell_aesthetics_private.crm_inventory_cost_roles values($1,'Multan')",[viewer]);
  await db.exec('set role authenticated');await login(viewer,viewerSession);
  assert.equal((await report()).recorded_costs.known_receipt_cost_pkr,'10.50');
  assert.equal(await movement(huge,'1'),false);
  await db.exec('reset role');
  await db.query("update auth.sessions set not_after=now()-interval '1 minute' where id=$1",[ownerSession]);
  await db.exec('set role authenticated');await login(owner,ownerSession);assert.equal(await report(),null);assert.equal(await add(),false);
 }finally{await db.close();}
});
