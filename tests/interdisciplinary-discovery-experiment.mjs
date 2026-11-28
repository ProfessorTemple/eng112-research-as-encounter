/* Synthetic discovery evaluation only. Never import into the student application. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const suite=process.env.DISCOVERY_SUITE||'interdisciplinary-discovery-baseline-v1';
if(!['interdisciplinary-discovery-baseline-v1','interdisciplinary-discovery-holdout-v1','interdisciplinary-discovery-challenge-v1'].includes(suite))throw Error('Only frozen synthetic suites are permitted.');
const cases=JSON.parse(read('./'+suite+'.json')).cases;
const html=read('../guided-journey-example.html');
const sha=createHash('sha256').update(html).digest('hex');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const end=script.lastIndexOf('if(REFERENCE_VIEW){renderJournalReference()');
if(end<0)throw Error('Application bootstrap changed; review before running.');
const app=Function('location','localStorage','document','URLSearchParams',script.slice(0,end)+';return {wordOptions,translationDirections,choices,conceptNormalize,continuityTerms,blank,setState:v=>{state=v},profiles:[...translationModels(),...extraTranslationModels(),...additionalHumanModels(),...reflectiveTranslationModels(),...networkModels(),...semanticModels(),...contextualModels()]};')({search:''},{getItem:()=>null},{getElementById:()=>null},class{get(){return null}});
const status=(c,ids)=>!c.acceptable.length?(ids.length?'unexpected-lens':'appropriate-abstention'):!ids.length?'missed':c.acceptable.includes(ids[0])?'primary-match':ids.some(x=>c.acceptable.includes(x))?'alternate-match':'unlisted';
const rows=cases.map(c=>{
 const phrases=app.wordOptions(c.encounter,[],[]),qt=new Set(app.continuityTerms(c.question));
 const words=phrases.map((p,i)=>({p,i,n:app.continuityTerms(p).filter(t=>qt.has(t)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.i-b.i).slice(0,3).map(x=>x.p);
 app.setState({...app.blank(),encounter:c.encounter,question:c.question,words,inquiryRevised:true});
 const ids=app.translationDirections(c.question,c.encounter,words).map(x=>x.id),search=app.choices(c.question)[0]?.q||null;
 const anchorHits=c.anchors.filter(a=>phrases.some(p=>{
  const aa=app.conceptNormalize(a),pp=app.conceptNormalize(p);if(aa===pp||(' '+pp+' ').includes(' '+aa+' '))return true;
  const at=app.continuityTerms(a),pt=app.continuityTerms(p),n=at.filter(x=>pt.includes(x)).length;return at.length>=2&&n>=2&&n/at.length>=.5;
 }));
 return {id:c.id,domain:c.domain,expected:c.acceptable,phrases,words,anchorHits,ids,search,status:status(c,ids)};
});
const count=values=>Object.fromEntries([...new Set(values)].map(v=>[v,values.filter(x=>x===v).length]));
const reports={local:count(rows.map(r=>r.status)),phraseCases:rows.filter(r=>r.anchorHits.length).length,phraseEvaluable:cases.filter(c=>c.anchors.length).length};
if(process.env.EMBEDDING_MODEL){
 const {pipeline,env}=await import('@huggingface/transformers');
 env.allowLocalModels=false;
 const model=process.env.EMBEDDING_MODEL;
 if(!['Xenova/all-MiniLM-L6-v2','Xenova/e5-small-v2'].includes(model))throw Error('Unapproved research model');
 const embed=await pipeline('feature-extraction',model,{dtype:'q8',device:'cpu'});
 const prefix=(t,q)=>model.includes('e5')?(q?'query: ':'passage: ')+t:t;
 const encode=async(texts,q=false)=>(await embed(texts.map(t=>prefix(t,q)),{pooling:'mean',normalize:true})).tolist();
 const profiles=[...new Map(app.profiles.map(m=>[m.id,m])).values()];
 const pv=await encode(profiles.map(m=>[m.term,m.definition,m.companion,m.companionDef,m.question].join(' ')));
 const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
 for(let i=0;i<cases.length;i++){
  const c=cases[i],r=rows[i],texts=[c.question,[c.question,...r.words,c.encounter].join(' ')];
  const [q,ctx]=await encode(texts,true);
  const ranked=v=>profiles.map((m,j)=>({id:m.id,score:+dot(v,pv[j]).toFixed(5)})).sort((a,b)=>b.score-a.score);
  r.questionRank=ranked(q).slice(0,5);r.contextRank=ranked(ctx).slice(0,5);
  // Deliberately not calibrated: agreement is a research comparison, not a release gate.
  const agreed=r.questionRank[0].id===r.contextRank[0].id?[r.questionRank[0].id]:[];
  const hybrid=r.ids.length?r.ids:agreed;
  r.semantic={question:status(c,[r.questionRank[0].id]),context:status(c,[r.contextRank[0].id]),agreement:status(c,agreed),hybrid:status(c,hybrid)};
 }
 for(const k of ['question','context','agreement','hybrid'])reports[k]=count(rows.map(r=>r.semantic[k]));
}
console.log(JSON.stringify({suite,applicationSha256:sha,model:process.env.EMBEDDING_MODEL||null,reports,rows,limitations:'Synthetic only; labels provisional; agreement is uncalibrated and not a safety guarantee. No actual student data or production integration.'},null,2));
