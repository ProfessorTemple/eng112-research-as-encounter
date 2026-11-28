/* Research only: replay frozen synthetic embeddings. No student data. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {POLICY,restrainedHybrid,evidenceHybrid,restraintReason,semanticCandidate} from './semantic-discovery-restraint.mjs';
const suite=process.env.DISCOVERY_SUITE||'interdisciplinary-discovery-baseline-v1';
if(!['interdisciplinary-discovery-baseline-v1','interdisciplinary-discovery-holdout-v1','interdisciplinary-discovery-challenge-v1'].includes(suite))throw Error('Only frozen synthetic suites allowed');
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const cases=JSON.parse(read('./'+suite+'.json')).cases;
const data=JSON.parse(readFileSync(process.argv[2],'utf8'));
const html=read('../guided-journey-example.html');
const sha=createHash('sha256').update(html).digest('hex');
if(data.suite!==suite||data.model!=='Xenova/all-MiniLM-L6-v2'||data.applicationSha256!==sha)throw Error('Artifact does not match frozen suite, model and application');
if(data.rows.length!==cases.length||new Set(data.rows.map(r=>r.id)).size!==cases.length||cases.some(c=>!data.rows.some(r=>r.id===c.id)))throw Error('Artifact case mismatch');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const end=script.lastIndexOf('if(REFERENCE_VIEW){renderJournalReference()');
if(end<0)throw Error('Application bootstrap changed');
const profiles=Function('location','localStorage','document','URLSearchParams',script.slice(0,end)+';return [...translationModels(),...extraTranslationModels(),...additionalHumanModels(),...reflectiveTranslationModels(),...networkModels(),...semanticModels(),...contextualModels()];')({search:''},{getItem:()=>null},{getElementById:()=>null},class{get(){return null}});
const map=new Map(profiles.map(m=>[m.id,m]));
const status=(c,ids)=>!c.acceptable.length?(ids.length?'unexpected-lens':'appropriate-abstention'):!ids.length?'missed':c.acceptable.includes(ids[0])?'primary-match':ids.some(x=>c.acceptable.includes(x))?'alternate-match':'unlisted';
const count=values=>Object.fromEntries([...new Set(values)].map(v=>[v,values.filter(x=>x===v).length]));
const rows=cases.map(c=>{
 const row=data.rows.find(r=>r.id===c.id);
 const restrained=restrainedHybrid(c,row),evidence=evidenceHybrid(c,row,map);
 return {id:c.id,domain:c.domain,expected:c.acceptable,original:row.ids,originalStatus:status(c,row.ids),restrained:{...restrained,status:status(c,restrained.ids)},evidence:{...evidence,status:status(c,evidence.ids)}};
});
const checks=[
 [restraintReason('I do not have permission to share the story.')==='explicit-privacy-or-permission','permission'],
 [restraintReason('How do privacy rules affect research?','The group told me not to repeat this account.')==='explicit-privacy-or-permission','third party permission'],
 [restraintReason('How does a narrator use language?','She said, “I do not want to share.”')===null,'quoted voice'],
 [restraintReason("I don't need another suggestion.")==='student-directed-restraint','student direction'],
 [restraintReason('What should I investigate next?')==='undecided-inquiry','undecided'],
 [restraintReason('Why did that matter?')==='insufficient-question-specificity','vagueness'],
 [restraintReason('How does a dog sense when someone is coming?')===null,'substantive'],
 [restrainedHybrid({question:'I do not have permission to share the story.'},{ids:['memory']}).ids.length===0,'restraint overrides local'],
 [restrainedHybrid({question:'How do stories carry family history?'},{ids:['memory']}).ids[0]==='memory','preserve local']
];
const row={ids:[],questionRank:[{id:'signals',score:.50},{id:'ecology',score:.40}],contextRank:[{id:'signals',score:.49},{id:'ecology',score:.42}]};
checks.push([semanticCandidate(row).id==='signals','strong agreement'],[semanticCandidate({...row,contextRank:[{id:'ecology',score:.49},{id:'signals',score:.42}]}).id===null,'disagreement'],[semanticCandidate({...row,contextRank:[{id:'signals',score:.49},{id:'ecology',score:.47}]}).id===null,'near tie'],[semanticCandidate({...row,questionRank:[{id:'signals',score:.30},{id:'ecology',score:.20}]}).id===null,'low similarity']);
if(checks.some(([pass])=>!pass))throw Error('Restraint checks failed: '+JSON.stringify(checks));
console.log(JSON.stringify({suite,policy:POLICY,applicationSha256:sha,checks:checks.map(([pass,name])=>({name,pass})),reports:{original:count(rows.map(r=>r.originalStatus)),restrained:count(rows.map(r=>r.restrained.status)),evidence:count(rows.map(r=>r.evidence.status)),reasons:count(rows.map(r=>r.restrained.reason)),evidenceReasons:count(rows.map(r=>r.evidence.reason))},rows,limitations:'Development thresholds were selected using the baseline. Scores are not probabilities. Lexical evidence is a diagnostic variant, not an independently validated safety gate.'},null,2));
