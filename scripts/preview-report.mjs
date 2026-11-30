// Local visual acceptance harness. Synthetic evidence only; no provider/config
// access. This development file is deliberately excluded from extension ZIPs.
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {ResearchEngine} from '../companion/research.js';
import {config,creator,source} from '../companion/tests/fixtures.js';
const reports={};
for(const kind of ['linked','partial','unresolved']) {
  const raw=source(kind==='unresolved' ? {sameAs:[]} : {});
  const engine=new ResearchEngine(config,{getJson:async()=>({results:[{url:raw.url,title:'Avery Reed — synthetic biography',content:'A synthetic public biography used only to inspect this interface.'}],...(kind==='partial' ? {unresponsive_engines:[['fixture','rate limit']]} : {})}),fetchSource:async()=>raw});
  reports[kind]={creator:{...creator,username:'@avery_fixture'},provider:'local',timestamp:Date.now(),cached:false,data:await engine.research(creator)};
}
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ExpertSeal offline preview</title>
<style>body{margin:24px auto;padding:0 16px;max-width:780px;background:#0b121a;color:#e9eef3;font:16px/1.5 system-ui}label,select{display:block;margin:12px 0}select{padding:10px;color:inherit;background:#172530;border:1px solid #607c8c;border-radius:8px;font:inherit;max-width:100%}h1{font-size:22px}.notice{color:#b2c5d4}</style>
<h1>ExpertSeal offline preview</h1><p class="notice">Synthetic fixtures only. No creator research or API calls. This is not the installed extension.</p>
<label for="scenario">Report scenario</label><select id="scenario"><option value="linked">Linked professional record</option><option value="partial">Partial search coverage</option><option value="unresolved">Unresolved account connection</option></select><div id="report"></div>
<script src="/lib/identity.js"></script><script src="/lib/report.js"></script><script src="/preview.js"></script></html>`;
const assets=new Map([
  ['/',{type:'text/html; charset=utf-8',body:html}],
  ['/lib/identity.js',{type:'text/javascript',body:readFileSync(new URL('../lib/identity.js',import.meta.url))}],
  ['/lib/report.js',{type:'text/javascript',body:readFileSync(new URL('../lib/report.js',import.meta.url))}],
  ['/preview.js',{type:'text/javascript',body:`const reports=${JSON.stringify(reports).replaceAll('<','\\u003c')};const select=document.getElementById('scenario');const show=()=>ExpertSealReport.render(document.getElementById('report'),reports[select.value]);select.addEventListener('change',show);show();`}]
]);
const server=http.createServer((req,res)=>{
  if(req.headers.host!=='127.0.0.1:3211' || req.method!=='GET' || !assets.has(req.url)){res.writeHead(404);res.end();return;}
  const asset=assets.get(req.url);res.writeHead(200,{'Content-Type':asset.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(asset.body);
});
server.listen(3211,'127.0.0.1',()=>console.log('Synthetic UI preview: http://127.0.0.1:3211/ — Ctrl+C to stop.'));
