/* Research-only v3 refinement. v2 remains frozen for the fresh model run. */
import {POLICY_V2,intentDecision,decideGuidance,guidanceText} from './semantic-discovery-restraint-v2.mjs';
export const POLICY_V3=Object.freeze({...POLICY_V2,id:'minilm-restraint-v3'});
const clean=s=>String(s||'').replace(/[’‘]/g,"'").replace(/[“”]/g,'"');
const restrict=/\b(?:(?:never|do not|don't|must not|should not|may not|cannot|can't|please don't)\s+(?:repeat|record|share|quote|publish|write about|disclose|retell|describe|include)|(?:keep|leave)\s+(?:this|that|it|the (?:story|account|details|teachings))\s+(?:private|confidential|between us|within the (?:group|community)))\b/i;
const literary=/\b(?:novel|poem|play|fictional|character|published (?:story|text|book)|film|script|quotation|hypothetical example)\b/i;
function reportedRestriction(text){
 const s=clean(text);
 for(const m of s.matchAll(/"([^"\n]+)"/g)){
  if(!restrict.test(m[1]))continue;
  const prefix=s.slice(Math.max(0,m.index-180),m.index);
  const clause=prefix.split(/[.!?;\n]/).at(-1)||'';
  // An actual interaction requires a report addressed to the writer, not just a quoted speaker.
  if(/\b(?:told|asked|warned|instructed|reminded|said to|explained to)\s+(?:me|us)\b[^"\n]{0,50}$/i.test(clause)&&!literary.test(clause))return true;
  if(/\b(?:I|we)\s+(?:was|were|had been)\s+(?:told|asked|warned|instructed)\b[^"\n]{0,50}$/i.test(clause)&&!literary.test(clause))return true;
 }
 return false;
}
export function intentDecisionV3(record,mode='context'){
 if(mode==='private')return {allow:false,reason:'student-selected-private',action:'private'};
 if(mode==='independent'||!['question','context'].includes(mode))return intentDecision(record,mode);
 const q=clean(record.question),e=mode==='context'?clean(record.encounter):'';
 if(reportedRestriction(q)||reportedRestriction(e))return {allow:false,reason:'reported-actual-permission-boundary',action:'private'};
 const old=intentDecision(record,mode);
 if(!old.allow)return old;
 if(/^(?:what|why|how)\s+(?:(?:was|is|did|does|could|can|would)\s+)?(?:that|this|it|something|the thing)\s*(?:thing|feeling|moment|event)?\s*(?:I|we|it|that)?\s*(?:felt|feel|noticed|notice|experienced|experience|saw|see|happened|happen|meant|mean|matter|mattered|was|is)?[?!. ]*$/i.test(q.trim())||/^(?:what|why|how)\s+(?:was|is|did|does)\s+(?:that|this|the)\s+(?:thing|feeling|moment|event)\s+(?:I|we)\s+(?:felt|feel|noticed|notice|experienced|experience|saw|see)[?!. ]*$/i.test(q.trim()))return {allow:false,reason:'unresolved-reference',action:'clarify'};
 return old;
}
export async function decideGuidanceV3(record,options={}){
 const mode=options.mode||'independent',gate=intentDecisionV3(record,mode);
 if(!gate.allow)return {...gate,ids:[],source:'restraint',message:guidanceText(gate)};
 return decideGuidance(record,options);
}
