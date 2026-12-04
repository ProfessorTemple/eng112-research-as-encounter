const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const KEY='eng112-guided-journey-example-v1',url='http://127.0.0.1:8765/guided-journey-example.html';
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
const shelf=p=>p.getByText('My notebooks',{exact:true}).click();
async function seed(p,st){await p.goto(url);await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[KEY,st]);await p.reload();}
async function key(p){const id=new URL(p.url()).searchParams.get('notebook');expect(id).toMatch(/^[a-f0-9]{32}$/);return KEY+':notebook:'+id;}
test('create, write, switch and reopen without replacing original',async({page})=>{
 await seed(page,{step:20,essayDraft:'Original essay',essayTitle:'Garden essay',encounter:'Original encounter'});
 await shelf(page);await click(page,'Start a new notebook');await expect(page.getByRole('heading',{name:'Start here',exact:true})).toBeVisible();
 const other=await key(page);
 await page.getByLabel('Course and section (for example, ENG 112-02FX)',{exact:true}).fill('ENG 112-10SY');await click(page,'Start with my own experience');
 await expect(page.getByLabel('My experience',{exact:true})).toHaveValue('');
 await page.getByLabel('My experience',{exact:true}).fill('New independent encounter');
 await page.reload();await expect(page.getByLabel('My experience',{exact:true})).toHaveValue('New independent encounter');
 await shelf(page);await click(page,'Open Garden essay');await expect(page.getByLabel('My essay draft',{exact:true})).toHaveValue('Original essay');
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).encounter,other)).toBe('New independent encounter');
 await shelf(page);await page.getByRole('button',{name:/^Open Untitled notebook/}).click();
 await expect(page.getByLabel('My experience',{exact:true})).toHaveValue('New independent encounter');
});
test('damaged original can be recovered into a fresh notebook without replacing raw data',async({page})=>{
 await page.goto(url);const raw='{"essayDraft":"Irreplaceable original","words":null}';await page.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,raw]);await page.reload();
 await expect(page.getByRole('heading',{name:'Recover my notebook',exact:true})).toBeVisible();
 await click(page,'Restore a backup into a new notebook');await expect(page.getByRole('heading',{name:'Start here',exact:true})).toBeVisible();const other=await key(page);
 page.once('dialog',d=>d.accept());
 await page.getByLabel('Restore a notebook backup (.zip or .json)',{exact:true}).setInputFiles({name:'earlier.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({prototype:'guided-journey-v1',step:1,encounter:'Earlier valid writing'}))});
 await expect(page.getByLabel('My experience',{exact:true})).toHaveValue('Earlier valid writing');
 expect(await page.evaluate(k=>localStorage.getItem(k),KEY)).toBe(raw);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).encounter,other)).toBe('Earlier valid writing');
});
test('complete ZIP restores separate PDF and figure bytes within same browser',async({page})=>{
 const pdf=Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n%%EOF\n');
 await seed(page,{step:20,essayTitle:'Attachment essay',essayDraft:'Original essay',pdfId:'p1',pdfName:'source.pdf',notes:[{id:'n1',title:'Source',pdfId:'p1',pdfName:'source.pdf'}],figures:[{id:'f1',number:1,ext:'png',name:'figure.png',width:2,height:2,title:'Figure',alt:'Green square',note:''}]});
 const png=await page.evaluate(async({k,pdf})=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2;const c=canvas.getContext('2d');c.fillStyle='green';c.fillRect(0,0,2,2);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),bytes=await blob.arrayBuffer();
  await new Promise((resolve,reject)=>{const req=indexedDB.open(k+'-pdf-shelf',1);req.onupgradeneeded=()=>req.result.createObjectStore('files',{keyPath:'id'});req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('files','readwrite'),store=tx.objectStore('files');store.put({id:'p1',name:'source.pdf',mime:'application/pdf',bytes:new Uint8Array(pdf).buffer});store.put({id:'f1',name:'figure.png',mime:'image/png',bytes});tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>{db.close();reject(tx.error)}}});
  return [...new Uint8Array(bytes)];
 },{k:KEY,pdf:[...pdf]});
 await page.getByText('Backup or restore my notebook',{exact:true}).click();
 const [download]=await Promise.all([page.waitForEvent('download'),click(page,'Download complete backup (.zip)')]);
 const bytes=await fs.readFile(await download.path());
 await shelf(page);await click(page,'Restore a backup into a new notebook');await expect(page.getByRole('heading',{name:'Start here',exact:true})).toBeVisible();const other=await key(page);
 page.once('dialog',d=>d.accept());
 await page.getByLabel('Restore a notebook backup (.zip or .json)',{exact:true}).setInputFiles({name:'complete.zip',mimeType:'application/zip',buffer:bytes});
 await expect(page.getByLabel('My essay draft',{exact:true})).toHaveValue('Original essay');
 const result=await page.evaluate(async({k,other})=>{
  const read=async(key,id)=>new Promise((resolve,reject)=>{const req=indexedDB.open(key+'-pdf-shelf',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('files','readonly'),get=tx.objectStore('files').get(id);get.onsuccess=()=>resolve(get.result?[...new Uint8Array(get.result.bytes)]:null);get.onerror=()=>reject(get.error);tx.oncomplete=()=>db.close();}});
  const a=JSON.parse(localStorage.getItem(k)),b=JSON.parse(localStorage.getItem(other));
  return {a,b,originalPDF:await read(k,'p1'),originalPNG:await read(k,'f1'),newPDF:await read(other,b.notes[0].pdfId),newPNG:await read(other,b.figures[0].id),oldIDInNew:await read(other,'p1')};
 },{k:KEY,other});
 expect(result.a.notes[0].pdfId).toBe('p1');expect(result.b.notes[0].pdfId).not.toBe('p1');expect(result.oldIDInNew).toBeNull();
 expect(result.originalPDF).toEqual([...pdf]);expect(result.newPDF).toEqual([...pdf]);expect(result.originalPNG).toEqual(png);expect(result.newPNG).toEqual(png);
 await page.getByLabel('My essay draft',{exact:true}).fill('Recovered copy edited');
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).essayDraft,KEY)).toBe('Original essay');
});
test('malformed link does not open or overwrite original notebook',async({page})=>{
 await seed(page,{step:20,essayDraft:'Original'});
 const before=await page.evaluate(k=>localStorage.getItem(k),KEY);
 await page.goto(url+'?notebook=invalid');
 await expect(page.getByRole('heading',{name:'Choose a notebook',exact:true})).toBeVisible();
 expect(await page.evaluate(k=>localStorage.getItem(k),KEY)).toBe(before);
 await click(page,'Open Original notebook');await expect(page.getByLabel('My essay draft',{exact:true})).toHaveValue('Original');
});
test('switcher refuses navigation when another tab has saved newer work',async({page,context})=>{
 await seed(page,{step:20,essayDraft:'Original'});
 const second=await context.newPage();await second.goto(url);
 await page.getByLabel('My essay draft',{exact:true}).fill('Newer original');
 await second.getByLabel('My essay draft',{exact:true}).fill('Unsaved second draft');
 await expect(second.getByText(/Saving paused: another tab changed the notebook/)).toBeVisible();
 await shelf(second);second.once('dialog',d=>d.accept());await click(second,'Start a new notebook');
 await expect(second.getByLabel('My essay draft',{exact:true})).toHaveValue('Unsaved second draft');expect(second.url()).toBe(url);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).essayDraft,KEY)).toBe('Newer original');
});
