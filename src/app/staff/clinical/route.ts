import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const path="/staff/clinical", cookie="__Host-ellas_staff";
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const branches=["Multan","Karachi","Bahawalpur"];
const kinds=["clinical_record","treatment","clinical_photo","marketing"];
const h=(value:unknown)=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));
const headers={
  "Cache-Control":"private, no-store, max-age=0",
  "X-Robots-Tag":"noindex, nofollow, noarchive",
  "Referrer-Policy":"no-referrer",
  "X-Content-Type-Options":"nosniff",
  "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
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
 sessions:{session_notes:string,created_at:string,followup_due:string|null}[]}[],photos:{phase:string,created_at:string}[]};
async function rpc<T>(c:Config,op:string,token:string,args:object):Promise<T|null>{
  try {
    const r=await fetch(c.url+"/rest/v1/rpc/"+op,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify(args),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
    return r.ok?await r.json() as T:null;
  } catch{return null;}
}
function page(body:string,status=200){
 return new NextResponse(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ella’s | Clinical workspace</title><style>
 *{box-sizing:border-box}body{background:#f4f6f4;color:#202522;font:16px system-ui;margin:0}main{width:min(100% - 2rem,62rem);margin:2rem auto}header{margin-bottom:1.5rem}.brand{font-size:.82rem;letter-spacing:.15em;text-transform:uppercase;color:#465b4f}h1{margin:.5rem 0;font-size:clamp(2rem,5vw,3rem)}section,article{background:white;border:1px solid #d6ded8;border-radius:10px;padding:1.25rem;margin:1rem 0}label{display:block;margin:.7rem 0}input,textarea,select,button{font:inherit;padding:.65rem;border:1px solid #65786a;border-radius:6px}textarea,input:not([type=checkbox]),select{display:block;width:100%;margin-top:.3rem}button{background:#263c30;color:#fff;cursor:pointer;margin:.35rem 0}a{color:#3c5544}.muted{color:#465b4f}.note{white-space:pre-wrap;overflow-wrap:anywhere}.row{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}details{margin:1rem 0}summary{cursor:pointer}
 </style></head><body><main><header><div class="brand">Ella’s Aesthetics · Restricted clinical access</div><h1>Clinical workspace</h1><nav><a href="/staff">Staff dashboard</a> · <a href="${path}">Assigned patients</a></nav></header>${body}</main></body></html>`,
 {status,headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
}
function deny(status=403){return page("<p>Clinical workspace unavailable. Sign in through the staff dashboard and verify access with your clinic administrator.</p>",status);}
function hidden(branch:string,id:string){return `<input type="hidden" name="branch" value="${h(branch)}"><input type="hidden" name="client" value="${h(id)}">`;}
const kindLabel:Record<string,string>={clinical_record:"Clinical record",treatment:"Treatment",clinical_photo:"Private clinical photo",marketing:"Marketing"};
function directory(d:Directory){
 return page(`<p>Showing only active assigned patients (up to 100). The office CRM cannot access clinical notes.</p>${d.branches.map(b=>`<section><h2>${h(b)}</h2>${d.patients.filter(p=>p.branch===b).map(p=>`<form method="post" action="${path}" class="row">${hidden(b,p.client_id)}<span>${h(p.name)}</span><button name="action" value="view">Open private record</button></form>`).join("")||"<p>No assigned patients.</p>"}</section>`).join("")}`);
}
function snapshot(s:Snapshot,id:string,note=""){
 const form=(action:string,contents:string)=>`<form action="${path}" method="post">${hidden(s.branch,id)}${contents}<button name="action" value="${action}">Save ${action==="profile"?"new revision":action}</button></form>`;
 const notes=(legend:string)=>`<label>${legend}<textarea name="notes" maxlength="4000" rows="4" required autocomplete="off"></textarea></label>`;
 const granted=(kind:string)=>s.consents.some(c=>c.kind===kind&&c.granted);
 const date=(iso:string)=>iso.slice(0,10);
 return page(`<p>${h(s.branch)} · ${h(s.patient)}</p>${note?`<p role="status">${h(note)}</p>`:""}<section><h2>Consent history · current decisions</h2><p class="muted">Record the patient’s explicit decision only after verifying the clinic-approved consent document. Clinical photos are private and never authorize marketing.</p><ul>${kinds.map(k=>{const c=s.consents.find(c=>c.kind===k);return `<li>${kindLabel[k]}: ${c?h((c.granted?"Granted":"Withdrawn")+" · "+c.version+" · "+date(c.created_at)):"Not recorded"}</li>`;}).join("")}</ul>${form("consent",`<label>Consent type<select name="kind">${kinds.map(k=>`<option value="${k}">${kindLabel[k]}</option>`).join("")}</select></label><label>Approved form version<input name="version" maxlength="40" required pattern="[a-zA-Z0-9._-]{1,40}"></label><label>Patient decision<select name="decision"><option value="">Select decision</option><option value="grant">Granted</option><option value="withdraw">Withdrawn</option></select></label><label><input type="checkbox" name="attest" value="yes" required> I verified the patient’s decision and document version</label>`)}</section>
 <section><h2>Medical profile</h2>${granted("clinical_record")?(s.profile?`<p class="muted">Recorded ${h(date(s.profile.created_at))}</p><p class="note">${h(s.profile.history)}</p>`:"<p>No profile recorded.</p>")+form("profile",notes("Clinician-recorded history / consultation notes")):"<p>Current clinical record consent is required.</p>"}</section>
 <section><h2>Treatment plans and sessions</h2>${s.plans.map(p=>`<article><h3>${h(s.services.find(x=>x.slug===p.service)?.name??"Service")}</h3><p class="note">${h(p.plan_notes)}</p><h4>Sessions</h4>${p.sessions.map(x=>`<p>${h(date(x.created_at))} · Follow-up ${h(x.followup_due??"not scheduled")}</p><p class="note">${h(x.session_notes)}</p>`).join("")||"<p>No sessions recorded.</p>"}${granted("treatment")&&granted("clinical_record")?form("session",`<input type="hidden" name="plan" value="${h(p.id)}">${notes("Treatment session record")}<label>Clinical follow-up due (optional, Pakistan date)<input name="followup" type="date"></label>`):""}</article>`).join("")}${granted("clinical_record")&&granted("treatment")?form("plan",`<label>Service<select name="service">${s.services.map(x=>`<option value="${h(x.slug)}">${h(x.name)}</option>`).join("")}</select></label>${notes("Clinician’s treatment plan")}`):"<p>Current clinical record and treatment consent are required for new plans or sessions.</p>"}</section>
 <section><h2>Clinical photos</h2><p>Private metadata only. Uploads and downloads are disabled pending the approved storage and consent workflow.</p>${s.photos.map(p=>`<p>${h(p.phase)} · ${h(date(p.created_at))}</p>`).join("")}</section><section><h2>Verified doctors assigned to ${h(s.branch)}</h2>${s.doctors.map(d=>`<p>${h(d.name)} · ${h(d.designation)}</p>`).join("")||"<p>No verified profiles available.</p>"}</section>`);
}
async function smallForm(req:NextRequest){
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder(); let bytes=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>48000){await reader.cancel();return null;}body+=decoder.decode(value,{stream:true});}
 const form=new URLSearchParams(body+decoder.decode());if(new Set(form.keys()).size!==Array.from(form.keys()).length)return null;return form;
 }catch{return null;}finally{reader.releaseLock();}
}
export async function GET(req:NextRequest){
 const c=config();if(!c)return deny(404);
 const token=req.cookies.get(cookie)?.value;if(!token||token.length>3200)return deny();
 const d=await rpc<Directory>(c,"clinical_directory",token,{});return d?directory(d):deny();
}
export async function POST(req:NextRequest){
 const c=config();if(!c)return deny(404);
 if(req.headers.get("origin")!==c.origin)return deny();
 const token=req.cookies.get(cookie)?.value;if(!token||token.length>3200)return deny();
 const f=await smallForm(req);if(!f)return page("<p>Invalid request.</p>",400);
 const branch=f.get("branch")??"",client=f.get("client")??"",action=f.get("action")??"";
 if(!branches.includes(branch)||!uuid.test(client)||!["view","consent","profile","plan","session"].includes(action))return page("<p>Invalid request.</p>",400);
 const args={p_branch:branch,p_client:client};
 if(action==="view"){const s=await rpc<Snapshot>(c,"clinical_snapshot",token,args);return s?snapshot(s,client):deny();}
 const kind=f.get("kind"),version=f.get("version"),decision=f.get("decision"),n=f.get("notes")?.trim()??"",service=f.get("service"),plan=f.get("plan"),followup=f.get("followup")||null;
 const valid=action==="consent"?kinds.includes(kind??"")&&/^[a-zA-Z0-9._-]{1,40}$/.test(version??"")&&["grant","withdraw"].includes(decision??"")&&f.get("attest")==="yes":
   n.length>0&&n.length<=4000&&(action!=="plan"||/^[a-z0-9-]{1,60}$/.test(service??""))&&(action!=="session"||uuid.test(plan??"")&&(!followup||/^\d{4}-\d{2}-\d{2}$/.test(followup)));
 if(!valid)return page("<p>Invalid request or missing consent attestation.</p>",400);
 const ok=await rpc<boolean>(c,"clinical_action",token,{...args,p_action:action,p_kind:action==="consent"?kind:null,p_version:action==="consent"?version:null,
   p_granted:action==="consent"?decision==="grant":null,p_notes:action==="consent"?null:n,p_service:action==="plan"?service:null,p_plan:action==="session"?plan:null,p_followup:action==="session"?followup:null});
 if(ok!==true)return deny();
 // No record ID, medical information, or action result in the URL.
 return new NextResponse(null,{status:303,headers:{...headers,Location:c.origin+path}});
}
