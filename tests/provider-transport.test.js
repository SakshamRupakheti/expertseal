import test from 'node:test';
import assert from 'node:assert/strict';
import {readProviderJson,providerCooldown,MAX_PROVIDER_BYTES} from '../lib/provider-transport.js';
import {research} from '../lib/verification.js';
test('cloud JSON reader bounds decoded bytes even with absent or false length headers',async()=>{
  for(const headers of [{},{'content-length':'1'},{'content-length':String(MAX_PROVIDER_BYTES+1)}]) {
    let cancelled=false;
    const stream=new ReadableStream({pull(controller){controller.enqueue(new Uint8Array(128000));},cancel(){cancelled=true;}});
    await assert.rejects(readProviderJson(new Response(stream,{headers})),/size limit/);assert.equal(cancelled,true);
  }
  assert.deepEqual(await readProviderJson(new Response('{"name":"é"}')),{name:'é'});
  await assert.rejects(readProviderJson(new Response('secret-invalid-json')),e=>/unreadable JSON/.test(e.message)&&!e.message.includes('secret'));
  await assert.rejects(readProviderJson(new Response(null)),/unreadable/);
});
test('provider retry-after supports seconds and dates without automatic retries',()=>{
  const now=Date.parse('2026-11-30T12:00:00Z');
  assert.equal(providerCooldown(new Response('',{status:429,headers:{'retry-after':'120'}}),now),now+120000);
  assert.equal(providerCooldown(new Response('',{status:429,headers:{'retry-after':new Date(now+3600000).toUTCString()}}),now),now+3600000);
  assert.equal(providerCooldown(new Response('',{status:429}),now),now+900000);
  assert.equal(providerCooldown(new Response('',{status:432}),now),now+86400000);
});
test('partial Tavily results retain cooldown and oversized catalog does not leak content',async()=>{
  let calls=0;
  const data=await research('tavily','synthetic-key',{},async()=>++calls===1 ? new Response('',{status:429}) : new Response('{"results":[]}'));
  assert.equal(calls,4);assert.equal(data.partial,true);assert.ok(data.cooldownUntil>Date.now());
  calls=0;
  await assert.rejects(research('gemini','synthetic-key',{},async()=>++calls===1 ? new Response('',{status:404}) : new Response('secret'.repeat(100000))),e=>e.message.includes('HTTP 404')&&!e.message.includes('secret'));
  assert.equal(calls,2);
});
