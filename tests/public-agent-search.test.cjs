const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { createHash } = require('node:crypto');

// Test TypeScript modules without compiling or mutating the Next build.
const cache = new Map();
function load(file) {
  const full = path.resolve(file);
  if (cache.has(full)) return cache.get(full).exports;
  const mod = { exports: {} };
  cache.set(full, mod);
  const compiled = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const importer = name => {
    if (name.startsWith('@/')) return load(path.join('src', name.slice(2) + '.ts'));
    if (name.startsWith('.')) return load(path.join(path.dirname(full), name + '.ts'));
    return require(name);
  };
  new Function('module', 'exports', 'require', compiled)(mod, mod.exports, importer);
  return mod.exports;
}
const search = load('src/lib/public-search.ts');
const meta = load('src/lib/public-discovery.ts');

test('public search covers canonical sitemap metadata and matches branch and FAQ queries', () => {
  assert.equal(search.publicPageCount, Object.keys(load('src/lib/search-copy.ts').pageSearchCopy).length);
  assert.equal(search.publicPageCount, 38);
  const results = search.searchPublicContent('hydra facial in Multan');
  assert.equal(results[0].url, 'https://www.ellasaesthetics.pk/treatments/hydrafacial/multan');
  assert.ok(results.length <= 10);
  assert.ok(search.searchPublicContent('local phone Karachi address').some(r => r.url.endsWith('/branches/karachi') && r.description.includes('0300 0557101')));
  assert.ok(search.searchPublicContent('what is microneedling').some(r => r.url.includes('/faq#') && r.title.toLowerCase().includes('microneedling')));
  assert.ok(results.every(r => new URL(r.url).origin === search.PUBLIC_SEARCH_ORIGIN));
});

test('queries are bounded and results never echo user-submitted input', async () => {
  assert.equal(search.isValidPublicSearchQuery('x'.repeat(161)), false);
  assert.deepEqual(search.searchPublicContent('x'.repeat(161)), []);
  assert.deepEqual(search.searchPublicContent('nonexistentxyzzzy'), []);
  assert.equal(search.isValidPublicSearchQuery('foo\nbar'), false);
  const route = load('src/app/.well-known/search/route.ts');
  const raw = 'PRIVATE_PATIENT_EMAIL_123@example.invalid';
  const invalid = await route.GET(new Request(search.PUBLIC_SEARCH_ORIGIN + '/.well-known/search?q=' + encodeURIComponent('x'.repeat(161))));
  assert.equal(invalid.status, 400);
  const duplicate = await route.GET(new Request(search.PUBLIC_SEARCH_ORIGIN + '/.well-known/search?q=one&q=two'));
  assert.equal(duplicate.status, 400);
  const valid = await route.GET(new Request(search.PUBLIC_SEARCH_ORIGIN + '/.well-known/search?q=' + encodeURIComponent(raw)));
  assert.equal(valid.status, 200);
  assert.match(valid.headers.get('content-type'), /^text\/markdown/);
  assert.equal(valid.headers.get('cache-control'), 'no-store');
  const value = await valid.text();
  assert.match(value, /^# Search results/);
  assert.ok(!value.includes(raw));
  assert.ok(!value.includes('PRIVATE_PATIENT_EMAIL_123'));
  const topical = route.GET(new Request(search.PUBLIC_SEARCH_ORIGIN + '/.well-known/search?q=hydrafacial%20multan'));
  assert.match(await topical.text(), /\/treatments\/hydrafacial\/multan/);
});

test('API catalog lists only read-only endpoints and has a functioning status route', async () => {
  const result = load('src/app/.well-known/api-catalog/route.ts').GET();
  assert.match(result.headers.get('content-type'), /^application\/linkset\+json/);
  const data = await result.json();
  const entry = data.linkset[0];
  assert.ok(entry.anchor.endsWith('/.well-known/search'));
  assert.ok(entry['service-desc'][0].href.endsWith('/openapi.json'));
  const spec = load('src/app/.well-known/search/openapi.json/route.ts').GET();
  const schema = await spec.json();
  assert.equal(schema.openapi, '3.1.0');
  assert.equal(schema.paths['/.well-known/search'].get.parameters[0].schema.maxLength, 160);
  assert.ok(Object.keys(schema.paths).every(p => p.startsWith('/.well-known/search')));
  assert.ok(Object.values(schema.paths).every(p => Object.keys(p).every(method => method === 'get')));
  assert.equal(load('src/app/.well-known/search/status/route.ts').GET().status, 200);
  const docs = await load('src/app/.well-known/search/docs/route.ts').GET().text();
  assert.match(docs, /public clinic information search API/i);
});

test('ARD, skills digest and signed-out Poppy manifest refer to real public resources only', async () => {
  const catalogResponse = load('src/app/.well-known/ai-catalog.json/route.ts').GET();
  assert.equal(catalogResponse.headers.get('content-type'), 'application/ai-catalog+json');
  const catalog = await catalogResponse.json();
  assert.deepEqual(catalog, await load('src/app/.well-known/ard.json/route.ts').GET().json());
  assert.equal(catalog.specVersion, '1.0');
  assert.ok(catalog.entries.every(e => e.identifier.startsWith('urn:air:www.ellasaesthetics.pk:') && e.url.startsWith(search.PUBLIC_SEARCH_ORIGIN) && e.representativeQueries.length >= 2 && e.representativeQueries.length <= 5 && !('data' in e)));
  assert.ok(catalog.entries.some(e => e.type === 'application/mcp-server-card+json' && e.url.endsWith('/mcp/server-card')));
  const skillIndex = await load('src/app/.well-known/agent-skills/index.json/route.ts').GET().json();
  const skill = await load('src/app/.well-known/agent-skills/ellas-clinic-information/SKILL.md/route.ts').GET().text();
  assert.ok(skill.startsWith('---\nname: ellas-clinic-information\n'));
  assert.equal(skillIndex.skills[0].digest, 'sha256:' + createHash('sha256').update(skill).digest('hex'));
  const poppy = await load('src/app/.well-known/poppy.json/route.ts').GET().json();
  assert.equal(poppy.protocol_version, '1.0');
  assert.equal(poppy.organization.domain, 'www.ellasaesthetics.pk');
  assert.ok('web' in poppy);
  assert.equal(poppy.apis[0].type, 'openapi');
  assert.ok(!('auth' in poppy));
  assert.ok(!('agent' in poppy));
  for (const item of [catalog, skillIndex, poppy, meta.openApiDocument]) {
    assert.doesNotMatch(JSON.stringify(item), /\/api\/booking|supabase|service.role|access.token|password/i);
  }
});


test('public search also retrieves the published consultation guide content',()=>{
  const results=search.searchPublicContent('chemical peel depth and downtime');
  assert.ok(results.some(r=>r.url.endsWith('/treatments/peels#consultation-guide')));
});
