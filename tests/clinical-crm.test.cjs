const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('Clinical security: active assigned clinician only, independent consent, audit and branch isolation',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');const db=new PGlite({extensions:{btree_gist:(await import("@electric-sql/pglite/contrib/btree_gist")).btree_gist}});
 const [clin,op,doc,patient,other,session,opsession,unassigned]=Array.from({length:8},(_,i)=>'00000000-0000-4000-8000-00000000000'+(i+1));
 const Q=(s,args)=>db.query(s,args);
 const call=async(s,args)=>(await Q(s,args)).rows[0].r;
 const snapshot=(branch='Multan',id=patient)=>call('select public.clinical_snapshot($1,$2) r',[branch,id]);
 const directory=()=>call('select public.clinical_directory() r');
 const action=(a,{kind=null,version=null,granted=null,notes=null,service=null,plan=null,follow=null,branch='Multan',id=patient}={})=>call('select public.clinical_action($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) r',[branch,id,a,kind,version,granted,notes,service,plan,follow]);
 const consent=(kind,granted=true)=>action('consent',{kind,version:'synthetic-v1',granted});
 const claims=async(id,sid,aal='aal2')=>{await Q("select set_config('request.jwt.claim.sub',$1,false)",[id]);await Q("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({aal,session_id:sid,user_metadata:{role:'clinician',branch:'Multan'}})]);};
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()) await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  await Q("insert into ell_aesthetics_private.crm_admins(staff_id) values ($1),($2)",[clin,op]);
  await Q("insert into ell_aesthetics_private.crm_staff_branches values ($1,'Multan','operator'),($2,'Multan','operator')",[clin,op]);
  await Q("insert into auth.sessions(id,user_id) values($1,$2),($3,$4)",[session,clin,opsession,op]);
  await Q("insert into ell_aesthetics_private.crm_clients(id,branch,name,email,consent_version) values($1,'Multan','Synthetic A','a@example.test','fixture'),($2,'Karachi','Synthetic B','b@example.test','fixture'),($3,'Multan','Synthetic C','c@example.test','fixture')",[patient,other,unassigned]);
  await Q("insert into ell_aesthetics_private.crm_doctors(id,name,designation,verified_at) values($1,'Synthetic doctor','Synthetic designation',now())",[doc]);
  await Q("insert into ell_aesthetics_private.crm_doctor_branches values ($1,'Multan')",[doc]);
  await Q("insert into ell_aesthetics_private.crm_clinicians values($1,$2,'Multan',true)",[clin,doc]);
  await Q("insert into ell_aesthetics_private.crm_clinical_assignments values($1,'Multan',$2,true),($1,'Multan',$3,true)",[clin,patient,other]); // malformed cross-branch grant must still be denied
  for(const role of ['anon','service_role','ellas_booking_mail']){
   await db.exec('set role '+role);
   await assert.rejects(directory(),/permission denied/);
   await db.exec('reset role');
  }
  await db.exec('set role authenticated');
  await claims(op,opsession);assert.equal(await directory(),null);assert.equal(await snapshot(),null);
  assert.equal(await consent('clinical_record'),false);
  await claims(clin,session,'aal1');assert.equal(await directory(),null);
  await claims(clin,opsession);assert.equal(await directory(),null);
  await claims(clin,session);
  assert.deepEqual((await directory()).patients.map(x=>x.client_id),[patient]);
  assert.equal(await snapshot('Karachi',other),null);
  assert.equal(await snapshot('Multan',other),null);
  assert.equal(await snapshot('Multan',unassigned),null);
  assert.equal(await action('profile',{notes:'Synthetic private history'}),false);
  assert.equal(await consent('marketing'),true);
  assert.equal(await action('profile',{notes:'Synthetic private history'}),false);
  assert.equal(await consent('clinical_record'),true);
  assert.equal(await action('profile',{notes:'Synthetic private history'}),true);
  assert.equal((await snapshot()).profile.history,'Synthetic private history');
  assert.equal(await action('plan',{notes:'Synthetic plan',service:'laser'}),false);
  assert.equal(await consent('treatment'),true);
  assert.equal(await action('plan',{notes:'Synthetic plan',service:'laser'}),true);
  const plan=(await snapshot()).plans[0].id;
  assert.equal(await action('session',{notes:'Synthetic session',plan:other}),false);
  const due=new Date(Date.now()+86400000*3).toISOString().slice(0,10);
  assert.equal(await action('session',{notes:'Synthetic session',plan,follow:due}),true);
  assert.equal((await snapshot()).plans[0].sessions[0].followup_due,due);
  assert.equal(await consent('clinical_photo'),true);
  await db.exec('reset role');
  await Q("insert into ell_aesthetics_private.crm_clinical_photos(session_id,consent_id,phase) values((select id from ell_aesthetics_private.crm_treatment_sessions limit 1),(select id from ell_aesthetics_private.crm_clinical_consents where kind='clinical_photo' limit 1),'before')");
  await db.exec('set role authenticated');
  assert.equal((await snapshot()).photos.length,1);assert.equal((await snapshot()).photos[0].object_key,undefined);
  assert.equal(await consent('clinical_photo',false),true);assert.equal((await snapshot()).photos.length,0);
  assert.equal(await consent('treatment',false),true);
  assert.equal(await action('session',{notes:'Synthetic session',plan}),false);
  assert.equal(await consent('clinical_record',false),true);
  assert.deepEqual((await snapshot()).plans,[]);assert.equal((await snapshot()).profile,null);
  for(let i=0;i<12;i++)assert.equal(await consent('clinical_record',i%2===0),true);
  assert.equal((await snapshot()).consents.find(c=>c.kind==='clinical_record').granted,false);
  assert.equal((await snapshot()).profile,null);
  await assert.rejects(Q("select * from ell_aesthetics_private.crm_medical_profiles"),/permission denied/);
  await assert.rejects(Q("select ell_aesthetics_private.clinical_current_consent($1,'clinical_record')",[patient]),/permission denied/);
  await db.exec('reset role');await Q("update auth.sessions set not_after=now()-interval '1 second' where id=$1",[session]);
  await db.exec('set role authenticated'); assert.equal(await directory(),null);assert.equal(await snapshot(),null);
  await db.exec('reset role');await Q("update auth.sessions set not_after=null where id=$1",[session]);
  await Q("update ell_aesthetics_private.crm_doctors set active=false where id=$1",[doc]);await db.exec('set role authenticated');
  assert.equal(await directory(),null);await db.exec('reset role');
  assert.ok((await Q("select count(*)::int n from ell_aesthetics_private.crm_clinical_audit where client_id=$1",[patient])).rows[0].n>0);
  assert.equal((await Q("select count(*)::int n from ell_aesthetics_private.crm_clinical_audit where client_id<>$1",[patient])).rows[0].n,0);
 }finally{await db.close();}
});
test('HTTP clinical module defaults off, isolates origin and escapes supplied data',async()=>{
 const {NextRequest}=require('next/server'),ts=require('typescript'),Module=require('node:module');
 const file=require('node:path').resolve('src/app/staff/clinical/route.ts');
 const mod=new Module(file,module);mod.filename=file;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 const origin='https://staff.example.test',url=origin+'/staff/clinical',id='00000000-0000-4000-8000-000000000001';
 const env={STAFF_CRM_ENABLED:'1',STAFF_CLINICAL_ENABLED:'0',STAFF_SITE_ORIGIN:origin,STAFF_SUPABASE_URL:'https://testproject.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test_fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),real=global.fetch,calls=[];
 try{
  Object.assign(process.env,env);
  const get=()=>mod.exports.GET(new NextRequest(url,{headers:{cookie:'__Host-ellas_staff=synthetic'}}));
  assert.equal((await get()).status,404);process.env.STAFF_CLINICAL_ENABLED='1';
  global.fetch=async(u,o)=>{calls.push([u,o]);return Response.json({branches:['Multan'],patients:[{client_id:id,name:'<script>unsafe</script>',branch:'Multan'}]});};
  const page=await get();assert.equal(page.status,200);assert.match(page.headers.get('cache-control'),/no-store/);assert.match(page.headers.get('content-security-policy'),/default-src 'none'/);
  const body=await page.text();assert.match(body,/&lt;script&gt;/);assert.doesNotMatch(body,/<script>/);
  const post=(source,form)=>mod.exports.POST(new NextRequest(url,{method:'POST',headers:{origin:source,cookie:'__Host-ellas_staff=synthetic','content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(form)}));
  assert.equal((await post('https://foreign.example',{action:'view'})).status,403);
  assert.equal((await post(origin,{action:'consent',branch:'Multan',client:id,kind:'clinical_record',version:'v1',decision:'grant'})).status,400);
  assert.equal(calls.length,1);
 }finally{global.fetch=real;for(const [k,v] of Object.entries(old))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
