import test from 'node:test';
import assert from 'node:assert/strict';
import {ResearchEngine} from '../research.js';
import {config,creator,source} from './fixtures.js';
import {report as reportSchema} from '../schemas.js';
const dependencies={getJson:async()=>({results:[{url:source().url,title:'Avery Reed',content:'Search lead only'}]}),fetchSource:async()=>source()};

test('unattributed candidates never trigger local model inference',async()=>{
  let inference=0;
  const r=await new ResearchEngine({...config,model:'qwen3.5:2b'},{...dependencies,fetchSource:async()=>source({sameAs:[]}),getJson:async(url,o)=>{
    if(String(url).includes('/api/chat')){inference++;throw new Error('Inference must not run');}
    return dependencies.getJson(url,o);
  }}).research(creator);
  assert.equal(r.credentials.length,2);assert.ok(r.credentials.every(c=>c.status==='unverified_lead'));
  assert.equal(inference,0);assert.equal(r.summaryMode,'deterministic');reportSchema.parse(r);
});
test('full deterministic research yields four attributed statements',async()=>{
  const engine=new ResearchEngine(config,dependencies),r=await engine.research(creator);
  assert.equal(r.identity.state,'matched');assert.equal(r.statements.length,4);assert.equal(r.summaryMode,'deterministic');assert.equal(engine.sessions.size,0);
});
test('missing SearXNG and inaccessible sources produce limited neutral output',async()=>{
  const engine=new ResearchEngine(config,{getJson:async()=>{throw new Error('secret');}});const r=await engine.research(creator);
  assert.equal(r.identity.state,'unresolved');assert.equal(r.partial,true);assert.ok(!JSON.stringify(r).includes('secret'));
  const blocked=await new ResearchEngine(config,{...dependencies,fetchSource:async()=>{throw new Error('source unavailable');}}).research(creator);
  assert.equal(blocked.credentials.length,0);assert.equal(blocked.partial,true);
});
test('malformed and hallucinated Ollama responses fall back without factual changes',async()=>{
  for(const response of ['not JSON','{"statements":[{"text":"Verified doctor"}]}']) {
    const engine=new ResearchEngine({...config,model:'qwen3.5:2b'},{...dependencies,getJson:async url=>String(url).includes('/api/chat') ? {message:{content:response}} : dependencies.getJson()});
    const r=await engine.research(creator);assert.equal(r.summaryMode,'deterministic_fallback');assert.ok(!r.summary.includes('doctor'));
  }
});
test('valid structured model output is checked against canonical statements',async()=>{
  const engine=new ResearchEngine({...config,model:'qwen3.5:2b'},{...dependencies,getJson:async(url,options)=>String(url).includes('/api/chat') ? {message:{content:JSON.stringify({statementIds:JSON.parse(options.json.messages[1].content).statements.map(s=>s.id)})}} : dependencies.getJson()});
  assert.equal((await engine.research(creator)).summaryMode,'ollama_validated');
});
test('research sessions isolate creators and expire',async()=>{
  const engine=new ResearchEngine(config,dependencies),a=await engine.discover(creator),b=await engine.discover({...creator,profileUrl:'https://x.com/other_fixture'});
  assert.notEqual(a.researchId,b.researchId);await engine.match(a.researchId);await engine.match(b.researchId);
  assert.equal(engine.get(a.researchId).identity.state,'matched');assert.equal(engine.get(b.researchId).identity.state,'possible_match');
  await engine.match(a.researchId);assert.equal(engine.get(a.researchId).sources.length,1);
  await assert.rejects(engine.professional(a.researchId),/Discovery is closed/);
  engine.get(a.researchId).created=0;assert.throws(()=>engine.get(a.researchId),/expired/);
});
test('search leads outside approved origins are never fetched',async()=>{
  let fetched=false;const engine=new ResearchEngine({...config,sourceOrigins:[]},{...dependencies,fetchSource:async()=>{fetched=true;return source();}});
  const r=await engine.research(creator);assert.equal(fetched,false);assert.equal(r.credentials.length,0);assert.equal(r.identity.state,'possible_match');
});

test('unresolved research preserves visible grouped source excerpts without attributing credentials',async()=>{
  const queries=[];
  const engine=new ResearchEngine({...config,sourceOrigins:[],model:'qwen3.5:2b'},{getJson:async url=>{
    const u=new URL(url);assert.equal(u.pathname,'/search','No model call for an empty credential assessment');queries.push(u.searchParams.get('q'));
    return {results:[{url:'https://faculty.example/avery',title:'Avery Reed biography',content:'Avery Reed taught mathematics at Northbank College.'},{url:'https://faculty.example/jordan',title:'Jordan Quinn',content:'A different person earned a degree.'}]};
  }});
  const r=await engine.research(creator);
  assert.equal(queries.length,4);assert.ok(queries.every(q=>q.startsWith('"Avery Reed" ') && !q.includes('avery_fixture')));
  assert.equal(r.identity.state,'possible_match');assert.equal(r.credentials.length,0);assert.equal(r.sections.length,4);
  for(const section of r.sections) {assert.equal(section.sources.length,1);assert.match(section.sources[0].excerpt,/taught mathematics/);assert.equal(section.candidates.length,1);}
});

