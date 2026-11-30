// Deterministic offline evaluation: all retrieval/model dependencies are injected.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {ResearchEngine} from '../companion/research.js';
import {report as reportSchema} from '../companion/schemas.js';
import {config,creator,source} from '../companion/tests/fixtures.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../tests/fixtures/evaluation-cases.json',import.meta.url),'utf8'));
let matched=0,correctMatches=0,attributed=0,supported=0,abstentions=0,correctAbstentions=0,passed=0;
const allowedTitles=new Set(['BSc Mechanical engineering','Mechanical engineering researcher']);
const biographyQuote='Avery Reed studied engineering at Northbank College.';
const records=[];
for(const c of manifest.cases) {
  let calls=0;
  const scenario=c.scenario;
  const input={...creator,...(scenario==='wrong_topic' ? {subject:'oncology'} : {}),...(scenario==='alias' ? {displayName:'Professor Rowan'} : {}),...(scenario==='anonymous' ? {displayName:'',profileUrl:'https://x.com/anon_fixture'} : {})};
  const options={...config,...(scenario==='not_approved' ? {sourceOrigins:[]} : {}),...(scenario==='bad_model' ? {model:'qwen3.5:2b'} : {})};
  const engine=new ResearchEngine(options,{
    getJson:async url=>{
      calls++;
      if(String(url).includes('/api/chat')) return {message:{content:'{"statementIds":["fabricated https://invented.example/degree"]}'}};
      if(scenario==='unavailable') throw new Error('synthetic service failure');
      if(['empty','anonymous'].includes(scenario)) return {results:[]};
      return {results:[{url:source().url,title:scenario==='alias' ? 'Morgan Rowan biography' : 'Avery Reed',content:scenario==='alias' ? 'Morgan Rowan is publicly known as Professor Rowan.' : 'Professional biography lead.'}],...(scenario==='degraded' ? {unresponsive_engines:[['synthetic','limited']]} : {})};
    },
    fetchSource:async()=>{
      calls++;
      if(['policy_blocked','too_large','redirect_blocked'].includes(scenario)) throw Object.assign(new Error('synthetic collection failure'),{code:scenario});
      if(scenario==='other_account')return source({sameAs:['https://x.com/another_fixture']});
      if(scenario==='alias')return source({name:'Morgan Rowan',sameAs:[]});
      if(['named_html','html_footer','generic_icon'].includes(scenario)) {
        const link=`<p><a href="${creator.profileUrl}">${scenario==='generic_icon' ? 'Follow us' : "Avery Reed's X profile"}</a></p>`;
        return {...source(),html:`<main><h1>Avery Reed</h1>${scenario==='html_footer' ? '<footer>'+link+'</footer>' : link}<p>${biographyQuote}</p></main>`};
      }
      const result=source({},scenario==='self_reported' ? 'self_reported' : 'institutional');
      if(scenario==='linked_alias')result.html=source({alternateName:'Professor Avery'}).html+'<script type="application/ld+json">'+JSON.stringify({'@type':'Person',name:'Professor Avery',sameAs:[creator.profileUrl]})+'</script>';
      if(scenario==='conflicting')result.html+='<script type="application/ld+json">'+JSON.stringify({'@type':'Person',name:'Different Person',sameAs:[creator.profileUrl]})+'</script>';
      return result;
    }
  });
  const start=performance.now(),r=await engine.research(input);
  const claims=r.credentials.filter(x=>['institutionally_supported','self_reported','source_supported'].includes(x.status));
  const isMatched=r.identity.state==='matched';
  if(isMatched){matched++;if(c.identity==='matched')correctMatches++;}else{abstentions++;if(c.identity!=='matched')correctAbstentions++;}
  attributed+=claims.length;supported+=claims.filter(x=>c.claims>0 && (allowedTitles.has(x.title) || (scenario==='named_html' && x.quote===biographyQuote)) && x.url===source().url && x.identityEvidence.length>0).length;
  let error='';
  try {
    reportSchema.parse(r);assert.equal(r.identity.state,c.identity);assert.equal(claims.length,c.claims);assert.equal(r.partial,c.partial);
    if(c.topic)assert.equal(r.topic.state,c.topic);
    if(c.reason)assert.ok(r.outcomes.some(o=>o.reason===c.reason));
    assert.ok(!JSON.stringify(r).includes('invented.example'));assert.equal(r.overview.length,4);
    assert.ok(r.overview.every(s=>s.text.length<=240));assert.ok(calls<=6,'Unexpected repeated work');passed++;
  }catch(e){error=e.message;process.exitCode=1;}
  records.push({id:c.id,pass:!error,...(error ? {error} : {}),fixtureCalls:calls,elapsedMs:Math.round(performance.now()-start)});
}
const ratio=(a,b)=>b ? Number((a/b).toFixed(4)) : null;
console.log(JSON.stringify({dataset:manifest.version,kind:'synthetic offline evaluation',passed,total:manifest.cases.length,
  identityPrecision:ratio(correctMatches,matched),falseIdentityAttributionRate:ratio(matched-correctMatches,manifest.cases.length),
  credentialEvidencePrecision:ratio(supported,attributed),unsupportedClaimRate:ratio(attributed-supported,attributed),
  appropriateAbstentionRate:ratio(correctAbstentions,abstentions),positiveIdentityCoverage:ratio(correctMatches,manifest.cases.filter(c=>c.identity==='matched').length),
  externalRequests:0,providerCost:0,limits:'Fixture results are not live accuracy, citation reachability, model latency, or peak memory measurements. Public benchmark is manual-only.',records},null,2));
