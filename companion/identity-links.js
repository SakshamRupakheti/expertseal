// HTML links are identity evidence only when explicitly scoped to the named
// biography subject. A footer, a matching handle or a generic social icon is not.
import '../lib/identity.js';
export const normalizedName=value=>String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const text=value=>String(value || '').replace(/\s+/gu,' ').trim();
const excluded='nav,header,footer,aside,form,blockquote,q,template,[hidden],[aria-hidden="true"],[role="alert"],[class*="testimonial" i],[class*="comment" i],[class*="recommend" i]';
const personType=node=>text(node.attr('itemtype')).split(' ').some(t=>/^https?:\/\/schema\.org\/Person$/.test(t));
const value=node=>text(node.attr('content') || node.text());
export function htmlIdentityRecords($,url) {
  const main=$('main,[role="main"]').filter((_,node)=>!$(node).parents('main,[role="main"]').length && !$(node).parents(excluded).length);
  if(main.length!==1)return [];
  // Work on a clone so filtering never changes the structured-data parser.
  const body=main.clone();body.find(excluded).remove();
  const records=[];
  body.find('[itemscope][itemtype]').addBack('[itemscope][itemtype]').filter((_,n)=>personType($(n))).slice(0,12).each((index,node)=>{
    const scope=$(node);
    const props=prop=>scope.find(`[itemprop~="${prop}"]`).filter((_,p)=>$(p).parents('[itemscope]').first()[0]===node && !$(p).is('[itemscope]'));
    const names=props('name').toArray().map(n=>value($(n))).filter(Boolean);
    if(names.length!==1 || names[0].length>160)return;
    const links=props('sameAs').toArray().map(n=>$(n).attr('href') || $(n).attr('content')).filter(v=>typeof v==='string' && /^https:\/\//.test(v)).slice(0,15);
    records.push({name:names[0],aliases:props('alternateName').toArray().map(n=>value($(n))).filter(v=>v && v.length<=160).slice(0,8),links,path:`main Person microdata[${index}]`,recordType:'schema.org/Person microdata'});
  });
  if(records.length)return records;
  // For unstructured biographies require one heading and an explicit named
  // account link. Do not infer ownership from proximity to a generic icon.
  if(!/\/(?:about(?:-me)?|bio(?:graphy)?|people|faculty|instructors?|authors?)(?:\/|$)/i.test(new URL(url).pathname))return [];
  const headings=body.find('h1');if(headings.length!==1)return [];
  const name=value(headings.first());if(name.length<3 || name.length>100)return [];
  const escape=v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const n=escape(name),links=[],linkQuotes={};
  body.find('a[href]').slice(0,100).each((_,node)=>{
    const a=$(node),href=a.attr('href'),quote=value(a);
    if(!/^https:\/\//.test(href || '') || quote.length>220)return;
    let platform;try{platform=globalThis.ExpertSealIdentity.parseProfileUrl(href).platform;}catch{return;}
    const p={youtube:'YouTube',tiktok:'TikTok',x:'(?:X|Twitter)'}[platform];
    if(!p)return;
    const named=new RegExp(`^(?:${n}(?:['’]s)? (?:official )?${p} (?:channel|account|profile)|Follow ${n} on ${p})$`,'iu');
    if(!named.test(quote))return;
    // Quotes, recommendations and negations surrounding the link can reverse
    // its meaning. Accept only a short standalone named link paragraph/list.
    const context=a.closest('p,li');
    if(!context.length || text(context.text()).replace(/[.!:]$/,'')!==quote)return;
    if(a.parents('section,article,details').toArray().some(parent=>$(parent).find('h2,h3,h4,h5,h6').length))return;
    links.push(href);linkQuotes[href]=quote;
  });
  return links.length ? [{name,aliases:[],links:links.slice(0,15),linkQuotes,path:'main biography named account link',recordType:'named biography link'}] : [];
}

// Every record in this graph already links the exact account. Only explicit
// alternateName declarations connect differently named records; fuzzy name
// similarity and the creator's supplied name never connect them.
export function linkedNamesAgree(records) {
  if(!records.length)return false;
  const names=records.map(p=>new Set([p.name,...(p.aliases || [])].map(normalizedName).filter(Boolean)));
  if(names.some(s=>!s.size))return false;
  const reached=new Set([0]);let changed=true;
  while(changed){changed=false;for(let i=0;i<names.length;i++)if(!reached.has(i) && [...reached].some(j=>[...names[i]].some(n=>names[j].has(n)))){reached.add(i);changed=true;}}
  return reached.size===records.length;
}
