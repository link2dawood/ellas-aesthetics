// Standalone private worker. Never import from the public website. No sending by default.
const { createHmac } = require('node:crypto');
const {httpsConfig,httpsClient} = require('./booking-mail-https-client.cjs');
const validAddress = s => typeof s === 'string' && s.length <= 254 && /^[^\s@<>,;]+@[^\s@.<>;,]+(?:\.[^\s@.<>;,]+)+$/.test(s);
function config(env) {
  if (env.BOOKING_EMAIL_ENABLED !== '1') return null;
  const bridge=env.BOOKING_BRIDGE_URL ? httpsConfig(env.BOOKING_BRIDGE_URL,env.BOOKING_BRIDGE_HMAC_SECRET) : null;
  const db = bridge ? null : new URL(env.BOOKING_DATABASE_URL || '');
  if (db && (!['postgres:','postgresql:'].includes(db.protocol) || !/\.(supabase\.co|pooler\.supabase\.com)$/.test(db.hostname) || !/^ellas_booking_mail(?:\.[a-z0-9]+)?$/.test(decodeURIComponent(db.username)) || !db.password || db.search || db.hash)) throw Error('Restricted database worker connection required');
  const sender=env.BOOKING_SMTP_USER;
  const admin=[...new Set((env.BOOKING_EMAIL_ADMIN_TO||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))];
  if(!validAddress(sender) || !sender.endsWith('@ellasaesthetics.pk') || !env.BOOKING_SMTP_PASSWORD || !admin.length || admin.length>5 || admin.some(x=>!validAddress(x)||!x.endsWith('@ellasaesthetics.pk')) || !env.BOOKING_DELIVERY_SECRET || env.BOOKING_DELIVERY_SECRET.length<32 || (!bridge && !env.BOOKING_DATABASE_CA_PEM)) throw Error('Secure mail settings and approved clinic recipients required');
  return {bridge, db:db?.href, ca:env.BOOKING_DATABASE_CA_PEM?.replace(/\\n/g,'\n'),sender, password:env.BOOKING_SMTP_PASSWORD,admin,key:env.BOOKING_DELIVERY_SECRET};
}
function messages(booking, admin) {
  if (!/^[a-f0-9-]{36}$/i.test(booking.booking_id)) throw Error('Invalid reference');
  const ref = booking.booking_id;
  const result=admin.map(to=>({to,type:'admin',subject:'New appointment request | Ella’s Aesthetics',text:`A new appointment request has been saved. Reference: ${ref}. Review the request using the restricted clinic booking dashboard. No treatment or contact details are included in this email.`}));
  if(validAddress(booking.customer_email)) result.push({to:booking.customer_email,type:'customer',subject:'Appointment request received | Ella’s Aesthetics',text:`Thank you for your appointment request. Reference: ${ref}. Our team will contact you to confirm availability. This is not a confirmed appointment. If you did not make this request or need help, contact support@ellasaesthetics.pk.`});
  return result;
}
async function runOnce(client,transport,cfg) {
  const {rows}=await client.query('select * from ell_aesthetics_private.claim_booking_mail()');
  if(!rows.length) return 'empty';
  const booking=rows[0]; let ok=true;
  try {
    for(const msg of messages(booking,cfg.admin)) {
      const key=createHmac('sha256',cfg.key).update(`${msg.type}:${msg.to.toLowerCase()}`).digest('hex');
      const allowed=await client.query('select ell_aesthetics_private.begin_booking_delivery($1,$2) as allowed',[booking.booking_id,key]);
      if(!allowed.rows[0]?.allowed){ok=false;continue;}
      let sent=false;
      try {const result=await transport.sendMail({from:cfg.sender,to:msg.to,subject:msg.subject,text:msg.text});sent=Array.isArray(result.accepted)&&result.accepted.length===1&&(!result.rejected||result.rejected.length===0);} catch { /* uncertain SMTP outcomes are never automatically retried */ }
      await client.query('select ell_aesthetics_private.end_booking_delivery($1,$2,$3)',[booking.booking_id,key,sent]);
      if(!sent)ok=false;
    }
  } catch {ok=false;}
  await client.query('select ell_aesthetics_private.finish_booking_mail($1,$2)',[booking.booking_id,ok]);
  return ok?'sent':'needs_review';
}
async function main() {
  const cfg=config(process.env);if(!cfg){console.log('Booking mail disabled.');return;}
  const {Client}=require('pg');const nodemailer=require('nodemailer');
  const client=cfg.bridge ? httpsClient(cfg.bridge) : new Client({connectionString:cfg.db,ssl:{ca:cfg.ca,rejectUnauthorized:true},connectionTimeoutMillis:5000,query_timeout:10000});
  const transport=nodemailer.createTransport({host:'mail.ellasaesthetics.pk',port:465,secure:true,auth:{user:cfg.sender,pass:cfg.password},tls:{rejectUnauthorized:true},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000});
  await client.connect();try {await transport.verify();for(let i=0;i<10;i++){const state=await runOnce(client,transport,cfg);console.log('Booking mail:',state);if(state==='empty')break;}}finally{transport.close();await client.end();}
}
if(require.main===module)main().catch(()=>{console.error('Private worker failed; review operational setup without logging customer details.');process.exitCode=1;});
module.exports={config,messages,runOnce};
