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
