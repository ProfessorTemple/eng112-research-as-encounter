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
