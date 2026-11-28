/* Research-only request contract. Text inference is a secondary safeguard, not consent. */
import {decideGuidanceV3} from './semantic-discovery-restraint-v3.mjs';
export async function requestGuidance(record,{mode='independent',requested=false,contextPermission=false,local,semantic}={}){
 // Manual and private paths never need consent or ranking.
 if(mode==='independent'||mode==='private')return decideGuidanceV3(record,{mode});
 if(!requested||!['question','context'].includes(mode))return {allow:false,action:'independent',reason:'no-explicit-guidance-request',ids:[],source:'restraint',message:'Continue on your own, or request guidance when you want it.'};
 if(mode==='context'&&contextPermission!==true)return {allow:false,action:'permission',reason:'context-permission-not-confirmed',ids:[],source:'restraint',message:'Use your question alone, or confirm that the freewrite is appropriate to use for guidance. You do not need to disclose any private details.'};
 // Even with explicit permission, the text-based safeguard may withhold guidance.
 // Do not claim automatic detection can identify every restriction.
 return decideGuidanceV3(record,{mode,local,semantic});
}
