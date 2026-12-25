import { NextRequest } from "next/server";
import { staffPage,staffEscape as e,staffHeaders } from "../../../lib/staff-shell.cjs";
const branches=["Multan","Karachi","Bahawalpur"], channels=["email","whatsapp"], purposes=["followup","retention"];
type RpcName="crm_automation_list"|"crm_automation_preference"|"crm_automation_setting"|"crm_automation_plan"|"crm_automation_cancel";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const inside=(v:string|null,options:string[]):v is string=>v!==null&&options.includes(v);
function config(){
 if(process.env.STAFF_CRM_ENABLED!=="1"||process.env.STAFF_AUTOMATION_ENABLED!=="1")return null;
 const url=process.env.STAFF_SUPABASE_URL??"",key=process.env.STAFF_SUPABASE_PUBLISHABLE_KEY??"",origin=process.env.STAFF_SITE_ORIGIN??"";
 return /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)&&/^https:\/\/[a-z0-9.-]+$/.test(origin)?{url,key,origin}:null;
}
function token(req:NextRequest){const t=req.cookies.get("__Host-ellas_staff")?.value;return t&&t.length<=3200&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t)?t:null;}
async function rpc(c:NonNullable<ReturnType<typeof config>>,t:string,name:RpcName,body:object){
 const res=await fetch(c.url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:c.key,Authorization:"Bearer "+t,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!res.ok)throw Error("Request unavailable");return res.json() as Promise<unknown>;
}
function page(body:string,status=200,authenticated=false){return staffPage("Communication planning",body,{status,active:"/staff/automation",authenticated});}
type Row=Record<string,unknown>;
const field=(name:string,label:string,options:string[])=>'<label>'+e(label)+' <select name="'+name+'">'+options.map(v=>'<option>'+e(v)+'</option>').join("")+'</select></label>';
const input=(name:string,value:string)=>'<input type="hidden" name="'+name+'" value="'+e(value)+'">';
function table(rows:Row[],cols:string[]){
 return rows.length?'<table><thead><tr>'+cols.map(c=>'<th scope="col">'+e(c.replaceAll("_"," "))+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(c=>'<td>'+e(r[c])+'</td>').join("")+'</tr>').join("")+'</tbody></table>':'<p class="meta">No records.</p>';
}
function render(branch:string,client:string|null,obj:Record<string,unknown>){
 const rows=(k:string):Row[]=>Array.isArray(obj[k])?obj[k] as Row[]:[];
 const hidden=input("branch",branch),clientHidden=client?input("client",client):"";
 const pairs=field("channel","Channel",channels)+field("purpose","Purpose",purposes);
 const attestation='<label><input type="checkbox" name="attest" value="1"> I confirm explicit, documented permission or approval for the selected purpose.</label>';
 const branchForm='<form method="get" class="actions"><label>Branch <select name="branch">'+branches.map(b=>'<option'+(b===branch?' selected':'')+'>'+e(b)+'</option>').join("")+'</select></label><label>Client reference (optional) <input name="client" value="'+e(client??"")+'" maxlength="36"></label><button>View</button></form>';
 const pref=client?'<section><h2>Consent preferences</h2>'+table(rows("preferences"),["channel","purpose","opted_in","revision","changed_at"])+'<form method="post">'+hidden+clientHidden+pairs+'<label>Current revision (0 for new) <input type="number" required name="expected" min="0" max="999999999" value="0"></label>'+attestation+'<button name="action" value="opt-in">Record opt-in</button><button name="action" value="opt-out">Revoke consent</button></form></section>':'<p class="meta">Enter a client reference to manage channel and purpose-specific consent or plan a message.</p>';
 const schedule=client?'<section><h2>Plan communication</h2><form method="post">'+hidden+clientHidden+pairs+'<label>Schedule (UTC) <input name="schedule" type="datetime-local" required></label><button name="action" value="plan">Queue for review only</button></form></section>':'';
 const queue=rows("queue");
 return '<p class="notice"><strong>Sending disabled.</strong> No Brevo or WhatsApp integration is connected. This workspace records consent and plans messages only; it never sends messages.</p>'+branchForm+'<section><h2>Template approvals</h2>'+table(rows("settings"),["channel","purpose","template_key","enabled"])+'<p class="meta">Supervisor approval only. Approval permits planning, not sending.</p><form method="post">'+hidden+pairs+attestation+'<button name="action" value="enable">Approve for planning</button><button name="action" value="disable">Disable and suppress</button></form></section>'+pref+schedule+'<section><h2>Planning queue</h2>'+table(queue,["id","client_id","channel","purpose","scheduled_for","state"])+queue.filter(q=>q.state==="queued"&&typeof q.id==="string"&&uuid.test(q.id)).map(q=>'<form method="post">'+hidden+input("id",String(q.id))+'<button name="action" value="cancel">Cancel '+e(q.id)+'</button></form>').join("")+'</section><section><h2>Audit history</h2>'+table(rows("events"),["event","client_id","channel","purpose","consent_revision","created_at"])+'</section>';
}
export async function GET(req:NextRequest){
 const c=config(),t=token(req);if(!c)return page("Automation is disabled.",404);if(!t)return page('<a href="/staff">Sign in and verify MFA.</a>',401);
 const branch=req.nextUrl.searchParams.get("branch")??"Multan",client=req.nextUrl.searchParams.get("client")||null;
 if(!inside(branch,branches)||(client&&!uuid.test(client)))return page("Invalid branch or client reference.",400);
 try{const data=await rpc(c,t,"crm_automation_list",{p_branch:branch,p_client:client});
 if(!data||typeof data!=="object"||Array.isArray(data))return page('<p>Access unavailable for this branch. <a href="/staff/automation?branch=Multan">Multan</a> · <a href="/staff/automation?branch=Karachi">Karachi</a> · <a href="/staff/automation?branch=Bahawalpur">Bahawalpur</a></p>',403);
 return page(render(branch,client,data as Record<string,unknown>),200,true);
 }catch{return page("Automation temporarily unavailable.",503);}
}
export async function POST(req:NextRequest){
 const c=config(),t=token(req);if(!c)return page("Automation is disabled.",404);if(!t)return page("Sign in and verify MFA.",401);
 if(req.headers.get("origin")!==c.origin||req.headers.get("content-type")?.split(";")[0]!=="application/x-www-form-urlencoded")return page("Invalid request.",403);
 const reader=req.body?.getReader();if(!reader)return page("Invalid request.",400);
 let size=0;const chunks:Uint8Array[]=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return page("Request too large.",413);}chunks.push(value);}}catch{return page("Invalid request.",400);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const f=new URLSearchParams(new TextDecoder().decode(bytes)),a=f.get("action"),branch=f.get("branch"),client=f.get("client"),channel=f.get("channel"),purpose=f.get("purpose"),attest=f.get("attest")==="1";
 if([...f.keys()].some(k=>!["action","branch","client","channel","purpose","attest","expected","schedule","id"].includes(k)||f.getAll(k).length!==1)||!inside(branch,branches))return page("Invalid request.",400);
 let name:RpcName,body:object;
 if(a==="cancel"){
  const id=f.get("id");if(!id||!uuid.test(id))return page("Invalid queue reference.",400);
  name="crm_automation_cancel";body={p_branch:branch,p_id:id};
 }else{
  if(!inside(channel,channels)||!inside(purpose,purposes))return page("Invalid channel or purpose.",400);
  const template=purpose+"-v1";
  if(a==="enable"||a==="disable"){if(a==="enable"&&!attest)return page("Approval required.",400);name="crm_automation_setting";body={p_branch:branch,p_channel:channel,p_purpose:purpose,p_template:template,p_enable:a==="enable",p_attestation:attest};}
  else {
   if(!client||!uuid.test(client))return page("Invalid client reference.",400);
   if(a==="opt-in"||a==="opt-out"){
    const expected=f.get("expected");if(expected===null||!/^(0|[1-9][0-9]{0,8})$/.test(expected)||(a==="opt-in"&&!attest))return page("Explicit consent and current revision required.",400);
    name="crm_automation_preference";body={p_branch:branch,p_client:client,p_channel:channel,p_purpose:purpose,p_expected:Number(expected),p_optin:a==="opt-in",p_attestation:attest};
   }else if(a==="plan"){
    const schedule=f.get("schedule");if(!schedule||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(schedule))return page("Invalid schedule.",400);
    const d=new Date(schedule+"Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,16)!==schedule||d.getTime()<Date.now()||d.getTime()>Date.now()+30*86400000)return page("Choose a time within the next 30 days.",400);
    name="crm_automation_plan";body={p_branch:branch,p_client:client,p_channel:channel,p_purpose:purpose,p_template:template,p_when:d.toISOString()};
   }else return page("Invalid action.",400);
  }
 }
 try{const ok=await rpc(c,t,name,body);if(ok!==true)return page("Action denied, duplicate, or invalid consent. Refresh the workspace and review permissions.",409);
 return new Response(null,{status:303,headers:{...staffHeaders,Location:"/staff/automation?branch="+encodeURIComponent(branch)+(client&&uuid.test(client)?"&client="+encodeURIComponent(client):"")}});
 }catch{return page("Automation temporarily unavailable.",503);}
}
