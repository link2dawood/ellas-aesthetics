import {staffPage} from "../../../lib/staff-shell.cjs";
import {NextRequest,NextResponse} from "next/server";
export const dynamic="force-dynamic";
const path="/staff/leads", cookie="__Host-ellas_staff";
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const h=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const headers={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
const next:Record<string,string[]>={new:["contacted","closed"],contacted:["consultation_planned","closed"],consultation_planned:["consultation_completed","closed"],consultation_completed:["converted","closed"]};
const label=(value:string)=>value.replaceAll("_"," ");
type Access={branch:string;role:"operator"|"viewer";coordinator:boolean};
type Lead={id:string;name:string;email?:string;phone?:string;stage:string;converted_client_id?:string};
function config() {
 const url=process.env.STAFF_SUPABASE_URL,key=process.env.STAFF_SUPABASE_PUBLISHABLE_KEY,origin=process.env.STAFF_SITE_ORIGIN;
 if(process.env.STAFF_CRM_ENABLED!=="1"||process.env.STAFF_PHASE2_ENABLED!=="1"||!url||!key?.startsWith("sb_publishable_")||!origin||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin))return null;
 return {url,key,origin};
}
type Config=NonNullable<ReturnType<typeof config>>;
async function rpc(c:Config,token:string,name:string,body:object) {
 try {const r=await fetch(c.url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)}); return r.ok?await r.json():null;}catch{return null;}
}
function page(body:string,status=200,authenticated=false){
 return staffPage("Leads and patient identity",body,{status,authenticated,active:"/staff/leads"});
}
function dashboard(access:Access[], branch:string, leads:Lead[], updated:boolean) {
 const canEdit=access.some(a=>a.branch===branch&&a.role==="operator");
 return page(`${updated ? '<p role="status">Change saved.</p>' : ""}<form method="get" action="${path}"><label>Branch<select name="branch">${access.map(a=>`<option${a.branch===branch?" selected":""}>${h(a.branch)}</option>`).join("")}</select></label><button>Apply</button></form><section><h2>Lead intake</h2><p>Manual contact records only, with consent. No promotional follow-up is automated.</p>${canEdit?`<form method="post" action="${path}"><input type="hidden" name="branch" value="${h(branch)}"><label>Name<input name="name" maxlength="100" required></label><label>Email<input name="email" type="email" maxlength="254"></label><label>Phone<input name="phone" maxlength="16"></label><label><input type="checkbox" name="consent" value="yes" required> The person has explicitly agreed to storing these contact details for consultation coordination.</label><button name="action" value="create">Create lead</button></form>`:"<p>Read-only access.</p>"}${leads.map(l=>`<article><strong>${h(l.name)}</strong><p>${h(l.email)} ${h(l.phone)}</p><p>Status: ${h(label(l.stage))}</p>${l.converted_client_id?`<small>Converted client: ${h(l.converted_client_id)}</small>`:""}${canEdit&&(next[l.stage]?.length)?`<form method="post" action="${path}"><input type="hidden" name="branch" value="${h(branch)}"><input type="hidden" name="id" value="${h(l.id)}"><input type="hidden" name="expected" value="${h(l.stage)}"><label>Next stage<select name="next">${(next[l.stage]??[]).map(s=>`<option value="${h(s)}">${h(label(s))}</option>`).join("")}</select></label>${l.stage==="consultation_completed"?'<label><input type="checkbox" name="consent" value="yes"> Client agreed to create their clinic contact record (required to convert).</label>':""}<button name="action" value="change">Save stage</button></form>`:""}</article>`).join("")||"<p>No leads in this branch.</p>"}</section>${access.filter(a=>a.coordinator).length>=2?`<section><h2>Patient identity linkage</h2><p>Link verified client references only after the patient explicitly agrees. This does not share branch records or merge contacts. Distinct existing identity groups cannot be merged. No global lookup.</p><form method="post" action="${path}"><label>First approved branch client reference<input name="first" required maxlength="36"></label><label>Second approved branch client reference<input name="second" required maxlength="36"></label><label><input type="checkbox" name="consent" value="yes" required> I verified both client identities and recorded the person’s explicit agreement to link their branch identities.</label><button name="action" value="link">Link identity references</button></form></section>`:""}`,200,true);
}
async function form(req:NextRequest) {
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();
 let bytes=0,text="";try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4096){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}return new URLSearchParams(text+decoder.decode());}catch{return null;}finally{reader.releaseLock();}
}
export async function GET(req:NextRequest) {
 const c=config();if(!c)return page("<p>Module unavailable.</p>",404);
 const token=req.cookies.get(cookie)?.value;if(!token)return page("<p>Sign in through the staff dashboard.</p>",401);
 const access=await rpc(c,token,"crm_phase2_access",{}) as Access[]|null;
 if(!Array.isArray(access)||!access.length)return page("<p>Staff access unavailable.</p>",403);
 const branch=req.nextUrl.searchParams.get("branch")??access[0]?.branch;
 if(!branch||!access.some(a=>a.branch===branch))return page("<p>Branch unavailable.</p>",403);
 const leads=await rpc(c,token,"crm_lead_list",{p_branch:branch}) as Lead[]|null;
 return Array.isArray(leads)?dashboard(access,branch,leads,req.nextUrl.searchParams.get("updated")==="1"):page("<p>Branch unavailable.</p>",403);
}
export async function POST(req:NextRequest) {
 const c=config();if(!c)return page("<p>Module unavailable.</p>",404);
 if(req.headers.get("origin")!==c.origin)return page("<p>Request not allowed.</p>",403);
 const token=req.cookies.get(cookie)?.value;if(!token)return page("<p>Sign in through the staff dashboard.</p>",401);
 const data=await form(req);if(!data)return page("<p>Invalid request.</p>",400);
 const action=data.get("action"),branch=data.get("branch"),consent=data.get("consent")==="yes";
 const access=await rpc(c,token,"crm_phase2_access",{}) as Access[]|null;
 if(!Array.isArray(access)||!access.length)return page("<p>Staff access unavailable.</p>",403);
 let ok:unknown;
 if(action==="link") {
  const first=data.get("first"),second=data.get("second");
  if(!first||!second||!uuid.test(first)||!uuid.test(second)||!consent||access.filter(a=>a.coordinator).length<2)return page("<p>Link request not permitted.</p>",400);
  ok=await rpc(c,token,"crm_link_patient_pair",{p_first:first,p_second:second,p_consent:true});
 }else {
  if(!branch||!access.some(a=>a.branch===branch&&a.role==="operator"))return page("<p>Branch unavailable.</p>",403);
  if(action==="create"){
   const name=data.get("name")?.trim(),email=data.get("email")?.trim()||null,phone=data.get("phone")?.trim()||null;
   if(!name||name.length>100||(email&&email.length>254)||(phone&&!/^\+?\d{10,15}$/.test(phone))||(!email&&!phone)||!consent)return page("<p>Invalid lead or no consent.</p>",400);
   ok=await rpc(c,token,"crm_lead_create",{p_branch:branch,p_name:name,p_email:email,p_phone:phone,p_consent:true});
  }else if(action==="change"){
   const id=data.get("id"),expected=data.get("expected"),stage=data.get("next");
   if(!id||!uuid.test(id)||!expected||!stage||!next[expected]?.includes(stage)||(stage==="converted"&&!consent))return page("<p>Invalid transition or no consent.</p>",400);
   ok=await rpc(c,token,"crm_lead_change",{p_branch:branch,p_id:id,p_expected:expected,p_next:stage,p_consent:consent});
  }else return page("<p>Invalid action.</p>",400);
 }
 return ok===true?new NextResponse(null,{status:303,headers:{...headers,Location:c.origin+path+"?updated=1"+(branch?"&branch="+encodeURIComponent(branch):"")}}):page("<p>Change not saved. Check permissions and the current record.</p>",400);
}
