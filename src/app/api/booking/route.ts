import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { parseBooking } from "@/lib/booking-intake";
export const dynamic = "force-dynamic";
const json = (status: number, data: object) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
function settings() {
  const origin=process.env.BOOKING_ORIGIN, endpoint=process.env.SUPABASE_URL, key=process.env.SUPABASE_SECRET_KEY, rateSecret=process.env.BOOKING_RATE_SECRET;
  if(process.env.BOOKING_ENABLED!=="1" || !origin || !endpoint || !key?.startsWith("sb_secret_") || !rateSecret || rateSecret.length<32) return null;
  try { const url=new URL(endpoint); if(url.protocol!=="https:" || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) || url.username || url.password || url.port || url.pathname!=="/" || url.search || url.hash) return null;
    return {origin,url,key,rateSecret}; } catch { return null; }
}
export async function GET(){return json(200,{enabled:!!settings(),drafts:!!settings() && process.env.BOOKING_DRAFTS_ENABLED==="1"});}
export async function POST(request: Request) {
  const config=settings(); if(!config) return json(503,{error:"Booking storage unavailable."});
  if (request.headers.get("origin") !== config.origin || !/^application\/json(?:;|$)/i.test(request.headers.get("content-type") ?? "")) return json(403,{error:"Request not allowed."});
  // Only trust the edge-owned IP header on the deployed platform; local staging must opt in.
  const ip=process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : process.env.BOOKING_LOCAL_TEST==="1" && /^http:\/\/127\.0\.0\.1:\d+$/.test(config.origin) ? "127.0.0.1" : undefined;
  if(!ip || !isIP(ip)) return json(503,{error:"Booking storage unavailable."});
  let row;
  try {
    const reader = request.body?.getReader(); if (!reader) return json(400,{error:"Invalid booking."});
    const decoder=new TextDecoder(); let bytes=0, body="";
    while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>2048){await reader.cancel();return json(413,{error:"Request too large."});}body+=decoder.decode(part.value,{stream:true});}
    row=parseBooking(JSON.parse(body+decoder.decode()));
  } catch { return json(400,{error:"Invalid booking."}); }
  if(!row || (row.state==="draft" && process.env.BOOKING_DRAFTS_ENABLED!=="1")) return json(400,{error:"Invalid booking."});
  const hash=(kind:string,value:string)=>createHmac("sha256",config.rateSecret).update(`${kind}:${value}`).digest("hex");
  try {
    const response=await fetch(new URL("/rest/v1/booking_intake?on_conflict=id,state",config.url),{
      method:"POST",headers:{apikey:config.key,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=minimal"},
      body:JSON.stringify({...row,network_rate_key:hash("network",ip),contact_rate_key:hash("contact",row.email||row.phone||"")}),cache:"no-store",signal:AbortSignal.timeout(5000)
    });
    if(response.ok) return json(202,{ok:true,reference:row.id});
    if(response.status===400) {
      // Only the database's explicit rate-limit exception means throttled.
      const result: unknown = await response.json().catch(()=>null);
      if(result && typeof result === "object" && "code" in result && result.code === "P0001")
        return json(429,{error:"Request could not be accepted. Please wait or contact the clinic."});
    }
  } catch { /* Do not log contact data, credentials or remote response bodies. */ }
  return json(502,{error:"Booking could not be saved."});
}
