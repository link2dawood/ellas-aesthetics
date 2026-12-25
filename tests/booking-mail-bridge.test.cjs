const test=require('node:test');
const assert=require('node:assert/strict');
const {createHmac}=require('node:crypto');
const {httpsConfig,httpsClient}=require('../scripts/booking-mail-https-client.cjs');
const secret='ab'.repeat(32);
const url='https://placeholder.supabase.co/functions/v1/booking-mail-bridge';
const id='6a1ea2a5-429a-41c1-89e7-a5da9edb1001';
const bridge=new URL('../supabase/functions/booking-mail-bridge/core.mjs','file://'+__filename);
test('bridge validates signatures, expiry and body, and refuses replays before dispatch again',async()=>{
 const {handle}=await import(bridge);
 const used=new Set();
 let dispatched=0;
 async function dispatch(nonce,op){
   if(used.has(nonce))return null;
   assert.deepEqual(op,{op:'claim'});
   used.add(nonce);dispatched++;
   return [];
 }
 const now=Date.now(), time=String(Math.floor(now/1000));
 const body='{"op":"claim"}', nonce='01'.repeat(16);
 function req(encoded=body,ts=time,tamper=false){
  const sig=createHmac('sha256',secret).update('ellas-booking-mail-v1\n'+ts+'\n'+nonce+'\n'+body).digest('hex');
  return new Request(url,{method:'POST',headers:{'content-type':'application/json','x-booking-time':ts,'x-booking-nonce':nonce,'x-booking-signature':tamper?'00'.repeat(32):sig},body:encoded});
 }
 assert.equal((await handle(req(body,time,true),secret,dispatch,now)).status,401);
 assert.equal((await handle(req(body,String(Number(time)-61)),secret,dispatch,now)).status,401);
 assert.equal((await handle(req('{"op":"finish"}'),secret,dispatch,now)).status,401);
 assert.equal((await handle(req('x'.repeat(513)),secret,dispatch,now)).status,413);
 assert.equal(dispatched,0);
 assert.equal((await handle(req(),secret,dispatch,now)).status,200);
 assert.equal((await handle(req(),secret,dispatch,now)).status,409);
 assert.equal(dispatched,1);
});
test('adapter invokes only fixed validated operations at the exact HTTPS endpoint and rejects redirects',async()=>{
 const {handle,command}=await import(bridge);
 assert.equal(command({op:'claim',tables:'x'}),null);
 assert.equal(command({op:'end',id,key:secret,success:'true'}),null);
 assert.equal(command({op:'finish',id:'not a UUID',success:true}),null);
 for(const bad of [url+'?unexpected=1',url.replace('https:','http:'),url.replace('supabase.co','example.test'),url+'/'])assert.throws(()=>httpsConfig(bad,secret));
 const client=httpsClient(httpsConfig(url,secret),async (actual,opts)=>{
  assert.equal(actual,url);assert.equal(opts.redirect,'error');
  return await handle(new Request(actual,opts),secret,async (_,op)=>{
    assert.deepEqual(op,{op:'begin',id,key:secret});
    return [{allowed:true}];
  });
 });
 await assert.rejects(client.query('select arbitrary_sql()'));
 assert.deepEqual(await client.query('select ell_aesthetics_private.begin_booking_delivery($1,$2) as allowed',[id,secret]),{rows:[{allowed:true}]});
});
test('database replay gate is role-limited and prunes nonces',async()=>{
 const fs=require('node:fs');
 const {PGlite}=await import('@electric-sql/pglite');
 const db=new PGlite({extensions:{btree_gist:(await import("@electric-sql/pglite/contrib/btree_gist")).btree_gist}});
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls');await db.exec(require('./fixtures/supabase-auth.cjs').authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())
    await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  const dead='01'.repeat(16), fresh='02'.repeat(16);
  await db.query("insert into ell_aesthetics_private.booking_bridge_nonce values ($1,now()-interval '6 minutes')",[dead]);
  await db.exec('set role ellas_booking_mail');
  const use=async nonce=>(await db.query('select ell_aesthetics_private.consume_booking_bridge_nonce($1) as ok',[nonce])).rows[0].ok;
  assert.equal(await use(fresh),true);
  assert.equal(await use(fresh),false);
  assert.equal(await use(dead),true);
  await assert.rejects(db.query('select * from ell_aesthetics_private.booking_bridge_nonce'),/permission denied/);
  await assert.rejects(db.query('select ell_aesthetics_private.purge_booking_bridge_nonces()'),/permission denied/);
  await db.exec('reset role;set role service_role');
  await assert.rejects(use('05'.repeat(16)),/permission denied/);
  await db.exec('reset role');
  await db.query("update ell_aesthetics_private.booking_bridge_nonce set created_at=now()-interval '6 minutes'");
  await db.query('select ell_aesthetics_private.purge_booking_bridge_nonces()');
  assert.equal((await db.query('select * from ell_aesthetics_private.booking_bridge_nonce')).rows.length,0);
 } finally {await db.close();}
});
