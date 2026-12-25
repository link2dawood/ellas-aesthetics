const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('inventory route gates branch roles, cost forms, exact retry id and flags',async()=>{
 const ts=require('typescript'),Module=require('node:module'),{NextRequest}=require('next/server');
 const file=path.resolve('src/app/staff/inventory/route.ts'),mod=new Module(file,module);
 mod.filename=file;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 const {GET,POST}=mod.exports,oldFetch=global.fetch,env={...process.env};
 try{
  const origin='https://clinic.example.test',id='00000000-0000-4000-8000-000000000001',product='00000000-0000-4000-8000-000000000002';
  Object.assign(process.env,{STAFF_CRM_ENABLED:'1',STAFF_INVENTORY_ENABLED:'1',STAFF_SITE_ORIGIN:origin,STAFF_SUPABASE_URL:'https://test.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'});
  const req=(method='GET',body='',query='',o=origin,token='opaque')=>new NextRequest(origin+'/staff/inventory'+query,{method,headers:{origin:o,cookie:token?'__Host-ellas_staff='+token:'','content-type':'application/x-www-form-urlencoded'},body:method==='POST'?body:undefined});
  let role='operator',cost=false,admin=false,writeResult=true;const calls=[];
  global.fetch=async(url,options)=>{
   const op=url.split('/').pop(),p=JSON.parse(options.body);calls.push({op,p,options});
   if(op==='crm_inventory_catalog')return new Response(JSON.stringify(p.p_branch==='Multan'&&role?{role,cost_access:cost,catalog_admin:admin,products:[{id:product,sku:'A1',name:'<script>fake</script>',unit:'ml'}],suppliers:[],has_more_products:false,has_more_suppliers:false}:null));
   if(op==='crm_inventory_report')return new Response(JSON.stringify({role,cost_access:cost,stock:[],has_more_stock:false,recent_movements:[],movement_count:0,recorded_costs:null}));
   return new Response(JSON.stringify(writeResult));
  };
  assert.equal((await GET(req('GET','','',origin,''))).status,401);
  assert.equal((await GET(req('GET','','?branch=Karachi'))).status,403);
  let res=await GET(req()),html=await res.text();assert.equal(res.status,200);assert.match(html,/No stock recorded/);assert.match(html,/No movements in this period/);assert.doesNotMatch(html,/<script>fake/);assert.doesNotMatch(html,/name="cost"/);assert.match(res.headers.get('cache-control'),/no-store/);
  const body=new URLSearchParams({action:'movement',branch:'Multan',id,product,movement:'usage:clinic-consumption',quantity:'1.250'}).toString();
  assert.equal((await POST(req('POST',body,'','https://attacker.test'))).status,403);
  assert.equal((await POST(req('POST',body.replace('1.250','1.2500')))).status,400);
  assert.equal((await POST(req('POST',body+'&cost=2.00'))).status,400);
  role='viewer';res=await GET(req());assert.doesNotMatch(await res.text(),/Record movement<\/h2>/);
  assert.equal((await POST(req('POST',body))).status,403);
  role='operator';cost=true;admin=true;html=await (await GET(req())).text();assert.match(html,/name="cost"/);assert.match(html,/Add product/);
  res=await POST(req('POST',body+'&cost=2.00'));assert.equal(res.status,303);assert.match(res.headers.get('location'),/saved=1/);assert.equal(calls.at(-1).op,'crm_inventory_record');assert.equal(calls.at(-1).p.p_id,id);assert.equal(calls.at(-1).p.p_quantity,'1.250');assert.equal(calls.at(-1).options.headers.Authorization,'Bearer opaque');
  writeResult=null;res=await POST(req('POST',body));assert.equal(res.status,503);html=await res.text();assert.match(html,new RegExp(id));assert.match(html,/Retry same operation/);
  role=null;assert.equal((await GET(req())).status,403);assert.equal((await POST(req('POST',body))).status,403);
  process.env.STAFF_INVENTORY_ENABLED='0';assert.equal((await GET(req())).status,404);assert.equal((await POST(req('POST',body))).status,404);
 }finally{global.fetch=oldFetch;for(const k of Object.keys(process.env))if(!(k in env))delete process.env[k];Object.assign(process.env,env);}
});
