import { NextRequest } from "next/server";
import { cmsBranches, cmsTemplates, cmsSections, isNotice } from "@/lib/clinic-cms";
import { cmsConfig, cmsRpc } from "@/lib/clinic-cms-server";

const headers = {"Content-Type":"text/html; charset=utf-8", "Cache-Control":"no-store, private", "X-Robots-Tag":"noindex, nofollow", "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff", "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function page(body: string, status=200) {
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Clinic CMS</title><style>body{font:16px system-ui;max-width:950px;margin:auto;padding:24px;color:#222}article{padding:20px;border:1px solid #bbb;border-radius:12px;margin:16px 0}button,select{font:inherit;padding:8px;margin:6px}small{display:block}a{color:#24576d}blockquote{background:#f2f2f2;padding:12px}</style><main><a href="/staff">Staff dashboard</a><h1>Clinic content</h1>'+body+'</main></html>',{status,headers});
}
function token(req: NextRequest) { const t = req.cookies.get("__Host-ellas_staff")?.value; return t && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t) && t.length < 8192 ? t : null; }
const cfg = () => cmsConfig();
type Row = { section:keyof typeof cmsSections; branch: string; role: "editor"|"publisher"; version:number; stateVersion:number; publishedTemplate:string|null; publishedVersion:number|null; revisions: {version:number;template:string;created_at:string}[]; events:{version:number;action:string;actor:string;created_at:string}[] };
function render(rows: Row[]) {
  return '<p>Choose a vetted clinic notice, save a new draft, and have a publisher approve it. Public notices never contain pricing, medical claims, patient media, or custom HTML.</p>' + rows.map(row => {
    const current=row.revisions.find(r=>r.version===row.version);
    const published=row.publishedTemplate ? {version:row.publishedVersion??0,template:row.publishedTemplate,created_at:""} : undefined;
    const preview=(r: typeof current)=>r && isNotice({branch:row.branch,section:row.section,template:r.template}) ? esc(cmsTemplates[r.template as keyof typeof cmsTemplates]) : 'No notice';
    const base='<input type="hidden" name="section" value="'+esc(row.section)+'"><input type="hidden" name="branch" value="'+esc(row.branch)+'"><input type="hidden" name="version" value="'+esc(row.stateVersion)+'">';
    const form=(action:string,label:string)=>'<form method="post">'+base+'<button name="action" value="'+action+'">'+label+'</button></form>';
    return '<article><h2>'+esc(row.branch)+' · '+esc(row.section)+'</h2><small>'+esc(row.role)+' · Revision '+esc(row.version)+' · Published '+esc(row.publishedVersion??"none")+'</small><h3>Draft preview</h3><blockquote>'+preview(current)+'</blockquote><h3>Published preview</h3><blockquote>'+preview(published)+'</blockquote><form method="post">'+base+'<label>Notice template <select name="template">'+Object.entries(cmsTemplates).filter(([slug])=>(cmsSections[row.section] as readonly string[]).includes(slug)).map(([slug,copy])=>'<option value="'+slug+'">'+esc(copy)+'</option>').join('')+'</select></label><button name="action" value="draft">Save as new draft</button></form>'+(row.role==='publisher'&&row.version>0&&row.version!==row.publishedVersion?form('publish','Publish current revision'):'')+(row.role==='publisher'&&row.publishedVersion!==null?form('withdraw','Remove public notice'):'')+'<details><summary>Recent revisions and audit history</summary><ul>'+row.revisions.map(r=>'<li>Revision '+esc(r.version)+': '+preview(r)+' · '+esc(r.created_at)+'</li>').join('')+row.events.map(e=>'<li>'+esc(e.action)+' revision '+esc(e.version)+' · '+esc(e.created_at)+' · actor '+esc(e.actor)+'</li>').join('')+'</ul></details></article>';
  }).join("");
}
export async function GET(req: NextRequest) {
  const config=cfg(), t=token(req);
  if(!config) return page("CMS is disabled.",404);
  if(!t) return page("Sign in and verify MFA from the staff dashboard.",401);
  try { const data=await cmsRpc(config,"cms_list",t); if(!Array.isArray(data)||!data.length) return page("CMS access requires an approved branch role and MFA.",403); return page(render(data as Row[])); } catch { return page("CMS temporarily unavailable.",503); }
}
export async function POST(req: NextRequest) {
  const config=cfg(), t=token(req);
  if(!config) return page("CMS is disabled.",404);
  if(!t) return page("Sign in and verify MFA from the staff dashboard.",401);
  if(req.headers.get("origin")!==config.origin || req.headers.get("content-type")?.split(";")[0]!=="application/x-www-form-urlencoded") return page("Invalid request.",403);
  const reader=req.body?.getReader(); if(!reader) return page("Invalid request.",400);
  let size=0; const chunks:Uint8Array[]=[];
  try { for(;;) {const {done,value}=await reader.read(); if(done)break; size+=value.length; if(size>4096){await reader.cancel();return page("Request too large.",413);} chunks.push(value);} }catch{return page("Invalid request.",400);}
  const bytes=new Uint8Array(size); let offset=0; for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const data=new URLSearchParams(new TextDecoder().decode(bytes));
  const section=data.get("section"), branch=data.get("branch"), action=data.get("action"), version=data.get("version"), template=data.get("template");
  if([...data.keys()].some(k=>!["section","branch","action","version","template"].includes(k)||data.getAll(k).length!==1)||!section||!Object.hasOwn(cmsSections,section)||!cmsBranches.some(b=>b===branch)||!["draft","publish","withdraw"].includes(action??"")||!version||!/^(0|[1-9][0-9]{0,8})$/.test(version)|| (action==="draft"?!isNotice({branch,section,template}):template!==null)) return page("Invalid notice.",400);
  try { const ok=await cmsRpc(config,"cms_change",t,{p_branch:branch,p_action:action,p_expected:Number(version),p_template:template,p_section:section}); if(ok!==true) return page("Not authorized or revision changed. Return to the dashboard and refresh.",409); return new Response(null,{status:303,headers:{...headers,Location:"/staff/content"}}); } catch { return page("CMS temporarily unavailable.",503); }
}
