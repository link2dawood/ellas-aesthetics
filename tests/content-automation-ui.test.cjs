const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const shell=require('../src/lib/staff-shell.cjs');
function load(file,deps={}){const mod={exports:{}};const src=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;new Function('module','exports','require',src)(mod,mod.exports,n=>{assert.ok(Object.hasOwn(deps,n),n);return deps[n]});return mod.exports;}
const origin='https://www.ellasaesthetics.pk',env={STAFF_CRM_ENABLED:'1',STAFF_CMS_ENABLED:'1',STAFF_AUTOMATION_ENABLED:'1',STAFF_SUPABASE_URL:'https://example.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_example',STAFF_SITE_ORIGIN:origin};
const id='00000000-0000-4000-8000-000000000099';
function req(path,method='GET',body,site=origin,token='a.b.c'){const nextUrl=new URL(origin+path);return Object.assign(new Request(nextUrl,{method,headers:{origin:site,'content-type':'application/x-www-form-urlencoded'},...(body?{body}:{})}),{nextUrl,cookies:{get:()=>token?{value:token}:undefined}})}
test('private CMS and automation dashboard validate access, origin, consent, and display planning only',async()=>{
 const shared=load('src/lib/clinic-cms.ts'),server=load('src/lib/clinic-cms-server.ts');
 const deps={'../../../lib/staff-shell.cjs':shell,'next/server':{},'@/lib/clinic-cms':shared,'@/lib/clinic-cms-server':server};
 const cms=load('src/app/staff/content/route.ts',deps),auto=load('src/app/staff/automation/route.ts',deps);
 const before=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),old=global.fetch;let calls=[];
 try{
  Object.assign(process.env,env,{STAFF_CMS_ENABLED:'0',STAFF_AUTOMATION_ENABLED:'0'});
  global.fetch=async(url,o)=>{calls.push([url,JSON.parse(o.body)]);assert.equal(o.cache,"no-store");assert.equal(o.redirect,"error");assert.equal(o.headers.Authorization,"Bearer a.b.c");
   if(url.endsWith("cms_list"))return Response.json([{branch:"Multan",section:"notice",role:"publisher",version:1,stateVersion:1,publishedTemplate:null,publishedVersion:null,revisions:[{version:1,template:"contact-hours",created_at:"<script>"}],events:[]}]);
   if(url.endsWith("crm_automation_list")){if(JSON.parse(o.body).p_branch==="Karachi")return Response.json(null);return Response.json({settings:[],preferences:[],queue:[{id,client_id:id,channel:"email",purpose:"followup",state:"queued",scheduled_for:"<script>"}],events:[]});}
   return Response.json(true);
  };
  assert.equal((await cms.GET(req("/staff/content"))).status,404);assert.equal((await auto.GET(req("/staff/automation"))).status,404);assert.equal(calls.length,0);
  Object.assign(process.env,env);
  assert.equal((await auto.GET(req("/staff/automation","GET",undefined,origin,""))).status,401);
  assert.equal((await auto.POST(req("/staff/automation","POST","action=enable&branch=Multan","https://wrong.example"))).status,403);
  assert.equal((await auto.POST(req("/staff/automation","POST","action=enable&branch=Multan&channel=email&purpose=retention"))).status,400);
  assert.equal((await auto.POST(req("/staff/automation","POST","action=plan&branch=Multan&client="+id+"&channel=email&purpose=retention&schedule=bad"))).status,400);
  assert.equal(calls.length,0);
  assert.equal((await auto.GET(req("/staff/automation?branch=Karachi"))).status,403);
  const view=await auto.GET(req("/staff/automation?branch=Multan&client="+id));assert.equal(view.status,200);assert.match(view.headers.get("cache-control"),/no-store/);assert.match(view.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  const html=await view.text();assert.match(html,/Sending disabled/);assert.match(html,/Queue for review only/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);
  const res=await auto.POST(req("/staff/automation","POST","action=opt-out&branch=Multan&client="+id+"&channel=email&purpose=retention&expected=0"));assert.equal(res.status,303);assert.deepEqual(calls.at(-1)[1],{p_branch:"Multan",p_client:id,p_channel:"email",p_purpose:"retention",p_expected:0,p_optin:false,p_attestation:false});
  const c=await cms.GET(req("/staff/content"));assert.equal(c.status,200);assert.match(await c.text(),/Publish current revision/);
  assert.equal((await cms.POST(req("/staff/content","POST","section=notice&branch=Multan&version=1&action=draft&template=%3Cscript%3E"))).status,400);
 }finally{global.fetch=old;for(const[k,v]of Object.entries(before)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
