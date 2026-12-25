const test = require('node:test'), assert = require('node:assert/strict'), {createWindow} = require('@mixmark-io/domino');
const {staffPage} = require('../src/lib/staff-shell.cjs');
const flags=['STAFF_PHASE2_ENABLED','STAFF_CALENDAR_ENABLED','STAFF_CLINICAL_ENABLED','STAFF_BILLING_ENABLED','STAFF_INVENTORY_ENABLED','STAFF_CMS_ENABLED','STAFF_AUTOMATION_ENABLED'];
test('staff sidebar uses collapsible, permission-flag-aware groups with the current module expanded',async()=>{
 const before=Object.fromEntries(flags.map(f=>[f,process.env[f]]));
 try {
  flags.forEach(f=>process.env[f]='1');
  for(const active of ['/staff','/staff/leads','/staff/calendar','/staff/clinical','/staff/billing','/staff/content','/staff/automation','/staff/inventory']){
   const response=staffPage('Test','',{active,authenticated:true});
   assert.match(response.headers.get('content-security-policy'),/default-src 'none'/);
   const doc=createWindow(await response.text()).document;
   for(const nav of doc.querySelectorAll('nav[aria-label="Staff modules"]')){
    const groups=[...nav.querySelectorAll('details.staff-group')];
    assert.deepEqual(groups.map(g=>g.querySelector('summary').textContent),['CRM','Appointments','Clinic operations','Finance & reporting','Administration']);
    assert.equal(nav.querySelectorAll('a[aria-current="page"]').length,1);
    const selected=nav.querySelector('a[aria-current="page"]');
    assert.equal(selected.getAttribute('href'),active);
    const opened=groups.filter(g=>g.hasAttribute('open'));
    assert.equal(opened.length,active==='/staff'?0:1);
    if(opened.length)assert.ok(opened[0].contains(selected));
   }
  }
  flags.forEach(f=>delete process.env[f]);
  const doc=createWindow(await staffPage('Test','',{active:'/staff',authenticated:true}).text()).document;
  assert.equal(doc.querySelectorAll('a[href="/staff/clinical"]').length,0);
  assert.equal(doc.querySelectorAll('a[href="/staff/automation"]').length,0);
  assert.equal(doc.querySelectorAll('a[href="/staff#clients"]').length,2);
  const login=createWindow(await staffPage('Sign in','',{authenticated:false}).text()).document;
  assert.equal(login.querySelector('nav'),null);
 } finally {for(const f of flags){if(before[f]===undefined)delete process.env[f];else process.env[f]=before[f]}}
});
