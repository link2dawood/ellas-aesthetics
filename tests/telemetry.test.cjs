const test=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const ts=require('typescript');
function load(file){const mod={exports:{}};const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}});new Function('module','exports',result.outputText)(mod,mod.exports);return mod.exports;}
const a=load('src/lib/analytics.ts'), d=load('src/lib/server-diagnostics.ts');
test('analytics only accepts exact safe route names and one tag destination',()=>{
  for(const route of ['/book','/contact','/treatments/laser/multan','/branches/multan','/about?email=someone@example.test','/faq#x','/reels','/api/booking']) assert.equal(a.analyticsPage(route),null);
  assert.equal(a.analyticsPage('/about'),'/about');assert.equal(a.analyticsMode('bad','bad'),null);
  assert.deepEqual(a.analyticsMode('GTM-EXAMPLE','G-EXAMPLE'),{mode:'gtm',id:'GTM-EXAMPLE'});
  const frame=a.analyticsFrame('/about',a.analyticsMode('GTM-EXAMPLE','G-EXAMPLE'));assert.match(frame,/ellas_public_page_view/);assert.ok(!frame.includes('gtag/js'));assert.ok(!frame.includes('G-EXAMPLE'));
  assert.equal(a.analyticsFrame('/book',{mode:'gtm',id:'GTM-EXAMPLE'}),'');
  const direct=a.analyticsFrame('/faq',a.analyticsMode(undefined,'G-EXAMPLE'));assert.match(direct,/send_page_view:false/);assert.match(direct,/gtag\('event','page_view'/);
});
test('consent gate uses a sandbox, no referrer, and explicit user choice',()=>{
  const src=fs.readFileSync('src/components/telemetry/AnalyticsConsent.tsx','utf8');
  assert.match(src,/choice === "granted" && page/);assert.match(src,/sandbox="allow-scripts"/);assert.match(src,/referrerPolicy="no-referrer"/);assert.ok(!src.includes('allow-same-origin'));assert.match(src,/select\("denied"\)/);
});
test('Sentry is opt-in, with a strict generic error allowlist',()=>{
  assert.equal(d.sentryEnabled('0','https://abc@o1.ingest.sentry.io/123'),false);
  assert.equal(d.sentryEnabled('1','https://abc@o1.ingest.us.sentry.io/123'),true);
  assert.equal(d.sentryEnabled('1','https://bad.example/123'),false);
  assert.equal(d.diagnosticRoute('/api/booking'),null);
  assert.equal(d.scrubDiagnostic({tags:{source:'other',area:'/'}}),null);
  const event=d.scrubDiagnostic({tags:{source:'ellas-generic-error',area:'/about',email:'private@example.test'},request:{data:'medical info'},user:{name:'Patient'},message:'PII',exception:{values:[]},extra:{secret:'private'},breadcrumbs:['medical info']});
  const encoded=JSON.stringify(event);for(const value of ['private','medical','Patient','PII','exception','breadcrumbs','request','extra'])assert.ok(!encoded.includes(value),value);
  assert.equal(event.message,'Public information page failed');
});
