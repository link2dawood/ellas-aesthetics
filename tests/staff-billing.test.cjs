const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('billing ledger uses exact PKR, independent branch permission, immutable receipts and idempotent writes',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');
 const db=new PGlite({extensions:{btree_gist:(await import("@electric-sql/pglite/contrib/btree_gist")).btree_gist}});
 const ids=Array.from({length:16},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 const [operator,viewer,reception,session,viewSession,receptionSession,client,foreignClient,invoice,payment,expense,payment2,invoice2,payment3]=ids;
 try{
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
 for(const f of fs.readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')).sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
 await db.query("insert into ell_aesthetics_private.crm_admins(staff_id) values ($1),($2),($3)",[operator,viewer,reception]);
 await db.query("insert into ell_aesthetics_private.crm_staff_branches values ($1,'Multan','operator'),($2,'Multan','viewer'),($3,'Karachi','operator')",[operator,viewer,reception]);
 await db.query("insert into ell_aesthetics_private.crm_billing_roles values ($1,'Multan','operator'),($2,'Multan','viewer')",[operator,viewer]);
 await db.query("insert into auth.sessions(id,user_id) values($1,$2),($3,$4),($5,$6)",[session,operator,viewSession,viewer,receptionSession,reception]);
 await db.query("insert into ell_aesthetics_private.crm_clients(id,branch,name,email,consent_version) values ($1,'Multan','Synthetic','s@example.test','booking-v1'),($2,'Karachi','Foreign','k@example.test','booking-v1')",[client,foreignClient]);
 const login=async(uid,sid,aal='aal2')=>{
 await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[uid,JSON.stringify({aal,session_id:sid,user_metadata:{role:'operator',branch:'Multan'}})]);
 };
 const call=async(fn,args=[]) => (await db.query('select public.crm_billing_'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') r',args)).rows[0].r;
 const now=new Date(),day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const items=JSON.stringify([{service_slug:'laser',quantity:3,unit_amount:'100.10'},{service_slug:'carbon',quantity:1,unit_amount:'49.70'}]);
 const issue=(id=invoice,c=client,lines=items)=>call('issue',['Multan',id,c,day,lines]);
 const pay=(id=payment,amt='100.10',branch='Multan',inv=invoice)=>call('payment',[branch,id,inv,amt,'cash']);
 const report=(branch='Multan')=>call('dashboard',[branch,day,day]);
 await db.exec('set role anon');await assert.rejects(call('branches'),/permission denied/);
 await db.exec('reset role;set role service_role');await assert.rejects(call('branches'),/permission denied/);
 await db.exec('reset role;set role authenticated');
 await login(reception,receptionSession);
 assert.deepEqual(await call('branches'),[]);assert.equal(await issue(),false);assert.equal(await report('Karachi'),null);
 await login(operator,session,'aal1');assert.equal(await issue(),false);
 await login(operator,viewSession);assert.equal(await issue(),false);
 await login(viewer,viewSession);assert.equal((await report()).outstanding,'0');assert.equal(await issue(),false);assert.equal(await pay(),false);
 await login(operator,session);
 assert.equal(await issue(invoice,foreignClient),false);
 assert.equal(await issue(invoice,client,JSON.stringify([{service_slug:'laser',quantity:1,unit_amount:'1.001'}])),false);
 assert.equal(await issue(invoice,client,JSON.stringify([{service_slug:'laser',quantity:1,unit_amount:'NaN'}])),false);
 assert.equal(await issue(invoice,client,JSON.stringify([{service_slug:'unknown',quantity:1,unit_amount:'1.00'}])),false);
 assert.equal(await issue(),true);assert.equal(await issue(),true);
 assert.equal(await issue(invoice,client,JSON.stringify([{service_slug:'laser',quantity:1,unit_amount:'1.00'}])),false);
 assert.equal((await report()).outstanding,'350.00');
 assert.equal(await pay(payment,'100.101'),false);
 assert.equal(await pay(payment,'100.10','Karachi'),false);
 assert.equal(await pay(),true);assert.equal(await pay(),true);
 assert.equal(await pay(payment,'100.11'),false);
 assert.equal(await pay(payment2,'249.91'),false);
 assert.equal(await pay(payment2,'249.90'),true);
 assert.equal(await pay(payment3,'0.01'),false);
 assert.equal(await issue(invoice2),true);
 assert.equal(await pay(payment,'100.10','Multan',invoice2),false);
 assert.equal(await call('expense',['Multan',expense,'Rent','25.25']),true);
 assert.equal(await call('expense',['Multan',expense,'Rent','25.25']),true);
 assert.equal(await call('expense',['Multan',expense,'Rent','25.26']),false);
 let r=await report();assert.equal(r.outstanding,'350.00');assert.equal(r.receipts,'350.00');assert.equal(r.issued,'700.00');assert.equal(r.expenses,'25.25');
 assert.equal(await report('Karachi'),null);
 assert.equal(await call('dashboard',['Multan','2020-01-01','2022-01-01']),null);
 await assert.rejects(db.query('select * from ell_aesthetics_private.crm_payments'),/permission denied/);
 await assert.rejects(db.query("update ell_aesthetics_private.crm_payments set amount=0.01"),/permission denied/);
 await db.exec('reset role');
 const {rows}=await db.query('select operation from ell_aesthetics_private.crm_billing_events order by event_id');
 assert.deepEqual(rows.map(r=>r.operation),['issue','record_payment','record_payment','issue','record_expense']);
 await db.query("update auth.sessions set not_after=now()-interval '1 minute' where id=$1",[session]);
 await db.exec('set role authenticated');assert.equal(await report(),null);
 }finally{await db.close();}
});

