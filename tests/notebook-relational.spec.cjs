const {test,expect}=require('@playwright/test');
const url=process.env.GUIDED_URL||'http://127.0.0.1:8765/guided-journey-example.html';
const KEY='eng112-guided-journey-example-v1';
const encounter='I waited in line before sunrise. I heard layers of birds singing when I am normally asleep.';
const question='What happens in the world when I am not present, such as the songs of birds when I am asleep?';
async function seed(page,q){await page.goto(url);await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,{step:3,encounter,question:q,words:['birds singing','layers of songs','before sunrise']}]);await page.reload();}
test('philosophical search comes first, science remains an optional alternative',async({page})=>{
 await seed(page,question);
 await expect(page.getByLabel('Search words (you can edit these)',{exact:true})).toHaveValue('"philosophy of perception" AND "human awareness"');
 await page.getByText('Explore other search combinations',{exact:true}).click();
 await page.getByRole('button',{name:/"dawn chorus" AND "birdsong"/}).click();
 await expect(page.getByLabel('Search words (you can edit these)',{exact:true})).toHaveValue('"dawn chorus" AND "birdsong"');
 await page.reload();
 await expect(page.getByLabel('Search words (you can edit these)',{exact:true})).toHaveValue('"dawn chorus" AND "birdsong"');
 await expect(page.getByLabel('My research question',{exact:true})).toHaveValue(question);
});
test('literal scientific inquiry does not inherit philosophical classification',async({page})=>{
 await seed(page,'Why do birds sing before sunrise?');
 await expect(page.getByLabel('Search words (you can edit these)',{exact:true})).toHaveValue('"dawn chorus" AND "birdsong"');
 const ids=await page.evaluate(()=>relationalDirections(state.question,state.encounter).map(x=>x.id));expect(ids).toEqual(['dawn-song']);
});
