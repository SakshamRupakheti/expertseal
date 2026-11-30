// Small, reviewable vocabulary for comparing explicitly documented fields.
// This is a product heuristic, not a credential, competence score or complete
// academic taxonomy. Unknown terms abstain; personal biography prose is excluded.
export const TAXONOMY_VERSION='fields-v1';
const rows=[
  ['mathematics',null,['mathematics','math','maths']],
  ['calculus','mathematics',['calculus']],['algebra','mathematics',['algebra']],['statistics','mathematics',['statistics']],
  ['engineering',null,['engineering']],
  ['mechanical_engineering','engineering',['mechanical engineering']],['civil_engineering','engineering',['civil engineering']],['electrical_engineering','engineering',['electrical engineering']],
  ['computing',null,['computing','computer science']],
  ['programming','computing',['programming','software development','software engineering']],
  ['python','programming',['python']],['javascript','programming',['javascript']],
  ['biology',null,['biology','biological sciences']],
  ['genetics','biology',['genetics']],['microbiology','biology',['microbiology']],
  ['medicine',null,['medicine','medical science']],
  ['oncology','medicine',['oncology']],['cardiology','medicine',['cardiology']],
  ['psychology',null,['psychology']],['economics',null,['economics']],
  ['business',null,['business','business administration']],['education',null,['education']],['journalism',null,['journalism']]
];
const nodes=new Map(rows.map(([id,parent,aliases])=>[id,{parent,aliases}]));
const normalize=v=>String(v || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function concept(value,field=false) {
  let n=normalize(value);
  if(field)n=n.replace(/^department of /,'').replace(/ (?:researcher|professor|lecturer|instructor|specialist)$/,'');
  return rows.find(([, ,aliases])=>aliases.includes(n))?.[0];
}
function ancestors(id) {const out=[];while(id){out.push(id);id=nodes.get(id)?.parent;}return out;}
export function compareDocumentedFields(subject,credentials) {
  const eligible=credentials.filter(c=>['institutionally_supported','source_supported'].includes(c.status) && c.evidenceKind!=='biography_quote');
  const target=concept(subject),exact=normalize(subject);
  if(exact.length<3)return {state:'insufficient_evidence',credentialIds:[],explanation:'Choose a subject to assess topic fit.',taxonomyVersion:TAXONOMY_VERSION};
  // Exact explicit field matches still work outside this small vocabulary.
  const direct=eligible.filter(c=>normalize(c.field)===exact || (target && concept(c.field,true)===target));
  const result=(state,items,explanation)=>({state,credentialIds:items.map(c=>c.id),explanation,taxonomyVersion:TAXONOMY_VERSION});
  if(direct.length)return result('documented_overlap',direct,'The documented field matches the selected subject; competence is not assessed.');
  if(!target)return result('insufficient_evidence',[],'No documented topic relationship established; the subject may be outside the vocabulary.');
  const mapped=eligible.map(c=>({c,id:concept(c.field,true)})).filter(v=>v.id);
  const path=ancestors(target);
  const related=mapped.filter(({id})=>{const other=ancestors(id);return path.some((n,i)=>other.includes(n) && i+other.indexOf(n)<=2);});
  if(related.length)return result('documented_related',related.map(v=>v.c),'A related field is documented; expertise in this specific subject is not established.');
  const other=mapped.filter(({id})=>ancestors(id).at(-1)!==path.at(-1));
  if(other.length)return result('documented_other_field',other.map(v=>v.c),'Collected records document another field; this does not establish a lack of expertise.');
  return result('insufficient_evidence',[],'No documented topic relationship established.');
}
