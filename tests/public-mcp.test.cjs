const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file, deps={}) {
  const mod={exports:{}};
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  new Function('module','exports','require',output)(mod,mod.exports,name=>{assert.ok(Object.hasOwn(deps,name),name);return deps[name]});
  return mod.exports;
}
const mcp=load('src/lib/public-mcp.ts');
let searches=[];
const result={title:'Laser hair removal in Multan',url:'https://www.ellasaesthetics.pk/treatments/laser/multan',description:'Read public consultation details.'};
const search={searchPublicContent(query){searches.push(query);return [result,{title:'private',url:'https://www.ellasaesthetics.pk/api/booking',description:'must not be returned'}]}};
const route=load('src/app/mcp/route.ts',{'@/lib/public-mcp':mcp,'@/lib/public-search':search});
const card=load('src/app/mcp/server-card/route.ts',{'@/lib/public-mcp':mcp});
function req(value, headers={}) { return new Request('https://www.ellasaesthetics.pk/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',...headers},body:typeof value==='string'?value:JSON.stringify(value)}); }
function rpc(method,params={},id=1){return {jsonrpc:'2.0',id,method,params}}
test('actual MCP route negotiates legacy Streamable HTTP and advertises matching card',async()=>{
  let response=await route.POST(req(rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})));
  assert.equal(response.status,200);assert.equal(response.headers.get('mcp-session-id'),null);assert.equal(response.headers.get('cache-control'),'no-store');
  const output=await response.json();assert.equal(output.result.protocolVersion,'2025-11-25');assert.deepEqual(output.result.capabilities,{tools:{listChanged:false}});
  response=card.GET();assert.equal(response.headers.get('content-type'),'application/mcp-server-card+json');assert.equal(response.headers.get('access-control-allow-origin'),'*');assert.equal(response.headers.get('cache-control'),'public, max-age=3600');
  const data=await response.json();assert.match(data.name,/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);assert.equal(data.name,output.result.serverInfo.name);assert.ok(data.description.length<=100);assert.deepEqual(data.remotes,[{type:'streamable-http',url:'https://www.ellasaesthetics.pk/mcp',supportedProtocolVersions:['2025-11-25']}]);
});
test('MCP tool discovery, read-only query, and notification behavior',async()=>{
  const headers={'MCP-Protocol-Version':'2025-11-25'};
  const initialized=await route.POST(req({jsonrpc:'2.0',method:'notifications/initialized'},headers));assert.equal(initialized.status,202);assert.equal(await initialized.text(),'');
  let response=await route.POST(req(rpc('tools/list'),headers));let body=await response.json();assert.equal(body.result.tools.length,1);assert.equal(body.result.tools[0].annotations.readOnlyHint,true);
  response=await route.POST(req(rpc('tools/call',{name:'search_clinic_website',arguments:{query:'laser Multan'}}),headers));body=await response.json();assert.deepEqual(body.result.structuredContent.results,[result]);assert.equal(body.result.isError,false);assert.equal(searches.at(-1),'laser Multan');
  response=await route.POST(req(rpc('ping'),headers));assert.deepEqual((await response.json()).result,{});
});
test('MCP rejects unauthorized origins, bogus versions, request bodies and private tools',async()=>{
  const before=searches.length;
  assert.equal((await route.POST(req(rpc('tools/list'),{Origin:'https://untrusted.example'}))).status,403);
  assert.equal((await route.POST(req(rpc('tools/list'),{'MCP-Protocol-Version':'2026-07-28'}))).status,400);
  assert.equal((await route.POST(req(rpc('tools/list'),{'MCP-Session-Id':'bogus'}))).status,400);
  assert.equal((await route.POST(req(rpc('tools/list'),{Accept:'application/json'}))).status,406);
  assert.equal((await route.POST(req(rpc('tools/list'),{'Content-Type':'text/plain'}))).status,415);
  assert.equal((await route.POST(req('not json'))).status,400);
  assert.equal((await route.POST(req('x'.repeat(17000)))).status,413);
  assert.equal((await route.POST(req([rpc('tools/list')]))).status,400);
  const bad=await route.POST(req(rpc('tools/call',{name:'search_clinic_website',arguments:{query:'a'.repeat(161)}})));assert.equal((await bad.json()).result.isError,true);
  const privateTool=await route.POST(req(rpc('tools/call',{name:'appointment_records',arguments:{}})));assert.equal((await privateTool.json()).error.code,-32602);
  assert.equal(searches.length,before);
  const unknown=await route.POST(req(rpc('private/get')));assert.equal((await unknown.json()).error.code,-32601);
  assert.equal(route.GET(new Request('https://www.ellasaesthetics.pk/mcp')).status,405);
  assert.equal(route.DELETE(new Request('https://www.ellasaesthetics.pk/mcp',{method:'DELETE',headers:{Origin:'https://untrusted.example'}})).status,403);
});

test('real search source integration returns a canonical clinic page and no reflected query',async()=>{
  const source=load('src/lib/public-search.ts', {
    './search-copy':load('src/lib/search-copy.ts'),
    '@/data/branches':load('src/data/branches.ts'),
    '@/data/faqs':load('src/data/faqs.ts'),
    '@/data/articles':load('src/data/articles.ts'),
    '@/data/treatments':load('src/data/treatments.ts'),
    '@/data/treatment-guides':load('src/data/treatment-guides.ts'),
    '@/data/testimonials':load('src/data/testimonials.ts'),
    '@/data/site':load('src/data/site.ts'),
  });
  const actual=load('src/app/mcp/route.ts',{'@/lib/public-mcp':mcp,'@/lib/public-search':source});
  const response=await actual.POST(req(rpc('tools/call',{name:'search_clinic_website',arguments:{query:'laser hair removal Multan'}}),{'MCP-Protocol-Version':'2025-11-25'}));
  assert.equal(response.status,200);
  const body=await response.json(), results=body.result.structuredContent.results;
  assert.equal(body.result.isError,false);
  assert.ok(results.some(item=>item.url==='https://www.ellasaesthetics.pk/treatments/laser/multan'));
  assert.ok(results.length>0&&results.length<=10);
  assert.ok(results.every(item=>item.url.startsWith('https://www.ellasaesthetics.pk/')));
  const nonsense=await actual.POST(req(rpc('tools/call',{name:'search_clinic_website',arguments:{query:'uniquexyzprivatenothing'}}),{'MCP-Protocol-Version':'2025-11-25'}));
  assert.doesNotMatch(await nonsense.text(),/uniquexyzprivatenothing/);
});
