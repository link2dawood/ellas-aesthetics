/** Stateless, read-only MCP Streamable HTTP (2025-11-25). No sessions, SSE, credentials or DB. */
export const MCP_PROTOCOL_VERSION = '2025-11-25';
export const MCP_SERVER = {
  name: 'pk.ellasaesthetics/public-search',
  title: "Ella’s Aesthetics public website search",
  version: '1.0.0',
  description: 'Search public clinic service, location, and FAQ pages. Read-only; no appointment or patient access.',
  websiteUrl: 'https://www.ellasaesthetics.pk/',
};
export const MCP_CARD_MEDIA_TYPE = 'application/mcp-server-card+json';
export const MCP_CARD = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  ...MCP_SERVER,
  remotes: [{ type: 'streamable-http', url: 'https://www.ellasaesthetics.pk/mcp', supportedProtocolVersions: [MCP_PROTOCOL_VERSION] }],
};

const MAX_BODY_BYTES = 16 * 1024;
const MAX_QUERY = 160;
const MAX_ID = 256;
const ORIGINS = new Set(['https://www.ellasaesthetics.pk', 'https://ellasaesthetics.pk']);
const NO_STORE = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const TOOL = {
  name: 'search_clinic_website',
  title: 'Search the Ella’s Aesthetics website',
  description: 'Find public informational pages about clinic locations, services and frequently asked questions. Returns links and summaries, not medical advice or appointment availability. Do not send personal or medical information.',
  inputSchema: { type: 'object', properties: { query: {type: 'string', minLength: 1, maxLength: MAX_QUERY, description: 'Public website search terms (for example, laser hair removal Multan).'} }, required: ['query'], additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
};

type SearchResult = { title: string; url: string; description: string };
type Search = (query: string) => readonly SearchResult[];
type JsonObject = Record<string, unknown>;
type RpcId = string | number;
function object(value: unknown): value is JsonObject { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function validId(value: unknown): value is RpcId { return typeof value === 'string' ? value.length <= MAX_ID : typeof value === 'number' && Number.isSafeInteger(value); }
function originValid(req: Request): boolean { const origin = req.headers.get('origin'); return origin === null || ORIGINS.has(origin); }
function json(value: unknown, status = 200): Response { return Response.json(value, { status, headers: NO_STORE }); }
function error(code: number, message: string, id: RpcId | null = null, status = 200): Response { return json({jsonrpc:'2.0', id, error:{code,message}}, status); }
function success(id: RpcId, result: JsonObject): Response { return json({jsonrpc:'2.0',id,result}); }
function empty(status: number, headers: HeadersInit = NO_STORE): Response { return new Response(null, {status,headers}); }
function acceptsType(accept: string, type: string): boolean {
  return accept.split(',').some(part => {
    const [media, ...params] = part.trim().split(';');
    const quality = params.find(param => /^\s*q\s*=/i.test(param));
    return media?.trim().toLowerCase() === type && (quality === undefined || Number(quality.split('=')[1]) > 0);
  });
}
async function readBody(req: Request): Promise<unknown> {
  const length = req.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) throw new RangeError('Request too large');
  const reader = req.body?.getReader();
  if (!reader) throw new SyntaxError('Empty request');
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let size=0, text='';
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new RangeError('Request too large'); }
      text += decoder.decode(value,{stream:true});
    }
    text += decoder.decode();
    return JSON.parse(text);
  } finally { reader.releaseLock(); }
}

function validPublicUrl(url: string): boolean {
  try {
    const value = new URL(url);
    return ORIGINS.has(value.origin) && !value.username && !value.password && !value.pathname.startsWith('/api/') && !value.pathname.startsWith('/mcp') && !value.pathname.startsWith('/.well-known/');
  } catch { return false; }
}

