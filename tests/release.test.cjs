const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const branches = ['multan', 'karachi', 'bahawalpur'];
const treatments = ['laser','carbon','hydrafacial','peels','prp','fillers','drips','fat','other'];
const routes = ['index','services', ...branches.map(x => 'branches/'+x), ...treatments.map(x => 'treatments/'+x)];
const built = name => fs.readFileSync(path.join('.next/server/app', name+'.html'),'utf8');
test('all public pages render without prices, placeholder reviews or old photos', () => {
  for (const route of routes) {
    const html = built(route);
    assert.match(html, /Ella.s Aesthetics/i, route);
    assert.doesNotMatch(html, /(?:\b(?:Rs\.?|PKR)\s*\d|[0-9]+\s*%\s*off|offer prices|Paste a real Google review here|\[Photo:|\/images\/)/i, route);
  }
});
test('only Carbon Laser embeds the approved video and poster', () => {
  const carbon = built('treatments/carbon');
  for (const file of ['carbon-laser-hands.mp4','carbon-laser-hands.jpg']) {
    assert.ok(fs.statSync('public/media/'+file).size > 0);
    assert.ok(carbon.includes('/media/'+file));
    for (const route of routes.filter(r => r !== 'treatments/carbon')) {
      assert.ok(!built(route).includes('/media/'+file), route);
    }
  }
  assert.match(carbon, /<video[^>]*controls[^>]*preload="none"/);
  assert.doesNotMatch(carbon, /<video[^>]*autoplay/i);
});
function load(file, deps={}) {
  const mod = {exports:{}};
  const output = ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  new Function('module','exports','require',output)(mod,mod.exports,name =>{
    assert.ok(Object.hasOwn(deps, name), name);
    return deps[name];
  });
  return mod.exports;
}
test('booking drafts include the selected branch without sending a message', () => {
  const site = load('src/data/site.ts');
  const booking = load('src/lib/whatsapp.ts',{'@/data/site':site});
  for (const branch of ['Multan','Karachi','Bahawalpur']) {
    const url = new URL(booking.bookingWhatsAppLink({name:'Test',phone:'03001234567',branch,treatment:'Full Body Laser',date:'',time:'11 AM – 2 PM',notes:''}));
    assert.equal(url.hostname, 'wa.me');
    assert.equal(url.pathname, '/'+site.site.mainWhatsApp);
    assert.match(url.searchParams.get('text'),new RegExp('Branch: '+branch));
    assert.match(url.searchParams.get('text'),/Treatment: Full Body Laser/);
    assert.doesNotMatch(url.searchParams.get('text'), /\b(?:Rs|PKR)\s*\d/);
  }
});

test('Vercel branch suggestions accept only exact supported Pakistani cities', () => {
  const { resolveBranchCity, suggestedBranch } = load('src/lib/branch-default.ts');
  for (const city of ['Karachi','Multan','Bahawalpur']) {
    assert.equal(resolveBranchCity(city.toLowerCase(), 'pk'), city);
    assert.equal(suggestedBranch('Multan', city, false, false), city);
  }
  assert.equal(resolveBranchCity('%4Barachi', 'PK'), 'Karachi');
  for (const city of [null, '', 'Karachi Division', '%ZZ', 'Karachi,Multan', '__proto__', 'x'.repeat(101)]) {
    assert.equal(resolveBranchCity(city, 'PK'), null);
    assert.equal(suggestedBranch('Multan', city, false, false), 'Multan');
  }
  assert.equal(resolveBranchCity('Karachi', null), null);
  assert.equal(resolveBranchCity('Karachi', 'US'), null);
  assert.equal(suggestedBranch('Bahawalpur', 'Karachi', true, false), 'Bahawalpur');
  assert.equal(suggestedBranch('Karachi', 'Multan', false, true), 'Karachi');
});

test('the non-cached endpoint returns a suggestion only in the Vercel environment', async () => {
  const helpers = load('src/lib/branch-default.ts');
  const route = load('src/app/api/branch-default/route.ts', {'@/lib/branch-default': helpers});
  const request = new Request('https://example.com/api/branch-default', {
    headers: {'x-vercel-ip-country':'PK','x-vercel-ip-city':'BAHAWALPUR'},
  });
  const original = process.env.VERCEL;
  try {
    delete process.env.VERCEL;
    assert.deepEqual(await route.GET(request).json(), {branch:null});
    process.env.VERCEL = '1';
    const response = route.GET(request);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await response.json(), {branch:'Bahawalpur'});
  } finally {
    if (original === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = original;
  }
});

test('only valid explicit branch routes control the header default', () => {
  const { explicitBranchSlug } = load('src/lib/branch-default.ts');
  for (const slug of branches) {
    assert.equal(explicitBranchSlug('/branches/'+slug), slug);
    assert.equal(explicitBranchSlug('/branches/'+slug+'/'), slug);
  }
  for (const path of ['/', '/branches', '/branches/unknown', '/treatments/multan', '/branches/multan/other']) {
    assert.equal(explicitBranchSlug(path), null);
  }
});