test('billing HTTP route rejects tamper and requires same origin, staff token and enabled mode',async()=>{
 const ts=require('typescript'),Module=require('node:module'),{NextRequest}=require('next/server'),path=require('node:path');
 const file=path.resolve('src/app/staff/billing/route.ts'), mod=new Module(file,module);
 mod.filename=file;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 const {GET,POST}=mod.exports, oldFetch=global.fetch,env={...process.env};
 try{
 const origin='https://clinic.example.test';
 Object.assign(process.env,{STAFF_CRM_ENABLED:'1',STAFF_BILLING_ENABLED:'1',STAFF_SITE_ORIGIN:origin,STAFF_SUPABASE_URL:'https://test.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'});
 const req=(method='GET',body='',o=origin,token='opaque')=>new NextRequest(origin+'/staff/billing',{method,headers:{origin:o,cookie:token?'__Host-ellas_staff='+token:'','content-type':'application/x-www-form-urlencoded'},body:method==='POST'?body:undefined});
 const calls=[];global.fetch=async(url,options)=>{
 calls.push({url,options});
 const op=url.split('/').pop();
 const data=op==='crm_billing_branches'?[{branch:'Multan',role:'operator'}]:op==='crm_billing_dashboard'?{role:'operator',receipts:'0',issued:'0',expenses:'0',outstanding:'0',clients:[],services:[],categories:['Rent'],invoices:[]}:true;
 return new Response(JSON.stringify(data));
 };
 assert.equal((await GET(req('GET','','',''))).status,401);
 assert.equal((await POST(req('POST','action=expense','https://attacker.test'))).status,403);
 const res=await GET(req());assert.equal(res.status,200);assert.match(await res.text(),/No invoices recorded/);assert.match(res.headers.get('cache-control'),/no-store/);
 const valid='action=expense&branch=Multan&id=00000000-0000-4000-8000-000000000001&category=Rent&amount=2.50';
 assert.equal((await POST(req('POST',valid.replace('2.50','2.500')))).status,400);
 assert.equal((await POST(req('POST',valid))).status,303);
 assert.equal(calls.at(-1).options.headers.Authorization,'Bearer opaque');
 assert.equal(JSON.parse(calls.at(-1).options.body).p_amount,'2.50');
 process.env.STAFF_BILLING_ENABLED='0';assert.equal((await GET(req())).status,404);
 }finally{global.fetch=oldFetch;for(const k of Object.keys(process.env)) if(!(k in env))delete process.env[k];Object.assign(process.env,env);}
});

