const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('Clinical route fails closed, shows assigned branches and read-only records without lifecycle or media exposure',async()=>{
 const {NextRequest}=require('next/server'),ts=require('typescript'),Module=require('node:module');
 const file=require('node:path').resolve('src/app/staff/clinical/route.ts');
 const mod=new Module(file,module);mod.filename=file;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 const origin='https://staff.example.test',url=origin+'/staff/clinical',id='00000000-0000-4000-8000-000000000001';
 const env={STAFF_CRM_ENABLED:'1',STAFF_CLINICAL_ENABLED:'0',STAFF_SITE_ORIGIN:origin,STAFF_SUPABASE_URL:'https://testproject.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test_fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),real=global.fetch,calls=[];
 let permitted=false;
 const snapshot={patient:'<img src=x onerror=alert(1)>',branch:'Multan',consents:[{kind:'clinical_record',version:'test-v1',granted:true,created_at:'2026-12-25T00:00:00Z'}],doctors:[],services:[],profile:{history:'<script>private</script>',created_at:'2026-12-25T00:00:00Z'},plans:[],photos:[{object_key:'private-media-key',url:'https://secret.example.test'}]};
 try{
  Object.assign(process.env,env);
  const get=(signed=true)=>mod.exports.GET(new NextRequest(url,{headers:signed?{cookie:'__Host-ellas_staff=synthetic'}:{}}));
  const post=(source,form)=>mod.exports.POST(new NextRequest(url,{method:'POST',headers:{origin:source,cookie:'__Host-ellas_staff=synthetic','content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(form)}));
  global.fetch=async(u,o)=>{
   calls.push([u,o]);
   if(!permitted)return Response.json(null);
   if(u.endsWith('clinical_directory'))return Response.json({branches:['Multan'],patients:[{client_id:id,name:'<script>synthetic</script>',branch:'Multan'},{client_id:id,name:'UNSCOPED',branch:'Karachi'}]});
   if(u.endsWith('clinical_snapshot'))return Response.json(snapshot);
   throw new Error('Unexpected RPC');
  };
  assert.equal((await get()).status,404);process.env.STAFF_CLINICAL_ENABLED='1';
  assert.equal((await get(false)).status,403);assert.equal(calls.length,0);
  assert.equal((await get()).status,403);permitted=true;
  const d=await get(),html=await d.text();
  assert.equal(d.status,200);assert.match(d.headers.get('cache-control'),/no-store/);assert.match(d.headers.get('content-security-policy'),/default-src 'none'/);
  assert.match(html,/&lt;script&gt;synthetic/);assert.doesNotMatch(html,/UNSCOPED/);
  assert.match(html,/Structured clinical workflow has not been activated/);
  assert.equal((await post('https://foreign.example',{action:'view',client:id,branch:'Multan'})).status,403);
  assert.equal((await post(origin,{action:'consultation',client:id,branch:'Multan'})).status,400);
  const r=await post(origin,{action:'view',client:id,branch:'Multan'}),detail=await r.text();
  assert.equal(r.status,200);assert.match(detail,/&lt;script&gt;private/);assert.doesNotMatch(detail,/private-media-key|secret.example.test|<script>/);
  assert.match(detail,/Uploads and viewing disabled/);
  assert.equal((await post(origin,{action:'view',client:id,branch:'Karachi'})).status,403);
  assert.ok(calls.every(([u])=>/clinical_(directory|snapshot)$/.test(u)));
  assert.ok(calls.every(([,opts])=>opts.cache==='no-store'&&opts.headers.Authorization==='Bearer synthetic'));
 }finally{global.fetch=real;for(const [k,v] of Object.entries(old))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