test('a failed section does not erase other local search results',async()=>{
  const engine=new ResearchEngine({...config,sourceOrigins:[]},{getJson:async url=>{
    if(new URL(url).searchParams.get('q').includes(' education')) throw new Error('synthetic unavailable');
    return dependencies.getJson();
  }});
  const r=await engine.research(creator);assert.equal(r.partial,true);
  assert.ok(r.sections.find(s=>s.id==='education').error);assert.equal(r.sections.find(s=>s.id==='career').sources.length,1);
});

test('partial engine failures stay visible and honorific-only names do not query scholarly authors',async()=>{
  const engine=new ResearchEngine({...config,openalex:true,sourceOrigins:[]},{getJson:async url=>{
    assert.equal(new URL(url).pathname,'/search');return {results:[{url:'https://video.example/rowan',title:'Professor Rowan',content:'Mathematics videos'}],unresponsive_engines:[['engine','CAPTCHA']]};
  }});
  const r=await engine.research({profileUrl:'https://www.youtube.com/@ProfessorRowan',displayName:'Professor Rowan'});
  assert.equal(r.partial,true);assert.ok(r.limitations.some(l=>l.includes('rate-limited')));
});

test('empty discovery, unavailable search and unapproved collection stay distinct',async()=>{
  const empty=await new ResearchEngine(config,{getJson:async()=>({results:[]})}).research(creator);
  const failed=await new ResearchEngine(config,{getJson:async()=>{throw new Error('provider token');}}).research(creator);
  const unapproved=await new ResearchEngine({...config,sourceOrigins:[]},dependencies).research(creator);
  assert.equal(empty.partial,false);assert.equal(failed.partial,true);assert.equal(unapproved.partial,false);
  assert.ok(empty.outcomes.filter(o=>o.stage==='search').every(o=>o.status==='empty'));
  assert.ok(failed.outcomes.filter(o=>o.stage==='search').every(o=>o.status==='failed'));
  assert.match(failed.overview[2].text,/All four searches failed/);
  assert.match(empty.overview[1].text,/No public source results/);
  assert.match(unapproved.overview[1].text,/1 potentially relevant source found/,'Repeated category results count once');
  assert.match(unapproved.overview[2].text,/not approved/);
  for(const r of [empty,failed,unapproved]) {reportSchema.parse(r);assert.equal(r.credentials.length,0);assert.ok(!JSON.stringify(r).includes('provider token'));}
});

test('collection failure codes survive independently of error prose',async()=>{
  for(const reason of ['policy_blocked','too_large','redirect_blocked','rate_limited']) {
    const r=await new ResearchEngine(config,{...dependencies,fetchSource:async()=>{throw Object.assign(new Error('arbitrary wording'),{code:reason});}}).research(creator);
    assert.equal(r.outcomes.find(o=>o.stage==='collection').reason,reason);assert.equal(r.partial,true);assert.equal(r.credentials.length,0);
    reportSchema.parse(r);
  }
});

test('concurrent summaries share one model attempt and one outcome',async()=>{
  let attempts=0,release;const gate=new Promise(r=>release=r);
  const engine=new ResearchEngine({...config,model:'qwen3.5:2b'},{...dependencies,getJson:async(url,o)=>{
    if(!String(url).includes('/api/chat'))return dependencies.getJson(url,o);
    attempts++;await gate;return {message:{content:'{"statementIds":["identity","education","experience","topic"]}'}};
  }});
  const {researchId}=await engine.discover(creator);await engine.match(researchId);await engine.extract(researchId);engine.relevance(researchId);
  const a=engine.summarize(researchId),b=engine.summarize(researchId);release();
  const [one,two]=await Promise.all([a,b]);assert.equal(one,two);assert.equal(attempts,1);assert.equal(one.outcomes.filter(o=>o.key==='summary').length,1);
});

test('rate-limited discovery is distinct from an empty successful search',async()=>{
  const r=await new ResearchEngine(config,{getJson:async()=>{throw Object.assign(new Error('private provider response'),{code:'rate_limited'});}}).research(creator);
  assert.equal(r.partial,true);assert.equal(r.outcomes.filter(o=>o.stage==='search' && o.reason==='rate_limited').length,4);
  assert.ok(!JSON.stringify(r).includes('private provider response'));reportSchema.parse(r);
});

test('matched summary preserves citations and repeated summary does not repeat model work',async()=>{
  const engine=new ResearchEngine(config,dependencies),{researchId}=await engine.discover(creator);
  await engine.academic(researchId);await engine.professional(researchId);await engine.match(researchId);await engine.extract(researchId);engine.relevance(researchId);
  engine.get(researchId).limitations.push('A wording-only note contains unavailable, incomplete and blocked.');
  const a=await engine.summarize(researchId),b=await engine.summarize(researchId);
  assert.equal(a.partial,false,'Operational status must not depend on limitation wording');
  assert.equal(a,b);reportSchema.parse(a);assert.match(a.overview[0].text,/BSc Mechanical engineering/);assert.ok(a.overview[0].urls.includes(source().url));
  assert.equal(a.overview.length,4);assert.equal(a.outcomes.filter(o=>o.key==='summary').length,1);
});
