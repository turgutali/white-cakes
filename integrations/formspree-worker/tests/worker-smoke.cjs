const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
globalThis.crypto = webcrypto;

async function main() {
  const {default: worker} = await import('../worker.js');
  const env = {FORMSPREE_SIGNING_SECRET:'test-signing-secret',APPS_SCRIPT_INTAKE_URL:'https://script.google.com/macros/s/test/exec',APPS_SCRIPT_INTAKE_TOKEN:'t'.repeat(40)};
  let downstreamCalls=0,lastForwarded=null,downstreamStatus=200,downstreamBody={ok:true,duplicate:false};
  globalThis.fetch=async(url,options)=>{downstreamCalls++;assert.equal(url,env.APPS_SCRIPT_INTAKE_URL);lastForwarded=JSON.parse(options.body);return new Response(JSON.stringify(downstreamBody),{status:downstreamStatus,headers:{'content-type':'application/json'}})};
  const sign=async(raw,timestamp=Math.floor(Date.now()/1000))=>{
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.FORMSPREE_SIGNING_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const bytes=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${timestamp}.${raw}`));
    const hex=[...new Uint8Array(bytes)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
    return `t=${timestamp},v1=${hex}`;
  };
  const request=async(payload,{signature=true,timestamp,declaredLength}={})=>{
    const raw=typeof payload==='string'?payload:JSON.stringify(payload),headers={'content-type':'application/json','content-length':String(declaredLength??Buffer.byteLength(raw))};
    if(signature)headers['Formspree-Signature']=await sign(raw,timestamp);
    return worker.fetch(new Request('https://relay.example/',{method:'POST',headers,body:raw}),env);
  };
  assert.equal((await worker.fetch(new Request('https://relay.example/'),env)).status,405);
  assert.equal((await worker.fetch(new Request('https://relay.example/',{method:'POST',body:'{}'}),{})).status,503);
  assert.equal((await request({form:'xjywgqvq',submission:{}},{signature:false})).status,401);
  assert.equal((await request({form:'xjywgqvq',submission:{}},{timestamp:Math.floor(Date.now()/1000)-600})).status,401);
  assert.equal((await request({submission:{name:'No form ID'}})).status,403);
  assert.equal((await request({form:'other123',submission:{name:'Wrong form'}})).status,403);
  assert.equal(downstreamCalls,0);

  const honeypot=await request({form:'https://formspree.io/f/xjywgqvq',submission:{_gotcha:'bot',name:'Spam'}});
  assert.equal(honeypot.status,200);assert.equal(await honeypot.text(),'ok');assert.equal(downstreamCalls,0);

  const valid=await request({form:'https://formspree.io/f/xjywgqvq',submission:{name:'Jamie Doe',phone:'+639123456789',email:'jamie@example.com',cake:'Bouquet Cake',size:'8"',flavor:'Ube',date:'2026-12-10',fulfillment:'delivery',address:'Cebu City',message:'Happy birthday',icing_color:'Ivory',decoration_color:'Blush',design_description:'Piped roses',notes:'Call on arrival',photo:{url:'https://images.example/cake.jpg'}}});
  assert.equal(valid.status,200);assert.equal(await valid.text(),'ok');assert.equal(downstreamCalls,1);
  assert.equal(lastForwarded.token,env.APPS_SCRIPT_INTAKE_TOKEN);assert.match(lastForwarded.record.sourceId,/^[a-f0-9]{64}$/);assert.equal(lastForwarded.record.formId,'xjywgqvq');assert.equal(lastForwarded.record.customerName,'Jamie Doe');assert.equal(lastForwarded.record.product,'Bouquet/Tulle Cake');assert.equal(lastForwarded.record.size,'8"');assert.equal(lastForwarded.record.flavor,'Ube');assert.equal(lastForwarded.record.dueDate,'2026-12-10');assert.equal(lastForwarded.record.fulfillment,'Delivery');assert.equal(lastForwarded.record.photoUrl,'https://images.example/cake.jpg');assert.equal(Object.hasOwn(lastForwarded,'raw'),false);

  downstreamBody={ok:true,duplicate:true};
  const duplicate=await request({form:'xjywgqvq',submission:{name:'Jamie Doe'}});
  assert.equal(duplicate.status,200);assert.equal(await duplicate.text(),'duplicate accepted');
  downstreamStatus=500;
  assert.equal((await request({form:'xjywgqvq',submission:{name:'Retry'}})).status,503);
  assert.equal((await request({form:'xjywgqvq',submission:{}},{declaredLength:64*1024+1})).status,413);
  const oversizedStream=new Request('https://relay.example/',{method:'POST',headers:{'content-type':'application/json'},body:new ReadableStream({start(controller){controller.enqueue(new Uint8Array(64*1024));controller.enqueue(new Uint8Array(1));controller.close()}}),duplex:'half'});
  assert.equal((await worker.fetch(oversizedStream,env)).status,413);
  console.log(JSON.stringify({passed:true,downstreamCalls,validated:'signature,age,form,honeypot,normalization,deduplication,retry'}));
}

main().catch(error=>{console.error(error);process.exitCode=1});
