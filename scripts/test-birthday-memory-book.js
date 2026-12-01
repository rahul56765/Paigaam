'use strict';
// Isolated integration smoke test; no payment gateway or production DB.
const {spawn}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
(async()=>{
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'paigaam-memory-book-')),base='http://127.0.0.1:'+port;
 const env={...process.env,PORT:String(port),HOST:'127.0.0.1',BASE_URL:base,DATA_DIR:dir};
 let server;
 async function start(){
  server=spawn(process.execPath,['server.js'],{cwd:root,env,stdio:['ignore','pipe','pipe']});server.stderr.on('data',x=>process.stderr.write(x));
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timeout')),20000);server.stdout.on('data',x=>{if(x.toString().includes('admin →')){clearTimeout(timer);resolve();}});server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code));});});
 }
 async function stop(){if(server&&server.exitCode===null){server.kill('SIGTERM');await once(server,'exit');}}
 try{
  await start();
  assert.equal((await fetch(base+'/templates/birthday-memory-book')).status,200,'new listing is published');
  assert.equal((await fetch(base+'/birthday-memory-book/demo')).status,200);
  const seed=spawn(process.execPath,['-e',"const {q}=require('./db');const t=q.templateBySlug('birthday-memory-book');q.templateUpdate(t.id,{...t,status:'published',price:0});"],{cwd:root,env,stdio:'inherit'});assert.equal((await once(seed,'exit'))[0],0);
  assert.equal((await fetch(base+'/templates/birthday-memory-book')).status,200);
  assert.equal((await fetch(base+'/create/birthday-memory-book')).status,200);
  let cookie='';
  const req=async(action,body)=>fetch(base+'/api/birthday-memory-book/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Paigaam-WhatsApp':'+919876543210',cookie},body:JSON.stringify(body)});
  const data={recipientName:'Memory test',senderName:'Alex',age:'20',whatsapp:'919876543210',wish:'Birthday wish',memoryOne:'First memory',memoryTwo:'Second memory',closing:'Closing message'};
  let r=await req('draft',{customer_data:data});assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0];const draft=await r.json();
  assert.equal((await fetch(base+draft.previewUrl)).status,403);
  assert.equal((await req('publish',{id:draft.id})).status,400,'missing photo must prevent publish');
  const photo=fs.readFileSync(path.join(root,'public/birthday-paigaam/demo-media/bp-memory-1.jpg'));
  r=await fetch(base+'/api/birthday-memory-book/upload?kind=photo&id='+draft.id,{method:'POST',headers:{cookie,'Content-Type':'image/jpeg'},body:photo});assert.equal(r.status,200);const uploaded=await r.json();
  assert.equal((await req('draft',{id:draft.id,customer_data:{...data,photos:[{url:uploaded.url}]}})).status,200);
  const preview=await(await fetch(base+draft.previewUrl,{headers:{cookie}})).text();assert.ok(preview.includes('First memory')&&preview.includes('Closing message'));
  assert.equal((await fetch(base+uploaded.url)).status,404,'draft photo remains private');
  r=await req('publish',{id:draft.id});assert.equal(r.status,200);const pub=await r.json();
  assert.ok(pub.url.startsWith(base+'/p/'));assert.equal((await fetch(base+uploaded.url)).status,200);
  await stop();await start();const html=await(await fetch(pub.url)).text();assert.ok(html.includes('Memory test')&&html.includes('Closing message')&&!html.includes(data.whatsapp));assert.equal((await fetch(base+uploaded.url)).status,200);
  console.log('PASS: draft listing, customer flow, ownership, upload, free publishing and persistence.');
  if(process.argv.includes('--browser')){
   const {chromium}=require('@playwright/test');const browser=await chromium.launch({headless:true});
   try{for(const viewport of [{width:390,height:844},{width:768,height:1024},{width:1440,height:900}]){
    const page=await browser.newPage({viewport});await page.goto(pub.url);await page.locator('#open-book').click();await page.locator('#memory-book').waitFor({state:'visible'});
    assert.ok(await page.locator('.book-section').isVisible());assert.equal(await page.locator('.film figure').count(),5);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
    await page.locator('.closing-section').scrollIntoViewIfNeeded();assert.ok(await page.locator('.closing-section').isVisible());await page.close();
   }}finally{await browser.close();}
  }
 }finally{await stop();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
