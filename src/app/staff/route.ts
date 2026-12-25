import { staffPage } from "../../lib/staff-shell.cjs";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const cookie = "__Host-ellas_staff";
const pending = "__Host-ellas_staff_mfa";
const pendingFactor = "__Host-ellas_staff_mfa_factor";
const uuid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const path = "/staff";
const stateNames: Record<string, string> = {new:"New",contacted:"Contacted",confirmed:"Confirmed",cancelled:"Cancelled",closed:"Closed"};
const transitions: Record<string,string[]> = {new:["contacted","cancelled"],contacted:["cancelled","closed"],confirmed:["cancelled","closed"]};
const h = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
function config() {
  const url = process.env.STAFF_SUPABASE_URL;
  const key = process.env.STAFF_SUPABASE_PUBLISHABLE_KEY;
  const origin = process.env.STAFF_SITE_ORIGIN;
  if (process.env.STAFF_CRM_ENABLED !== "1" || !url || !key?.startsWith("sb_publishable_") || !origin ||
      !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
      !/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin)) return null;
  return {url,key,origin};
}
type Config = NonNullable<ReturnType<typeof config>>;
type Slot = {id:string;branch:string;starts_at:string;ends_at:string;booking_id:string|null;manual_request_id?:string|null};
type Queue = {slots?:Slot[];branches:{branch:string;role:string}[];bookings:{reference:string;branch:string;name:string;email?:string;phone?:string;status:string;created_at:string}[]};
const headers = {
  "Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive",
  "Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff",
  "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
function page(body: string,status=200,authenticated=false) {
 const response=staffPage("Appointment requests",body,{status,authenticated,active:"/staff"});
 return new NextResponse(response.body,{status:response.status,headers:response.headers});
}
function login(note="") {
  return page(`<form class="login" method="post" action="${path}"><input type="hidden" name="action" value="login"><p>Sign in with your clinic-issued account. Staff access is assigned by your clinic administrator.</p>${note ? `<p class="notice" role="status">${h(note)}</p>` : ""}<label>Email<input name="email" type="email" autocomplete="username" required maxlength="254"></label><label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="256"></label><button>Sign in</button></form>`);
}
type Report = { doctors?:{name:string;designation:string;registration_authority?:string;registration_number?:string}[]; followups?:{booking_id:string;status:string;due_date:string}[]; clients:{id:string;source_booking_id:string|null;manual_request_id?:string|null;name:string;email?:string;phone?:string;branch:string}[];services:{name:string;category:string}[];staff:{role:string;count:number}[];kpis:{requests:number;new:number;confirmed:number;cancelled:number};slots:{capacity:number;booked:number}};
type ReportView={report:Report;branch:string;start:string;end:string};
function dashboard(q: Queue, failed=false, view?:ReportView) {
  const slots=q.slots ?? [];
  const operator=(branch:string)=>q.branches.some(a=>a.branch===branch && a.role==="operator");
  const time=(iso:string)=>new Intl.DateTimeFormat("en-PK",{timeZone:"Asia/Karachi",dateStyle:"medium",timeStyle:"short"}).format(new Date(iso));
  const fields=(slot:Slot)=>`<input type="hidden" name="branch" value="${h(slot.branch)}"><input type="hidden" name="slot" value="${h(slot.id)}">`;
  const options=(slots:Slot[])=>slots.map(s=>`<option value="${h(s.id)}">${h(time(s.starts_at))}</option>`).join("");
  const slotPanel=`<section aria-labelledby="slots"><h2 id="slots">Availability slots</h2><p class="meta">Pakistan time · One appointment at a time per branch</p>${q.branches.filter(x=>x.role==="operator").map(x=>`<form class="actions" method="post" action="${path}"><input type="hidden" name="branch" value="${h(x.branch)}"><label>${h(x.branch)} start<input type="datetime-local" name="start" required></label><label>End<input type="datetime-local" name="end" required></label><button name="action" value="create">Add slot</button></form>`).join("")}<ul>${slots.map(s=>`<li><p>${h(s.branch)} · ${h(time(s.starts_at))} to ${h(time(s.ends_at))} · ${s.booking_id||s.manual_request_id?"Booked":"Available"}</p>${operator(s.branch)&&!s.booking_id&&!s.manual_request_id ? `<form method="post" action="${path}">${fields(s)}<button name="action" value="withdraw">Withdraw slot</button></form>` : ""}</li>`).join("")}</ul></section>`;
  const r=view?.report, branch=view?.branch;
  const clientForm=(c?:Report["clients"][number])=>`<form class="actions" method="post" action="${path}"><input type="hidden" name="branch" value="${h(branch)}">${c ? `<input type="hidden" name="id" value="${h(c.id)}">` : ""}<label>Name<input name="name" maxlength="100" required value="${h(c?.name)}"></label><label>Email<input name="email" type="email" maxlength="254" value="${h(c?.email)}"></label><label>Phone<input name="phone" maxlength="16" value="${h(c?.phone)}"></label><label><input name="consent" type="checkbox" value="yes" required style="display:inline;width:auto"> Client agreed to store or update these contact details</label><button name="action" value="client">Save client</button></form>`;
  const overview=r&&view ? `<section id="overview"><h2>Overview</h2><form class="actions" method="get" action="${path}"><label>Branch<select name="branch">${q.branches.map(b=>`<option${b.branch===branch?" selected":""}>${h(b.branch)}</option>`).join("")}</select></label><label>From<input type="date" name="start" value="${h(view.start)}"></label><label>To<input type="date" name="end" value="${h(view.end)}"></label><button>Apply</button></form><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:.6rem">${[["New online",r.kpis.new],["Confirmed online",r.kpis.confirmed],["Cancelled online",r.kpis.cancelled],["Online slot usage",r.slots.capacity?Math.round(100*r.slots.booked/r.slots.capacity)+"%":"—"]].map(([label,value])=>`<article><small>${h(label)}</small><h2>${h(value)}</h2></article>`).join("")}</div></section>` : "";
  const panels=r ? `<section id="clients"><h2>Clients · ${h(branch)}</h2><p>Up to 100 recent client records. Each submitted request starts a separate client record; records are never automatically merged.</p>${operator(branch!)?clientForm():""}${r.clients.map(c=>`<article><strong>${h(c.name)}</strong><p><small>Client reference: ${h(c.id)}</small></p><p>${[c.email,c.phone].filter(Boolean).map(h).join(" · ")}</p>${c.source_booking_id?`<small>Booking: ${h(c.source_booking_id)}</small>`:""}${operator(branch!)?`<details><summary>Edit contact details</summary>${clientForm(c)}</details>`:""}</article>`).join("")}</section><section id="services"><h2>Services catalog</h2><ul>${r.services.map(s=>`<li>${h(s.name)} · ${h(s.category)}</li>`).join("")}</ul></section><section id="reports"><h2>Branch report</h2><p>${h(branch)} · ${h(view?.start)} to ${h(view?.end)} (Pakistan local dates)</p><p>Online requests created: ${r.kpis.requests}; current new: ${r.kpis.new}; confirmed: ${r.kpis.confirmed}; cancelled: ${r.kpis.cancelled}.</p><p>Available slot capacity: ${r.slots.capacity}; online-booked slots: ${r.slots.booked}. Withdrawn slots excluded. Manual appointments use the same capacity but are not included in these online-only totals. See the doctor calendar for current manual and online reservations. No client-level export.</p></section><section id="doctors"><h2>Verified branch doctors</h2>${(r.doctors??[]).map(d=>`<article><strong>${h(d.name)}</strong><p>${h(d.designation)}</p><small>${h(d.registration_authority)} ${h(d.registration_number)}</small></article>`).join("")||"<p>No verified doctors assigned to this branch yet.</p>"}</section><section id="followups"><h2>Follow-ups</h2><p>Staff reminders only; no emails or offers are sent.</p>${(r.followups??[]).map(f=>`<article><small>Booking: ${h(f.booking_id)}</small><p>${h(f.status)} · due ${h(f.due_date)}</p></article>`).join("")||"<p>No follow-ups planned.</p>"}</section><section id="admins"><h2>Staff access</h2><p>Active role counts in your selected branch:</p><ul>${r.staff.map(a=>`<li>${h(a.role)}: ${h(a.count)}</li>`).join("")}</ul><p>Only approved provisioning administrators can add users or assign roles. This interface cannot grant access.</p></section>` : "";
  return page(`${overview}<p>${q.branches.map(x=>h(x.branch)+" ("+h(x.role)+")").join(" · ")}</p>${failed ? '<p class="notice">The status was not changed. Refresh the request and try again.</p>' : ""}<p class="meta">Showing up to 100 recent requests. Verify availability with the customer before marking a request confirmed. Changing status does not send email.</p>${slotPanel}<h2>Requests and client contact details</h2>${q.bookings.map(b=>{
    const allowed = q.branches.some(a=>a.branch===b.branch && a.role==="operator") ? transitions[b.status] : null;
    const candidates=slots.filter(x=>x.branch===b.branch && !x.booking_id&&!x.manual_request_id);
    const booked=slots.find(x=>x.booking_id===b.reference);
    const assign=operator(b.branch)&&b.status==="contacted"&&candidates.length ? `<form class="actions" method="post" action="${path}"><input type="hidden" name="branch" value="${h(b.branch)}"><input type="hidden" name="id" value="${h(b.reference)}"><label>Available slot<select name="slot">${options(candidates)}</select></label><button name="action" value="assign">Confirm appointment in this slot</button></form>` : "";
    const follow=(r?.followups??[]).find(f=>f.booking_id===b.reference);
    const followForm=operator(b.branch)&&b.branch===branch&&["contacted","confirmed","closed"].includes(b.status)?`<form class="actions" method="post" action="${path}"><input type="hidden" name="action" value="followup"><input type="hidden" name="id" value="${h(b.reference)}"><input type="hidden" name="expected" value="${h(follow?.status)}">${follow?.status==="planned"?'<button name="next" value="completed">Complete follow-up</button><button name="next" value="cancelled">Cancel follow-up</button>':'<label>Follow-up date<input type="date" name="due" required></label><button name="next" value="planned">Plan follow-up</button>'}</form>`:"";
    return `<article><h2>${h(b.name)}</h2><p class="meta">${h(b.branch)} · ${h(stateNames[b.status])} · ${h(b.created_at.slice(0,10))}</p><p>${[b.email,b.phone].filter(Boolean).map(h).join(" · ")}</p><p><small>Reference: ${h(b.reference)}</small></p>${booked ? `<p>Confirmed slot: ${h(time(booked.starts_at))}</p>` : ""}${assign}${followForm}${allowed ? `<form class="actions" method="post" action="${path}"><input type="hidden" name="action" value="update"><input type="hidden" name="id" value="${h(b.reference)}"><input type="hidden" name="expected" value="${h(b.status)}"><label>Next status <select name="next">${allowed.map(x=>`<option value="${x}">${stateNames[x]}</option>`).join("")}</select></label><button>Save status</button></form>` : ""}</article>`;
  }).join("") || "<p>No appointment requests for your assigned branches.</p>"}${panels}`,200,true);
}
type Factor={id:string;status:string;factor_type:string};
type AuthUser={id?:string;email?:string;email_confirmed_at?:string;factors?:Factor[]};
const cookieOptions={secure:true,httpOnly:true,sameSite:"strict" as const,path:"/"};
function activeFactors(user:AuthUser|null){
 return Array.isArray(user?.factors) ? user.factors.filter(f=>f && f.factor_type==="totp" && uuid.test(f.id)) : [];
}
function canEnroll(user:AuthUser|null){
 const email=process.env.STAFF_TOTP_ENROLL_EMAIL?.trim().toLowerCase(),id=process.env.STAFF_TOTP_ENROLL_UID;
 return !!email&&!!id&&uuid.test(id)&&user?.id===id&&user.email?.trim().toLowerCase()===email&&typeof user.email_confirmed_at==="string"&&Number.isFinite(Date.parse(user.email_confirmed_at));
}
// Only used after Supabase has cryptographically accepted the token via /user, to shorten the pending window.
function recentPendingToken(token:string){
 try {const parts=token.split(".");if(parts.length!==3)return false;
  const claims=JSON.parse(Buffer.from(parts[1]??"","base64url").toString("utf8"));
  const now=Math.floor(Date.now()/1000);
  return Number.isInteger(claims.iat)&&claims.iat<=now+5&&now-claims.iat<=120&&claims.aal==="aal1";
 }catch{return false;}
}
function setupPrompt(){
 return page(`<form class="login" method="post" action="${path}"><p>Your clinic has approved first-time authenticator setup. Use an authenticator app you control and save your setup key privately.</p><button name="action" value="mfa_enroll">Begin authenticator setup</button></form>`);
}
function mfa(note="",setupKey?:string) {
 const help=setupKey?`<p>In your authenticator app choose manual key entry, account "Ella staff", time-based (TOTP). The setup key is displayed only once. Do not share or save it in chat.</p><p class="notice"><code>${h(setupKey)}</code></p>`:"";
 return page(`<form class="login" method="post" action="${path}"><input type="hidden" name="action" value="mfa"><p>Enter the current six-digit code from your enrolled authenticator app.</p>${help}${note ? `<p class="notice" role="status">${h(note)}</p>` : ""}<label>Authenticator code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button>Verify</button></form><form method="post" action="${path}"><button name="action" value="logout">Start over securely</button></form>`);
}
async function request(c: Config, endpoint: string, body: object | null, token?: string) {
  try {
    const r = await fetch(c.url+endpoint,{method:body === null ? "GET" : "POST",headers:{apikey:c.key,"Content-Type":"application/json",...(token ? {Authorization:"Bearer "+token} : {})},
      body:body === null ? undefined : JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function queue(c: Config,token: string) {
  return await request(c,"/rest/v1/rpc/crm_list",{},token) as Queue|null;
}
function redirect(c: Config) {
  return new NextResponse(null,{status:303,headers:{...headers,Location:c.origin+path}});
}
export async function GET(req: NextRequest) {
  const c=config();
  if (!c) return page("<p>Staff access is unavailable.</p>",404);
  const token=req.cookies.get(cookie)?.value;
  const q=token ? await queue(c,token) : null;
  if (q) {
    const day=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
    const branch=req.nextUrl.searchParams.get("branch") ?? q.branches[0]?.branch;
    const start=req.nextUrl.searchParams.get("start") ?? day(new Date(Date.now()-29*86400000));
    const end=req.nextUrl.searchParams.get("end") ?? day(new Date());
    if(!branch || !q.branches.some(b=>b.branch===branch) || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return page("<p>Invalid report filter.</p>",400);
    const report=await request(c,"/rest/v1/rpc/crm_dashboard",{p_branch:branch,p_start:start,p_end:end},token) as Report|null;
    if(!report) return page("<p>Report unavailable. Choose a valid date range of up to 93 days. <a href='/staff'>Return to dashboard</a>.</p>",400);
    return dashboard(q,false,{report,branch,start,end});
  }
  const result=login(token ? "Sign in again or ask your administrator to confirm your access." : "");
  if(token) result.cookies.set(cookie,"",{secure:true,httpOnly:true,sameSite:"strict",path:"/",maxAge:0});
  return result;
}
async function smallForm(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") || !req.body) return null;
  const reader=req.body.getReader(), decoder=new TextDecoder();
  let size=0, body="";
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>4096) {await reader.cancel();return null;}
      body+=decoder.decode(value,{stream:true});
    }
    return new URLSearchParams(body+decoder.decode());
  } catch {return null;} finally {reader.releaseLock();}
}
export async function POST(req: NextRequest) {
  const c=config();
  if(!c) return page("<p>Staff access is unavailable.</p>",404);
  if(req.headers.get("origin")!==c.origin) return page("<p>Request not allowed.</p>",403);
  const form=await smallForm(req);
  if(!form) return page("<p>Invalid request.</p>",400);
  const action=form.get("action");
  if(action==="login") {
    const email=form.get("email")?.trim(), password=form.get("password");
    if(!email || email.length>254 || !password || password.length>256) return login("Check your sign-in details.");
    const session=await request(c,"/auth/v1/token?grant_type=password",{email,password});
    const token=session?.access_token;
    if(typeof token!=="string" || token.length>3200) return login("Sign-in failed or staff access has not been assigned.");
      const user=await request(c,"/auth/v1/user",null,token) as AuthUser|null;
    if(!user||!recentPendingToken(token))return login("Sign-in failed. Try again.");
    const factors=activeFactors(user);
    const result=factors.some(f=>f.status==="verified") ? mfa() :
     canEnroll(user)&&factors.length===0 ? setupPrompt() : login("Authenticator setup is unavailable. Contact your clinic administrator.");
    if(!factors.some(f=>f.status==="verified")&&!(canEnroll(user)&&factors.length===0)) {
      await request(c,"/auth/v1/logout?scope=local",{},token);
      result.cookies.set(pending,"",{...cookieOptions,maxAge:0});
    } else result.cookies.set(pending,token,{...cookieOptions,maxAge:120});
    result.cookies.set(pendingFactor,"",{...cookieOptions,maxAge:0});
    return result;
  }
  if(action==="mfa_enroll") {
    const token=req.cookies.get(pending)?.value;
    if(!token)return login("Your verification window expired. Sign in again.");
    const user=await request(c,"/auth/v1/user",null,token) as AuthUser|null;
    if(!user||!recentPendingToken(token)||!canEnroll(user)||activeFactors(user).length!==0)
      return login("Authenticator setup is unavailable. Contact your clinic administrator.");
    const factor=await request(c,"/auth/v1/factors",{factor_type:"totp",friendly_name:"Ella staff authenticator"},token);
    const id=factor?.id,secret=factor?.totp?.secret;
    if(typeof id!=="string"||!uuid.test(id)||typeof secret!=="string"||!/^[A-Z2-7]{16,128}={0,6}$/i.test(secret))
      return login("Authenticator setup could not be completed. Contact your clinic administrator.");
    const result=mfa("",secret);
    result.cookies.set(pendingFactor,id,{...cookieOptions,maxAge:120});
    return result;
  }
  if(action==="mfa") {
    const token=req.cookies.get(pending)?.value, code=form.get("code");
    if(!token) return login("Your verification window expired. Sign in again.");
    if(!code || !/^\d{6}$/.test(code)) return mfa("Enter a six-digit code.");
    const user=await request(c,"/auth/v1/user",null,token) as AuthUser|null;
    if(!user||!recentPendingToken(token))return login("Your verification window expired. Sign in again.");
    const factors=activeFactors(user),enrolling=req.cookies.get(pendingFactor)?.value;
    const factor=factors.find(f=>f.status==="verified") ?? (canEnroll(user)&&enrolling&&uuid.test(enrolling)?factors.find(f=>f.status==="unverified"&&f.id===enrolling):undefined);
    if(!factor) return login("No verified authenticator is available. Contact your clinic administrator.");
    const base="/auth/v1/factors/"+factor.id;
    const challenge=await request(c,base+"/challenge",{},token);
    if(!uuid.test(challenge?.id ?? "")) return mfa("Verification could not be completed. Try again later.");
    const session=await request(c,base+"/verify",{challenge_id:challenge.id,code},token);
    const verified=session?.access_token;
    if(typeof verified!=="string" || verified.length>3200 || !(await queue(c,verified))) return mfa("Verification failed or staff access has not been assigned.");
    const result=redirect(c);
    result.cookies.set(pending,"",{...cookieOptions,maxAge:0});
    result.cookies.set(pendingFactor,"",{...cookieOptions,maxAge:0});
    result.cookies.set(cookie,verified,{secure:true,httpOnly:true,sameSite:"strict",path:"/",maxAge:Math.min(600,Math.max(0,Number(session.expires_in)||0))});
    return result;
  }
  if(action==="logout") {
    const current=req.cookies.get(cookie)?.value ?? req.cookies.get(pending)?.value;
    if(current) await request(c,"/auth/v1/logout?scope=local",{},current);
    const result=redirect(c);
    result.cookies.set(cookie,"",{secure:true,httpOnly:true,sameSite:"strict",path:"/",maxAge:0});
    result.cookies.set(pending,"",{...cookieOptions,maxAge:0});
    result.cookies.set(pendingFactor,"",{...cookieOptions,maxAge:0});
    return result;
  }
  const token=req.cookies.get(cookie)?.value;
  if(!token) return redirect(c);
  if(action==="followup") {
    const id=form.get("id"),expected=form.get("expected")||null,next=form.get("next"),due=form.get("due")||null;
    if(!id||!uuid.test(id)||!next||!["planned","completed","cancelled"].includes(next)||(expected&&!["planned","completed","cancelled"].includes(expected))||
      (next==="planned"&&(!due||!/^\d{4}-\d{2}-\d{2}$/.test(due)))) return page("<p>Invalid follow-up.</p>",400);
    const ok=await request(c,"/rest/v1/rpc/crm_followup",{p_id:id,p_expected:expected,p_next:next,p_due:due},token);
    return ok===true?redirect(c):page("<p>Follow-up not updated. <a href='/staff'>Return to dashboard</a>.</p>",400);
  }
  if(action==="client") {
    const id=form.get("id"),branch=form.get("branch"),name=form.get("name")?.trim(),email=form.get("email")?.trim()||null,phone=form.get("phone")?.trim()||null;
    if(!branch || !["Karachi","Multan","Bahawalpur"].includes(branch) || (id && !uuid.test(id)) ||
      !name || name.length>100 || (email&&email.length>254) || (phone&&!/^\+?\d{10,15}$/.test(phone)) || (!email&&!phone) || form.get("consent")!=="yes") return page("<p>Invalid client record or missing consent.</p>",400);
    const ok=await request(c,"/rest/v1/rpc/crm_client_action",{p_branch:branch,p_id:id||null,p_name:name,p_email:email,p_phone:phone,p_consent:true},token);
    if(ok===true) return redirect(c);
    return page("<p>Client record not updated. <a href='/staff'>Return to dashboard</a>.</p>",400);
  }
  if(action==="create" || action==="withdraw" || action==="assign") {
    const branch=form.get("branch"), id=form.get("slot"), booking=form.get("id"), start=form.get("start"), end=form.get("end");
    const local=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    if(!branch || !["Karachi","Multan","Bahawalpur"].includes(branch) ||
       (action==="create" ? !local.test(start ?? "") || !local.test(end ?? "") : !uuid.test(id ?? "")) ||
       (action==="assign" && !uuid.test(booking ?? ""))) return page("<p>Invalid slot request.</p>",400);
    const changed=await request(c,"/rest/v1/rpc/crm_slot_action",{p_action:action,p_branch:branch,p_id:id,p_booking:booking,p_start:start,p_end:end},token);
    if(changed===true) return redirect(c);
    const q=await queue(c,token);
    return q ? dashboard(q,true) : redirect(c);
  }
  const id=form.get("id"), expected=form.get("expected"), next=form.get("next");
  if(action!=="update" || !id || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || !next || !expected || !transitions[expected]?.includes(next)) return page("<p>Invalid request.</p>",400);
  const updated=await request(c,"/rest/v1/rpc/crm_transition",{p_id:id,p_expected:expected,p_next:next},token);
  if(updated===true) return redirect(c);
  const q=await queue(c,token);
  return q ? dashboard(q,true) : redirect(c);
}
