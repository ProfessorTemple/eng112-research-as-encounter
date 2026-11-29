const {test,expect}=require('@playwright/test');
const {AxeBuilder}=require('@axe-core/playwright');
const url=process.env.GUIDED_URL||'http://127.0.0.1:8765/guided-journey-example.html';
const KEY='eng112-guided-journey-example-v1';
const fixture={step:3,encounter:'I listened to my grandfather at a diner.',question:'How does listening shape family relationships?',words:['listening','family'],essayDraft:'I remember the conversation.',notes:[{id:'n1',title:'Family memory',author:'Researcher',passage:'Listening shapes family memory.',reflection:'A connection to explore.'}]};
test.use({viewport:{width:375,height:667},hasTouch:true,isMobile:true});
async function seed(page,state){await page.goto(url);await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,state]);await page.reload();}
test('touch journey puts active research ahead of auxiliary notebook controls',async({page})=>{
 await seed(page,fixture);
 const primary=page.getByRole('button',{name:'Use this search →',exact:true});
 const shelf=page.getByText('My notebooks',{exact:true});
 await expect(primary).toBeVisible();
 expect(await page.evaluate(()=>{const main=document.querySelector('main');const primary=[...main.querySelectorAll('button')].find(b=>b.textContent==='Use this search →');const shelf=[...main.querySelectorAll('summary')].find(s=>s.textContent==='My notebooks');return !!(primary.compareDocumentPosition(shelf)&Node.DOCUMENT_POSITION_FOLLOWING)})).toBe(true);
 expect((await primary.boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect((await shelf.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await page.getByLabel('Search words (you can edit these)').fill('listening AND relational ethics');
 await primary.tap();
 await expect(page.getByRole('heading',{name:'Search for a source',exact:true})).toBeFocused();
 await page.getByRole('button',{name:'I copied it myself →',exact:true}).tap();
 await expect(page.getByRole('heading',{name:'Search for a source',exact:true})).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('automated WCAG A/AA checks on representative narrow-screen pages',async({page})=>{
 test.setTimeout(120000);
 for(const step of [0,1,3,4,6,9,16,20,23,33,34]){
  await seed(page,{...fixture,step,search:'listening AND relational ethics',library:'copy',journalStage:'details'});
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})), 'axe violations at page '+step).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'reflow at page '+step).toBe(true);
 }
});
