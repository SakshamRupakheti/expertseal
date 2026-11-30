import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/identity.js';
import {localHealth,localResearch} from '../lib/local-research.js';
const creator=globalThis.ExpertSealIdentity.normalizeCreator({profileUrl:'https://x.com/avery_fixture',subject:'biology'});
export const localData={mode:'expertise',identity:{state:'unresolved',evidence:[],explanation:'No direct link found.'},statements:['identity','education','experience','topic'].map(id=>({id,text:id+': insufficient evidence.',urls:[]})),credentials:[],sources:[],leads:[],limitations:[],topic:{subject:'biology',credentialIds:[]},summaryMode:'deterministic'};
test('local adapter sends only to fixed loopback, uses header auth and bounded validated report',async()=>{
  const seen=[];const fake=async(url,init)=>{seen.push({url,init});return new Response(JSON.stringify({protocol:1,configId:'fixture-config',data:localData}));};
  await localHealth('fixture-secret',fake);const r=await localResearch('fixture-secret',creator,'fixture-config',fake);
  assert.equal(r.mode,'expertise');assert.ok(seen.every(r=>r.url.startsWith('http://127.0.0.1:3210/v1/')));assert.ok(seen.every(r=>r.init.headers.Authorization==='Bearer fixture-secret'));
  assert.ok(!seen[1].init.body.includes('fixture-secret'));assert.equal(JSON.parse(seen[1].init.body).creator.subject,'biology');
  assert.equal(seen[1].init.redirect,'error');assert.equal(seen[1].init.credentials,'omit');
});
test('uninstalled companion, rejected authorization, invalid response and changed configuration fail explicitly',async()=>{
  await assert.rejects(localHealth('secret',async()=>{throw new TypeError();}),/not reachable/);
  await assert.rejects(localHealth('secret',async()=>new Response('{}',{status:403})),/rejected access/);
  await assert.rejects(localResearch('secret',creator,'a',async()=>new Response(JSON.stringify({protocol:1,configId:'b',data:localData}))),/configuration changed/);
  await assert.rejects(localResearch('secret',creator,'a',async()=>new Response(JSON.stringify({protocol:1,configId:'a',data:{...localData,statements:[]}}))),/invalid evidence/);
  await assert.rejects(localHealth('secret',async()=>new Response('x'.repeat(300000))),/size limit/);
});

test('local adapter rejects unsafe or oversized grouped findings',async()=>{
  for(const sections of [[{title:'Career',sources:[{title:'Unsafe',url:'javascript:alert(1)',excerpt:'x'}],candidates:[]}],Array(5).fill({title:'Career',sources:[],candidates:[]})]) {
    await assert.rejects(localResearch('secret',creator,'a',async()=>new Response(JSON.stringify({protocol:1,configId:'a',data:{...localData,sections}}))),/invalid background sources/);
  }
});

test('local adapter validates typed outcomes and compact overview without breaking older reports',async()=>{
  const send=data=>localResearch('secret',creator,'a',async()=>new Response(JSON.stringify({protocol:1,configId:'a',data})));
  const outcomes=[{stage:'search',key:'career',status:'partial',reason:'engine_unavailable',count:1}];
  const overview=Array.from({length:4},()=>({text:'Source claims require review.',urls:['https://college.example/bio']}));
  assert.deepEqual((await send({...localData,outcomes,overview})).outcomes,outcomes);
  for(const invalid of [[null],Array(17).fill(outcomes[0]),[{...outcomes[0],count:-1}],[{...outcomes[0],status:'verified'}],[{...outcomes[0],reason:'raw-secret-error'}],[{...outcomes[0],url:'javascript:alert(1)'}]])
    await assert.rejects(send({...localData,outcomes:invalid}),/invalid research outcomes/);
  for(const invalid of [[null],overview.slice(1),[{text:'x'.repeat(241),urls:[]},...overview.slice(1)],[{text:'x',urls:['javascript:alert(1)']},...overview.slice(1)]])
    await assert.rejects(send({...localData,overview:invalid}),/invalid research overview/);
});

test('local adapter bounds source provenance before rendering it',async()=>{
  const send=data=>localResearch('secret',creator,'a',async()=>new Response(JSON.stringify({protocol:1,configId:'a',data})));
  const evidence={sourceUrl:'https://college.example/bio',quote:"Avery Reed's X profile",aliases:['Professor Avery'],retrievedAt:'2026-11-30T12:00:00Z'};
  assert.equal((await send({...localData,identity:{...localData.identity,evidence:[evidence]}})).identity.evidence[0].aliases[0],'Professor Avery');
  for(const bad of [{aliases:'bad'},{aliases:[null]},{quote:'x'.repeat(381)},{retrievedAt:'secret-invalid-date'},{sourceUrl:'javascript:alert(1)'}])
    await assert.rejects(send({...localData,identity:{...localData.identity,evidence:[{...evidence,...bad}]}}),/invalid evidence/);
  await assert.rejects(send({...localData,credentials:[null]}),/invalid evidence/);
});
