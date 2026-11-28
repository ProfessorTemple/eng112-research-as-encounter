/* Research only. Real browser inference on hardcoded synthetic sentences; never import into the notebook. */
const {test,expect}=require('@playwright/test');
const model='Xenova/all-MiniLM-L6-v2';
const profiles=[
 'Cultural transmission and shared practice: how skills, customs and meanings are learned by participating with others.',
 'Urban ecology: how urban land use, vegetation and the built environment shape ecosystems.',
 'Lived religion: how ordinary activities and relationships express religious and spiritual experience.'
];
const questions=[
 'How do children learn traditional cooking techniques by watching their relatives?',
 'How does street tree cover influence city temperatures and habitat?',
 'Why might an ordinary household activity feel like a form of prayer?'
];
const cosine=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const top=(vectors)=>questions.map((q,i)=>profiles.map((p,j)=>({index:j,score:cosine(vectors[profiles.length+i],vectors[j])})).sort((a,b)=>b.score-a.score)[0].index);
test('MiniLM browser WASM feasibility and synthetic Node comparison',async({page,browserName})=>{
 test.setTimeout(240000);
 const requests=[];
 page.on('request',r=>requests.push({url:r.url(),method:r.method(),body:r.postData()}));
 await page.route('http://127.0.0.1:8765/synthetic-runtime.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic semantic runtime test</title>'}));
 await page.goto('http://127.0.0.1:8765/synthetic-runtime.html');
 const start=Date.now();
 const browser=await page.evaluate(async({model,texts})=>{
  const t0=performance.now();
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');
  env.allowLocalModels=false;
  env.useBrowserCache=false;
  env.backends.onnx.wasm.numThreads=1;
  env.backends.onnx.wasm.proxy=false;
  const embed=await pipeline('feature-extraction',model,{dtype:'q8',device:'wasm'});
  const loaded=performance.now();
  const vectors=(await embed(texts,{pooling:'mean',normalize:true})).tolist();
  return {vectors,loadMs:Math.round(loaded-t0),inferenceMs:Math.round(performance.now()-loaded)};
 },{model,texts:[...profiles,...questions]});
 const browserElapsed=Date.now()-start;
 const {pipeline,env}=await import('@huggingface/transformers');
 env.allowLocalModels=false;
 const nodeEmbed=await pipeline('feature-extraction',model,{dtype:'q8',device:'cpu'});
 const nodeVectors=(await nodeEmbed([...profiles,...questions],{pooling:'mean',normalize:true})).tolist();
 const rankedBrowser=top(browser.vectors),rankedNode=top(nodeVectors);
 const outbound=requests.filter(r=>!r.url.startsWith('http://127.0.0.1:8765/'));
 const textInRequest=outbound.some(r=>[...profiles,...questions].some(t=>r.url.includes(encodeURIComponent(t))||r.url.includes(t)||String(r.body||'').includes(t)));
 const badMethods=outbound.filter(r=>!['GET','HEAD','OPTIONS'].includes(r.method)||r.body);
 const maxAbsDifference=Math.max(...browser.vectors.flatMap((a,i)=>a.map((x,j)=>Math.abs(x-nodeVectors[i][j]))));
 console.log(JSON.stringify({browserName,model,loadMs:browser.loadMs,inferenceMs:browser.inferenceMs,browserElapsed,dimension:browser.vectors[0]?.length,rankedBrowser,rankedNode,maxAbsDifference,remoteHosts:[...new Set(outbound.map(r=>new URL(r.url).host))],outboundRequests:outbound.length,textInRequest,nonDownloadRequests:badMethods.length,limitations:'Synthetic cold-load experiment; remote model and library downloads; no student data, no production deployment.'},null,2));
 expect(browser.vectors).toHaveLength(6);
 expect(browser.vectors.every(a=>a.length===384&&a.every(Number.isFinite)&&Math.abs(cosine(a,a)-1)<.02)).toBe(true);
 expect(rankedBrowser).toEqual(rankedNode);
 expect(rankedBrowser).toEqual([0,1,2]);
 expect(textInRequest).toBe(false);
 expect(badMethods).toEqual([]);
});