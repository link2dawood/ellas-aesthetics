import postgres from "npm:postgres@3.4.8";
import { handle } from "./core.mjs";

const url=Deno.env.get("BOOKING_BRIDGE_DB_URL")??"";
const ca=Deno.env.get("BOOKING_BRIDGE_DB_CA")?.replace(/\\n/g,"\n")??"";
const secret=Deno.env.get("BOOKING_BRIDGE_HMAC_SECRET");
let sql: ReturnType<typeof postgres> | undefined;
try {
  const conn=new URL(url);
  if (["postgres:","postgresql:"].includes(conn.protocol) &&
      /\.(supabase\.co|pooler\.supabase\.com)$/.test(conn.hostname) &&
      /^ellas_booking_mail(?:\.[a-z0-9]+)?$/.test(decodeURIComponent(conn.username)) &&
      conn.password && !conn.search && !conn.hash && conn.pathname==="/postgres" &&
      ca.includes("-----BEGIN CERTIFICATE-----")) {
    sql=postgres(conn.href,{ssl:{ca,rejectUnauthorized:true},prepare:false,max:1,idle_timeout:5,connect_timeout:5});
  }
} catch { /* No opening connection with invalid credentials. */ }
Deno.serve(request => handle(request,sql?secret:undefined,async (nonce:string,op:{op:string,id?:string,key?:string,success?:boolean}) => {
  const client=sql;
  if(!client) throw new Error("Unavailable");
  return await client.begin(async tx => {
    // These are fixed SQL literals with parameter arrays; user input never supplies SQL.
    await tx.unsafe("set local statement_timeout = '5000ms'");
    const [guard] = await tx.unsafe<{ allowed: boolean }[]>(
      "select ell_aesthetics_private.consume_booking_bridge_nonce($1) as allowed", [nonce]);
    if (!guard?.allowed) return null;
    switch(op.op) {
      case "claim": return (await tx.unsafe<{ booking_id: string; customer_email: string | null }[]>(
        "select booking_id,customer_email from ell_aesthetics_private.claim_booking_mail()"
      )).map(r=>({booking_id:r.booking_id,customer_email:r.customer_email}));
      case "begin": return (await tx.unsafe<{ allowed: boolean }[]>(
        "select ell_aesthetics_private.begin_booking_delivery($1::uuid,$2) as allowed", [op.id!,op.key!]
      )).map(r=>({allowed:r.allowed===true}));
      case "end": await tx.unsafe("select ell_aesthetics_private.end_booking_delivery($1::uuid,$2,$3)",[op.id!,op.key!,op.success!]); return [];
      case "finish": await tx.unsafe("select ell_aesthetics_private.finish_booking_mail($1::uuid,$2)",[op.id!,op.success!]); return [];
      default: throw new Error("Unsupported");
    }
  });
}));
