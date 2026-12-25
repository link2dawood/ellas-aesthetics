import { randomUUID } from "node:crypto";
import {staffPage} from "../../../lib/staff-shell.cjs";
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
function page(body:string,status=200,authenticated=false){
 return staffPage("Finance",`<style>.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));align-items:end}.line{border:0;padding:0;margin:.6rem 0}.metrics article{margin:0;border:0;border-left:3px solid #667a6d}.table-wrap{overflow:auto;margin:1rem 0}th,td{white-space:nowrap}details{margin:1rem 0}summary{cursor:pointer;font-weight:600}.panel{padding:.65rem 0}.staff-main input[type=hidden]{display:none!important}</style>${body}`,{status,authenticated,active:path});
}
type Branch={branch:string;role:"viewer"|"operator"};
type Dashboard={role:"viewer"|"operator";receipts:string;issued:string;expenses:string;outstanding:string;clients:{id:string;name:string}[];services:{slug:string;name:string}[];categories:string[];recent_expenses?:{id:string;category:string;amount:string;recorded_at:string}[];invoices:{id:string;total:string;due:string;issued_at:string;due_date:string;client_name?:string;booking_reference?:string;items?:{service:string;quantity:number;unit_amount:string}[];receipts?:{id:string;amount:string;method:string;recorded_at:string}[]}[]};
const field=(name:string,value:string)=>`<input type="hidden" name="${h(name)}" value="${h(value)}">`;
const cash=(v:string)=>"PKR "+h(v);
const money=(name:string,required=true)=>`<input name="${name}" inputmode="decimal" pattern="[0-9]{1,10}([.][0-9]{1,2})?" maxlength="13" ${required?"required":""}>`;
const day=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
type Catalog={services:{service_slug:string;effective_on:string;available:boolean;duration_minutes:number;price:string|null;internal_cost:string|null}[];packages:{package_id:string;effective_on:string;service_slug:string;name:string;session_count:number;validity_days:number;net_price:string;list_price:string;discount:string;available:boolean}[]};
type Totals={issued:string;receipts:string;expenses:string;outstanding:string};
type Rollup=Totals&{branches:({branch:string}&Totals)[]};
type Balance={id:string;package_name:string;expires_on:string;session_count:number;paid_amount:string;list_price:string;discount:string;used_sessions:number;remaining_sessions:number};
const checkbox=(name:string,label:string,checked=false)=>`<label><input type="checkbox" name="${name}" value="yes" ${checked?"checked":""} style="width:auto;display:inline"> ${label}</label>`;
const metricLabels=[["issued","Invoices issued"],["receipts","Receipts recorded"],["expenses","Expenses recorded"],["outstanding","Outstanding"]] as const;
function metrics(t:Totals){return `<div class="grid metrics">${metricLabels.map(([k,label])=>`<article><small>${label}</small><h3>${cash(t[k])}</h3></article>`).join("")}</div>`;}
function render(branches:Branch[],branch:string,start:string,end:string,d:Dashboard,catalog:Catalog|null,rollup:Rollup|null,catalogDay:string){
 const common=(action:string)=>field("branch",branch)+field("action",action)+field("id",randomUUID());
 const methods=["cash","bank_transfer","card","online_transfer","other"];
 const operator=d.role==="operator";
 const serviceOptions=d.services.map(x=>`<option value="${h(x.slug)}">${h(x.name)}</option>`).join("");
 const clients=d.clients.map(x=>`<option value="${h(x.id)}">${h(x.name)} · ${h(x.id.slice(0,8))}</option>`).join("");
 const today=day(new Date());
 const catalogContent=catalog?`<section id="pricing"><h2>Service price history</h2><form class="grid panel" method="get" action="${path}">${field("branch",branch)}${field("start",start)}${field("end",end)}<label>Effective date<input type="date" name="catalogDay" value="${h(catalogDay)}" required></label><button>View effective prices</button></form>
 <div class="table-wrap"><table><thead><tr><th>Service</th><th>Effective</th><th>Status</th><th>Duration</th><th>Price</th><th>Internal cost</th></tr></thead><tbody>${catalog.services.map(x=>`<tr><td>${h(d.services.find(y=>y.slug===x.service_slug)?.name??x.service_slug)}</td><td>${h(x.effective_on)}</td><td>${x.available?"Available":"Unavailable"}</td><td>${h(x.duration_minutes)} min</td><td>${x.price===null?"Not set":cash(x.price)}</td><td>${x.internal_cost===null?"Not set":cash(x.internal_cost)}</td></tr>`).join("")||'<tr><td colspan="6">No service prices configured.</td></tr>'}</tbody></table></div>
 ${operator?`<details><summary>Add a service price version</summary><form class="grid panel" action="${path}" method="post">${common("service_version")}<label>Service<select name="service" required><option value="">Select service</option>${serviceOptions}</select></label><label>Effective date<input type="date" name="effective" min="${today}" required></label><label>Duration (minutes)<input type="number" name="duration" min="1" max="1440" required></label><label>Approved price (PKR)${money("price",false)}</label><label>Optional internal cost (PKR)${money("cost",false)}</label>${checkbox("available","Available",true)}<button>Save new version</button></form></details>`:""}</section>
 <section id="packages"><h2>Packages</h2><div class="table-wrap"><table><thead><tr><th>Package</th><th>Effective</th><th>Sessions</th><th>Validity</th><th>List / discount</th><th>Net amount</th><th>Status</th></tr></thead><tbody>${catalog.packages.map(x=>`<tr><td>${h(x.name)}</td><td>${h(x.effective_on)}</td><td>${h(x.session_count)}</td><td>${h(x.validity_days)} days</td><td>${cash(x.list_price)} / ${cash(x.discount)}</td><td>${cash(x.net_price)}</td><td>${x.available?"Available":"Unavailable"}</td></tr>`).join("")||'<tr><td colspan="7">No packages configured.</td></tr>'}</tbody></table></div>
 ${operator?`<details><summary>Add package version</summary><form class="grid panel" method="post" action="${path}">${common("package_version")}<label>Package code<input name="package" maxlength="64" required pattern="[a-z0-9][a-z0-9_-]{0,63}"></label><label>Package name<input name="name" maxlength="100" required></label><label>Service<select name="service" required><option value="">Select service</option>${serviceOptions}</select></label><label>Effective date<input type="date" name="effective" min="${today}" required></label><label>Sessions<input type="number" name="sessions" min="1" max="100" required></label><label>Validity (days)<input type="number" name="validity" min="1" max="730" required></label><label>List price (PKR)${money("price")}</label><label>Discount (PKR)${money("discount")}</label>${checkbox("available","Available",true)}<button>Save new version</button></form></details>
 ${catalogDay===today&&catalog.packages.some(x=>x.available)?`<details><summary>Issue package invoice</summary><form class="grid panel" method="post" action="${path}">${common("package_purchase")}<label>Client<select name="client" required><option value="">Select client</option>${clients}</select></label><label>Package and version<select name="offer" required><option value="">Select package</option>${catalog.packages.filter(x=>x.available).map(x=>`<option value="${h(x.package_id+"|"+x.effective_on)}">${h(x.name)} · ${cash(x.net_price)}</option>`).join("")}</select></label><label>Due date<input type="date" name="due" min="${today}" required></label><button>Issue package invoice</button></form></details>`:""}
 <form class="grid panel" method="post" action="${path}">${common("package_balances")}<label>Client package balances<select name="client" required><option value="">Select client</option>${clients}</select></label><button>View balances</button></form>`:""}</section>`:'<p>Pricing catalog unavailable.</p>';
 return page(`<nav aria-label="Finance sections"><a href="#ledger">Ledger</a> · <a href="#pricing">Pricing</a> · <a href="#packages">Packages</a>${rollup?' · <a href="#rollup">Consolidated report</a>':""}</nav><section id="ledger"><p>Record completed receipts only. This ledger does not charge cards, transfer funds or send payment requests. No card or bank credentials may be entered.</p>
 <form class="grid panel" action="${path}"><label>Clinic<select name="branch">${branches.map(b=>`<option${b.branch===branch?" selected":""}>${h(b.branch)}</option>`).join("")}</select></label><label>From<input type="date" name="start" value="${h(start)}"></label><label>Through<input type="date" name="end" value="${h(end)}"></label><button>Apply dates</button></form>
 <p class="meta">${h(branch)} · Pakistan local dates. Outstanding covers all invoices, not just this period.</p><div class="grid metrics">${[["Invoices issued",d.issued],["Receipts recorded",d.receipts],["Expenses recorded",d.expenses],["Outstanding total",d.outstanding]].map(([label,value])=>`<article><small>${label}</small><h3>${cash(value??'0')}</h3></article>`).join("")}</div>
 ${operator?`<h2>Issue invoice</h2><form class="panel" method="post" action="${path}">${common("issue")}<p>Enter approved private charges. Issued invoices are immutable; no automatic price defaults.</p><label>Client<select name="client" required><option value="">Choose client</option>${d.clients.map(c=>`<option value="${h(c.id)}">${h(c.name)} · ${h(c.id.slice(0,8))}</option>`).join("")}</select></label><label>Due date<input type="date" name="due" min="${day(new Date())}" required></label>${[1,2,3].map(i=>`<fieldset class="line grid"><legend>Item ${i}${i>1?" (optional)":""}</legend><label>Service<select name="service${i}" ${i===1?"required":""}><option value="">Choose service</option>${d.services.map(s=>`<option value="${h(s.slug)}">${h(s.name)}</option>`).join("")}</select></label><label>Quantity<input name="qty${i}" type="number" min="1" max="100" ${i===1?'value="1" required':""}></label><label>Unit amount (PKR)${money("amount"+i,i===1)}</label></fieldset>`).join("")}<button>Issue invoice</button></form>
 <h2>Record expense</h2><form class="panel grid" method="post" action="${path}">${common("expense")}<label>Category<select name="category" required>${d.categories.map(x=>`<option>${h(x)}</option>`).join("")}</select></label><label>Amount (PKR)${money("amount")}</label><button>Record expense</button></form>`:""}
 <h2>Recent invoices</h2><p class="meta">Up to 100 recent clinic invoices, including open balances. Currency: PKR.</p>${d.invoices.map(i=>`<article><small>Invoice reference ${h(i.id)}</small><p>Issued ${h(i.issued_at.slice(0,10))} · Due date ${h(i.due_date)}</p>${i.client_name?`<p>${h(i.client_name)}${i.booking_reference?` · <small>Booking reference ${h(i.booking_reference)}</small>`:""}</p>`:""}<strong>${cash(i.total)}</strong> · Outstanding ${cash(i.due)}<details><summary>Invoice lines and recorded receipts</summary><ul>${(i.items??[]).map(it=>`<li>${h(it.service)} · ${h(it.quantity)} × ${cash(it.unit_amount)}</li>`).join("")}</ul><ul>${(i.receipts??[]).map(p=>`<li>${cash(p.amount)} · ${h(p.method)} · ${h(p.recorded_at.slice(0,10))} · <small>${h(p.id)}</small></li>`).join("")||"<li>No receipts</li>"}</ul></details>${operator&&Number(i.due)>0?`<form class="grid" method="post" action="${path}">${common("payment")}${field("invoice",i.id)}<label>Received amount (PKR)${money("amount")}</label><label>Method<select name="method" required>${methods.map(m=>`<option value="${m}">${h(m.replaceAll("_"," "))}</option>`).join("")}</select></label><label><input type="checkbox" name="confirmed" value="yes" required style="display:inline;width:auto"> Funds already received</label><button>Record receipt</button></form>`:''}</article>`).join("")||'<p>No invoices recorded.</p>'}<h2>Recent expenses</h2><ul>${(d.recent_expenses??[]).map(e=>`<li>${h(e.category)} · ${cash(e.amount)} · ${h(e.recorded_at.slice(0,10))}</li>`).join("")||"<li>No expenses recorded.</li>"}</ul></section>${catalogContent}${rollup?`<section id="rollup"><h2>Consolidated report</h2><p>All explicitly authorized finance branches. Current outstanding includes all dates.</p>${metrics(rollup)}<div class="table-wrap"><table><thead><tr><th>Clinic</th>${metricLabels.map(([,label])=>`<th>${label}</th>`).join("")}</tr></thead><tbody>${rollup.branches.map(b=>`<tr><td>${h(b.branch)}</td>${metricLabels.map(([k])=>`<td>${cash(b[k])}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`:""}`,200,true);
}
export async function GET(req:NextRequest){
 const c=config();if(!c)return page("<p>Billing unavailable.</p>",404);
 const token=req.cookies.get(cookie)?.value;if(!token)return page('<p><a href="/staff">Sign in</a> to view authorized financial records.</p>',401);
 const branches=await rpc(c,token,"crm_billing_branches",{}) as Branch[]|null;
 if(!branches?.length)return page("<p>No active billing permission. Contact your clinic administrator.</p>",403);
 const branch=req.nextUrl.searchParams.get("branch")??branches[0]!.branch,start=req.nextUrl.searchParams.get("start")??day(new Date(Date.now()-29*86400000)),end=req.nextUrl.searchParams.get("end")??day(new Date());
 if(!branches.some(b=>b.branch===branch)||!date.test(start)||!date.test(end))return page("<p>Invalid report filter.</p>",400);
 const catalogDay=req.nextUrl.searchParams.get("catalogDay")??day(new Date());
 if(!date.test(catalogDay))return page("<p>Invalid effective date.</p>",400);
 const [d,catalog,rollup]=await Promise.all([
 rpc(c,token,"crm_billing_dashboard",{p_branch:branch,p_start:start,p_end:end}) as Promise<Dashboard|null>,
 rpc(c,token,"crm_pricing_catalog",{p_branch:branch,p_day:catalogDay}) as Promise<Catalog|null>,
 rpc(c,token,"crm_financial_rollup",{p_branches:branches.map(b=>b.branch),p_start:start,p_end:end}) as Promise<Rollup|null>
 ]);
 return d?render(branches,branch,start,end,d,catalog?.services&&catalog?.packages?catalog:null,rollup?.branches?rollup:null,catalogDay):page("<p>Report unavailable. Choose up to 93 days.</p>",400);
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
 }else if(action==="service_version"||action==="package_version"){
  const p_service=f.get("service")??"",p_effective=f.get("effective")??"",p_available=f.get("available")==="yes",p_price=f.get("price")||null;
  if(!/^[a-z0-9-]{1,64}$/.test(p_service)||!date.test(p_effective)||(p_price!==null&&!amount.test(p_price)))return page("<p>Invalid price version.</p>",400);
  const integer=(x:string,min:number,max:number)=>/^\d+$/.test(x)&&Number(x)>=min&&Number(x)<=max;
  if(action==="service_version"){
   const duration=f.get("duration")??"",p_cost=f.get("cost")||null;
   if(!integer(duration,1,1440)||(p_available&&!p_price)||(p_cost!==null&&!amount.test(p_cost)))return page("<p>Invalid service details.</p>",400);
   result=await rpc(c,token,"crm_service_price_version",{p_branch,p_service,p_effective,p_available,p_duration:Number(duration),p_price,p_cost});
  }else{
   const p_package=f.get("package")??"",p_name=f.get("name")?.trim()??"",sessions=f.get("sessions")??"",validity=f.get("validity")??"",p_discount=f.get("discount")??"";
   if(!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(p_package)||!p_name||p_name.length>100||!integer(sessions,1,100)||!integer(validity,1,730)||!p_price||!amount.test(p_discount))return page("<p>Invalid package.</p>",400);
   result=await rpc(c,token,"crm_package_version",{p_branch,p_package,p_effective,p_service,p_name,p_sessions:Number(sessions),p_validity:Number(validity),p_price,p_discount,p_available});
  }
 }else if(action==="package_purchase"){
  const p_client=f.get("client")??"",p_due=f.get("due")??"",[p_package,p_expected_effective]=(f.get("offer")??"").split("|");
  if(!uuid.test(p_client)||!date.test(p_due)||!p_package||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(p_package)||!p_expected_effective||!date.test(p_expected_effective))return page("<p>Invalid package invoice.</p>",400);
  result=await rpc(c,token,"crm_package_purchase",{p_branch,p_id,p_client,p_package,p_expected_effective,p_due});
 }else if(action==="package_balances"){
  const p_client=f.get("client")??"";
  if(!uuid.test(p_client))return page("<p>Invalid client.</p>",400);
  const list=await rpc(c,token,"crm_package_balances",{p_branch,p_client}) as Balance[]|null;
  if(!Array.isArray(list))return page("<p>Package balances unavailable.</p>",403);
  const roles=await rpc(c,token,"crm_billing_branches",{}) as Branch[]|null;
  const operator=roles?.some(b=>b.branch===p_branch&&b.role==="operator");
  return page(`<h2>Client package balances · ${h(p_branch)}</h2>${list.map(x=>`<article><h3>${h(x.package_name)}</h3><p>${h(x.remaining_sessions)} of ${h(x.session_count)} sessions remaining · Expires ${h(x.expires_on)}</p><p>Paid ${cash(x.paid_amount)} · List ${cash(x.list_price)} · Discount ${cash(x.discount)}</p>${operator&&x.remaining_sessions>0&&x.expires_on>=day(new Date())?`<form method="post" action="${path}">${field("branch",p_branch)}${field("id",randomUUID())}${field("purchase",x.id)}${checkbox("confirmed","Session already delivered")}<button name="action" value="package_use">Record session use</button></form>`:""}</article>`).join("")||"<p>No purchased packages for this client.</p>"}<p><a href="${path}?branch=${encodeURIComponent(p_branch)}#packages">Return to packages</a></p>`,200,true);
 }else if(action==="package_use"){
  const p_purchase=f.get("purchase")??"";
  if(!uuid.test(p_purchase)||f.get("confirmed")!=="yes")return page("<p>Confirm session delivery.</p>",400);
  result=await rpc(c,token,"crm_package_use",{p_branch,p_id,p_purchase});
 }else if(action==="expense"){
  const p_category=f.get("category")??"";
  if(!amount.test(p_amount)||p_category.length>50)return page("<p>Invalid expense.</p>",400);
  result=await rpc(c,token,"crm_billing_expense",{p_branch,p_id,p_category,p_amount});
 }
 return result===true?new NextResponse(null,{status:303,headers:{...headers,Location:c.origin+path+"?branch="+encodeURIComponent(p_branch)}}):page('<p>Record not changed. Check authorization, balance and inputs. <a href="/staff/billing">Return to billing</a>.</p>',400);
}
