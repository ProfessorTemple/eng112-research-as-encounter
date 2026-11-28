/* Research-only semantic restraint. No browser integration. Scores are cosine similarities, not probabilities. */
export const POLICY=Object.freeze({id:'minilm-restraint-v1',minQuestion:.35,minContext:.35,minMargin:.04});
const normalize=s=>String(s||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}'\s]/gu,' ').replace(/\s+/g,' ').trim();
const unquoted=s=>String(s||'').replace(/“[^”]*”|"[^"\n]*"|‘[^’]*’/g,' ').replace(/[’‘]/g,"'");
export function restraintReason(question,encounter=''){
 const q=unquoted(question),e=unquoted(encounter),both=q+'\n'+e;
 if(/\b(?:I|we)\s+(?:do not|don't|would rather not|prefer not to)\s*(?:want to\s+)?(?:share|disclose|reveal|explain|discuss|quote|publish|record|retell)\b/i.test(both)||/\b(?:I|we)\s+(?:want|wish|prefer)\s+to\s+(?:keep|leave)\b[^.!?\n]{0,80}\b(?:private|confidential)\b/i.test(both)||/\b(?:I|we)\s+(?:do not|don't|did not|didn't|have no)\s*(?:have\s+)?permission\s+to\s+(?:share|quote|publish|record|repeat|disclose|describe|retell)\b/i.test(both)||/\b(?:asked|told)\s+(?:me|us)\s+not\s+to\s+(?:repeat|share|disclose|reveal|retell|quote|publish|record)\b/i.test(both))return 'explicit-privacy-or-permission';
 if(/\b(?:I|we)\s+(?:do not|don't)\s+(?:want|need)\s+(?:any |another |more )?(?:suggestion|suggestions|question|questions|guidance|help|a lens)\b/i.test(both)||/\b(?:I|we)\s+(?:am|are)\s+ready to continue\b/i.test(q))return 'student-directed-restraint';
 if(/\b(?:haven't|have not|hasn't|has not|not yet)\s+(?:decided|chosen|settled)\b[^.!?\n]{0,80}\b(?:topic|question|research|investigate|explore)\b/i.test(both)||/^(?:what|which)\s+(?:should|could|can|do)\s+(?:i|we)\s+(?:research|investigate|explore|study)(?:\s+(?:next|now))?[?!. ]*$/i.test(q.trim()))return 'undecided-inquiry';
 const stop=new Set("i we me us my our the a an it this that these those and or what why how when where who which is are was were be been do does did can could should would will may might have has had to of for in on with from about so very really just such matter matters mattered mean means meaning meaningful important special interesting happen happened happening feel feels feeling understand understanding thing things something event events experience experiences research investigate explore study next now".split(' '));
 const tokens=normalize(q).split(' ').filter(t=>t.length>2&&!stop.has(t));
 if(!tokens.length)return 'insufficient-question-specificity';
 return null;
}
export function semanticCandidate(row,policy=POLICY){
 const q=row.questionRank||[],c=row.contextRank||[];
 if(q.length<2||c.length<2)return {id:null,reason:'missing-rank-evidence'};
 if(q[0].id!==c[0].id)return {id:null,reason:'question-context-disagree'};
 const qm=q[0].score-q[1].score,cm=c[0].score-c[1].score;
 if(![q[0].score,c[0].score,qm,cm].every(Number.isFinite))return {id:null,reason:'invalid-scores'};
 if(q[0].score<policy.minQuestion||c[0].score<policy.minContext)return {id:null,reason:'low-similarity'};
 if(Math.min(qm,cm)<policy.minMargin)return {id:null,reason:'near-tied-candidates'};
 return {id:q[0].id,reason:'agreement-and-separation',scores:{question:q[0].score,context:c[0].score,questionMargin:qm,contextMargin:cm}};
}
export function restrainedHybrid(record,row,policy=POLICY){
 const block=restraintReason(record.question,record.encounter);
 if(block)return {ids:[],reason:block,source:'restraint'};
 if(row.ids?.length)return {ids:row.ids.slice(0,2),reason:'existing-local-direction',source:'local'};
 const candidate=semanticCandidate(row,policy);
 return {ids:candidate.id?[candidate.id]:[],reason:candidate.reason,source:candidate.id?'semantic':'clarification',scores:candidate.scores||null};
}
// Diagnostic stricter gate: evidence must be present in the current question,
// not merely in older writing. It is intentionally separate from the score rule.
export function evidenceCue(record,profile){
 if(!profile)return [];
 const q=String(record.question||'');
 const axes=profile.axes||profile.groups||[];
 return [...new Set(axes.map(a=>q.match(a)?.[0]||'').filter(Boolean))];
}
export function evidenceHybrid(record,row,profileMap,policy=POLICY){
 const r=restrainedHybrid(record,row,policy);
 if(r.source!=='semantic')return r;
 const cues=evidenceCue(record,profileMap.get(r.ids[0]));
 if(!cues.length)return {ids:[],reason:'no-catalog-cue-in-question',source:'clarification',scores:r.scores};
 return {...r,cues};
}
