import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const path="/staff/billing";
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const amount=/^[0-9]{1,10}(\.[0-9]{1,2})?$/;
const date=/^\d{4}-\d{2}-\d{2}$/;
const cookie="__Host-ellas_staff";
const h=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const headers={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
function config(){
 const url=process.env.STAFF_SUPABASE_URL,key=process.env.STAFF_SUPABASE_PUBLISHABLE_KEY,origin=process.env.STAFF_SITE_ORIGIN;
 if(process.env.STAFF_CRM_ENABLED!=="1"||process.env.STAFF_BILLING_ENABLED!=="1"||!url||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key?.startsWith("sb_publishable_")||!origin||!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin)) return null;
 return {url,key,origin};
}
type Config=NonNullable<ReturnType<typeof config>>;
async function rpc(c:Config, token:string, op:string, body:object) {
 try{
  const res=await fetch(c.url+"/rest/v1/rpc/"+op,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
  return res.ok?await res.json():null;
 }catch{return null;}
}
function page(body:string,status=200){
 return new NextResponse(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ella’s | Billing</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f6f4;color:#202522;font:16px system-ui}main{width:min(100% - 2rem,66rem);margin:2rem auto}h1{font-size:clamp(2rem,6vw,3.4rem);line-height:1.1;margin:.5rem 0}h2{margin-top:1.5rem}article,form.panel{background:white;border:1px solid #d6ded8;margin:1rem 0;padding:1.1rem;border-radius:12px}label{display:block;min-width:0}input,select,button{font:inherit;padding:.6rem;border-radius:6px;border:1px solid #65786a;max-width:100%}input,select{display:block;width:100%;margin:.3rem 0}button{background:#263c30;color:white;cursor:pointer}.grid{display:grid;gap:.8rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));align-items:end}.meta{color:#465b4f}small{font-size:.85rem;overflow-wrap:anywhere}nav{margin-bottom:1rem}.line{border:0;padding:0;margin:.5rem 0}.metrics article{margin:0}</style><main><nav><a href="/staff">← Staff dashboard</a></nav><div class="meta">Ella’s Aesthetics · Private financial records</div><h1>Billing</h1>${body}</main></html>`,{status,headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
}
type Branch={branch:string;role:"viewer"|"operator"};
type Dashboard={role:"viewer"|"operator";receipts:string;issued:string;expenses:string;outstanding:string;clients:{id:string;name:string}[];services:{slug:string;name:string}[];categories:string[];recent_expenses?:{id:string;category:string;amount:string;recorded_at:string}[];invoices:{id:string;total:string;due:string;issued_at:string;due_date:string;client_name?:string;booking_reference?:string;items?:{service:string;quantity:number;unit_amount:string}[];receipts?:{id:string;amount:string;method:string;recorded_at:string}[]}[]};
const field=(name:string,value:string)=>`<input type="hidden" name="${h(name)}" value="${h(value)}">`;
const cash=(v:string)=>"PKR "+h(v);
const money=(name:string,required=true)=>`<input name="${name}" inputmode="decimal" pattern="[0-9]{1,10}([.][0-9]{1,2})?" maxlength="13" ${required?"required":""}>`;
const day=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
function render(branches:Branch[],branch:string,start:string,end:string,d:Dashboard){
 const common=(action:string)=>field("branch",branch)+field("action",action)+field("id",randomUUID());
 const methods=["cash","bank_transfer","card","online_transfer","other"];
 const operator=d.role==="operator";
 return page(`<p>Record completed receipts only. This ledger does not charge cards, transfer funds or send payment requests. No card or bank credentials may be entered.</p>
 <form class="grid panel" action="${path}"><label>Clinic<select name="branch">${branches.map(b=>`<option${b.branch===branch?" selected":""}>${h(b.branch)}</option>`).join("")}</select></label><label>From<input type="date" name="start" value="${h(start)}"></label><label>Through<input type="date" name="end" value="${h(end)}"></label><button>Apply dates</button></form>
 <p class="meta">${h(branch)} · Pakistan local dates. Outstanding covers all invoices, not just this period.</p><div class="grid metrics">${[["Invoices issued",d.issued],["Receipts recorded",d.receipts],["Expenses recorded",d.expenses],["Outstanding total",d.outstanding]].map(([label,value])=>`<article><small>${label}</small><h3>${cash(value??'0')}</h3></article>`).join("")}</div>
 ${operator?`<h2>Issue invoice</h2><form class="panel" method="post" action="${path}">${common("issue")}<p>Enter approved private charges. Issued invoices are immutable; no automatic price defaults.</p><label>Client<select name="client" required><option value="">Choose client</option>${d.clients.map(c=>`<option value="${h(c.id)}">${h(c.name)} · ${h(c.id.slice(0,8))}</option>`).join("")}</select></label><label>Due date<input type="date" name="due" min="${day(new Date())}" required></label>${[1,2,3].map(i=>`<fieldset class="line grid"><legend>Item ${i}${i>1?" (optional)":""}</legend><label>Service<select name="service${i}" ${i===1?"required":""}><option value="">Choose service</option>${d.services.map(s=>`<option value="${h(s.slug)}">${h(s.name)}</option>`).join("")}</select></label><label>Quantity<input name="qty${i}" type="number" min="1" max="100" ${i===1?'value="1" required':""}></label><label>Unit amount (PKR)${money("amount"+i,i===1)}</label></fieldset>`).join("")}<button>Issue invoice</button></form>
 <h2>Record expense</h2><form class="panel grid" method="post" action="${path}">${common("expense")}<label>Category<select name="category" required>${d.categories.map(x=>`<option>${h(x)}</option>`).join("")}</select></label><label>Amount (PKR)${money("amount")}</label><button>Record expense</button></form>`:""}
 <h2>Recent invoices</h2><p class="meta">Up to 100 recent clinic invoices, including open balances. Currency: PKR.</p>${d.invoices.map(i=>`<article><small>Invoice reference ${h(i.id)}</small><p>Issued ${h(i.issued_at.slice(0,10))} · Due date ${h(i.due_date)}</p>${i.client_name?`<p>${h(i.client_name)}${i.booking_reference?` · <small>Booking reference ${h(i.booking_reference)}</small>`:""}</p>`:""}<strong>${cash(i.total)}</strong> · Outstanding ${cash(i.due)}<details><summary>Invoice lines and recorded receipts</summary><ul>${(i.items??[]).map(it=>`<li>${h(it.service)} · ${h(it.quantity)} × ${cash(it.unit_amount)}</li>`).join("")}</ul><ul>${(i.receipts??[]).map(p=>`<li>${cash(p.amount)} · ${h(p.method)} · ${h(p.recorded_at.slice(0,10))} · <small>${h(p.id)}</small></li>`).join("")||"<li>No receipts</li>"}</ul></details>${operator&&Number(i.due)>0?`<form class="grid" method="post" action="${path}">${common("payment")}${field("invoice",i.id)}<label>Received amount (PKR)${money("amount")}</label><label>Method<select name="method" required>${methods.map(m=>`<option value="${m}">${h(m.replaceAll("_"," "))}</option>`).join("")}</select></label><label><input type="checkbox" name="confirmed" value="yes" required style="display:inline;width:auto"> Funds already received</label><button>Record receipt</button></form>`:''}</article>`).join("")||'<p>No invoices recorded.</p>'}<h2>Recent expenses</h2><ul>${(d.recent_expenses??[]).map(e=>`<li>${h(e.category)} · ${cash(e.amount)} · ${h(e.recorded_at.slice(0,10))}</li>`).join("")||"<li>No expenses recorded.</li>"}</ul>`);
}
export async function GET(req:NextRequest){
 const c=config();if(!c)return page("<p>Billing unavailable.</p>",404);
 const token=req.cookies.get(cookie)?.value;if(!token)return page('<p><a href="/staff">Sign in</a> to view authorized financial records.</p>',401);
 const branches=await rpc(c,token,"crm_billing_branches",{}) as Branch[]|null;
 if(!branches?.length)return page("<p>No active billing permission. Contact your clinic administrator.</p>",403);
 const branch=req.nextUrl.searchParams.get("branch")??branches[0]!.branch,start=req.nextUrl.searchParams.get("start")??day(new Date(Date.now()-29*86400000)),end=req.nextUrl.searchParams.get("end")??day(new Date());
 if(!branches.some(b=>b.branch===branch)||!date.test(start)||!date.test(end))return page("<p>Invalid report filter.</p>",400);
 const d=await rpc(c,token,"crm_billing_dashboard",{p_branch:branch,p_start:start,p_end:end}) as Dashboard|null;
 return d?render(branches,branch,start,end,d):page("<p>Report unavailable. Choose up to 93 days.</p>",400);
}
async function smallForm(req:NextRequest){
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();let size=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return null;}body+=decoder.decode(value,{stream:true});}return new URLSearchParams(body+decoder.decode());}catch{return null;}finally{reader.releaseLock();}
}
export async function POST(req:NextRequest){
 const c=config();if(!c)return page("<p>Billing unavailable.</p>",404);
 if(req.headers.get("origin")!==c.origin)return page("<p>Request not allowed.</p>",403);
 const token=req.cookies.get(cookie)?.value;if(!token)return page("<p>Sign in required.</p>",401);
 const f=await smallForm(req);if(!f)return page("<p>Invalid request.</p>",400);
 const p_branch=f.get("branch")??"",p_id=f.get("id")??"",action=f.get("action"),p_amount=f.get("amount")??"";
 if(!["Multan","Karachi","Bahawalpur"].includes(p_branch)||!uuid.test(p_id))return page("<p>Invalid request.</p>",400);
 let result=null;
 if(action==="issue"){
  const p_client=f.get("client")??"",p_due=f.get("due")??"";
  const p_items=[];
  for(const i of [1,2,3]){
   const service_slug=f.get("service"+i)??"",q=f.get("qty"+i)??"",unit_amount=f.get("amount"+i)??"";
   if(i>1&&!service_slug&&!q&&!unit_amount)continue;
   if(!/^[a-z0-9-]{1,64}$/.test(service_slug)||!/^\d{1,3}$/.test(q)||!amount.test(unit_amount))return page("<p>Invalid invoice item.</p>",400);
   p_items.push({service_slug,quantity:Number(q),unit_amount});
  }
  if(!uuid.test(p_client)||!date.test(p_due))return page("<p>Invalid invoice.</p>",400);
  result=await rpc(c,token,"crm_billing_issue",{p_branch,p_id,p_client,p_due,p_items});
 }else if(action==="payment"){
  const p_invoice=f.get("invoice")??"",p_method=f.get("method")??"";
  if(!amount.test(p_amount)||!uuid.test(p_invoice)||!["cash","bank_transfer","card","online_transfer","other"].includes(p_method)||f.get("confirmed")!=="yes")return page("<p>Invalid receipt or missing confirmation.</p>",400);
  result=await rpc(c,token,"crm_billing_payment",{p_branch,p_id,p_invoice,p_amount,p_method});
 }else if(action==="expense"){
  const p_category=f.get("category")??"";
  if(!amount.test(p_amount)||p_category.length>50)return page("<p>Invalid expense.</p>",400);
  result=await rpc(c,token,"crm_billing_expense",{p_branch,p_id,p_category,p_amount});
 }
 return result===true?new NextResponse(null,{status:303,headers:{...headers,Location:c.origin+path+"?branch="+encodeURIComponent(p_branch)}}):page('<p>Record not changed. Check authorization, balance and inputs. <a href="/staff/billing">Return to billing</a>.</p>',400);
}
