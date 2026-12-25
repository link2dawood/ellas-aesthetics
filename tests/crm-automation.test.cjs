const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('automation planning is branch-scoped, consent-specific, opt-out sensitive, deduplicated, and defaults off',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),{btree_gist}=await import('@electric-sql/pglite/contrib/btree_gist'),db=new PGlite({extensions:{btree_gist}});
 const ids=Array.from({length:10},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 const [supervisor,operator,viewer,ordinary,superSess,opSess,viewSess,ordinarySess,multan,karachi]=ids;
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  for(const table of ['crm_automation_roles','crm_automation_settings','crm_channel_preferences','crm_automation_queue','crm_automation_events']){
   assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.'+table)).rows[0].n,0);
   assert.equal((await db.query("select relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='ell_aesthetics_private' and c.relname=$1",[table])).rows[0].relrowsecurity,true);
  }
  await db.query('insert into ell_aesthetics_private.crm_admins(staff_id) values($1),($2),($3),($4)',[supervisor,operator,viewer,ordinary]);
  await db.query("insert into ell_aesthetics_private.crm_staff_branches values($1,'Multan','operator'),($2,'Multan','operator'),($3,'Multan','viewer'),($4,'Multan','operator')",[supervisor,operator,viewer,ordinary]);
  await db.query("insert into ell_aesthetics_private.crm_automation_roles values($1,'Multan','supervisor'),($2,'Multan','operator'),($3,'Multan','supervisor')",[supervisor,operator,viewer]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$2),($3,$4),($5,$6),($7,$8)',[superSess,supervisor,opSess,operator,viewSess,viewer,ordinarySess,ordinary]);
  await db.query("insert into ell_aesthetics_private.crm_clients(id,branch,name,email,phone,consent_version) values($1,'Multan','Synthetic Client','not-real@example.invalid','+923000000001','fixture'),($2,'Karachi','Synthetic Client','not-real2@example.invalid','+923000000002','fixture')",[multan,karachi]);
  const as=async(role)=>db.exec('reset role;set role '+role);
  const identity=async(id,sess,aal='aal2')=>db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id,JSON.stringify({aal,session_id:sess,user_metadata:{access_role:'supervisor'}})]);
  const call=async(sql,args)=>(await db.query(sql,args)).rows[0].r;
  const list=(branch='Multan',client=null)=>call('select public.crm_automation_list($1,$2) r',[branch,client]);
  const pref=(client=multan,channel='email',purpose='followup',expected=0,optin=true,attest=true,branch='Multan')=>call('select public.crm_automation_preference($1,$2,$3,$4,$5,$6,$7) r',[branch,client,channel,purpose,expected,optin,attest]);
  const setting=(template='followup-v1',channel='email',purpose='followup',enabled=true,attest=true,branch='Multan')=>call('select public.crm_automation_setting($1,$2,$3,$4,$5,$6) r',[branch,template,channel,purpose,enabled,attest]);
  const plan=(client=multan,template='followup-v1',channel='email',purpose='followup',branch='Multan')=>call('select public.crm_automation_plan($1,$2,$3,$4,$5,$6) r',[branch,client,template,channel,purpose,new Date(Date.now()+86400000).toISOString()]);
  for(const role of ['anon','service_role','ellas_booking_mail']){
   await as(role);
   await assert.rejects(list(),/permission denied/);
   await assert.rejects(db.query('select * from ell_aesthetics_private.crm_automation_queue'),/permission denied/);
  }
  await as('authenticated');
  await identity(viewer,viewSess);assert.equal(await list(),null);assert.equal(await setting(),false);assert.equal(await pref(),false);
  await identity(supervisor,superSess,'aal1');assert.equal(await list(),null);assert.equal(await setting(),false);
  await identity(supervisor,superSess);assert.equal(await list('Karachi'),null);assert.equal(await pref(karachi),false);assert.equal(await plan(karachi),false);
  assert.equal(await plan(),false);assert.equal(await setting('followup-v1','email','followup',true,false),false);
  assert.equal(await setting(),true);assert.equal(await plan(),false);
  await identity(operator,opSess);assert.equal(await setting('retention-v1','email','retention'),false);
  assert.equal(await pref(multan,'email','followup',0,true,false),false);
  assert.equal(await pref(),true);assert.equal(await plan(),true);assert.equal(await plan(),false);
  assert.equal(await plan(multan,'retention-v1','email','retention'),false);
  let rows=await list('Multan',multan);assert.equal(rows.queue.length,1);assert.equal(rows.queue[0].state,'queued');assert.equal(rows.preferences[0].opted_in,true);
  assert.doesNotMatch(JSON.stringify(rows),/example\.invalid|Synthetic Client|923000000001|treatment|clinical|password|api.?key/i);
  await assert.rejects(db.query('delete from ell_aesthetics_private.crm_automation_events'),/permission denied/);
  await identity(ordinary,ordinarySess);assert.equal(await list(),null);assert.equal(await pref(multan,'email','retention'),false);
  // Opt-out does not require an automation role and is accepted despite stale version.
  assert.equal(await pref(multan,'email','followup',0,false,false),true);
  await identity(operator,opSess);rows=await list('Multan',multan);assert.equal(rows.queue[0].state,'suppressed');assert.equal(rows.preferences[0].opted_in,false);
  assert.equal(await plan(),false); assert.equal(await pref(),false);
  assert.equal(await pref(multan,'email','followup',2,true,true),true);assert.equal(await plan(),false);
  // Distinct channels and purpose require independent approved setting and consent.
  await identity(supervisor,superSess);assert.equal(await setting('retention-v1','email','retention'),true);assert.equal(await setting('followup-v1','whatsapp','followup'),true);
  await identity(operator,opSess);assert.equal(await plan(multan,'retention-v1','email','retention'),false);
  assert.equal(await pref(multan,'email','retention'),true);assert.equal(await plan(multan,'retention-v1','email','retention'),true);
  assert.equal(await pref(multan,'whatsapp','followup'),true);assert.equal(await plan(multan,'followup-v1','whatsapp','followup'),true);
  await db.exec('reset role');await db.query("update ell_aesthetics_private.crm_clients set email='replacement@example.invalid' where id=$1",[multan]);
  await as('authenticated');await identity(operator,opSess);rows=await list('Multan',multan);
  assert.ok(rows.preferences.filter(x=>x.channel==='email').every(x=>!x.opted_in&&x.evidence_version==='contact-changed-v1'));
  assert.equal(rows.queue.find(x=>x.purpose==='retention').state,'suppressed');
  assert.equal(rows.preferences.find(x=>x.channel==='whatsapp').opted_in,true);assert.equal(rows.queue.find(x=>x.channel==='whatsapp').state,'queued');
  await identity(supervisor,superSess);assert.equal(await setting('followup-v1','whatsapp','followup',false),true);
  rows=await list('Multan',multan);assert.equal(rows.queue.find(x=>x.channel==='whatsapp').state,'suppressed');
  assert.equal(await setting('followup-v1','whatsapp','followup'),true);assert.equal(await plan(multan,'followup-v1','whatsapp','followup'),false);
  assert.equal(await setting('retention-v1','whatsapp','retention'),true);
  await identity(operator,opSess);assert.equal(await pref(multan,'whatsapp','retention'),true);assert.equal(await plan(multan,'retention-v1','whatsapp','retention'),true);
  rows=await list('Multan',multan);const cancelID=rows.queue.find(x=>x.channel==='whatsapp'&&x.purpose==='retention').id;
  const cancel=(branch,id)=>call('select public.crm_automation_cancel($1,$2) r',[branch,id]);
  assert.equal(await cancel('Karachi',cancelID),false);assert.equal(await cancel('Multan',cancelID),true);assert.equal(await cancel('Multan',cancelID),false);
  assert.equal((await list('Multan',multan)).queue.find(x=>x.id===cancelID).state,'cancelled');
  await assert.rejects(db.query("select ell_aesthetics_private.crm_automation_suppress('Multan','email','followup',null,null)"),/permission denied/);
  await db.exec('reset role');await db.query('update auth.sessions set not_after=now()-interval \'1 second\' where id=$1',[superSess]);
  await as('authenticated');await identity(supervisor,superSess);assert.equal(await list(),null);assert.equal(await setting(),false);
  await db.exec('reset role');await db.query('update ell_aesthetics_private.crm_admins set active=false where staff_id=$1',[operator]);
  await as('authenticated');await identity(operator,opSess);assert.equal(await list(),null);
  await db.exec('reset role');assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_reminder_queue')).rows[0].n,0);
 }finally{await db.close();}
});
