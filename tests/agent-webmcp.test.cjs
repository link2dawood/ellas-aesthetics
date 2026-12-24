const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('public/agent-search.js','utf8');
function setup(modern) {
  let registered, fetched;
  const provider = { registerTool(tool){registered = tool; return Promise.resolve();} };
  const context = {window: modern ? {toolManager: provider} : {}, document: modern ? {} : {modelContext: provider}, navigator: {}, Promise, fetch: async (url, options) => {fetched = {url,options};return {ok:true,headers:{get:()=> 'text/markdown; charset=utf-8'},text:async()=> '# Search results\nMultan clinic'};}, encodeURIComponent};
  vm.runInNewContext(script,context);
  return { get tool(){return registered;}, get fetched(){return fetched;} };
}
for (const modern of [true,false]) test(`WebMCP ${modern?'toolManager':'modelContext'} exposes read-only search and validates input`, async()=>{
  const ctx=setup(modern);
  const tool=ctx.tool;assert.equal(tool.name,'search_ellas_website');
  const props=modern?tool.naturalLanguageProperties:tool;
  assert.equal(props.annotations.readOnlyHint,true);
  const invalid=await tool.execute({query:'x'.repeat(161)});assert.ok(invalid.error);assert.equal(ctx.fetched,undefined);
  const result=await tool.execute({query:'laser Multan'});assert.equal(result.markdown,'# Search results\nMultan clinic');
  assert.equal(ctx.fetched.url,'/.well-known/search?q=laser%20Multan');assert.equal(ctx.fetched.options.credentials,'omit');
});
test('unsupported browsers do not require or fabricate a WebMCP registry',()=>{assert.doesNotThrow(()=>vm.runInNewContext(script,{window:{},document:{},navigator:{}}));});
test('public pages advertise the actual search endpoint and clear content-use preferences',()=>{
  const root=fs.readFileSync('.next/server/app/index.html','utf8');
  for(const name of ['agent:endpoint','agent:instructions','agent:method','agent:documentation']) assert.ok(root.includes(`name="${name}"`),name);
  assert.ok(root.includes('https://www.ellasaesthetics.pk/.well-known/search?q={query}'));
  const robots=fs.readFileSync('.next/server/app/robots.txt.body','utf8');
  assert.match(robots,/Content-Signal: ai-train=no, search=yes, ai-input=yes/);
  assert.match(robots,/User-Agent: OAI-SearchBot[\s\S]*?Allow: \/\nDisallow: \/api\//);
  assert.match(robots,/User-Agent: GPTBot[\s\S]*?Disallow: \/\n/);
});
