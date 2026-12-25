const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('doctor windows forbid cross-branch overlaps, slots cannot be double booked, failed reschedule preserves capacity and reminders never send',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),{btree_gist}=await import('@electric-sql/pglite/contrib/btree_gist'),db=new PGlite({extensions:{btree_gist}});
 const ids=Array.from({length:10},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 const [operator,viewer,staffSession,viewSession,doctor,otherDoctor,a,b,c,d]=ids;
 const fmt=(shift)=>new Date(Date.now()+2*86400000+shift*60000+5*3600000).toISOString().slice(0,16);
 const start=fmt(0),end=fmt(60),s2=fmt(60),e2=fmt(120),s3=fmt(180),e3=fmt(240);
 const from=fmt(-1440).slice(0,10),to=fmt(1440).slice(0,10);
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  for(const f of fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  await db.query('insert into ell_aesthetics_private.crm_admins(staff_id) values($1),($2)',[operator,viewer]);
  await db.query("insert into ell_aesthetics_private.crm_staff_branches values($1,'Multan','operator'),($1,'Karachi','operator'),($2,'Multan','viewer')",[operator,viewer]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$2),($3,$4)',[staffSession,operator,viewSession,viewer]);
  await db.query("insert into ell_aesthetics_private.crm_doctors(id,name,designation,verified_at) values($1,'Synthetic Clinician','Synthetic role',now()),($2,'Synthetic Other','Synthetic role',now())",[doctor,otherDoctor]);
  await db.query("insert into ell_aesthetics_private.crm_doctor_branches values($1,'Multan'),($1,'Karachi'),($2,'Bahawalpur')",[doctor,otherDoctor]);
  for(const [i,id,branch] of [[1,a,'Multan'],[2,b,'Multan'],[3,c,'Karachi'],[4,d,'Multan']])
   await db.query("insert into public.booking_intake(id,state,branch,name,email,consent_version,network_rate_key,contact_rate_key) values($1,'submitted',$2,'Synthetic visitor','synthetic@example.test','booking-v1',$3,$3)",[id,branch,String(i).repeat(64)]);
  const call=async(sql,args)=>(await db.query(sql,args)).rows[0].r;
  const identity=(id,sess,aal='aal2')=>db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id,JSON.stringify({aal,session_id:sess})]);
  const calendar=branch=>call('select public.crm_calendar($1,$2,$3) r',[branch,from,to]);
  const window=(...args)=>call('select public.crm_doctor_window($1,$2,$3,$4,$5,$6) r',args);
  const slot=(...args)=>call('select public.crm_slot_action($1,$2,$3,$4,$5,$6) r',args);
  const book=(...args)=>call('select public.crm_doctor_book($1,$2,$3,$4,$5,$6) r',args);
  const remind=(branch,id)=>call('select public.crm_queue_reminder($1,$2) r',[branch,id]);
  const close=(...args)=>call('select public.crm_doctor_close($1,$2,$3,$4) r',args);
  await db.exec('set role anon');await assert.rejects(calendar('Multan'),/permission denied/);
  await db.exec('reset role;set role authenticated');await identity(viewer,viewSession);
  assert.equal(await calendar('Karachi'),null);assert.equal(await window('open_window','Multan',doctor,null,start,e2),false);
  await identity(operator,staffSession,'aal1');assert.equal(await calendar('Multan'),null);
  await identity(operator,staffSession);
  assert.equal(await window('open_window','Multan',otherDoctor,null,start,e2),false);
  assert.equal(await window('open_window','Multan',doctor,null,start,e2),true);
  assert.equal(await window('open_window','Karachi',doctor,null,start,end),false);
  assert.equal(await window('open_window','Karachi',doctor,null,s3,e3),true);
  const wid=(await calendar('Multan')).windows[0].id;
  // Database exclusion also denies a privileged accidental overlap, independent of RPC guard.
  await db.exec('reset role');
  await assert.rejects(db.query("insert into ell_aesthetics_private.crm_doctor_windows(doctor_id,branch,starts_at,ends_at) values($1,'Karachi',$2::timestamp at time zone 'Asia/Karachi',$3::timestamp at time zone 'Asia/Karachi')",[doctor,start,end]),/exclusion constraint/);
  await db.exec('set role authenticated');
  assert.equal(await slot('create','Multan',null,null,start,end),true);
  assert.equal(await slot('create','Multan',null,null,start,end),false);
  assert.equal(await slot('create','Multan',null,null,s2,e2),true);
  assert.equal(await slot('create','Multan',null,null,s3,e3),true);
  assert.equal(await slot('create','Karachi',null,null,start,end),true);
  const [first,second,outside]=(await calendar('Multan')).slots;
  const [karachi]=(await calendar('Karachi')).slots;
  assert.equal(new Date(first.starts_at).getTime(),new Date(start+':00+05:00').getTime());
  for(const id of [a,b,c,d])assert.equal(await call('select public.crm_transition($1,$2,$3) r',[id,'new','contacted']),true);
  assert.equal(await book('book','Karachi',doctor,c,karachi.id,null),false); // no doctor window in Karachi
  // Two queued attempts on this disposable single-connection engine; real concurrent connections still require staging.
  const results=await Promise.all([book('book','Multan',doctor,a,first.id,null),book('book','Multan',doctor,b,first.id,null)]);
  assert.equal(results.filter(Boolean).length,1);const winner=results[0]?a:b,loser=results[0]?b:a;
  assert.equal(await book('book','Multan',doctor,loser,first.id,null),false);
  assert.equal(await window('withdraw_window','Multan',doctor,wid,null,null),false);
  assert.equal(await remind('Multan',winner),false);
  // Failed reschedule must leave original confirmed and reserved.
  assert.equal(await book('reschedule','Multan',doctor,winner,outside.id,first.id),false);
  let snapshot=await calendar('Multan');assert.equal(snapshot.slots.find(x=>x.id===first.id).booking_id,winner);assert.equal(snapshot.appointments[0].slot_id,first.id);
  await db.exec('reset role');
  // Direct appointment overlap across branches fails by exclusion constraint even bypassing RPC.
  await assert.rejects(db.query("insert into ell_aesthetics_private.crm_doctor_appointments(booking_id,slot_id,doctor_id,branch,starts_at,ends_at,state) values($1,$2,$3,'Karachi',$4,$5,'scheduled')",[c,karachi.id,doctor,first.starts_at,first.ends_at]),/exclusion constraint/);
  await db.query("insert into ell_aesthetics_private.crm_reminder_settings values('Multan',true,60)");
  await db.exec("create function public.synthetic_fail_reschedule() returns trigger language plpgsql as $$ begin raise exception 'synthetic forced rollback'; end; $$; create trigger synthetic_fail_reschedule before update of slot_id on ell_aesthetics_private.crm_doctor_appointments for each row execute function public.synthetic_fail_reschedule()");
  await db.exec('set role authenticated');
  assert.equal(await remind('Multan',winner),true);assert.equal(await remind('Multan',winner),true);
  await assert.rejects(book('reschedule','Multan',doctor,winner,second.id,first.id),/synthetic forced rollback/);
  snapshot=await calendar('Multan');assert.equal(snapshot.slots.find(x=>x.id===first.id).booking_id,winner);assert.equal(snapshot.slots.find(x=>x.id===second.id).booking_id,null);
  await db.exec('reset role;drop trigger synthetic_fail_reschedule on ell_aesthetics_private.crm_doctor_appointments;drop function public.synthetic_fail_reschedule();set role authenticated');
  assert.equal(await book('reschedule','Multan',doctor,winner,second.id,first.id),true);
  assert.equal(await book('reschedule','Multan',doctor,winner,first.id,first.id),false);
  assert.equal(await close('Multan',winner,first.id,'cancelled'),false);
  snapshot=await calendar('Multan');assert.equal(snapshot.slots.find(x=>x.id===first.id).booking_id,null);assert.equal(snapshot.slots.find(x=>x.id===second.id).booking_id,winner);
  assert.equal(await remind('Multan',winner),true);
  assert.equal(await close('Multan',winner,second.id,'cancelled'),true);
  assert.equal((await calendar('Multan')).appointments[0].state,'cancelled');
  assert.equal((await calendar('Multan')).slots.find(x=>x.id===second.id).booking_id,null);
  assert.equal(await window('withdraw_window','Multan',doctor,wid,null,null),true);
  await assert.rejects(db.query('select * from ell_aesthetics_private.crm_reminder_queue'),/permission denied/);
  await db.exec('reset role');
  const reminders=(await db.query('select booking_id,branch,state from ell_aesthetics_private.crm_reminder_queue order by created_at')).rows;
  assert.equal(reminders.length,2);assert.ok(reminders.every(r=>r.state==='superseded'&&r.booking_id===winner));
  assert.equal((await db.query("select count(*)::int n from ell_aesthetics_private.crm_calendar_events where operation='reschedule'")).rows[0].n,1);
  assert.equal((await db.query("select count(*)::int n from ell_aesthetics_private.crm_calendar_events where operation='book'")).rows[0].n,1);
 }finally{await db.close();}
});
