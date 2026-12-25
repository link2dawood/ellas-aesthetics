const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('patient identities require explicit approved cross-branch linking and never widen clinical access; lead conversion is consented and idempotent',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),db=new PGlite({extensions:{btree_gist:(await import("@electric-sql/pglite/contrib/btree_gist")).btree_gist}});
 const ids=Array.from({length:15},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 const [op,viewer,coordinator,staffSession,viewSession,coordSession,m,k,b,m2,k2,m3,k3,b2]=ids;
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  await db.query('insert into ell_aesthetics_private.crm_admins(staff_id) values($1),($2),($3)',[op,viewer,coordinator]);
  await db.query("insert into ell_aesthetics_private.crm_staff_branches values($1,'Multan','operator'),($2,'Karachi','viewer'),($3,'Multan','operator'),($3,'Karachi','operator'),($3,'Bahawalpur','operator')",[op,viewer,coordinator]);
  await db.query("insert into ell_aesthetics_private.crm_identity_coordinators values($1,'Multan'),($1,'Karachi')",[coordinator]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$2),($3,$4),($5,$6)',[staffSession,op,viewSession,viewer,coordSession,coordinator]);
  for(const [id,branch] of [[m,'Multan'],[k,'Karachi'],[b,'Bahawalpur'],[m2,'Multan'],[k2,'Karachi'],[m3,'Multan'],[k3,'Karachi'],[b2,'Bahawalpur']])
   await db.query("insert into ell_aesthetics_private.crm_clients(id,branch,name,email,consent_version) values($1,$2,'Synthetic same name','synthetic@example.test','staff-confirmed-v1')",[id,branch]);
  const call=async(sql,args)=>(await db.query(sql,args)).rows[0].r;
  const identity=(id,session,aal='aal2')=>db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id,JSON.stringify({aal,session_id:session,user_metadata:{role:'identity_coordinator'}})]);
  const link=(a,b,c)=>call('select public.crm_link_patient_pair($1,$2,$3) r',[a,b,c]);
  const create=(branch,consent)=>call('select public.crm_lead_create($1,$2,$3,$4,$5) r',[branch,'Synthetic lead','synthetic@example.test',null,consent]);
  const list=branch=>call('select public.crm_lead_list($1) r',[branch]);
  const change=(branch,id,old,next,c)=>call('select public.crm_lead_change($1,$2,$3,$4,$5) r',[branch,id,old,next,c]);
  await db.exec('set role anon'); await assert.rejects(link(m,k,true),/permission denied/);
  await db.exec('reset role;set role authenticated');await identity(op,staffSession);
  assert.equal(await link(m,k,true),false);assert.equal(await create('Karachi',true),false);
  assert.equal(await create('Multan',false),false);assert.equal(await create('Multan',true),true);
  const [lead]=await list('Multan');assert.ok(lead.id);assert.equal(await list('Karachi'),null);
  assert.equal(await change('Multan',lead.id,'new','converted',true),false);
  assert.equal(await change('Multan',lead.id,'new','contacted',false),true);
  assert.equal(await change('Multan',lead.id,'contacted','consultation_planned',false),true);
  assert.equal(await change('Multan',lead.id,'consultation_planned','consultation_completed',false),true);
  assert.equal(await change('Multan',lead.id,'consultation_completed','converted',false),false);
  assert.equal(await change('Multan',lead.id,'consultation_completed','converted',true),true);
  assert.equal(await change('Multan',lead.id,'consultation_completed','converted',true),true);
  const after=await list('Multan');assert.equal(after.length,1);assert.ok(after[0].converted_client_id);
  await identity(viewer,viewSession);assert.equal(await list('Multan'),null);assert.equal(await create('Karachi',true),false);
  await identity(coordinator,coordSession,'aal1');assert.equal(await link(m,k,true),false);
  await identity(coordinator,coordSession);assert.equal(await link(m,k,false),false);assert.equal(await link(m,m2,true),false);
  assert.equal(await link(m,k,true),true);assert.equal(await link(k,m,true),true);
  assert.equal(await link(m,b,true),false);
  assert.equal(await link(m,k2,true),false);
  assert.equal(await link(m2,k2,true),true);
  assert.equal(await link(m,k2,true),false); // distinct identity groups never merge
  await assert.rejects(db.query('select * from ell_aesthetics_private.crm_patient_links'),/permission denied/);
  await db.exec('reset role');await db.query("insert into ell_aesthetics_private.crm_identity_coordinators values($1,'Bahawalpur')",[coordinator]);
  await db.exec('set role authenticated');assert.equal(await link(m,b,true),true);
  assert.equal(await link(m,b2,true),false);
  await identity(op,staffSession);
  assert.equal(await call("select public.crm_dashboard('Karachi',current_date,current_date) r"),null);
  assert.equal(await call("select public.clinical_directory() r"),null); // identity link grants no clinical rights
  await db.exec('reset role');
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_patients')).rows[0].n,2);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_patient_links')).rows[0].n,5);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_identity_events')).rows[0].n,3);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_lead_events')).rows[0].n,5);
  assert.equal((await db.query("select count(*)::int n from ell_aesthetics_private.crm_clients where consent_version='lead-converted-v1'")).rows[0].n,1);
 }finally{await db.close();}
});
test('phase-two module remains disabled without both flags and refuses cross-site input',async()=>{
 const {NextRequest}=require('next/server'),ts=require('typescript'),Module=require('node:module'),file=require('node:path').resolve('src/app/staff/leads/route.ts');
 const mod=new Module(file,module);mod.filename=file;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 const env={STAFF_CRM_ENABLED:'1',STAFF_PHASE2_ENABLED:'0',STAFF_SITE_ORIGIN:'https://staff.example.test',STAFF_SUPABASE_URL:'https://testproject.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
 const saved=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const realFetch=global.fetch;const calls=[];
 try{
  const url=env.STAFF_SITE_ORIGIN+'/staff/leads';
  assert.equal((await mod.exports.GET(new NextRequest(url))).status,404);
  process.env.STAFF_PHASE2_ENABLED='1';
  assert.equal((await mod.exports.GET(new NextRequest(url))).status,401);
  assert.equal((await mod.exports.POST(new NextRequest(url,{method:'POST',headers:{origin:'https://other.example','content-type':'application/x-www-form-urlencoded'},body:'action=create'}))).status,403);
  const reqHeaders={cookie:'__Host-ellas_staff=synthetic',origin:env.STAFF_SITE_ORIGIN,'content-type':'application/x-www-form-urlencoded'};
  global.fetch=async(url,options)=>{calls.push([url,JSON.parse(options.body)]);assert.equal(options.headers.Authorization,'Bearer synthetic');
   if(url.endsWith('crm_phase2_access'))return Response.json([{branch:'Multan',role:'operator',coordinator:false}]);
   if(url.endsWith('crm_lead_list'))return Response.json([{id:'00000000-0000-4000-8000-000000000001',name:'<synthetic>',stage:'new'}]);
   return Response.json(true);
  };
  const allowed=await mod.exports.GET(new NextRequest(url,{headers:reqHeaders}));
  assert.equal(allowed.status,200);const html=await allowed.text();assert.ok(html.includes('&lt;synthetic&gt;'));assert.ok(!html.includes('<synthetic>'));
  assert.equal((await mod.exports.GET(new NextRequest(url+'?branch=Karachi',{headers:reqHeaders}))).status,403);
  const post=body=>mod.exports.POST(new NextRequest(url,{method:'POST',headers:reqHeaders,body}));
  assert.equal((await post('action=create&branch=Multan&name=Test&email=test%40example.test')).status,400);
  assert.equal((await post('action=create&branch=Karachi&name=Test&email=test%40example.test&consent=yes')).status,403);
  assert.equal((await post('action=link&first=00000000-0000-4000-8000-000000000001&second=00000000-0000-4000-8000-000000000002&consent=yes')).status,400);
  assert.equal((await post('action=create&branch=Multan&name=Test&email=test%40example.test&consent=yes')).status,303);
  assert.equal(calls.filter(x=>x[0].endsWith('crm_lead_create')).length,1);
 }finally{global.fetch=realFetch;for(const [k,v] of Object.entries(saved))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