export function createPublicMcpHandler(search: Search) {
  async function POST(req: Request): Promise<Response> {
    if (!originValid(req)) return empty(403);
    if (req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return error(-32600,'Content-Type must be application/json',null,415);
    const accept = req.headers.get('accept') ?? '';
    if (!acceptsType(accept,'application/json') || !acceptsType(accept,'text/event-stream')) return error(-32600,'Accept must list application/json and text/event-stream',null,406);
    const protocol = req.headers.get('mcp-protocol-version');
    if (protocol !== null && protocol !== MCP_PROTOCOL_VERSION) return error(-32600,'Unsupported MCP protocol version; supported: 2025-11-25',null,400);
    // Session IDs are never issued by this endpoint. Reject stale or fabricated state.
    if (req.headers.has('mcp-session-id')) return error(-32600,'This MCP endpoint is stateless',null,400);
    let message: unknown;
    try { message = await readBody(req); }
    catch (err) { return err instanceof RangeError ? error(-32600,'Request exceeds size limit',null,413) : error(-32700,'Invalid UTF-8 JSON',null,400); }
    if (!object(message) || message.jsonrpc !== '2.0') return error(-32600,'Invalid JSON-RPC message',null,400);
    const hasId = Object.hasOwn(message,'id');
    // Incoming notifications and responses are acknowledged without initiating additional requests.
    if (!hasId) {
      if (typeof message.method === 'string' && message.method.startsWith('notifications/') && (message.params === undefined || object(message.params))) return empty(202);
      return error(-32600,'Invalid JSON-RPC notification',null,400);
    }
    if (!validId(message.id)) return error(-32600,'Invalid JSON-RPC request id',null,400);
    const id = message.id;
    if (message.method === undefined && (Object.hasOwn(message,'result') || Object.hasOwn(message,'error'))) return empty(202);
    if (typeof message.method !== 'string') return error(-32600,'Invalid JSON-RPC method',id,400);
    const params = message.params === undefined ? {} : message.params;
    if (!object(params)) return error(-32602,'Parameters must be an object',id);
    switch(message.method) {
      case 'initialize': {
        if (typeof params.protocolVersion !== 'string' || !object(params.capabilities) || !object(params.clientInfo) || typeof params.clientInfo.name !== 'string' || typeof params.clientInfo.version !== 'string') return error(-32602,'Invalid initialization parameters',id);
        return success(id,{protocolVersion:MCP_PROTOCOL_VERSION,capabilities:{tools:{listChanged:false}},serverInfo:MCP_SERVER,instructions:'Public website search only. No booking, account, identity, patient, or medical record access.'});
      }
      case 'ping': return success(id,{});
      case 'tools/list': {
        // A single deterministic page; no cursor is ever issued.
        if (params.cursor !== undefined) return error(-32602,'Unknown pagination cursor',id);
        return success(id,{tools:[TOOL]});
      }
      case 'tools/call': {
        if (params.name !== TOOL.name) return error(-32602,'Unknown tool',id);
        const args=params.arguments;
        if (!object(args) || Object.keys(args).some(key=>key!=='query') || typeof args.query !== 'string' || args.query.trim().length===0 || args.query.length>MAX_QUERY || /[\x00-\x1f\x7f]/.test(args.query)) return success(id,{content:[{type:'text',text:'Enter a public search phrase of 1–160 characters.'}],isError:true});
        try {
          const results=search(args.query.trim()).filter(item=>validPublicUrl(item.url)).slice(0,10).map(item=>({title:item.title,url:item.url,description:item.description}));
          const structuredContent={results};
          return success(id,{content:[{type:'text',text:JSON.stringify(structuredContent)}],structuredContent,isError:false});
        } catch { return success(id,{content:[{type:'text',text:'Public search could not be completed. Please try again later.'}],isError:true}); }
      }
      default: return error(-32601,'Method not found',id);
    }
  }
  function unavailable(req: Request): Response {
    if (!originValid(req)) return empty(403);
    return empty(405,{...NO_STORE,Allow:'POST'});
  }
  return {POST,GET:unavailable,DELETE:unavailable};
}

export function publicServerCard(): Response {
  return new Response(JSON.stringify(MCP_CARD),{headers:{'Content-Type': MCP_CARD_MEDIA_TYPE,'Cache-Control':'public, max-age=3600','Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'}});
}
