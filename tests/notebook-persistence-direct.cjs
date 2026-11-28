/* Direct regression tests on the actual inline app, with simulated browser storage. */
const fs=require('node:fs');
const assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../guided-journey-example.html'),'utf8');
const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
const end=script.lastIndexOf('if(REFERENCE_VIEW){');
if(end<0)throw Error('App bootstrap not found');
const load=(store,view='')=>Function('location','localStorage','document','URLSearchParams',script.slice(0,end)+';return {state:()=>state,save,blank,validateNotebook,resumeModel,ok:()=>storageOK};')({search:view},store,{getElementById:()=>null},URLSearchParams);
const storage=(initial=null)=>({raw:initial,getItem(){return this.raw},setItem(k,v){this.raw=v}});
const cases=[
 ['empty notebook has no resume cue',()=>{const a=load(storage());assert.equal(a.resumeModel(a.state()),null)}],
 ['return to a saved draft and completed notes',()=>{const a=load(storage(JSON.stringify({step:20,essayDraft:'My essay',notes:[{id:'n1',title:'Article'}]})));assert.equal(a.resumeModel(a.state()).summary,'Retained: 1 completed reading note · essay draft.');assert.equal(a.state().step,20)}],
 ['interrupted import preserves existing citation and draft',()=>{const a=load(storage(JSON.stringify({step:6,journalStage:'details',pdfName:'article.pdf',pdfImportStatus:'reading',title:'Verified title',essayDraft:'My essay'})));assert.match(a.resumeModel(a.state()).next,/interrupted/);assert.equal(a.state().title,'Verified title');assert.equal(a.state().essayDraft,'My essay')}],
 ['unfinished passage resumes before completion',()=>{const a=load(storage(JSON.stringify({step:6,journalStage:'passage',passage:'My passage'})));assert.match(a.resumeModel(a.state()).next,/Finish your passage/);assert.equal(a.state().notes.length,0)}],
 ['unfinished source is separately acknowledged after research detour',()=>{const a=load(storage(JSON.stringify({step:9,title:'Not complete',journalStage:'details'})));assert.match(a.resumeModel(a.state()).next,/unfinished source/)}],
 ['silent failed write is not reported saved',()=>{const s=storage(),a=load(s);s.setItem=()=>{};a.state().essayDraft='Keep this';assert.equal(a.save(),false);assert.equal(a.ok(),false);assert.equal(a.state().essayDraft,'Keep this')}],
 ['transient write failure can recover without losing text',()=>{const s=storage(),a=load(s),write=s.setItem;s.setItem=()=>{throw Error('quota')};a.state().essayDraft='Keep this';assert.equal(a.save(),false);s.setItem=write;assert.equal(a.save(),true);assert.equal(JSON.parse(s.raw).essayDraft,'Keep this')}],
 ['stale writer preserves newer essay',()=>{const s=storage(),a=load(s),b=load(s);a.state().essayDraft='Newer essay';a.save();b.state().encounter='Second tab edit';b.save();assert.equal(JSON.parse(s.raw).essayDraft,'Newer essay');assert.equal(b.state().encounter,'Second tab edit');assert.equal(b.ok(),false)}],
 ['stale writer remains blocked across subsequent saves',()=>{const s=storage(),a=load(s),b=load(s);a.state().essayDraft='Newer essay';a.save();b.state().encounter='Unsaved';b.save();b.state().essayDraft='Other draft';b.save();assert.equal(JSON.parse(s.raw).essayDraft,'Newer essay')}],
 ['malformed vocabulary preserves exact raw storage',()=>{const raw=JSON.stringify({step:2,words:null,essayDraft:'Recover me'}),s=storage(raw),a=load(s);assert.equal(a.ok(),false);a.save();assert.equal(s.raw,raw)}],
 ['malformed JSON preserves exact raw storage',()=>{const raw='{"essayDraft":"partial',s=storage(raw),a=load(s);assert.equal(a.ok(),false);a.save();assert.equal(s.raw,raw)}],
 ['valid legacy state without prototype survives successive saves',()=>{const s=storage(JSON.stringify({step:2,words:['tree'],essayDraft:'Original'})),a=load(s);assert.equal(a.ok(),true);assert.equal(a.state().essayDraft,'Original');a.state().encounter='New encounter';a.save();a.state().question='Why?';a.save();assert.equal(JSON.parse(s.raw).essayDraft,'Original');assert.equal(JSON.parse(s.raw).question,'Why?')}],
 ['unexpected backup version is not overwritten',()=>{const raw=JSON.stringify({prototype:'future-v99',essayDraft:'Keep me'}),s=storage(raw),a=load(s);assert.equal(a.ok(),false);a.save();assert.equal(s.raw,raw)}],
 ['denied reads never trigger a blind write',()=>{let writes=0;const s={getItem(){throw Error('denied')},setItem(){writes++}},a=load(s);a.save();assert.equal(writes,0);assert.equal(a.ok(),false)}],
 ['failed write preserves in-memory work',()=>{const s=storage(),a=load(s);s.setItem=()=>{throw Error('quota')};a.state().essayDraft='Unsaved draft';a.save();assert.equal(a.state().essayDraft,'Unsaved draft');assert.equal(a.ok(),false);assert.equal(s.raw,null)}],
 ['reference view cannot write',()=>{const s=storage(JSON.stringify({essayDraft:'Original'})),a=load(s,'?view=journal'),raw=s.raw;a.state().essayDraft='Reference';a.save();assert.equal(s.raw,raw)}],
 ['external removal is a conflict rather than silent resurrection',()=>{const s=storage(JSON.stringify({essayDraft:'Original'})),a=load(s);s.raw=null;a.state().encounter='Local change';a.save();assert.equal(s.raw,null);assert.equal(a.ok(),false)}]
];
let failed=0;for(const [name,fn] of cases){try{fn();console.log('PASS '+name)}catch(e){failed++;console.log('FAIL '+name+': '+e.message)}}console.log((cases.length-failed)+'/'+cases.length+' passed');if(failed)process.exitCode=1;
