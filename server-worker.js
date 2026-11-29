// Cloudflare Worker (مجاني). بيعمل approve و complete للدفعات عن طريق Pi API.
// المفتاح PI_API_KEY بيتحط كـ Secret في Cloudflare، مش في الكود.
const PI='https://api.minepi.com/v2';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json',...cors}});
export default{
  async fetch(req,env){
    if(req.method==='OPTIONS')return new Response(null,{headers:cors});
    if(req.method!=='POST')return json({ok:true});
    const {pathname}=new URL(req.url);
    let b;try{b=await req.json()}catch{return json({error:'bad json'},400)}
    const id=String(b.paymentId||'');
    if(!/^[A-Za-z0-9_-]{5,80}$/.test(id))return json({error:'bad id'},400);
    const h={'Authorization':'Key '+env.PI_API_KEY,'Content-Type':'application/json'};
    if(pathname==='/approve'){
      const r=await fetch(`${PI}/payments/${id}/approve`,{method:'POST',headers:h});
      return json(await r.json().catch(()=>({})),r.status);
    }
    if(pathname==='/complete'){
      const txid=String(b.txid||'');
      if(!/^[A-Za-z0-9]{10,100}$/.test(txid))return json({error:'bad txid'},400);
      const r=await fetch(`${PI}/payments/${id}/complete`,{method:'POST',headers:h,body:JSON.stringify({txid})});
      return json(await r.json().catch(()=>({})),r.status);
    }
    return json({error:'not found'},404);
  }
};