test('finance UI displays only RPC-authorized pricing/rollup, safely dispatches package actions',async()=>{
 const ts=require('typescript'),Module=require('node:module'),{NextRequest}=require('next/server'),path=require('node:path');
 const file=path.resolve('src/app/staff/billing/route.ts'), mod=new Module(file,module);
 mod.filename=file;mod.paths=module.paths;mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 const {GET,POST}=mod.exports,oldFetch=global.fetch,env={...process.env};
 const origin='https://clinic.example.test',id='00000000-0000-4000-8000-000000000001';
 try{
 Object.assign(process.env,{STAFF_CRM_ENABLED:'1',STAFF_BILLING_ENABLED:'1',STAFF_SITE_ORIGIN:origin,STAFF_SUPABASE_URL:'https://test.supabase.co',STAFF_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'});
 const totals={issued:'0.00',receipts:'0.00',expenses:'0.00',outstanding:'0.00'};
 let owner=false,role='operator';const calls=[];
 global.fetch=async(url,o)=>{
 const key=url.split('/').pop();calls.push([key,JSON.parse(o.body)]);
 const data=key==='crm_billing_branches'?[{branch:'Multan',role}]:key==='crm_billing_dashboard'?{...totals,role,clients:[{id,name:'Synthetic <script>'}],services:[{slug:'laser',name:'Laser'}],categories:[],invoices:[]}:key==='crm_pricing_catalog'?{services:[{service_slug:'laser',effective_on:'2026-12-25',available:true,duration_minutes:45,price:'100.00',internal_cost:null}],packages:[{package_id:'test',effective_on:'2026-12-25',name:'Synthetic package',session_count:2,validity_days:30,list_price:'100.00',discount:'10.00',net_price:'90.00',available:true}]}:key==='crm_financial_rollup'?owner?{...totals,branches:[{...totals,branch:'Multan'}]}:null:key==='crm_package_balances'?[{id,package_name:'Synthetic package',expires_on:'2028-01-01',session_count:2,remaining_sessions:1,paid_amount:'90.00',list_price:'100.00',discount:'10.00'}]:true;
 return new Response(JSON.stringify(data));
 };
 const req=(method='GET',body='')=>new NextRequest(origin+'/staff/billing',{method,headers:{origin,cookie:'__Host-ellas_staff=opaque','content-type':'application/x-www-form-urlencoded'},body:method==='POST'?body:undefined});
 let body=await (await GET(req())).text();assert.match(body,/Service price history/);assert.match(body,/Synthetic package/);assert.doesNotMatch(body,/Consolidated report/);assert.doesNotMatch(body,/<script>/);
 owner=true;body=await (await GET(req())).text();assert.match(body,/Consolidated report/);
 role='viewer';body=await (await GET(req())).text();assert.doesNotMatch(body,/Add a service price version/);assert.doesNotMatch(body,/Add package version/);
 role='operator';
 const prefix='branch=Multan&id='+id+'&action=';
 const service=prefix+'service_version&service=laser&effective=2026-12-25&available=yes&duration=45&price=100.10';
 assert.equal((await POST(req('POST',service.replace('100.10','100.101')))).status,400);
 assert.equal((await POST(req('POST',service))).status,303);assert.equal(calls.at(-1)[0],'crm_service_price_version');
 const buy=prefix+'package_purchase&client='+id+'&due=2026-12-25&offer=test%7C2026-12-25';
 assert.equal((await POST(req('POST',buy))).status,303);assert.equal(calls.at(-1)[0],'crm_package_purchase');
 const balance=await POST(req('POST',prefix+'package_balances&client='+id));assert.match(await balance.text(),/1 of 2 sessions remaining/);
 assert.equal((await POST(req('POST',prefix+'package_use&purchase='+id))).status,400);
 }finally{global.fetch=oldFetch;for(const k of Object.keys(process.env))if(!(k in env))delete process.env[k];Object.assign(process.env,env);}
});
