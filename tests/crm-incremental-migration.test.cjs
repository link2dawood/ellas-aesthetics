const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('incremental phase two and three verifies prior hashes, atomically appends seven versions, protects ledger and leaves all workflow tables empty',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),{btree_gist}=await import('@electric-sql/pglite/contrib/btree_gist'),db=new PGlite({extensions:{btree_gist}});
 try {
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  const names=fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort();
  for(const f of names.filter(n=>n.slice(0,14)<'20261225155835'))await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  const seed=execFileSync(process.execPath,['scripts/render-crm-migration-bundle.cjs'],{encoding:'utf8'});
  assert.equal(createHash('sha256').update(seed).digest('hex'),'7bcf44ca5ada21b83743781f111dd80d4b8b926aaf5a90e9cfa80bede9574898');
  await db.exec(seed);
  const bundle=execFileSync(process.execPath,['scripts/render-crm-incremental-bundle.cjs'],{encoding:'utf8'});
  const initial=(await db.query('select version,filename,sha256 from ell_aesthetics_private.crm_applied_migrations order by version')).rows;
  assert.equal(initial.length,6);
  await db.query('update ell_aesthetics_private.crm_applied_migrations set sha256=$1 where version=$2',['f'.repeat(64),initial[0].version]);
  await assert.rejects(db.exec(bundle),/Baseline ledger mismatch/);await db.exec('rollback');
  assert.equal((await db.query("select to_regclass('ell_aesthetics_private.crm_patients') as t")).rows[0].t,null);
  await db.query('update ell_aesthetics_private.crm_applied_migrations set sha256=$1 where version=$2',[initial[0].sha256,initial[0].version]);
  await db.exec(bundle);
  const rows=(await db.query('select version,filename,sha256 from ell_aesthetics_private.crm_applied_migrations order by version')).rows;
  const expected=names.filter(n=>n.slice(0,14)>='20261225155835').map(filename=>({version:filename.slice(0,14),filename,sha256:createHash('sha256').update(fs.readFileSync('supabase/migrations/'+filename)).digest('hex')}));
  assert.deepEqual(rows,expected);assert.deepEqual(rows.slice(0,6),initial);
  for(const sql of ["update ell_aesthetics_private.crm_applied_migrations set sha256=repeat('0',64)","delete from ell_aesthetics_private.crm_applied_migrations","truncate ell_aesthetics_private.crm_applied_migrations"])
   await assert.rejects(db.exec(sql),/append-only/);
  await assert.rejects(db.exec(bundle),/Unexpected ledger length/);await db.exec('rollback');
  for(const role of ['anon','authenticated','service_role']){
   await db.exec('set role '+role);await assert.rejects(db.query('select * from ell_aesthetics_private.crm_applied_migrations'),/permission denied/);await db.exec('reset role');
  }
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_applied_migrations')).rows[0].n,13);
  assert.equal((await db.query("select count(*)::int n from pg_constraint where conname in ('crm_doctor_window_no_overlap','crm_doctor_appointment_no_overlap','crm_branch_slot_no_overlap') and convalidated")).rows[0].n,3);
 }finally{await db.close();}
});
