export type DevInvariantId="auth_scope"|"dry_run"|"privacy_salt"|"cost_fuse";
export type DevTopologyId="cf_proxied"|"external_cors"|"agent_cli";
export interface DevInvariantMeta{id:DevInvariantId;label:string;badge:string;module:string;isAlert?:boolean}
export interface DevTopologyMeta{id:DevTopologyId;label:string;scope:string}
export interface DevSimInput{invariant:DevInvariantId;topology:DevTopologyId;usagePct:number}
export interface DevSimResult{invariant:DevInvariantId;topology:DevTopologyId;statusLabel:string;isWarn:boolean;d1Writes:number;modulePath:string;d1Tables:string;callerLabel:string;callerCommand:string;contractLines:string;artifactLabel:string;artifactBody:string;setupSnippet:string;agentPrompt:string}
export interface DevWorkbenchData{invariants:readonly DevInvariantMeta[];topologies:readonly DevTopologyMeta[];usagePresets:readonly number[];defaults:DevSimInput}

type Row=[string,boolean,number,string,string,string,string,string,string,unknown];
const K="https://k.example.com",MD="https://kokumi.mackenziebowes.com/solutions/developers.md";
const INV:readonly DevInvariantMeta[]=[{id:"auth_scope",label:"Auth & Scope",badge:"403/429",module:"src/auth.rs",isAlert:true},{id:"dry_run",label:"Canonical Dry-Run",badge:"0 writes",module:"src/host_guard.rs"},{id:"privacy_salt",label:"Salted Privacy",badge:"0 cookies",module:"src/privacy.rs"},{id:"cost_fuse",label:"Cost Fuse",badge:"75/95%",module:"src/limits.rs",isAlert:true}];
const TOP:readonly DevTopologyMeta[]=[{id:"cf_proxied",label:"CF Proxied Worker",scope:"Read|Write|Admin"},{id:"external_cors",label:"External CORS + /go/",scope:"CORS+Read"},{id:"agent_cli",label:"Agent CLI + Handover",scope:"Read"}];
const TCFG:Record<DevTopologyId,[string,string]>={
  cf_proxied:["kokumi onboard\nwrangler deploy\n# dashboard/ SSR holds READ_TOKEN","1. kokumi onboard + wrangler deploy\n2. SSR dashboard/ holds READ_TOKEN\n3. kokumi health"],
  external_cors:[`<script defer src="${K}/visit.js" data-endpoint="${K}"></script>\n<!-- /go/<channel>/<slug> -->`,"1. Add visit.js + data-endpoint\n2. Route /go/<channel>/<slug>\n3. Check x-kokumi-dry-run"],
  agent_cli:[`kokumi describe --format skill\nkokumi handover\n# ${MD}`,`1. Fetch ${MD}\n2. kokumi describe --format skill\n3. kokumi handover`],
};
const ST:Record<Exclude<DevInvariantId,"cost_fuse">,Row>={
  auth_scope:["403 insufficient_scope",true,1,"src/auth.rs","api_tokens, api_audit_log","Read -> /api/v1/goals",'curl -X POST /api/v1/goals -H "Authorization: Bearer $READ_TOKEN"',"SHA-256 api_tokens (TokenScope::Read | Write | Admin)\n403 insufficient_scope /goals,/import,/campaigns; 429 rate_limited; dashboard/ holds READ_TOKEN","403/429",{status:403,error:"insufficient_scope",rate_limit:{status:429,error:"rate_limited"},api_audit_log:{route:"/api/v1/goals"}}],
  dry_run:["200 dry_run: true",false,0,"src/host_guard.rs + page.rs","none (0 writes)","Preview -> /api/hit",'curl -X POST https://preview.pages.dev/api/hit -d \'{"path":"/pricing"}\'',"CANONICAL_HOST -> NonCanonicalDryRun (0 D1 writes)\n/api/hit,/engaged,/events -> 200 x-kokumi-dry-run: true; GET -> skipped-non-canonical","dry_run JSON",{headers:{"x-kokumi-dry-run":"true"},dry_run:true,route:"/api/hit",would_record:{path:"/pricing"},warnings:[]}],
  privacy_salt:["0 cookies / 24-hex",false,2,"src/privacy.rs","views, geo_hits","Beacon -> /api/hit",'curl -X POST /api/hit -d \'{"path":"/docs"}\'',"RAW_IP_OPT_IN=false, 0 cookies; SHA-256(VISITOR_SALT||day||ip||ua) 12B/24 hex\nUnlinked geo_hits (day,country,region,city,n)","geo_hits JSON",{raw_ip_opt_in:false,cookies_set:0,visitor_key:"9f3c2a1b8e4d705c6a12f90e",geo_hits:{day:"2026-12-04",country:"CA",region:"ON",city:"Toronto",n:1}}],
};
export const buildDevelopersWorkbench=():DevWorkbenchData=>({invariants:INV,topologies:TOP,usagePresets:[40,80,96],defaults:{invariant:"auth_scope",topology:"cf_proxied",usagePct:80}});
export function compileDevelopersSim(i:DevSimInput):DevSimResult{
  const{invariant,topology}=i,[setupSnippet,agentPrompt]=TCFG[topology],pct=Math.max(0,Math.min(100,Math.round(i.usagePct||0)));
  const[level,v,w,exit]=pct>=95?["limit_reached","LimitReached",true,5]:pct>=75?["near_limit","NearLimit",true,0]:["ok","Ok",false,0];
  const[statusLabel,isWarn,d1Writes,modulePath,d1Tables,callerLabel,callerCommand,contractLines,artifactLabel,body]=invariant!=="cost_fuse"?ST[invariant]:[`${level} (${pct}%${exit?", exit 5":""})`,w,0,"src/limits.rs","hits,visits,views",`Fuse ${pct}%`,"kokumi health","100k reqs/d, 100k writes/d, 5M reads/d, 524,288,000 B\n75..=94% NearLimit; >=95%|QuotaExceeded|StorageFull -> LimitReached (exit 5)",`health (${level})`,{level,rust_variant:`LimitLevel::${v}`,usage_pct:pct,health_exit_code:exit,limits:{reqs:1e5,writes:1e5,reads:5e6,bytes:524288000}}];
  return{invariant,topology,statusLabel,isWarn,d1Writes,modulePath,d1Tables,callerLabel,callerCommand,contractLines,artifactLabel,artifactBody:JSON.stringify(body,null,2),setupSnippet,agentPrompt};
}
