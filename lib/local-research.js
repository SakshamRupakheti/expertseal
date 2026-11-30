// Only imported by the trusted worker. Token never appears in a report or URL.
const BASE='http://127.0.0.1:3210';
export const LOCAL_PERMISSION={origins:['http://127.0.0.1/*']};
async function call(path,token,body,fetcher=fetch) {
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),120000);
  try {
    const response=await fetcher(BASE+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify(body),credentials:'omit',redirect:'error',signal:controller.signal});
    if (!response.ok) throw new Error(response.status===403 ? 'Companion rejected access. Check your token and extension ID in its configuration.' : 'Local companion is busy or unavailable.');
    const reader=response.body.getReader();const chunks=[];let size=0;
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256000){await reader.cancel();throw new Error('Companion report exceeds the size limit.');}chunks.push(value);}
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    const result=JSON.parse(new TextDecoder().decode(bytes));
    if (result.error) throw new Error('Local research could not complete. Check companion services.');
    if(result.protocol!==1 || typeof result.configId!=='string' || result.configId.length>120) throw new Error('Unsupported companion response.');
    return result;
  } catch(error) {
    if (controller.signal.aborted) throw new Error('Local research timed out. No other provider was contacted.');
    if(error instanceof TypeError) throw new Error('Local companion is not reachable. Start it on 127.0.0.1:3210 and enable local access in settings.');
    throw error;
  } finally {clearTimeout(timer);}
}
export const localHealth=(token,fetcher)=>call('/v1/health',token,{},fetcher);
export async function localResearch(token,creator,configId,fetcher) {
  const {platform,username,...input}=creator;
  const result=await call('/v1/research',token,{creator:input},fetcher);
  if(result.configId!==configId) throw new Error('Companion configuration changed. Start this check again.');
  const d=result.data;
  const bounded=(s,max)=>typeof s==='string' && s.length<=max;
  const provenance=v=>v && typeof v==='object' &&
    (v.retrievedAt===undefined || (bounded(v.retrievedAt,30) && /^\d{4}-\d{2}-\d{2}T/.test(v.retrievedAt) && Number.isFinite(Date.parse(v.retrievedAt)))) &&
    (v.quote===undefined || bounded(v.quote,380)) &&
    (v.recordPath===undefined || bounded(v.recordPath,300)) &&
    (v.aliases===undefined || (Array.isArray(v.aliases) && v.aliases.length<=8 && v.aliases.every(a=>bounded(a,160))));
  const stages=['search','collection','academic','model'],keys=['career','education','publications','social','sources','openalex','orcid','biography','summary'];
  const statuses=['complete','empty','partial','failed','skipped'],reasons=['engine_unavailable','service_unavailable','rate_limited','not_configured','insufficient_name','no_candidates','not_approved','policy_blocked','too_large','redirect_blocked','model_rejected','model_disabled','no_claims'];
  if(d?.outcomes!==undefined && (!Array.isArray(d.outcomes) || d.outcomes.length>16 || d.outcomes.some(o=>!o ||
    !stages.includes(o.stage) || !keys.includes(o.key) || !statuses.includes(o.status) ||
    (o.reason!==undefined && !reasons.includes(o.reason)) || !Number.isInteger(o.count) || o.count<0 || o.count>100 ||
    (o.url!==undefined && !globalThis.ExpertSealIdentity.safeUrl(o.url))))) throw new Error('Companion returned invalid research outcomes.');
  if(d?.overview!==undefined && (!Array.isArray(d.overview) || d.overview.length!==4 || d.overview.some(s=>!s ||
    typeof s.text!=='string' || s.text.length>240 || !Array.isArray(s.urls) || s.urls.length>20 || s.urls.some(u=>!globalThis.ExpertSealIdentity.safeUrl(u))))) throw new Error('Companion returned an invalid research overview.');
  if(d?.sections!==undefined && (!Array.isArray(d.sections) || d.sections.length>4 || d.sections.some(s=>
    !s || typeof s.title!=='string' || s.title.length>300 || !Array.isArray(s.sources) || s.sources.length>3 || !Array.isArray(s.candidates) || s.candidates.length>5 ||
    [...s.sources,...s.candidates].some(v=>!v || typeof v.title!=='string' || v.title.length>300 || typeof v.excerpt!=='string' || v.excerpt.length>500 || !globalThis.ExpertSealIdentity.safeUrl(v.url))))) throw new Error('Companion returned invalid background sources.');
  const states=['matched','possible_match','unresolved','conflicting_evidence'];
  if(d?.mode!=='expertise' || !states.includes(d.identity?.state) || !Array.isArray(d.statements) || d.statements.length!==4 ||
    !Array.isArray(d.credentials) || d.credentials.length>80 || d.credentials.some(c=>!provenance(c) || !globalThis.ExpertSealIdentity.safeUrl(c.url)) || !Array.isArray(d.sources) || d.sources.length>20 ||
    !Array.isArray(d.leads) || d.leads.length>30 || !Array.isArray(d.limitations) || d.limitations.length>25 ||
    d.statements.some(s=>typeof s.text!=='string' || s.text.length>180 || !Array.isArray(s.urls) || s.urls.length>20 || s.urls.some(u=>!globalThis.ExpertSealIdentity.safeUrl(u))) ||
    !Array.isArray(d.identity.evidence) || d.identity.evidence.length>100 || d.identity.evidence.some(e=>!provenance(e) || !globalThis.ExpertSealIdentity.safeUrl(e.sourceUrl)) || !Array.isArray(d.topic?.credentialIds)) throw new Error('Companion returned an invalid evidence report.');
  return d;
}
