const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const hex = /^[a-f0-9]{64}$/;
const encoder = new TextEncoder();
const out = (status,data) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export function command(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const {op,id,key,success}=input;
  const keys=Object.keys(input).sort().join(",");
  if (op==="claim" && keys==="op") return {op};
  if (typeof id!=="string" || !uuid.test(id)) return null;
  if (op==="begin" && keys==="id,key,op" && typeof key==="string" && hex.test(key)) return {op,id,key};
  if (op==="end" && keys==="id,key,op,success" && typeof key==="string" && hex.test(key) && typeof success==="boolean") return {op,id,key,success};
  if (op==="finish" && keys==="id,op,success" && typeof success==="boolean") return {op,id,success};
  return null;
}
export async function handle(request,secret,dispatch,now=Date.now()) {
  if (typeof secret!=="string" || !hex.test(secret)) return out(503,{error:"Unavailable."});
  if (request.method!=="POST") return out(405,{error:"Method not allowed."});
  if (!/^application\/json(?:;|$)/i.test(request.headers.get("content-type")??"")) return out(415,{error:"Unsupported request."});
  const time=request.headers.get("x-booking-time")??"";
  const nonce=request.headers.get("x-booking-nonce")??"";
  const sig=request.headers.get("x-booking-signature")??"";
  if (!/^\d{10}$/.test(time) || Math.abs(Math.floor(now/1000)-Number(time))>60 ||
      !/^[a-f0-9]{32}$/.test(nonce) || !hex.test(sig)) return out(401,{error:"Unauthorized."});
  try {
    const reader=request.body?.getReader();
    if (!reader) return out(400,{error:"Invalid request."});
    const decoder=new TextDecoder("utf-8",{fatal:true});
    let body="",length=0;
    for (;;) {
      const piece=await reader.read();
      if (piece.done) break;
      length+=piece.value.byteLength;
      if(length>512){await reader.cancel();return out(413,{error:"Request too large."});}
      body+=decoder.decode(piece.value,{stream:true});
    }
    body+=decoder.decode();
    const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    const valid=await crypto.subtle.verify("HMAC",key,Uint8Array.from(sig.match(/../g),x=>parseInt(x,16)),encoder.encode("ellas-booking-mail-v1\n"+time+"\n"+nonce+"\n"+body));
    if (!valid) return out(401,{error:"Unauthorized."});
    let op;
    try { op=command(JSON.parse(body)); } catch { /* Invalid JSON. */ }
    if (!op) return out(400,{error:"Invalid request."});
    const rows=await dispatch(nonce,op);
    if(rows===null)return out(409,{error:"Request already used."});
    return out(200,{rows});
  } catch { return out(503,{error:"Unavailable."}); }
}
