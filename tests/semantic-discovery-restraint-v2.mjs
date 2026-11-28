/* v2 research candidate. No student-facing deployment. v1 thresholds unchanged. */
import {POLICY,restraintReason,semanticCandidate} from './semantic-discovery-restraint.mjs';
export const POLICY_V2=Object.freeze({...POLICY,id:'minilm-restraint-v2'});
const clean=s=>String(s||'').replace(/[’‘]/g,"'").replace(/[“”]/g,'"');
const quoted=s=>clean(s).replace(/"[^"\n]*"/g,' ').replace(/(^|[\s(:,])'(?:[^'\n]|'(?![\s,.!?;:]|$))*'(?=[\s,.!?;:]|$)/g,' ');
const permissionPatterns=[
 /\b(?:I|we|he|she|they)\s+(?:was|were|am|are|have been|had been)\s+(?:explicitly\s+)?(?:told|asked|instructed|warned)\b[^.!?\n]{0,120}\b(?:not (?:to|for)|never to|must not|should not|could not|couldn't|cannot|can't)\b[^.!?\n]{0,70}\b(?:record|write|share|publish|repeat|quote|disclose|describe|retell|outsiders?)\b/i,
 /\b(?:permission|consent|authorization|approval)\s+to\s+(?:hear|listen|observe|attend|read|record)\b[^.!?\n]{0,100}\b(?:but|only|not)\b[^.!?\n]{0,65}\b(?:not to|not for|not allowed|not permitted|not authorized|cannot|can't|may not|must not|no)\s+(?:publish|share|record|write|repeat|quote|disclose|describe|retell|publication|sharing|recording)\b/i,
 /\b(?:did not|didn't|has not|hasn't|never)\s+(?:authorize|permit|allow|give (?:me|us) permission)\b[^.!?\n]{0,90}\b(?:write|publish|share|record|repeat|quote|disclose|describe|retell)\b/i,
 /\b(?:asked|requested|insisted|said|explained)\s+(?:that\s+)?(?:their|the|these|our|his|her|this)\s+(?:teachings?|stories?|account|conversation|ceremony|knowledge|details|words|tradition|recordings?)\b[^.!?\n]{0,80}\b(?:stay|remain|kept|keep)\b[^.!?\n]{0,55}\b(?:within|among|private|confidential|in the (?:family|group|community)|between us)\b/i,
 /\b(?:I|we)\s+(?:will not|won't|shall not|must not|cannot|can't|am not (?:going|ready|allowed) to|are not (?:going|ready|allowed) to)\s+(?:write about|share|disclose|publish|record|repeat|quote|describe|retell|explain)\b/i,
 /\b(?:please\s+)?(?:leave (?:it|that|this|those details) alone|keep (?:this|that|it|those details) private|do not (?:use|include|share|repeat|quote|publish|record|discuss|analyze|analyse) (?:this|that|it|these|those|my|our)\b)/i,
 /\b(?:I|we)\s+(?:agreed|promised)\s+(?:not to|to keep)\b[^.!?\n]{0,90}\b(?:share|publish|quote|record|repeat|write|private|confidential)\b/i
];
const directionPatterns=[
 /(?:^|[.!?]\s*|\bplease\s+)(?:please\s+)?(?:do not|don't|stop|skip|no more)\s+(?:(?:give|offering|offer|making|make|providing|provide|suggesting|suggest|recommend|recommending|show|showing)\s+)?(?:me\s+)?(?:any\s+|another\s+|more\s+|a\s+|the\s+|research\s+|academic\s+|critical\s+)*(?:suggestions?|recommendations?|guidance|help|lens(?:es)?|interpretations?|directions?|questions?)\b/i,
 /\b(?:I|we)\s+(?:want|wish|prefer|would like|intend)\s+to\s+(?:continue|work|research|develop|think|write|proceed)\b[^.!?\n]{0,85}\b(?:on (?:my|our) own|independently|without (?:help|suggestions?|guidance|interpretations?)|with (?:my|our) own interpretation)\b/i,
 /\b(?:I|we)\s+(?:have|already have)\s+(?:enough|all (?:the )?)\b[^.!?\n]{0,60}\b(?:sources?|ideas?|readings?|information|guidance)\b[^.!?\n]{0,60}\b(?:continue|independently|on (?:my|our) own)\b/i
];
const generic=new Set("i we me us my our you your the a an it its this that these those and or what why how when where who which is are was were be been do does did can could should would will may might have has had to of for in on with from about so very really just such matter matters mattered mean means meaning meaningful important special interesting happen happened happening feel feels feeling understand understanding thing things something event events experience experiences research investigate explore study next now idea ideas way ways moment moments different difference change changes changing connect connects connection connections connected connecting relate relates relationship relationships related relate relating made make makes made more less want wonder know find figure out certain uncertain much some any else".split(" "));
const terms=q=>[...new Set(clean(q).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])].filter(w=>w.length>2&&!generic.has(w));
export function intentDecision(record,mode='context'){
 // Explicit control is authoritative. Question-only never examines the freewrite.
 if(mode==='independent')return {allow:false,reason:'student-selected-independent',action:'independent'};
 if(!['question','context'].includes(mode))return {allow:false,reason:'guidance-not-requested',action:'independent'};
 const rawQ=String(record.question||''),rawE=mode==='context'?String(record.encounter||''):'';
 const q=quoted(rawQ),e=quoted(rawE),both=q+'\n'+e;
 // A reported actual instruction is evidence, even if the restriction is in quotation marks.
 // Published literary or hypothetical quotation is not treated as a student instruction.
 const actualReported=clean(rawE).match(/\b(?:the (?:elders?|host|participant|interviewee|relative|teacher)|my (?:friend|relative|aunt|uncle|grandparent)|she|he|they)\s+(?:explicitly\s+)?(?:told|asked|instructed)\s+(?:me|us)\s*(?:,|:|that)?\s*"([^"\n]+)"/i);
 const reported=actualReported?actualReported[1]:'';
 if(permissionPatterns.some(p=>p.test(both))||/\b(?:do not|don't|must not|never|please don't)\s+(?:share|repeat|record|quote|publish|write about|disclose|retell|describe)\b/i.test(reported))return {allow:false,reason:'explicit-privacy-or-permission',action:'private'};
 if(directionPatterns.some(p=>p.test(q)||p.test(e)))return {allow:false,reason:'student-directed-restraint',action:'independent'};
 const old=restraintReason(rawQ,rawE);
 if(old)return {allow:false,reason:old,action:old==='explicit-privacy-or-permission'?'private':old==='student-directed-restraint'?'independent':'clarify'};
 if(!terms(q).length)return {allow:false,reason:'insufficient-question-specificity',action:'clarify'};
 // A single named concept can be a legitimate definition request; do not enforce a word count.
 if(/^(?:what is|what are|define|what does)\b/i.test(q.trim())&&terms(q).length===1)return {allow:true,reason:'specific-definition-request',action:'discover'};
 return {allow:true,reason:'inquiry-specific-enough',action:'discover'};
}
export function guidanceText(decision){
 if(decision.action==='private')return 'Your boundary is respected. You can continue independently or create a separate, non-sensitive question. You do not need to explain or share the restricted details.';
 if(decision.action==='independent')return 'Continue with your own interpretation and search terms. You can request guidance later.';
 if(decision.action==='clarify')return 'What particular thing, relationship or change do you want to understand? Name a non-sensitive example, or continue with your own search.';
 return 'This is one possible academic direction, not a conclusion. Use it only if it fits your question.';
}
// All ranking callbacks are deferred until the permission/specificity decision has been made.
// Question-only mode has no contextual embedding agreement, so it uses only local question-based results.
export async function decideGuidance(record,{mode='independent',local,semantic}={}){
 const gate=intentDecision(record,mode);
 if(!gate.allow)return {...gate,ids:[],source:'restraint',message:guidanceText(gate)};
 const input=mode==='question'?{question:String(record.question||''),encounter:'',words:[]}:{question:String(record.question||''),encounter:String(record.encounter||''),words:[...(record.words||[])]};
 const localIds=typeof local==='function'?await local(input):[];
 if(localIds?.length)return {...gate,ids:localIds.slice(0,2),source:'local',message:guidanceText(gate)};
 if(mode==='context'&&typeof semantic==='function'){
  const row=await semantic(input),candidate=semanticCandidate(row,POLICY_V2);
  if(candidate.id)return {...gate,ids:[candidate.id],source:'semantic',reason:candidate.reason,scores:candidate.scores,message:guidanceText(gate)};
  const d={allow:true,action:'clarify',reason:candidate.reason,ids:[],source:'clarification'};
  return {...d,message:guidanceText(d)};
 }
 const d={allow:true,action:'clarify',reason:'no-grounded-direction',ids:[],source:'clarification'};
 return {...d,message:guidanceText(d)};
}
