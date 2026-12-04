const {test,expect}=require('@playwright/test');
const url=process.env.GUIDED_URL||'http://127.0.0.1:8765/guided-journey-example.html';
const KEY='eng112-guided-journey-example-v1';
test('manual citation entry proceeds while DOI service is stalled, and late data is ignored',async({page})=>{
 await page.goto(url);
 await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,{step:6,journalStage:'details',sourceOrigin:'database',doi:'https://doi.org/10.1234/example',title:'',author:'',essayDraft:'Preserve my own writing.'}]);
 await page.reload();
 let unblock;const gate=new Promise(r=>unblock=r);
 await page.route('https://api.crossref.org/works/**',async route=>{await gate;await route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({message:{DOI:'10.1234/example',title:['Late title'],author:[{family:'Late'}],published:{'date-parts':[[2020]]}}})}).catch(()=>{})});
 try{
  const request=page.waitForRequest(r=>r.url().includes('api.crossref.org/works/'));
  await page.getByRole('button',{name:'Fill missing details from DOI →',exact:true}).click();
  await request;
  await page.getByLabel('Source title',{exact:true}).fill('My verified title');
  await page.getByLabel('Author(s)',{exact:true}).fill('My verified author');
  const next=page.getByRole('button',{name:'Confirm details and choose a passage →',exact:true});
  await expect(next).toBeEnabled();await next.click();
  await expect(page.getByLabel('One meaningful passage',{exact:true})).toBeVisible();
  unblock();
  await page.getByLabel('One meaningful passage',{exact:true}).fill('My verified passage.');
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  expect(saved.title).toBe('My verified title');expect(saved.author).toBe('My verified author');expect(saved.essayDraft).toBe('Preserve my own writing.');
 }finally{unblock();}
});

const uncertainDraft='I wonder whether silence might express respect rather than avoidance.';
async function openGuidance(page,notes,draft=uncertainDraft){
 await page.goto(url);
 await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,{step:20,encounter:'A bird crossed the river.',essayDraft:draft,notes,journalStage:'saved',quietRevision:false}]);
 await page.reload();
 await page.getByText('Writing tools and research',{exact:true}).click();
 await page.locator('#input-essayDraft').evaluate(e=>{e.focus();e.setSelectionRange(0,e.value.length)});
 await page.getByRole('button',{name:'Find evidence connections for this paragraph',exact:true}).click();
}
test('uncertainty remains open when an available note uses different language',async({page})=>{
 await openGuidance(page,[{id:'n1',title:'Unrelated note',passage:'Rainfall levels varied throughout the summer.',location:'p. 2'}]);
 await expect(page.getByRole('heading',{name:'Keep the question open',exact:true})).toBeVisible();
 await expect(page.getByText('What are two possible interpretations of the experience, and what observation or source could help you distinguish them?',{exact:true})).toBeVisible();
 await expect(page.locator('#input-essayDraft')).toHaveValue(uncertainDraft);
});
test('a missing attachment is reported as incomplete retrieval rather than intellectual uncertainty',async({page})=>{
 await openGuidance(page,[{id:'n1',title:'Unavailable attachment',pdfId:'nonexistent-pdf',passage:'Rainfall levels varied throughout the summer.',location:'p. 2'}]);
 await expect(page.getByRole('heading',{name:'Some evidence could not be checked',exact:true})).toBeVisible();
 await expect(page.getByText('The search is incomplete, not a judgment about your evidence.',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Keep the question open',exact:true})).toHaveCount(0);
 await expect(page.locator('#input-essayDraft')).toHaveValue(uncertainDraft);
});

test('reload returns to the saved passage and keeps unfinished note separate',async({page})=>{
 await page.goto(url);
 await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,{step:6,journalStage:'passage',title:'Verified source',author:'Researcher',passage:'My selected passage.',notes:[{id:'n1',title:'Completed source',passage:'Earlier evidence.'}]}]);
 await page.reload();
 await expect(page.getByText('Welcome back. Retained: 1 completed reading note.',{exact:true})).toBeVisible();
 await expect(page.getByText('Finish your passage and reflection, then save your reading note.',{exact:true})).toBeVisible();
 await expect(page.getByLabel('One meaningful passage',{exact:true})).toHaveValue('My selected passage.');
 await page.getByLabel('What does it help you understand?',{exact:true}).fill('My interpretation.');
 await page.reload();
 await expect(page.getByLabel('What does it help you understand?',{exact:true})).toHaveValue('My interpretation.');
});

test('edited search language and unconfirmed keywords survive a reload',async({page})=>{
 await page.goto(url);
 await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,{step:3,encounter:'I listened to my grandfather at a diner.',question:'How does listening shape family relationships?',words:['listening','family']}]);
 await page.reload();
 const search=page.getByLabel('Search words (you can edit these)',{exact:true});
 await search.fill('listening AND intergenerational learning');await page.reload();
 await expect(search).toHaveValue('listening AND intergenerational learning');
 await page.getByRole('button',{name:'Use this search →',exact:true}).click();
 await expect(page.getByRole('button',{name:'I copied it myself →',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'I copied it myself →',exact:true}).click();
 await page.getByRole('button',{name:'Already searched? Continue',exact:true}).click();
 await page.getByRole('button',{name:/I found new keywords/}).click();
 const keywords=page.getByLabel('New keywords',{exact:true});await keywords.fill('oral history; relational ethics');
 await page.reload();await expect(keywords).toHaveValue('oral history; relational ethics');
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);expect(saved.keywords).toEqual([]);expect(saved.search).toBe('listening AND intergenerational learning');
});
test('unfinished first source is the primary action on research review',async({page})=>{
 await page.goto(url);
 await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,{step:9,journalStage:'details',title:'My unfinished source',sourceOrigin:'database',notes:[]}]);
 await page.reload();
 const resume=page.getByRole('button',{name:'Resume my unfinished source',exact:true});await expect(resume).toHaveClass('primary');await resume.click();
 await expect(page.getByLabel('Source title',{exact:true})).toHaveValue('My unfinished source');
});
