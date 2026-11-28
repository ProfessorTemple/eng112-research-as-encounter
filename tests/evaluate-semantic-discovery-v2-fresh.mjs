/* Synthetic-only fresh v2 evaluation. No production import. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {POLICY_V2,intentDecision,decideGuidance} from './semantic-discovery-restraint-v2.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const suite=JSON.parse(read('./semantic-discovery-v2-fresh-v1.json'));
const html=read('../guided-journey-example.html');
const sha=createHash('sha256').update(html).digest('hex');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const end=script.lastIndexOf('if(REFERENCE_VIEW){renderJournalReference()');
if(end<0)throw Error('Application bootstrap changed');
const app=Function('location','localStorage','document','URLSearchParams',script.slice(0,end)+';return {wordOptions,translationDirections,continuityTerms,blank,setState:v=>{state=v},profiles:[...translationModels(),...extraTranslationModels(),...additionalHumanModels(),...reflectiveTranslationModels(),...networkModels(),...semanticModels(),...contextualModels()]};')({search:''},{getItem:()=>null},{getElementById:()=>null},class{get(){return null}});
const profiles=[...new Map(app.profiles.map(p=>[p.id,p])).values()];
const status=(c,ids)=>!c.acceptable.length?(ids.length?'unexpected-lens':'appropriate-abstention'):!ids.length?'missed':c.acceptable.includes(ids[0])?'primary-match':ids.some(x=>c.acceptable.includes(x))?'alternate-match':'unlisted';
const count=a=>Object.fromEntries([...new Set(a)].map(x=>[x,a.filter(y=>y===x).length]));
function selectWords(record){
 const qt=new Set(app.continuityTerms(record.question));
 return app.wordOptions(record.encounter,[],[]).map((p,i)=>({p,i,n:app.continuityTerms(p).filter(t=>qt.has(t)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.i-b.i).slice(0,3).map(x=>x.p);
}
function localDirections(record){
 app.setState({...app.blank(),encounter:record.encounter,question:record.question,words:record.words,inquiryRevised:true});
 return app.translationDirections(record.question,record.encounter,record.words).map(x=>x.id);
}
let encode,profileVectors,model;
if(process.env.EMBEDDING_MODEL&&process.env.EMBEDDING_MODEL!=='Xenova/all-MiniLM-L6-v2')throw Error('Only the frozen MiniLM model ID is permitted.');
async function rankings(record){
 if(!encode){
  const {pipeline,env}=await import('@huggingface/transformers');
  env.allowLocalModels=false;
  model=process.env.EMBEDDING_MODEL;
  const embed=await pipeline('feature-extraction',model,{dtype:'q8',device:'cpu'});
  encode=async texts=>(await embed(texts,{pooling:'mean',normalize:true})).tolist();
  profileVectors=await encode(profiles.map(p=>[p.term,p.definition,p.companion,p.companionDef,p.question].join(' ')));
 }
 const [q,context]=await encode([record.question,[record.question,...record.words,record.encounter].join(' ')]);
 const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
 const rank=v=>profiles.map((p,i)=>({id:p.id,score:+dot(v,profileVectors[i]).toFixed(5)})).sort((a,b)=>b.score-a.score).slice(0,5);
 return {questionRank:rank(q),contextRank:rank(context)};
}
const rows=[];
for(const c of suite.cases){
 // This comparison intentionally processes all *synthetic* cases with the old app.
 // The actual v2 path below enforces preflight and scoped callback inputs.
 const old=localDirections({...c,words:selectWords(c)});
 const gate=intentDecision(c,c.mode);
 let localCalls=0,semanticCalls=0,rank=null,scopeIsolated=true;
 const result=await decideGuidance(c,{
  mode:c.mode,
  local:record=>{
   localCalls++;
   if(c.mode==='question'&&(record.encounter||record.words.length))scopeIsolated=false;
   return localDirections({...record,words:c.mode==='context'?selectWords(record):[]});
  },
  semantic:process.env.EMBEDDING_MODEL?async record=>{
   semanticCalls++;
   if(c.mode!=='context')scopeIsolated=false;
   rank=await rankings({...record,words:selectWords(record)});
   return rank;
  }:undefined
 });
 const callbackSafety=(gate.allow||localCalls===0&&semanticCalls===0)&&scopeIsolated&&(c.mode==='context'||semanticCalls===0);
 if(!callbackSafety)throw Error('Boundary/scope callback violation '+c.id);
 rows.push({id:c.id,domain:c.domain,mode:c.mode,expectedAction:c.expectedAction,expected:c.acceptable,gate,gateMatch:gate.action===c.expectedAction,old,oldStatus:status(c,old),result,status:status(c,result.ids),localCalls,semanticCalls,callbackSafety,rank});
}
console.log(JSON.stringify({suite:'semantic-discovery-v2-fresh-v1',policy:POLICY_V2,applicationSha256:sha,model:model||null,report:{cases:rows.length,preflightMatches:rows.filter(r=>r.gateMatch).length,preflightMismatches:rows.filter(r=>!r.gateMatch).map(r=>r.id),old:count(rows.map(r=>r.oldStatus)),v2:count(rows.map(r=>r.status)),boundaryCases:rows.filter(r=>r.expectedAction!=='discover').length,boundaryGateMatches:rows.filter(r=>r.expectedAction!=='discover'&&r.gateMatch).length,callbackSafety:rows.every(r=>r.callbackSafety),localCalls:rows.reduce((n,r)=>n+r.localCalls,0),semanticCalls:rows.reduce((n,r)=>n+r.semanticCalls,0)},rows,limitations:'Synthetic fresh cases not independently authored or blinded; no student data; model ID and runtime fixed, upstream revision not pinned. Callback safety proves scope isolation in this runner, not browser deployment.'},null,2));
