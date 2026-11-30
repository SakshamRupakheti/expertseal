import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSource,resolveIdentity,extractCredentials} from '../evidence.js';
import {biographyCandidates} from '../biography.js';
import {creator,source,config} from './fixtures.js';
import {ResearchEngine} from '../research.js';
import {report} from '../schemas.js';
const link=`<a href="${creator.profileUrl}">Avery Reed's X profile</a>`;
const raw=body=>({...source(),html:`<main><h1>Avery Reed</h1>${body}<p>Avery Reed studied engineering at Northbank College.</p></main>`});
function identity(input){const s=parseSource(input);return {s,i:resolveIdentity(creator,[s])};}

test('explicit named biography link supports scoped claims with retrieval provenance',async()=>{
  const record=raw(`<p>${link}</p>`),{s,i}=identity(record);
  assert.equal(i.state,'matched');assert.equal(i.evidence[0].quote,"Avery Reed's X profile");
  assert.equal(i.evidence[0].retrievedAt,record.retrievedAt);
  const claims=biographyCandidates([s],i);assert.equal(claims.length,1);
  assert.equal(claims[0].retrievedAt,record.retrievedAt);assert.equal(claims[0].status,'institutionally_supported');
  const r=await new ResearchEngine(config,{getJson:async()=>({results:[{url:record.url,title:'Avery Reed'}]}),fetchSource:async()=>record}).research(creator);
  report.parse(r);assert.equal(r.identity.state,'matched');assert.equal(r.credentials.length,1);
});

test('generic icons, visitors, quoted claims, deceptive URLs and lists do not establish ownership',()=>{
  const bad=[
    `<footer><p>${link}</p></footer>`,`<blockquote><p>${link}</p></blockquote>`,
    `<div class="testimonial"><p>${link}</p></div>`,`<p>This is not ${link}</p>`,
    `<section><h2>Impostor accounts</h2><p>${link}</p></section>`,
    `<div class="Recommended"><p>${link}</p></div>`,
    `<p>${link.replace("Avery Reed's", "Jordan Quinn's")}</p>`,
    `<p>${link.replace("Avery Reed's X profile",'Follow us')}</p>`,
    `<p>${link.replace(creator.profileUrl,creator.profileUrl+'/status/123')}</p>`,
    `<p>${link.replace(creator.profileUrl,'https://x.com.evil.example/avery_fixture')}</p>`,
    `<h1>Jordan Quinn</h1><p>${link}</p>`,
    `<p>${link.replace('X profile','YouTube channel')}</p>`
  ];
  for(const body of bad){const {s,i}=identity(raw(body));assert.notEqual(i.state,'matched',body);assert.deepEqual(biographyCandidates([s],i),[]);}
  assert.notEqual(identity({...raw(`<p>${link}</p>`),url:'https://college.example/news'}).i.state,'matched');
});

test('Person microdata keeps properties in their own scope and excludes nested organizations',()=>{
  const body=`<section itemscope itemtype="https://schema.org/Person"><h2 itemprop="name">Avery Reed</h2><a itemprop="sameAs" href="${creator.profileUrl}">X</a><span itemscope itemtype="https://schema.org/Organization"><span itemprop="name">Wrong Organization</span><a itemprop="sameAs" href="https://x.com/other">Other</a></span></section>`;
  const {s,i}=identity(raw(body));assert.equal(i.state,'matched');assert.equal(s.people[0].name,'Avery Reed');assert.deepEqual(s.people[0].links,[creator.profileUrl]);
  const wrong=body.replace(`itemprop="sameAs" href="${creator.profileUrl}"`,`href="${creator.profileUrl}"`);
  assert.notEqual(identity(raw(wrong)).i.state,'matched');
});

test('matching HTML subject enriches a sole structured Person without losing credentials',()=>{
  const original=source({sameAs:[]});const {s,i}=identity({...original,html:original.html+raw(`<p>${link}</p>`).html});
  assert.equal(s.people.length,1);assert.equal(i.state,'matched');assert.match(i.evidence[0].recordPath,/named account link/);
  assert.equal(extractCredentials([s],i).length,2);
  const wrong=source({name:'Jordan Quinn',sameAs:[]});assert.notEqual(identity({...wrong,html:wrong.html+raw(`<p>${link}</p>`).html}).i.state,'matched');
});

test('documented aliases connect directly linked records but cannot attribute an unlinked record',()=>{
  const first=parseSource(source({alternateName:'Professor Avery'}));
  const second=parseSource({...source({name:'Professor Avery'}),url:'https://college.example/people/alias'});
  assert.equal(resolveIdentity(creator,[first,second]).state,'matched');
  delete first.people[0].aliases;assert.equal(resolveIdentity(creator,[first,second]).state,'conflicting_evidence');
  const unlinked=parseSource({...source({name:'Professor Avery',sameAs:[]}),url:'https://college.example/people/unlinked'});
  const linked=parseSource(source({alternateName:'Professor Avery'}));
  const i=resolveIdentity(creator,[linked,unlinked]);
  assert.equal(i.recordIds.length,1);assert.ok(extractCredentials([unlinked],i).every(c=>c.status==='unverified_lead'));
});
