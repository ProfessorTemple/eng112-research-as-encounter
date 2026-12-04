/* Real application fault-injection tests; no network, PDF bytes or student data. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../guided-journey-example.html'),'utf8');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const extract=(a,b)=>{const start=script.indexOf(a),end=script.indexOf(b,start);assert(start>=0&&end>start);return script.slice(start,end)};
const code=extract('function optionalTask(','async function readArticlePDF(')+extract('function doiIdentifier(','function crossrefCitation(')+extract('function guidanceTerms(','function thesisShiftCue(')+extract('function sourceIdentity(','function evidenceClaim(')+extract('async function guideWriting(','function writingGuidanceControl(');
const {optionalTask,guideWriting,recoveryModel,localEvidenceResponse}=Function(code+';return {optionalTask,guideWriting,recoveryModel,localEvidenceResponse};')();
const focus='Listening attention belonging strengthens community relationships';
const state={notes:[{id:'one',title:'Saved source',pdfId:'pdf',passage:'Listening and attention can deepen belonging in community relationships.',location:'p. 4'}]};
const limits={total:100,perSource:10},never=()=>new Promise(()=>{}),report=()=>{},current=()=>true;
const guide=(read,s=state,active=current,budget=limits)=>guideWriting(s,focus,report,active,read,budget);
const recoveryCases=[
 ['short selection invites context without judging quality','Why?',{},0,'open','short'],
 ['technical failure takes precedence over absence of notes',focus,{unavailable:1},0,'open','partial'],
 ['unattempted attachments are not absence of evidence',focus,{limited:2},2,'open','partial'],
 ['no published notes is distinct from unsuccessful retrieval',focus,{},0,'open','no-notes'],
 ['wording gap does not imply weak evidence',focus,{},2,'open','wording-gap'],
 ['tentative interpretation can remain open','I wonder whether silence might express respect rather than avoidance.',{},2,'interpretation','uncertainty'],
 ['normal successful match adds no recovery prompt',focus,{best:{}},2,'open','matched'],
 ['partial search with a usable passage stays partial',focus,{best:{},failed:true},2,'open','partial'],
 ['causal claims are not reclassified as interpretive uncertainty','Perhaps silence causes intergenerational respect.',{},2,'causal','wording-gap']
];
const cases=[
 ...recoveryCases.map(([name,focus,response,n,claim,id])=>[name,async()=>assert.equal(recoveryModel(focus,response,n,claim).id,id)]),
 ['unexpected search failure retains local note and provenance',async()=>{const before=JSON.stringify(state),r=localEvidenceResponse(state,focus);assert.equal(r.best.kind,'saved passage');assert.equal(r.best.locator,'p. 4');assert.equal(r.failed,true);assert.equal(r.limited,1);assert.equal(JSON.stringify(state),before)}],
 ['successful optional operation',async()=>assert.equal(await optionalTask(()=>42,100),42)],
 ['hung dependency releases control and calls cleanup',async()=>{let stopped=false;await assert.rejects(optionalTask(scope=>{scope.onStop(()=>{stopped=true});return never()},10),/timed out/);assert(stopped)}],
 ['late completion cannot become a successful result',async()=>{let release,scope;const result=optionalTask(s=>{scope=s;return new Promise(r=>release=r)},10);await assert.rejects(result,/timed out/);assert.equal(scope.active(),false);release('late');await Promise.resolve();assert.equal(scope.active(),false)}],
 ['thrown dependency is rejected',async()=>await assert.rejects(optionalTask(()=>{throw Error('unavailable')},100),/unavailable/)],
 ['hung PDF retains saved passage',async()=>{const before=JSON.stringify(state),r=await guide(never);assert.equal(r.best.kind,'saved passage');assert.equal(r.unavailable,1);assert.equal(r.scanned,0);assert.equal(JSON.stringify(state),before)}],
 ['malformed evidence is rejected',async()=>{for(const invalid of [null,{readable:1,pages:[{page:0,text:'invented'}]},{readable:1,pages:[{page:2,text:{bad:true}}]},{readable:0,pages:[]}]){const r=await guide(async()=>invalid);assert.equal(r.best.kind,'saved passage');assert.equal(r.unavailable,1)}}],
 ['failed first source does not prevent checking second',async()=>{const s={notes:[...state.notes,{id:'two',title:'Second source',pdfId:'other',passage:''}]};const r=await guide(async id=>{if(id==='pdf')throw Error('unavailable');return {readable:1,pages:[{page:2,text:'Listening attention and belonging support community relationships in another setting.'}]}},s);assert.equal(r.scanned,1);assert.equal(r.unavailable,1)}],
 ['cancelled journey publishes no evidence',async()=>assert.equal(await guide(never,state,()=>false),null)],
 ['total budget skips unprocessed attachments',async()=>{const s={notes:[...state.notes,{id:'two',pdfId:'other'}]};const r=await guide(never,s,current,{total:0,perSource:10});assert.equal(r.limited,2);assert.equal(r.best.kind,'saved passage')}],
 ['no evidence never invents a source',async()=>{const r=await guide(never,{notes:[]});assert.equal(r.best,null);assert.equal(r.pair,null)}]
];
(async()=>{let failed=0;for(const [name,fn] of cases){try{await fn();console.log('PASS '+name)}catch(e){failed++;console.error('FAIL '+name+': '+e.message)}}console.log((cases.length-failed)+'/'+cases.length+' passed');if(failed)process.exitCode=1})()
