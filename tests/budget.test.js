import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestBudget} from '../lib/request-budget.js';
function fixture() {
  const data={};let time=Date.parse('2026-11-30T12:00:00Z');
  const storage={async get(key){return structuredClone({[key]:data[key]});},async set(value){await Promise.resolve();Object.assign(data,structuredClone(value));}};
  return {data,storage,clock:()=>time,advance:()=>time+=86400000};
}
test('concurrent reservations stop before crossing 80 percent',async()=>{
  const f=fixture(),b=createRequestBudget(f.storage,f.clock);await b.configure(10);
  const results=await Promise.allSettled([b.reserve('tavily'),b.reserve('tavily'),b.reserve('gemini')]);
  assert.deepEqual(results.map(x=>x.status),['fulfilled','fulfilled','rejected']);assert.equal((await b.status()).used,8);assert.equal((await b.status()).paused,true);
});
test('usage survives restart and resume never refunds completed reservations',async()=>{
  const f=fixture(),b=createRequestBudget(f.storage,f.clock);await b.configure(5);await b.reserve('tavily');
  const restarted=createRequestBudget(f.storage,f.clock);await assert.rejects(restarted.reserve('gemini'),/paused/);
  await restarted.configure(5,true);await assert.rejects(restarted.reserve('gemini'),/paused/);assert.equal((await restarted.status()).used,4);
  await restarted.configure(10,true);await restarted.reserve('gemini');assert.equal((await restarted.status()).used,5);
});
test('new UTC day requires explicit resume even after saving settings',async()=>{
  const f=fixture(),b=createRequestBudget(f.storage,f.clock);await b.reserve('gemini');f.advance();
  assert.equal((await b.status()).used,0);await b.configure(10);await assert.rejects(b.reserve('gemini'),/paused/);
  await b.configure(10,true);await b.reserve('gemini');assert.equal((await b.status()).used,1);
});
test('invalid allowances and persistence failures fail closed',async()=>{
  const f=fixture(),b=createRequestBudget(f.storage,f.clock);
  for(const limit of [0,4,1001,NaN,8.5,'10'])await assert.rejects(b.configure(limit),/allowance/);
  await assert.rejects(b.reserve('unknown'),/provider/);
  const broken=createRequestBudget({...f.storage,set:async()=>{throw new Error('disk failure');}},f.clock);
  await assert.rejects(broken.reserve('tavily'),/disk failure/);
  f.data.requestBudgetV1={day:'2026-11-30',limit:10,used:-1,paused:false};await assert.rejects(b.reserve('tavily'),/invalid/);
});

test('provider cooldown survives restart and resume without consuming extra units',async()=>{
  const f=fixture(),b=createRequestBudget(f.storage,f.clock);await b.cooldown('tavily',f.clock()+2*86400000);
  const restarted=createRequestBudget(f.storage,f.clock);await restarted.configure(100,true);
  await assert.rejects(restarted.reserve('tavily'),/cooling down/);assert.equal((await restarted.status()).used,0);
  await restarted.reserve('gemini');f.advance();await restarted.configure(100,true);
  await assert.rejects(restarted.reserve('tavily'),/cooling down/);f.advance();await restarted.configure(100,true);
  await restarted.reserve('tavily');assert.equal((await restarted.status()).used,4);
});
