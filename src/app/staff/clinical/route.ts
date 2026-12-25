import { NextRequest } from "next/server";
import { staffPage, staffEscape as h } from "../../../lib/staff-shell.cjs";

export const dynamic = "force-dynamic";
const path="/staff/clinical",cookie="__Host-ellas_staff";
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const branches=["Multan","Karachi","Bahawalpur"];
const kinds:Record<string,string>={clinical_record:"Clinical record",treatment:"Treatment",clinical_photo:"Private clinical photo",marketing:"Marketing"};
function config(){
 const url=process.env.STAFF_SUPABASE_URL,key=process.env.STAFF_SUPABASE_PUBLISHABLE_KEY,origin=process.env.STAFF_SITE_ORIGIN;
 if(process.env.STAFF_CRM_ENABLED!=="1"||process.env.STAFF_CLINICAL_ENABLED!=="1"||!url||!key?.startsWith("sb_publishable_")||!origin||
 !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin))return null;
 return {url,key,origin};
}
type Config=NonNullable<ReturnType<typeof config>>;
type Directory={branches:string[],patients:{client_id:string,name:string,branch:string}[]};
type Snapshot={patient:string,branch:string,consents:{kind:string,version:string,granted:boolean,created_at:string}[],
 doctors:{name:string,designation:string}[],services:{slug:string,name:string}[],
 profile:{history:string,created_at:string}|null,plans:{id:string,service:string,plan_notes:string,created_at:string,
 sessions:{session_notes:string,created_at:string,followup_due:string|null}[]}[]};
async function rpc<T>(c:Config,op:"clinical_directory"|"clinical_snapshot",token:string,args:object):Promise<T|null>{
 try{
  const r=await fetch(c.url+"/rest/v1/rpc/"+op,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+token,"Content-Type":"application/json"},
   body:JSON.stringify(args),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
  return r.ok?await r.json() as T:null;
 }catch{return null;}
}
function deny(status=403){return staffPage("Clinical workspace","<p>Clinical access is unavailable. <a href='/staff'>Sign in to staff workspace</a> and check your clinician and patient assignment with your clinic administrator.</p>",{status});}
const malformed=()=>staffPage("Clinical workspace","<p>Invalid request.</p>",{status:400});
const approved=(body:string)=>staffPage("Clinical workspace",body,{active:path,authenticated:true});
const lockPanel=`<section><h2>Clinical lifecycle</h2><p class="notice" role="status">Read-only access. Structured clinical workflow has not been activated.</p><table><thead><tr><th>Workflow</th><th>Availability</th></tr></thead><tbody><tr><td>Consultation records</td><td>Locked pending access review</td></tr><tr><td>Treatment plans and sessions</td><td>Current records read-only; lifecycle editing locked</td></tr><tr><td>Follow-up outcomes and repeat booking</td><td>Locked pending access review</td></tr><tr><td>Progress photography</td><td>Uploads and viewing disabled</td></tr></tbody></table></section>`;
function directory(d:Directory){
 const valid=d.branches.filter(b=>branches.includes(b));
 if(!valid.length)return deny();
 const patients=d.patients.filter(p=>valid.includes(p.branch)&&uuid.test(p.client_id));
 return approved(`<p class="meta">Assigned patients · ${h(valid.join(" · "))}</p><p>Only verified clinicians with an active account, MFA session and patient assignment can open a clinical record.</p><section><h2>Patient directory</h2>${valid.map(b=>`<h3>${h(b)}</h3>${patients.filter(p=>p.branch===b).map(p=>`<form method="post" action="${path}" class="actions"><input type="hidden" name="branch" value="${h(b)}"><input type="hidden" name="client" value="${h(p.client_id)}"><span>${h(p.name)}</span><button name="action" value="view">Open private record</button></form>`).join("")||"<p>No assigned patients.</p>"}`).join("")}</section>${lockPanel}`);
}
const date=(iso:string)=>typeof iso==="string"?iso.slice(0,10):"";
function snapshot(s:Snapshot){
 const clinicalConsent=s.consents.some(c=>c.kind==="clinical_record"&&c.granted===true);
 return approved(`<p><a href="${path}">← Assigned patients</a></p><p class="meta">${h(s.branch)} · Read-only clinical record</p><h2>${h(s.patient)}</h2>
 <section><h2>Consent decisions</h2><table><thead><tr><th>Type</th><th>Decision</th><th>Version</th><th>Recorded</th></tr></thead><tbody>${Object.entries(kinds).map(([k,label])=>{const c=s.consents.find(c=>c.kind===k);return `<tr><td>${h(label)}</td><td>${c?(c.granted?"Granted":"Withdrawn"):"Not recorded"}</td><td>${h(c?.version??"—")}</td><td>${h(c?date(c.created_at):"—")}</td></tr>`;}).join("")}</tbody></table><p class="meta">No consent updates are available until the clinical workflow is approved.</p></section>
 <section><h2>Medical profile</h2>${clinicalConsent&&s.profile?`<p class="meta">Recorded ${h(date(s.profile.created_at))}</p><p style="white-space:pre-wrap">${h(s.profile.history)}</p>`:"<p>No profile available under current consent.</p>"}</section>
 <section><h2>Treatment record</h2>${(clinicalConsent?s.plans:[]).map(p=>`<article><h3>${h(s.services.find(x=>x.slug===p.service)?.name??"Treatment")}</h3><p class="meta">Recorded ${h(date(p.created_at))}</p><p style="white-space:pre-wrap">${h(p.plan_notes)}</p><h3>Recorded sessions</h3>${p.sessions.map(x=>`<p class="meta">${h(date(x.created_at))} · Follow-up ${h(x.followup_due??"not scheduled")}</p><p style="white-space:pre-wrap">${h(x.session_notes)}</p>`).join("")||"<p>No recorded sessions.</p>"}</article>`).join("")||"<p>No treatment records available under current consent.</p>"}</section>
 <section><h2>Verified branch doctors</h2>${s.doctors.map(d=>`<p>${h(d.name)} · ${h(d.designation)}</p>`).join("")||"<p>No verified profiles available.</p>"}</section>${lockPanel}`);
}
async function smallForm(req:NextRequest){
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder();let bytes=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>2048){await reader.cancel();return null;}body+=decoder.decode(value,{stream:true});}
 const f=new URLSearchParams(body+decoder.decode());if(Array.from(f.keys()).length!==3||new Set(f.keys()).size!==3)return null;return f;
 }catch{return null;}finally{reader.releaseLock();}
}
export async function GET(req:NextRequest){
 const c=config();if(!c)return deny(404);
 const token=req.cookies.get(cookie)?.value;if(!token||token.length>3200)return deny();
 // The database validates signed AAL2, active session and distinct clinician assigned to branch.
 const d=await rpc<Directory>(c,"clinical_directory",token,{});return d?directory(d):deny();
}
export async function POST(req:NextRequest){
 const c=config();if(!c)return deny(404);
 if(req.headers.get("origin")!==c.origin)return deny();
 const token=req.cookies.get(cookie)?.value;if(!token||token.length>3200)return deny();
 const f=await smallForm(req);if(!f)return malformed();
 const branch=f.get("branch")??"",client=f.get("client")??"";
 if(f.get("action")!=="view"||!branches.includes(branch)||!uuid.test(client))return malformed();
 // Exact patient/branch scope and consent are rechecked by the existing database function.
 // No lifecycle RPC is called: its grants are intentionally absent.
 const s=await rpc<Snapshot>(c,"clinical_snapshot",token,{p_branch:branch,p_client:client});
 return s&&s.branch===branch?snapshot(s):deny();
}
