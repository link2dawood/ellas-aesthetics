const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { NextRequest } = require('next/server');

function load(file, dependencies = {}) {
  const module = { exports: {} };
  const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
  new Function('module','exports','require',output)(module,module.exports,name=>Object.hasOwn(dependencies,name)?dependencies[name]:require(name));
  return module.exports;
}
const source = load('src/lib/search-copy.ts');
const negotiation = load('src/lib/markdown-negotiation.ts',{'./search-copy':source});
const markdown = load('src/lib/public-markdown.ts',{'./markdown-negotiation':negotiation});
const middleware = load('src/middleware.ts',{'@/lib/markdown-negotiation':negotiation});
const canonical = Object.keys(source.pageSearchCopy);

test('explicit Markdown negotiation respects q=0, HTML priority, and browser wildcards', () => {
  for(const value of ['text/markdown','text/markdown; charset=utf-8','text/html, text/markdown','text/html;q=.5, text/markdown','text/*;q=.2, text/markdown;q=.8']) assert.equal(negotiation.prefersMarkdown(value),true,value);
  for(const value of [null,'*/*','text/html,application/xhtml+xml,image/webp,*/*;q=.8','text/markdown;q=0','text/markdown;q=.2, text/html;q=1','text/markdown;q=2','text/markdown;q=bad']) assert.equal(negotiation.prefersMarkdown(value),false,value);
});

test('middleware rewrites only allowlisted public GET/HEAD content, strips arbitrary query, and preserves RSC', () => {
  for(const path of canonical) {
    const req = new NextRequest(`https://www.ellasaesthetics.pk${path}?opaque=do-not-fetch`, {headers:{Accept:'text/markdown'}});
    const response = middleware.middleware(req);
    const target = new URL(response.headers.get('x-middleware-rewrite'));
    assert.equal(target.pathname, '/api/public-markdown');
    assert.equal(target.searchParams.get('path'),path);
    assert.equal(target.searchParams.size,1);
    assert.match(response.headers.get('vary'),/\bAccept\b/i);
  }
  for(const path of ['/api/booking','/private','/account','/treatments/unknown','/branches/unknown']) {
    const res = middleware.middleware(new NextRequest('https://www.ellasaesthetics.pk'+path,{headers:{Accept:'text/markdown'}}));
    assert.equal(res.headers.get('x-middleware-rewrite'),null);
  }
  const res = middleware.middleware(new NextRequest('https://www.ellasaesthetics.pk/about?_rsc=opaque',{headers:{Accept:'text/markdown',RSC:'1'}}));
  assert.equal(res.headers.get('x-middleware-rewrite'),null);
  assert.match(res.headers.get('vary'),/\bRSC\b/);
  assert.match(res.headers.get('vary'),/\bAccept\b/);
});

test('canonical trusted HTML fetch rejects arbitrary hosts and internal paths', () => {
  for(const path of ['https://example.com/','//example.com/','/api/booking','/admin','/about?token=secret','__proto__','constructor']) assert.throws(()=>markdown.publicHtmlUrl(path),/Unsupported/);
  assert.equal(markdown.publicHtmlUrl('/about','https://example.com').href,'https://www.ellasaesthetics.pk/about');
});

test('Markdown converts public main content and strips scripts, hidden content and private form values', () => {
  const html = `<html><head><link rel="canonical" href="https://www.ellasaesthetics.pk/about"></head><body><header>Navigation</header><main id="main"><h1>Clinic information</h1><p>Published details.</p><p hidden>Hidden marker</p><p aria-hidden="true">Invisible marker</p><script>SECRET_SCRIPT</script><form><label>Contact form</label><input value="PRIVATE_VALUE"><textarea>PRIVATE_TEXT</textarea></form><a href="/contact">Contact</a><img src="/photo.jpg" alt="Clinic exterior"><details><summary>Question?</summary><p>Public answer.</p></details></main></body></html>`;
  const result = markdown.htmlToPublicMarkdown(html,'/about');
  assert.match(result,/^---\nagent:\n/);
  assert.match(result,/\.well-known\/search\?q=\{query\}/);
  assert.match(result,/\.well-known\/search\/docs/);
  assert.match(result,/# Clinic information/);
  assert.match(result,/\[Contact\]\(https:\/\/www\.ellasaesthetics\.pk\/contact\)/);
  assert.match(result,/Image: Clinic exterior/);
  assert.match(result,/Public answer/);
  assert.doesNotMatch(result,/SECRET_SCRIPT|PRIVATE_VALUE|PRIVATE_TEXT|Hidden marker|Invisible marker|Navigation/);
  assert.throws(()=>markdown.htmlToPublicMarkdown(html,'/contact'),/canonical page/);
});

test('every canonical built public page converts to Markdown with correct public source', () => {
  for(const path of canonical) {
    const filename = '.next/server/app/'+(path==='/'?'index':path.slice(1))+'.html';
    const result = markdown.htmlToPublicMarkdown(fs.readFileSync(filename,'utf8'),path);
    assert.ok(result.includes('Source: https://www.ellasaesthetics.pk'+path),path);
    assert.match(result,/^#{1,6} /m,path);
    assert.doesNotMatch(result,/self\.__next_f|<script|vercel/i,path);
    assert.ok(result.length>300,path);
  }
});
