import { staffPage } from "../../../lib/staff-shell.cjs";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
const path = "/staff/recovery";
const uuid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function config() {
  const url = process.env.STAFF_SUPABASE_URL, key = process.env.STAFF_SUPABASE_PUBLISHABLE_KEY;
  const origin = process.env.STAFF_SITE_ORIGIN, email = process.env.STAFF_RECOVERY_EMAIL?.trim().toLowerCase();
  const uid = process.env.STAFF_RECOVERY_UID;
  if (process.env.STAFF_RECOVERY_ENABLED !== "1" || !url || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
      !key?.startsWith("sb_publishable_") || !origin || !/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/.test(origin) ||
      !email || email.length > 254 || !email.includes("@") || !uid || !uuid.test(uid)) return null;
  return {url,key,origin,email,uid};
}
const unavailable = () => staffPage("Staff recovery","<p>Staff recovery is unavailable.</p>",{status:404});
function form(note="",status=200) {
  return staffPage("Private staff password recovery",`<form class="login" method="post" action="${path}"><p>Copy the reset link from your clinic password recovery email without opening it, or enter its one-time code. Choose a new unique password. This does not sign you into the dashboard or grant access.</p>${note ? '<p class="notice" role="status">'+note+'</p>':""}<label>Recovery link or code<input name="code" type="password" autocomplete="one-time-code" maxlength="2048" required></label><label>New password<input name="password" type="password" autocomplete="new-password" minlength="14" maxlength="128" required></label><label>Confirm new password<input name="confirm" type="password" autocomplete="new-password" minlength="14" maxlength="128" required></label><button>Set new password</button></form>`,{status});
}
type Config = NonNullable<ReturnType<typeof config>>;
async function auth(c:Config,endpoint:string,method:"GET"|"POST"|"PUT",body?:object,token?:string) {
  try {
    const response=await fetch(c.url+endpoint,{method,headers:{apikey:c.key,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
      ...(body?{body:JSON.stringify(body)}:{}),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});
    return response.ok ? (method==="POST"&&endpoint.startsWith("/auth/v1/logout")?true:await response.json()) : null;
  } catch {return null;}
}
async function fields(req:NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") || !req.body) return null;
  const reader=req.body.getReader(), decoder=new TextDecoder();
  let bytes=0, text="";
  try {for(;;) {const {done,value}=await reader.read(); if(done)break;
    bytes+=value.length;if(bytes>4096){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});
  }return new URLSearchParams(text+decoder.decode());}catch{return null;}finally{reader.releaseLock();}
}
function recoveryProof(c:Config, value:string|null|undefined) {
  if(!value||value.length>2048)return null;
  if(/^\d{6,10}$/.test(value))return {email:c.email,token:value,type:"recovery"};
  try {
    const link=new URL(value.trim());
    const hash=link.searchParams.get("token");
    if(link.origin!==c.url||link.pathname!=="/auth/v1/verify"||link.username||link.password||
       link.searchParams.getAll("token").length!==1||link.searchParams.getAll("type").length!==1||
       link.searchParams.get("type")!=="recovery"||!hash||!/^[-_A-Za-z0-9]{16,256}$/.test(hash))return null;
    return {token_hash:hash,type:"recovery"};
  }catch{return null;}
}
export async function GET(){return config()?form():unavailable();}
export async function POST(req:NextRequest){
  const c=config(); if(!c)return unavailable();
  if(req.headers.get("origin")!==c.origin)return staffPage("Staff recovery","<p>Request not allowed.</p>",{status:403});
  const f=await fields(req);
  const code=f?.get("code"),password=f?.get("password"),confirm=f?.get("confirm");
  const proof=recoveryProof(c,code);
  if(!proof||!password||password.length<14||password.length>128||password!==confirm||
      !f||[...f.keys()].some(k=>!["code","password","confirm"].includes(k))||[...f.keys()].length!==3)
    return form("Check the recovery link or code and choose a matching password of at least 14 characters.",400);
  const session=await auth(c,"/auth/v1/verify","POST",proof);
  const token=session?.access_token;
  if(typeof token!=="string"||token.length>3200)return form("Recovery could not be verified. Request a new code from your administrator.",400);
  const user=await auth(c,"/auth/v1/user","GET",undefined,token);
  if(user?.id!==c.uid||user?.email?.trim().toLowerCase()!==c.email||!user?.email_confirmed_at){
    await auth(c,"/auth/v1/logout?scope=local","POST",{},token);
    return form("Recovery could not be verified. Contact your administrator.",403);
  }
  const changed=await auth(c,"/auth/v1/user","PUT",{password},token);
  if(changed?.id!==c.uid){await auth(c,"/auth/v1/logout?scope=local","POST",{},token);return form("The password could not be changed. Request a new code.",400);}
  const revoked=await auth(c,"/auth/v1/logout?scope=global","POST",{},token);
  return staffPage("Password updated",revoked===true?"<p>Your password was changed and existing sessions were signed out. Contact your administrator to finish secure MFA enrollment.</p>":"<p>Your password was changed. Session revocation could not be verified; contact your administrator before enabling dashboard access.</p>");
}
