import {randomUUID} from "node:crypto";
import {NextRequest} from "next/server";
import {staffPage,staffEscape as h,staffHeaders} from "../../../lib/staff-shell.cjs";
export const dynamic="force-dynamic";
const path="/staff/inventory", branches=["Multan","Karachi","Bahawalpur"], cookie="__Host-ellas_staff";
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, sku=/^[A-Z0-9][A-Z0-9._-]{0,39}$/, qty=/^\d{1,9}(\.\d{1,3})?$/, money=/^\d{1,12}(\.\d{1,2})?$/, date=/^\d{4}-\d{2}-\d{2}$/;
const units=["unit","ml","g","bottle","pack","box","pair","kit"];
const movements:Record<string,string>={"receipt:delivery":"Receive delivery","usage:clinic-consumption":"Record clinic usage","adjustment_in:stock-count":"Stock count increase","adjustment_out:stock-count":"Stock count decrease","adjustment_out:damage":"Damaged stock","adjustment_out:expiry":"Expired stock","adjustment_out:supplier-return":"Return to supplier"};
type Product={id:string;sku:string;name:string;unit:string};
type Supplier={id:string;name:string};
type Catalog={role:"viewer"|"operator";cost_access:boolean;catalog_admin:boolean;products:Product[];suppliers:Supplier[];has_more_products:boolean;has_more_suppliers:boolean};
type Report={role:"viewer"|"operator";cost_access:boolean;stock:(Product&{on_hand:string;used_in_period:string})[];has_more_stock:boolean;recent_movements:{id:string;sku:string;unit:string;kind:string;reason:string;quantity:string;balance_after:string;recorded_cost_pkr:string|null;supplier_name:string|null;occurred_at:string}[];movement_count:number;recorded_costs:{known_receipt_cost_pkr:string;known_usage_cost_pkr:string;unpriced_receipt_count:number;unpriced_usage_count:number}|null};
function config(){
 const url=process.env.STAFF_SUPABASE_URL,key=process.env.STAFF_SUPABASE_PUBLISHABLE_KEY,origin=process.env.STAFF_SITE_ORIGIN;
 if(process.env.STAFF_CRM_ENABLED!=="1"||process.env.STAFF_INVENTORY_ENABLED!=="1"||!url||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key?.startsWith("sb_publishable_")||!origin||!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin))return null;
 return {url,key,origin};
}
type Config=NonNullable<ReturnType<typeof config>>;
async function rpc<T>(c:Config,token:string,op:string,body:object):Promise<T|null>{
 try{const res=await fetch(c.url+"/rest/v1/rpc/"+op,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});return res.ok?await res.json() as T:null;}catch{return null;}
}
const page=(body:string,status=200,authenticated=false)=>staffPage("Inventory",body,{status,active:path,authenticated});
const day=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const field=(name:string,value:string)=>'<input type="hidden" name="'+h(name)+'" value="'+h(value)+'">';
const form=(action:string,branch:string)=>field("action",action)+field("branch",branch)+field("id",randomUUID());
const href=(branch:string,params:Record<string,string>={})=>path+"?"+new URLSearchParams({branch,...params}).toString();
const cell=(v:unknown)=>'<td>'+h(v)+'</td>';
const table=(head:string[],rows:string[],empty:string)=>rows.length?'<table><thead><tr>'+head.map(x=>'<th scope="col">'+h(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table>':'<p class="meta">'+h(empty)+'</p>';
function render(allowed:string[],branch:string,start:string,end:string,c:Catalog,r:Report,cursors:{product:string; supplier:string; stock:string},notice:string){
 const products=c.products.map(p=>'<option value="'+h(p.id)+'">'+h(p.sku+" · "+p.name+" ("+p.unit+")")+'</option>').join("");
 const suppliers=c.suppliers.map(s=>'<option value="'+h(s.id)+'">'+h(s.name)+'</option>').join("");
 const base={start,end,...(cursors.product?{product_after:cursors.product}:{}),...(cursors.supplier?{supplier_after:cursors.supplier}:{}),...(cursors.stock?{stock_after:cursors.stock}:{})};
 const nav=(text:string,params:Record<string,string>)=>'<a href="'+h(href(branch,{...base,...params}))+'">'+h(text)+'</a>';
 return page((notice?'<p class="notice" role="status">'+h(notice)+'</p>':"")+
 '<form class="actions" method="get" action="'+path+'"><label>Clinic<select name="branch">'+allowed.map(b=>'<option'+(b===branch?' selected':'')+'>'+h(b)+'</option>').join("")+'</select></label><label>From<input required type="date" name="start" value="'+h(start)+'"></label><label>Through<input required type="date" name="end" value="'+h(end)+'"></label><button>Apply filters</button></form><p class="meta">'+h(branch)+' · Pakistan local dates · '+h(c.role)+(c.cost_access?' · Cost access':'')+'</p>'+
 '<section><h2>Stock on hand</h2><p>Current quantity and recorded usage in the selected date range; quantities are not combined across units.</p>'+
 table(["SKU","Product","Unit","On hand","Used in period"],r.stock.map(p=>'<tr>'+[p.sku,p.name,p.unit,p.on_hand,p.used_in_period].map(cell).join("")+'</tr>'),"No stock recorded for this clinic.")+
 (r.has_more_stock&&r.stock.length?nav("Next stock page",{stock_after:r.stock.at(-1)!.sku}):"")+(cursors.stock?" · "+nav("First stock page",{stock_after:""}):"")+'</section>'+
 (c.role==="operator"&&c.products.length?'<section><h2>Record movement</h2><p>Enter a completed stock movement. Each operation has a unique reference; repeated submission with the same reference does not duplicate it.</p><form method="post" action="'+path+'">'+form("movement",branch)+'<label>Product<select name="product" required><option value="">Choose product</option>'+products+'</select></label><label>Movement<select name="movement" required>'+Object.entries(movements).map(([v,l])=>'<option value="'+h(v)+'">'+h(l)+'</option>').join("")+'</select></label><label>Quantity<input name="quantity" inputmode="decimal" pattern="[0-9]{1,9}([.][0-9]{1,3})?" maxlength="13" required></label><label>Supplier (delivery only, optional)<select name="supplier"><option value="">None</option>'+suppliers+'</select></label>'+
 (c.cost_access?'<label>Actual total movement cost, PKR (receipt or usage only, optional)<input name="cost" inputmode="decimal" maxlength="15" pattern="[0-9]{1,12}([.][0-9]{1,2})?"></label>':'')+
 '<button>Record movement</button></form></section>':c.role==="operator"?'<p class="meta">Add or request an inventory product before recording a movement.</p>':'')+
 '<section><h2>Movement history</h2><p class="meta">'+h(r.movement_count)+' matching movements · up to 200 most recent</p>'+
 (c.cost_access&&r.recorded_costs?'<p>Known delivery cost: PKR '+h(r.recorded_costs.known_receipt_cost_pkr)+' · Known usage cost: PKR '+h(r.recorded_costs.known_usage_cost_pkr)+'</p><p class="meta">Without cost: '+h(r.recorded_costs.unpriced_receipt_count)+' receipts, '+h(r.recorded_costs.unpriced_usage_count)+' usage records. Inventory costs do not post financial expenses.</p>':'')+
 table(["Date","Product","Movement","Quantity","Balance","Supplier",...(c.cost_access?["Recorded cost (PKR)"]:[])],r.recent_movements.map(m=>'<tr>'+[m.occurred_at,m.sku,movements[m.kind+":"+m.reason]??m.kind,m.quantity+" "+m.unit,m.balance_after,m.supplier_name??"—",...(c.cost_access?[m.recorded_cost_pkr??"—"]:[])].map(cell).join("")+'</tr>'),"No movements in this period.")+'</section>'+
 '<section><h2>Product catalog</h2>'+table(["SKU","Product","Unit"],c.products.map(p=>'<tr>'+[p.sku,p.name,p.unit].map(cell).join("")+'</tr>'),"No catalog products yet.")+
 (c.has_more_products&&c.products.length?nav("Next product page",{product_after:c.products.at(-1)!.sku}):"")+(cursors.product?" · "+nav("First product page",{product_after:""}):"")+
 (c.catalog_admin?'<details><summary>Add product</summary><form method="post" action="'+path+'">'+form("product",branch)+'<label>SKU<input required name="sku" maxlength="40" pattern="[A-Z0-9][A-Z0-9._-]{0,39}"></label><label>Item name<input required name="name" maxlength="100"></label><label>Unit<select name="unit">'+units.map(u=>'<option>'+h(u)+'</option>').join("")+'</select></label><button>Add product</button></form></details>':'')+'</section>'+
 '<section><h2>Clinic suppliers</h2>'+table(["Supplier","Reference"],c.suppliers.map(s=>'<tr>'+[s.name,s.id].map(cell).join("")+'</tr>'),"No suppliers linked to this clinic.")+
 (c.has_more_suppliers&&c.suppliers.length?nav("Next supplier page",{supplier_after:c.suppliers.at(-1)!.id}):"")+(cursors.supplier?" · "+nav("First supplier page",{supplier_after:""}):"")+
 (c.catalog_admin?'<details><summary>Add supplier</summary><form method="post" action="'+path+'">'+form("supplier",branch)+'<label>Business name only<input required name="name" maxlength="100"></label><p>No contact or payment details.</p><button>Add supplier to catalog</button></form></details>':'')+
 (c.catalog_admin&&c.role==="operator"?'<details><summary>Link existing supplier to clinic</summary><form method="post" action="'+path+'">'+form("link",branch)+'<label>Supplier reference<input required name="supplier" maxlength="36"></label><button>Link supplier</button></form></details>':'')+'</section>',200,true);
}
export async function GET(req:NextRequest){
 const c=config();if(!c)return page("<p>Inventory unavailable.</p>",404);const token=req.cookies.get(cookie)?.value;
 if(!token)return page('<p><a href="/staff">Sign in</a> to access authorized inventory.</p>',401);
 const q=req.nextUrl.searchParams, chosen=q.get("branch");
 if(chosen&&!branches.includes(chosen))return page("<p>Invalid clinic.</p>",400);
 const start=q.get("start")??day(new Date(Date.now()-29*86400000)),end=q.get("end")??day(new Date());
 const product=q.get("product_after")??"",supplier=q.get("supplier_after")??"",stock=q.get("stock_after")??"";
 if(!date.test(start)||!date.test(end)||(product&&!sku.test(product))||(supplier&&!uuid.test(supplier))||(stock&&!sku.test(stock)))return page("<p>Invalid filters.</p>",400);
 const available=await Promise.all(branches.map(async b=>({branch:b,catalog:await rpc<Catalog>(c,token,"crm_inventory_catalog",{p_branch:b,p_after_sku:null,p_after_supplier:null})})));
 const allowed=available.filter(a=>a.catalog?.role==="viewer"||a.catalog?.role==="operator").map(a=>a.branch);
 if(!allowed.length)return page("<p>No active inventory permission.</p>",403);
 const branch=chosen??allowed[0]!;if(!allowed.includes(branch))return page("<p>Clinic not authorized.</p>",403);
 const catalog=product||supplier?await rpc<Catalog>(c,token,"crm_inventory_catalog",{p_branch:branch,p_after_sku:product||null,p_after_supplier:supplier||null}):available.find(a=>a.branch===branch)?.catalog;
 const report=await rpc<Report>(c,token,"crm_inventory_report",{p_branch:branch,p_start:start,p_end:end,p_after_sku:stock||null});
 if(!catalog||!report)return page("<p>Report unavailable. Use a valid date range of up to 93 days.</p>",400);
 const notice=q.get("saved")==="1"?"Saved successfully.":"";return render(allowed,branch,start,end,catalog,report,{product,supplier,stock},notice);
}
async function smallForm(req:NextRequest){
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();let size=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return null;}body+=decoder.decode(value,{stream:true});}return new URLSearchParams(body+decoder.decode());}catch{return null;}finally{reader.releaseLock();}
}
export async function POST(req:NextRequest){
 const c=config();if(!c)return page("<p>Inventory unavailable.</p>",404);
 if(req.headers.get("origin")!==c.origin)return page("<p>Request not allowed.</p>",403);
 const token=req.cookies.get(cookie)?.value;if(!token)return page("<p>Sign in required.</p>",401);
 const f=await smallForm(req);if(!f)return page("<p>Invalid request.</p>",400);
 const get=(n:string)=>f.get(n)??"",branch=get("branch"),id=get("id"),action=get("action");
 if(!branches.includes(branch)||!uuid.test(id))return page("<p>Invalid request.</p>",400);
 const cat=await rpc<Catalog>(c,token,"crm_inventory_catalog",{p_branch:branch,p_after_sku:null,p_after_supplier:null});
 if(!cat||(cat.role!=="viewer"&&cat.role!=="operator"))return page("<p>Clinic not authorized.</p>",403);
 let op:string,body:object;
 if(action==="movement"&&cat.role==="operator"){
  const product=get("product"),quantity=get("quantity"),m=get("movement"),supplier=get("supplier"),cost=get("cost"),[kind,reason]=m.split(":");
  if(!uuid.test(product)||!qty.test(quantity)||Number(quantity)<=0||!Object.hasOwn(movements,m)||(supplier&&(!uuid.test(supplier)||kind!=="receipt"))||(cost&&(!cat.cost_access||!money.test(cost)||!["receipt","usage"].includes(kind!))))return page("<p>Invalid movement.</p>",400,true);
  op="crm_inventory_record";body={p_branch:branch,p_id:id,p_product:product,p_kind:kind,p_reason:reason,p_quantity:quantity,p_supplier:supplier||null,p_recorded_cost_pkr:cost||null};
 }else if(action==="product"&&cat.catalog_admin){
  const code=get("sku"),name=get("name").trim(),unit=get("unit");
  if(!sku.test(code)||!name||name.length>100||!units.includes(unit))return page("<p>Invalid product.</p>",400,true);
  op="crm_inventory_add_product";body={p_id:id,p_sku:code,p_name:name,p_unit:unit};
 }else if(action==="supplier"&&cat.catalog_admin){
  const name=get("name").trim();if(!name||name.length>100)return page("<p>Invalid supplier name.</p>",400,true);
  op="crm_inventory_add_supplier";body={p_id:id,p_name:name};
 }else if(action==="link"&&cat.catalog_admin&&cat.role==="operator"){
  const supplier=get("supplier");if(!uuid.test(supplier))return page("<p>Invalid supplier reference.</p>",400,true);
  op="crm_inventory_link_supplier";body={p_branch:branch,p_supplier:supplier};
 }else return page("<p>Operation not authorized.</p>",403);
 const saved=await rpc<boolean>(c,token,op,body);
 if(saved===null)return page('<p>The result could not be verified. Retry this exact operation to avoid a duplicate.</p><form method="post" action="'+path+'">'+Array.from(f.entries()).map(([k,v])=>field(k,v)).join("")+'<button>Retry same operation</button></form><p><a href="'+h(href(branch))+'">Return without retrying</a></p>',503,true);
 if(saved!==true)return page('<p>Operation rejected: check branch authorization, stock bounds or the entered values.</p><a href="'+h(href(branch))+'">Return to inventory</a>',409,true);
 if(action==="supplier")return page('<p class="notice">Supplier added to the catalog.</p><p>Supplier reference: <strong>'+h(id)+'</strong></p>'+(cat.role==="operator"?'<form method="post" action="'+path+'">'+form("link",branch)+field("supplier",id)+'<button>Link to '+h(branch)+'</button></form>':"")+'<a href="'+h(href(branch))+'">Return to inventory</a>',200,true);
 return new Response(null,{status:303,headers:{...staffHeaders,Location:href(branch,{saved:"1"})}});
}
