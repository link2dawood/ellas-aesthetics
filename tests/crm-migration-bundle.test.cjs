const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {authFixture}=require('./fixtures/supabase-auth.cjs');
test('exact pending migration bundle atomically creates private non-fabricated history and refuses replay',async()=>{
 const {PGlite}=await import('@electric-sql/pglite'),db=new PGlite();
 try {
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+authFixture);
  const names=fs.readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort();
  const pending=names.filter(n=>n.slice(0,14)>='20261225155835'&&n.slice(0,14)<='20261225161500');
  for(const f of names.filter(n=>n.slice(0,14)<'20261225155835')) await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  // Failed preflight must abort before applying changes or fabricating history.
  const sql=execFileSync(process.execPath,['scripts/render-crm-migration-bundle.cjs'],{encoding:'utf8'});
  await db.exec(sql);
  const rows=(await db.query('select version,filename,sha256 from ell_aesthetics_private.crm_applied_migrations order by version')).rows;
  assert.deepEqual(rows,pending.map(filename=>({version:filename.slice(0,14),filename,sha256:createHash('sha256').update(fs.readFileSync('supabase/migrations/'+filename)).digest('hex')})));
  await db.exec('set role authenticated');await assert.rejects(db.query('select * from ell_aesthetics_private.crm_applied_migrations'),/permission denied/);
  await db.exec('reset role;set role service_role');await assert.rejects(db.query('select * from ell_aesthetics_private.crm_applied_migrations'),/permission denied/);await db.exec('reset role');
  await assert.rejects(db.exec(sql),/schema already exists/);
  await db.exec('rollback');
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_applied_migrations')).rows[0].n,6);
  assert.equal((await db.query('select count(*)::int n from ell_aesthetics_private.crm_admins')).rows[0].n,0);
 } finally {await db.close();}
});
