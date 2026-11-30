import test from 'node:test';
import assert from 'node:assert/strict';
import {compareDocumentedFields} from '../topic-taxonomy.js';
const credential=(field,extra={})=>({id:'fixture-'+field,field,status:'institutionally_supported',...extra});
test('topic relationships distinguish exact, related, other-field and unknown evidence',()=>{
  const cases=[
    ['math','mathematics','documented_overlap'],
    ['mechanical engineering','Mechanical engineering researcher','documented_overlap'],
    ['calculus','mathematics','documented_related'],
    ['mathematics','calculus','documented_related'],
    ['civil engineering','mechanical engineering','documented_related'],
    ['python','javascript','documented_related'],
    ['oncology','mechanical engineering','documented_other_field'],
    ['nutrition','biology','insufficient_evidence'],
    ['biology','uncatalogued specialty','insufficient_evidence'],
    ['marine ecology','marine ecology','documented_overlap'],
    ['oncology','not oncology','insufficient_evidence']
  ];
  for(const [subject,field,state] of cases){const r=compareDocumentedFields(subject,[credential(field)]);assert.equal(r.state,state,subject+' / '+field);assert.ok(r.explanation.length<165);assert.equal(r.taxonomyVersion,'fields-v1');}
});
test('topic relationship never upgrades self-reports, candidates, conflicts or biography quotations',()=>{
  for(const status of ['self_reported','unverified_lead','conflicting'])assert.equal(compareDocumentedFields('oncology',[credential('oncology',{status})]).state,'insufficient_evidence');
  assert.equal(compareDocumentedFields('oncology',[credential('oncology',{evidenceKind:'biography_quote'})]).state,'insufficient_evidence');
  assert.equal(compareDocumentedFields('',[credential('oncology')]).state,'insufficient_evidence');
  assert.equal(compareDocumentedFields('oncology',[credential('',{title:'Oncology professor'})]).state,'insufficient_evidence');
});
test('direct evidence takes priority and citations include only the claims used for the relationship',()=>{
  const direct=credential('oncology'),related=credential('medicine'),other=credential('engineering');
  assert.deepEqual(compareDocumentedFields('oncology',[other,related,direct]).credentialIds,[direct.id]);
  assert.deepEqual(compareDocumentedFields('oncology',[other,related]).credentialIds,[related.id]);
  const r=compareDocumentedFields('oncology',[other]);assert.deepEqual(r.credentialIds,[other.id]);assert.match(r.explanation,/does not establish a lack/);
});
