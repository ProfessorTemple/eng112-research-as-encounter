const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const KEY='eng112-guided-journey-example-v1';
const url='http://127.0.0.1:8765/guided-journey-example.html';
test('a stale writable tab cannot replace newer writing and can download its own draft',async({page,context})=>{
 await page.goto(url);
 await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({step:20,essayDraft:'Original essay',encounter:'Original encounter'})),KEY);
 await page.reload();
 const second=await context.newPage();await second.goto(url);
 const firstDraft=page.getByLabel('My essay draft',{exact:true}),secondDraft=second.getByLabel('My essay draft',{exact:true});
 await expect(firstDraft).toHaveValue('Original essay');await expect(secondDraft).toHaveValue('Original essay');
 await firstDraft.fill('Newer essay in first tab');
 await secondDraft.fill('Unsaved essay in second tab');
 await expect(second.getByText(/Saving paused: another tab changed the notebook/)).toBeVisible();
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).essayDraft,KEY)).toBe('Newer essay in first tab');
 await expect(secondDraft).toHaveValue('Unsaved essay in second tab');
 const d=second.waitForEvent('download');await second.getByRole('button',{name:'Download my current text backup',exact:true}).click();const file=await d;
 const backup=JSON.parse(await fs.readFile(await file.path(),'utf8'));
 expect(backup.essayDraft).toBe('Unsaved essay in second tab');
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).essayDraft,KEY)).toBe('Newer essay in first tab');
});
test('invalid saved data opens recovery and downloads the exact original without overwriting it',async({page})=>{
 await page.goto(url);const raw=JSON.stringify({step:2,words:null,essayDraft:'Irreplaceable writing'});
 await page.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,raw]);await page.reload();
 await expect(page.getByRole('heading',{name:'Recover my notebook',exact:true})).toBeVisible();
 expect(await page.evaluate(k=>localStorage.getItem(k),KEY)).toBe(raw);
 const d=page.waitForEvent('download');await page.getByRole('button',{name:'Download original saved data',exact:true}).click();const file=await d;
 expect(await fs.readFile(await file.path(),'utf8')).toBe(raw);
 expect(await page.evaluate(k=>localStorage.getItem(k),KEY)).toBe(raw);
});
test('a valid legacy notebook resumes and persists writing without a migration',async({page})=>{
 await page.goto(url);await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({step:20,essayDraft:'Legacy essay',encounter:'A remembered place'})),KEY);await page.reload();
 await expect(page.getByLabel('My essay draft',{exact:true})).toHaveValue('Legacy essay');
 await page.getByLabel('My essay draft',{exact:true}).fill('Revised legacy essay');
 await page.reload();await expect(page.getByLabel('My essay draft',{exact:true})).toHaveValue('Revised legacy essay');
});
test('a stale tab cannot restore over a newer notebook',async({page,context})=>{
 await page.goto(url);await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({step:20,essayDraft:'Original essay'})),KEY);await page.reload();
 const second=await context.newPage();await second.goto(url);
 await page.getByLabel('My essay draft',{exact:true}).fill('Newer essay');
 await second.getByText('Backup or restore my notebook',{exact:true}).click();
 await second.getByLabel('Restore a notebook backup (.zip or .json)',{exact:true}).setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({prototype:'guided-journey-v1',step:20,essayDraft:'Older backup'}))});
 await expect(second.getByText(/Saving is paused. Download your current work and resolve the storage warning before restoring/)).toBeVisible();
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).essayDraft,KEY)).toBe('Newer essay');
});
