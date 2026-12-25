import {randomUUID} from "node:crypto";
import {staffPage} from "../../../lib/staff-shell.cjs";
import {NextRequest,NextResponse} from "next/server";
export const dynamic="force-dynamic";
const path="/staff/calendar",cookie="__Host-ellas_staff";
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i,local=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,day=/^\d{4}-\d{2}-\d{2}$/;
const h=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const headers={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
const date=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const time=(d:string)=>new Intl.DateTimeFormat("en-PK",{timeZone:"Asia/Karachi",dateStyle:"medium",timeStyle:"short"}).format(new Date(d));
type Access={branch:string;role:"operator"|"viewer"};
type Calendar={doctors:{id:string;name:string;designation:string}[];windows:{id:string;doctor_id:string;starts_at:string;ends_at:string}[];slots:{id:string;starts_at:string;ends_at:string;booking_id?:string|null;manual_request_id?:string|null}[];requests:{booking_id:string}[];manual_requests?:{id:string;client_id:string}[];appointments:{booking_id?:string|null;manual_request_id?:string|null;slot_id:string;doctor_id:string;starts_at:string;ends_at:string;state:string}[];reminders_enabled:boolean};
function config(){
 const url=process.env.STAFF_SUPABASE_URL,key=process.env.STAFF_SUPABASE_PUBLISHABLE_KEY,origin=process.env.STAFF_SITE_ORIGIN;
 if(process.env.STAFF_CRM_ENABLED!=="1"||process.env.STAFF_CALENDAR_ENABLED!=="1"||!url||!key?.startsWith("sb_publishable_")||!origin||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin))return null;
 return {url,key,origin};
}
type Config=NonNullable<ReturnType<typeof config>>;
async function rpc(c:Config,token:string,name:string,body:object){
 try{const r=await fetch(c.url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});return r.ok?await r.json():null;}catch{return null;}
}
type ManualRequest={id:string;client_id:string;status:string};
type Client={id:string;name:string};
function page(body:string,status=200,authenticated=false){
 return staffPage("Doctor calendar",body,{status,authenticated,active:"/staff/calendar"});
}
function render(access:Access[],branch:string,start:string,end:string,c:Calendar,manual:ManualRequest[],clients:Client[],updated:boolean){
 const operator=access.some(a=>a.branch===branch&&a.role==="operator");
 const doctor=(id:string)=>h(c.doctors.find(d=>d.id===id)?.name??"Assigned clinician");
 const options=c.doctors.map(d=>`<option value="${h(d.id)}">${h(d.name)} · ${h(d.designation)}</option>`).join("");
 const slots=c.slots.filter(s=>!s.booking_id&&!s.manual_request_id&&new Date(s.starts_at).getTime()>Date.now());
 const slotOptions=(v:typeof slots)=>v.map(s=>`<option value="${h(s.id)}">${h(time(s.starts_at))} – ${h(time(s.ends_at))}</option>`).join("");
 const branchField=`<input type="hidden" name="branch" value="${h(branch)}">`;
 const clientOptions=clients.map(x=>`<option value="${h(x.id)}">${h(x.name)} · ${h(x.id)}</option>`).join("");
 const manualBlock=`<section><h2>Staff-created appointment requests</h2><p>Use a consenting existing client in this branch. This does not create a public booking or send an email.</p>${operator&&clientOptions?`<form method="post" action="${path}">${branchField}<input type="hidden" name="request" value="${randomUUID()}"><label>Client<select name="client">${clientOptions}</select></label><label><input type="checkbox" name="consent" value="yes" required> Client agreed to create this appointment request.</label><button name="action" value="manual_create">Create appointment request</button></form>`:""}${manual.map(m=>`<article><strong>${h(m.status)}</strong><p>Client: ${h(clients.find(x=>x.id===m.client_id)?.name??m.client_id)}</p><small>Request reference: ${h(m.id)}</small>${operator&&["new","contacted"].includes(m.status)?`<form method="post" action="${path}">${branchField}<input type="hidden" name="request" value="${h(m.id)}"><input type="hidden" name="expected" value="${h(m.status)}"><input type="hidden" name="action" value="manual_change">${m.status==="new"?'<button name="next" value="contacted">Mark contacted</button>':'<button name="next" value="closed">Close request</button>'}<button name="next" value="cancelled">Cancel request</button></form>`:""}</article>`).join("")||"<p>No staff-created appointment requests.</p>"}</section>`;
 const requestOptions=[...c.requests.map(b=>`<option value="online:${h(b.booking_id)}">Online · ${h(b.booking_id)}</option>`),...(c.manual_requests??[]).map(b=>`<option value="manual:${h(b.id)}">Staff · ${h(clients.find(x=>x.id===b.client_id)?.name??b.id)} · ${h(b.id)}</option>`)].join("");

 return page(`${updated?"<p role='status'>Calendar change saved.</p>":""}<form method="get" action="${path}"><label>Branch<select name="branch">${access.map(a=>`<option${a.branch===branch?" selected":""}>${h(a.branch)}</option>`).join("")}</select></label><label>From<input type="date" name="start" value="${h(start)}"></label><label>To<input type="date" name="end" value="${h(end)}"></label><button>Apply</button></form>
 ${manualBlock}<section><h2>Clinician availability</h2>${operator&&options?`<form method="post" action="${path}">${branchField}<label>Doctor<select name="doctor">${options}</select></label><label>Start<input name="start" type="datetime-local" required></label><label>End<input name="end" type="datetime-local" required></label><button name="action" value="open_window">Open availability</button></form>`:""}${c.windows.map(w=>`<article><strong>${doctor(w.doctor_id)}</strong><p>${h(time(w.starts_at))} – ${h(time(w.ends_at))}</p>${operator?`<form method="post" action="${path}">${branchField}<input type="hidden" name="doctor" value="${h(w.doctor_id)}"><input type="hidden" name="window" value="${h(w.id)}"><button name="action" value="withdraw_window">Withdraw unused window</button></form>`:""}</article>`).join("")||"<p>No availability windows.</p>"}</section>
 <section><h2>Book a contacted request</h2><p>Branch slots are created in the main dashboard. The selected slot must fit the selected doctor's availability; both branch and doctor constraints are checked on save.</p>${operator&&options&&slots.length&&requestOptions?`<form method="post" action="${path}">${branchField}<label>Booking reference<select name="source">${requestOptions}</select></label><label>Doctor<select name="doctor">${options}</select></label><label>Branch slot<select name="slot">${slotOptions(slots)}</select></label><button name="action" value="book">Confirm appointment</button></form>`:"<p>No eligible booking choices or read-only access.</p>"}</section>
 <section><h2>Doctor appointments</h2>${c.appointments.map(a=>{const eligible=slots.filter(s=>c.windows.some(w=>w.doctor_id===a.doctor_id&&new Date(w.starts_at)<=new Date(s.starts_at)&&new Date(w.ends_at)>=new Date(s.ends_at)));const ref=a.manual_request_id??a.booking_id;const origin=a.manual_request_id?"manual":"online";const fields=branchField+`<input type="hidden" name="source" value="${origin}:${h(ref)}"><input type="hidden" name="doctor" value="${h(a.doctor_id)}"><input type="hidden" name="expected" value="${h(a.slot_id)}">`;return `<article><strong>${doctor(a.doctor_id)}</strong><p>${h(time(a.starts_at))} – ${h(time(a.ends_at))} · ${h(a.state)}</p><small>${origin==="manual"?"Staff":"Online"} request: ${h(ref)}</small>${operator&&a.state==="scheduled"?`${eligible.length&&new Date(a.starts_at).getTime()>Date.now()?`<form method="post" action="${path}">${fields}<label>New same-branch slot<select name="slot">${slotOptions(eligible)}</select></label><button name="action" value="reschedule">Reschedule</button></form>`:""}<form method="post" action="${path}">${fields}<button name="action" value="cancelled">Cancel appointment</button> <button name="action" value="closed">Close appointment</button></form>${c.reminders_enabled?`<form method="post" action="${path}">${fields}<button name="action" value="reminder">Queue reference-only reminder</button></form>`:"<p>Reminder queue disabled.</p>"}`:""}</article>`;}).join("")||"<p>No doctor appointments for this period.</p>"}</section>`,200,true);
}
async function small(req:NextRequest){
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();let size=0,text="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}return new URLSearchParams(text+decoder.decode());}catch{return null;}finally{reader.releaseLock();}
}
export async function GET(req:NextRequest){
 const c=config();if(!c)return page("<p>Module unavailable.</p>",404);
 const token=req.cookies.get(cookie)?.value;if(!token)return page("<p>Sign in from the staff dashboard.</p>",401);
 const access=await rpc(c,token,"crm_phase2_access",{}) as Access[]|null;
 if(!Array.isArray(access)||!access.length)return page("<p>Staff access unavailable.</p>",403);
 const branch=req.nextUrl.searchParams.get("branch")??access[0]?.branch,start=req.nextUrl.searchParams.get("start")??date(new Date()),end=req.nextUrl.searchParams.get("end")??date(new Date(Date.now()+14*86400000));
 if(!branch||!access.some(a=>a.branch===branch)||!day.test(start)||!day.test(end))return page("<p>Invalid branch or date range.</p>",400);
 const data=await rpc(c,token,"crm_calendar",{p_branch:branch,p_start:start,p_end:end}) as Calendar|null;
 if(!data)return page("<p>Calendar unavailable; date range may not exceed 32 days.</p>",400);
 const [manual,report]=await Promise.all([rpc(c,token,"crm_manual_list",{p_branch:branch}),rpc(c,token,"crm_dashboard",{p_branch:branch,p_start:start,p_end:end})]) as [ManualRequest[]|null,{clients?:Client[]}|null];
 if(!Array.isArray(manual)||!report||!Array.isArray(report.clients))return page("<p>Manual appointment data unavailable.</p>",403);
 return render(access,branch,start,end,data,manual,report.clients,req.nextUrl.searchParams.get("updated")==="1");
}
export async function POST(req:NextRequest){
 const c=config();if(!c)return page("<p>Module unavailable.</p>",404);
 if(req.headers.get("origin")!==c.origin)return page("<p>Request not allowed.</p>",403);
 const token=req.cookies.get(cookie)?.value;if(!token)return page("<p>Sign in from the staff dashboard.</p>",401);
 const data=await small(req);if(!data)return page("<p>Invalid request.</p>",400);
 const action=data.get("action"),branch=data.get("branch"),doctor=data.get("doctor"),source=data.get("source"),slot=data.get("slot"),expected=data.get("expected"),window=data.get("window"),start=data.get("start"),end=data.get("end");
 const access=await rpc(c,token,"crm_phase2_access",{}) as Access[]|null;
 if(!branch||!Array.isArray(access)||!access.some(a=>a.branch===branch&&a.role==="operator"))return page("<p>Branch unavailable.</p>",403);
 const [kind,ref]=source?.split(":")??[];const validRef=(kind==="manual"||kind==="online")&&!!ref&&uuid.test(ref);
 let ok:unknown;
 if(action==="manual_create"){
  const request=data.get("request"),client=data.get("client");
  if(!request||!client||!uuid.test(request)||!uuid.test(client)||data.get("consent")!=="yes")return page("<p>Invalid request or missing consent.</p>",400);
  ok=await rpc(c,token,"crm_manual_create",{p_branch:branch,p_id:request,p_client:client,p_consent:true});
 }else if(action==="manual_change"){
  const request=data.get("request"),next=data.get("next");
  if(!request||!uuid.test(request)||!expected||!next||!["contacted","closed","cancelled"].includes(next))return page("<p>Invalid request transition.</p>",400);
  ok=await rpc(c,token,"crm_manual_change",{p_branch:branch,p_id:request,p_expected:expected,p_next:next});
 }else if(action==="open_window"||action==="withdraw_window"){
  if(!doctor||!uuid.test(doctor)||(action==="open_window"?(!start||!end||!local.test(start)||!local.test(end)):(!window||!uuid.test(window))))return page("<p>Invalid window.</p>",400);
  ok=await rpc(c,token,"crm_doctor_window",{p_action:action,p_branch:branch,p_doctor:doctor,p_window:window,p_start:start,p_end:end});
 }else if(action==="book"||action==="reschedule"){
  if(!validRef||!doctor||!slot||!uuid.test(doctor)||!uuid.test(slot)||(action==="reschedule"&&(!expected||!uuid.test(expected))))return page("<p>Invalid appointment request.</p>",400);
  ok=await rpc(c,token,kind==="manual"?"crm_manual_doctor_book":"crm_doctor_book",{p_action:action,p_branch:branch,p_doctor:doctor,[kind==="manual"?"p_request":"p_booking"]:ref,p_slot:slot,p_expected_slot:action==="reschedule"?expected:null});
 }else if(action==="reminder"){
  if(!validRef)return page("<p>Invalid reminder request.</p>",400);
  ok=await rpc(c,token,kind==="manual"?"crm_queue_manual_reminder":"crm_queue_reminder",{p_branch:branch,[kind==="manual"?"p_request":"p_booking"]:ref});
 }else if(action==="cancelled"||action==="closed"){
  if(!validRef||!expected||!uuid.test(expected))return page("<p>Invalid outcome.</p>",400);
  // Check the expected current slot before the existing lifecycle transition.
  ok=await rpc(c,token,kind==="manual"?"crm_manual_close":"crm_doctor_close",{p_branch:branch,[kind==="manual"?"p_request":"p_booking"]:ref,p_expected_slot:expected,p_next:action});
 }else return page("<p>Invalid action.</p>",400);
 return ok===true?new NextResponse(null,{status:303,headers:{...headers,Location:c.origin+path+"?updated=1&branch="+encodeURIComponent(branch)}}):page("<p>Change not saved. Recheck capacity, permissions and current status.</p>",400);
}
