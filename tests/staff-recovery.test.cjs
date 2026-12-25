const test=require('node:test'),assert=require('node:assert/strict'), fs=require('node:fs'),ts=require('typescript');
const src=ts.transpileModule(fs.readFileSync('src/app/staff/recovery/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};new Function('module','exports','require',src)(mod,mod.exports,n=>{assert.equal(n,'../../../lib/staff-shell.cjs');return require('../src/lib/staff-shell.cjs')});
const env={STAFF_RECOVERY_ENABLED:'1',STAFF_RECOVERY_EMAIL:'owner@example.test',STAFF_RECOVERY_UID:'00000000-0000-4000-8000-000000000001',STAFF_SITE_ORIGIN:'https://clinic.example.test',STAFF_SUPABASE_URL:'https://fixture.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
const pass='synthetic unique password';
const req=(origin=env.STAFF_SITE_ORIGIN,body=new URLSearchParams({code:'123456',password:pass,confirm:pass}))=>new Request(env.STAFF_SITE_ORIGIN+'/staff/recovery',{method:'POST',headers:{origin,'Content-Type':'application/x-www-form-urlencoded'},body});
test('password recovery is separately gated, same-origin, exact-user, OTP-only, and never grants access or sets session cookies',async()=>{
 const previous=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),oldFetch=global.fetch,calls=[];
 try{
  Object.assign(process.env,env,{STAFF_RECOVERY_ENABLED:'0'});
  assert.equal((await mod.exports.GET()).status,404);
  assert.equal((await mod.exports.POST(req())).status,404);
  Object.assign(process.env,env);
  const view=await mod.exports.GET();assert.equal(view.status,200);assert.match(view.headers.get('cache-control'),/no-store/);assert.match(view.headers.get('content-security-policy'),/default-src 'none'/);assert.equal(view.headers.get('set-cookie'),null);
  let wrong=false;
  global.fetch=async(url,options)=>{calls.push([url,options]);assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');assert.ok(url.startsWith(env.STAFF_SUPABASE_URL+'/auth/v1/'));
   if(url.endsWith('/verify')){const value=JSON.parse(options.body);assert.ok(value.type==='recovery'&& ((value.email===env.STAFF_RECOVERY_EMAIL&&value.token==='123456')||value.token_hash==='abcdef1234567890abcdef1234567890'));return Response.json({access_token:'fixture-token'});}
   if(url.endsWith('/user')&&options.method==='GET')return Response.json({id:wrong?'other':env.STAFF_RECOVERY_UID,email:env.STAFF_RECOVERY_EMAIL,email_confirmed_at:'2026-01-01'});
   if(url.endsWith('/user')&&options.method==='PUT'){assert.equal(options.headers.Authorization,'Bearer fixture-token');assert.deepEqual(JSON.parse(options.body),{password:pass});return Response.json({id:env.STAFF_RECOVERY_UID});}
   if(url.includes('/logout?scope='))return new Response(null,{status:204}); throw Error('unexpected external operation');
  };
  assert.equal((await mod.exports.POST(req('https://wrong.example'))).status,403);
  assert.equal((await mod.exports.POST(req(env.STAFF_SITE_ORIGIN,new URLSearchParams({code:'123456',password:pass,confirm:'mismatch'})))).status,400);
  assert.equal((await mod.exports.POST(req(env.STAFF_SITE_ORIGIN,new URLSearchParams({code:'https://unrelated.example/auth/v1/verify?token=abcdef1234567890abcdef1234567890&type=recovery',password:pass,confirm:pass})))).status,400);
  assert.equal(calls.length,0);wrong=true;
  assert.equal((await mod.exports.POST(req())).status,403);assert.ok(!calls.some(([,o])=>o.method==='PUT'));
  calls.length=0;wrong=false;
  const result=await mod.exports.POST(req());assert.equal(result.status,200);const body=await result.text();assert.match(body,/Your password was changed/);assert.doesNotMatch(body,/fixture-token|synthetic unique password|123456/);assert.equal(result.headers.get('set-cookie'),null);
  assert.ok(calls.at(-1)[0].endsWith('/logout?scope=global'));
  calls.length=0;
  const link=env.STAFF_SUPABASE_URL+'/auth/v1/verify?token=abcdef1234567890abcdef1234567890&type=recovery&redirect_to=https%3A%2F%2Funrelated.example';
  assert.equal((await mod.exports.POST(req(env.STAFF_SITE_ORIGIN,new URLSearchParams({code:link,password:pass,confirm:pass})))).status,200);
  assert.equal(JSON.parse(calls[0][1].body).token_hash,'abcdef1234567890abcdef1234567890');
  assert.ok(calls.every(([url])=>url.startsWith(env.STAFF_SUPABASE_URL+'/auth/v1/')));
 }finally{global.fetch=oldFetch;for(const k of Object.keys(env)){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k]}}
});
