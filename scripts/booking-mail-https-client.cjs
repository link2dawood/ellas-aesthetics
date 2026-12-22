'use strict';
const {createHmac,randomBytes}=require('node:crypto');
const ops=new Map([
  ['select * from ell_aesthetics_private.claim_booking_mail()',()=>({op:'claim'})],
  ['select ell_aesthetics_private.begin_booking_delivery($1,$2) as allowed',([id,key])=>({op:'begin',id,key})],
  ['select ell_aesthetics_private.end_booking_delivery($1,$2,$3)',([id,key,success])=>({op:'end',id,key,success})],
  ['select ell_aesthetics_private.finish_booking_mail($1,$2)',([id,success])=>({op:'finish',id,success})],
]);
function httpsConfig(raw,secret){
  const url=new URL(raw);
  if(url.protocol!=='https:' || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
     url.pathname!=='/functions/v1/booking-mail-bridge'||url.port||url.username||url.password||url.search||url.hash||
     !/^[a-f0-9]{64}$/.test(secret??''))throw Error('Invalid private bridge configuration');
  return {url:url.href,secret};
}
function httpsClient({url,secret},send=fetch){
  return { async connect(){}, async end(){}, async query(query,args=[]){
    const op=ops.get(query);
    if(!op)throw Error('Unsupported booking mail query');
    const body=JSON.stringify(op(args));
    const time=String(Math.floor(Date.now()/1000));
    const nonce=randomBytes(16).toString('hex');
    const signature=createHmac('sha256',secret).update('ellas-booking-mail-v1\n'+time+'\n'+nonce+'\n'+body).digest('hex');
    const response=await send(url,{method:'POST',redirect:'error',headers:{
      'Content-Type':'application/json','x-booking-time':time,'x-booking-nonce':nonce,'x-booking-signature':signature
    },body,signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Private bridge operation failed');
    const result=await response.json();
    if(!Array.isArray(result.rows)||result.rows.length>1)throw Error('Invalid private bridge response');
    return {rows:result.rows};
  }};
}
module.exports={httpsConfig,httpsClient};
