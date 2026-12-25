const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('Structured clinical workflow is disabled by default and enforces branch, clinician, consent and lifecycle',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),{btree_gist}=await import('@electric-sql/pglite/contrib/btree_gist');
 const db=new PGlite({extensions:{btree_gist}});
 const [clin,op,doc,patient,other,session,opsession,repeat,booking,manual,manualRepeat]=Array.from({length:11},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 const Q=(s,args)=>db.query(s,args);
 const call=async(s,args)=>(await Q(s,args)).rows[0].r;
 const read=(branch='Multan',id=patient)=>call('select public.clinical_lifecycle_read($1,$2) r',[branch,id]);
 const action=(a,{record=null,expected=null,next=null,service=null,notes=null,bk=null,due=null,rc=null,version=null,attest=null,manualId=null,branch='Multan',id=patient}={})=>call('select public.clinical_lifecycle_action($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) r',[branch,id,a,record,expected,next,service,notes,bk,due,rc,version,attest,manualId]);
 const consent=(kind,granted=true)=>call('select public.clinical_action($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) r',['Multan',patient,'consent',kind,'fixture-v1',granted,null,null,null,null]);
 const claims=async(id,sid,aal='aal2')=>{await Q("select set_config('request.jwt.claim.sub',$1,false)",[id]);await Q("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({aal,session_id:sid,user_metadata:{role:'clinician'}})]);};
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  for(const role of ['anon','service_role','ellas_booking_mail','authenticated']){
   await db.exec('set role '+role);await assert.rejects(read(),/permission denied/);await db.exec('reset role');
  }
  // Simulate reviewed future API grant in this disposable database only.
  await db.exec("grant execute on function public.clinical_lifecycle_read(text,uuid),ell_aesthetics_private.clinical_lifecycle_read(text,uuid),public.clinical_lifecycle_action(text,uuid,text,uuid,text,text,text,text,uuid,date,uuid,text,boolean,uuid),ell_aesthetics_private.clinical_lifecycle_action(text,uuid,text,uuid,text,text,text,text,uuid,date,uuid,text,boolean,uuid) to authenticated");
  await Q("insert into ell_aesthetics_private.crm_admins(staff_id) values($1),($2)",[clin,op]);
  await Q("insert into ell_aesthetics_private.crm_staff_branches values($1,'Multan','operator'),($2,'Multan','operator')",[clin,op]);
  await Q("insert into auth.sessions(id,user_id) values($1,$2),($3,$4)",[session,clin,opsession,op]);
  await Q("insert into ell_aesthetics_private.crm_clients(id,branch,name,email,consent_version) values($1,'Multan','Synthetic A','a@example.test','fixture'),($2,'Karachi','Synthetic B','b@example.test','fixture')",[patient,other]);
  await Q("insert into ell_aesthetics_private.crm_doctors(id,name,designation,verified_at) values($1,'Synthetic Doctor','Synthetic designation',now())",[doc]);
  await Q("insert into ell_aesthetics_private.crm_doctor_branches values($1,'Multan')",[doc]);
  await Q("insert into ell_aesthetics_private.crm_clinicians values($1,$2,'Multan',true)",[clin,doc]);
  await Q("insert into ell_aesthetics_private.crm_clinical_assignments values($1,'Multan',$2,true),($1,'Multan',$3,true)",[clin,patient,other]);
  const manualFixture=async(id,days)=>{
   await Q("insert into ell_aesthetics_private.crm_manual_requests(id,client_id,branch,status,consent_version) values($1,$2,'Multan','confirmed','manual-appointment-v1')",[id,patient]);
   await Q("with s as (insert into ell_aesthetics_private.crm_slots(branch,starts_at,ends_at,manual_request_id) values('Multan',now()+$3::int*interval '1 day',now()+$3::int*interval '1 day'+interval '30 minute',$1) returning *) insert into ell_aesthetics_private.crm_doctor_appointments(manual_request_id,slot_id,doctor_id,branch,starts_at,ends_at,state) select $1,id,$2,'Multan',starts_at,ends_at,'scheduled' from s",[id,doc,days]);
  };
  await manualFixture(manual,1);
  await db.exec('set role authenticated');
  await claims(op,opsession);assert.equal(await read(),null);
  await claims(clin,session,'aal1');assert.equal(await action('consultation',{notes:'Synthetic notes'}),null);
  await claims(clin,session);assert.equal(await read(),null);
  assert.equal(await action('consultation',{notes:'Synthetic notes',branch:'Karachi',id:other}),null);
  assert.equal(await action('consultation',{notes:'Synthetic notes',id:other}),null);
  assert.equal(await consent('clinical_record'),true);
  assert.equal(await action('consultation',{notes:'Wrong manual',manualId:other}),null);
  const consult=await action('consultation',{notes:'Synthetic consultation',manualId:manual});assert.ok(consult);
  assert.equal(await action('plan_create',{record:consult,service:'laser',notes:'Synthetic plan'}),null);
  assert.equal(await consent('treatment'),true);
  const plan=await action('plan_create',{record:consult,service:'laser',notes:'Synthetic plan'});assert.ok(plan);
  assert.equal(await action('session_plan',{record:plan}),null);
  assert.equal(await action('plan_transition',{record:plan,expected:'draft',next:'active'}),plan);
  assert.equal(await action('plan_transition',{record:plan,expected:'draft',next:'cancelled'}),null);
  assert.equal(await action('plan_transition',{record:plan,expected:'active',next:'completed'}),null);
  const scheduled=await action('session_plan',{record:plan,manualId:manual});assert.ok(scheduled);
  assert.equal(await action('session_transition',{record:scheduled,expected:'planned',next:'completed',notes:'Skip start'}),null);
  assert.equal(await action('session_transition',{record:scheduled,expected:'planned',next:'started'}),scheduled);
  assert.equal(await consent('treatment',false),true);
  assert.equal(await action('session_transition',{record:scheduled,expected:'started',next:'completed',notes:'Blocked'}),null);
  assert.equal(await consent('treatment'),true);
  const due=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
  assert.equal(await action('session_transition',{record:scheduled,expected:'started',next:'completed',notes:'Synthetic treatment',due}),scheduled);
  // Legacy note-only RPC must not bypass structured session states.
  assert.equal(await call('select public.clinical_action($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) r',['Multan',patient,'session',null,null,null,'No bypass',null,plan,null]),false);
  assert.equal(await action('plan_transition',{record:plan,expected:'active',next:'completed'}),plan);
  assert.equal(await action('followup',{record:scheduled,next:'repeat_booked',rc:other,bk:booking,version:'fixture-v1',attest:true}),null);
  assert.equal(await action('followup',{record:scheduled,next:'repeat_booked',rc:repeat,bk:booking,version:'fixture-v1',attest:false}),null);
  await db.exec('reset role');await manualFixture(manualRepeat,2);await db.exec('set role authenticated');
  assert.equal(await action('followup',{record:scheduled,next:'repeat_booked',rc:patient,manualId:manualRepeat,version:'fixture-v1',attest:false}),null);
  const result=await action('followup',{record:scheduled,next:'repeat_booked',rc:patient,manualId:manualRepeat,version:'fixture-v1',attest:true});assert.ok(result);
  assert.equal(await action('followup',{record:scheduled,next:'needs_review'}),null);
  const state=await read();assert.equal(state.plans[0].state,'completed');assert.equal(state.sessions[0].state,'completed');assert.equal(state.sessions[0].followup_due,due);assert.equal(state.followups[0].outcome,'repeat_booked');assert.equal(state.followups[0].repeat_client_id,undefined);
  assert.equal(await consent('clinical_record',false),true);assert.equal(await read(),null);
  await assert.rejects(Q('select * from ell_aesthetics_private.crm_consultations'),/permission denied/);
  await db.exec('reset role');
  assert.equal((await Q("select originating_branch from ell_aesthetics_private.crm_treatment_plans where id=$1",[plan])).rows[0].originating_branch,'Multan');
  assert.equal((await Q("select originating_branch from ell_aesthetics_private.crm_treatment_sessions where plan_id=$1",[plan])).rows[0].originating_branch,'Multan');
  await assert.rejects(Q("update ell_aesthetics_private.crm_treatment_plans set originating_branch='Karachi' where id=$1",[plan]),/immutable/);
  assert.ok((await Q("select count(*)::int n from ell_aesthetics_private.crm_clinical_audit where originating_branch='Multan'")).rows[0].n>=8);
 }finally{await db.close();}
});
