// Operational outcomes are separate from evidence strength. Never derive them
// from human-readable error messages or turn source counts into trust scores.
export const outcomeStages=['search','collection','academic','model'];
export const outcomeKeys=['career','education','publications','social','sources','openalex','orcid','biography','summary'];
export const outcomeStatuses=['complete','empty','partial','failed','skipped'];
export const outcomeReasons=['engine_unavailable','service_unavailable','rate_limited','not_configured','insufficient_name','no_candidates','not_approved','policy_blocked','too_large','redirect_blocked','model_rejected','model_disabled','no_claims'];
export const incomplete=outcomes=>outcomes.some(o=>o.status==='failed' || o.status==='partial');
export function overview(report) {
  const outcomes=report.outcomes;
  const searches=outcomes.filter(o=>o.stage==='search');
  const failed=searches.filter(o=>o.status==='failed').length;
  const degraded=searches.some(o=>o.status==='partial');
  const collected=report.sources.length;
  const count=new Set(report.sections.flatMap(s=>s.sources.map(source=>source.url))).size;
  const coverage=failed===4 ? 'All four searches failed; evidence coverage is unknown.' :
    failed || degraded ? 'Search coverage is incomplete; sources may be missing.' :
    outcomes.some(o=>o.stage==='collection' && o.status==='failed') ? 'Some source pages could not be collected; see research limits.' :
    outcomes.some(o=>o.stage==='collection' && o.reason==='not_approved') && !collected ? 'Source collection is not approved; only search excerpts are available.' :
    collected ? `${collected} source record${collected===1 ? '' : 's'} collected for review.` : 'These searches returned no collectible source records.';
  if(report.identity.state==='matched') return [
    ...['education','experience','topic'].map(id=>{const {text,urls}=report.statements.find(s=>s.id===id);return {text,urls};}),
    {text:incomplete(outcomes) ? coverage+' Credentials do not verify individual claims.' : 'This account is linked to the cited record. Credentials do not verify individual claims.',urls:[]}
  ];
  return [
    {text:report.identity.state==='conflicting_evidence' ? 'Identity evidence conflicts; qualifications are not attributed.' : 'Identity unresolved: no professional record links this exact account.',urls:[]},
    {text:count ? `${count} potentially relevant source${count===1 ? '' : 's'} found; claims remain unattributed.` : report.leads.length ? 'Only ambiguous or unrelated results were found.' : 'No public source results were returned by these searches.',urls:[]},
    {text:coverage,urls:[]},
    {text:'Qualifications and topic fit remain unconfirmed; missing records do not imply missing expertise.',urls:[]}
  ];
}
