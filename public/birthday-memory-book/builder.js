'use strict';
(() => {
 const boot=JSON.parse(document.getElementById('boot').textContent), form=document.getElementById('memory-form'), status=document.getElementById('status'), picker=document.getElementById('photos'), save=document.getElementById('save'), pay=document.getElementById('pay');
 let id=boot.id, photos=boot.data.photos||[], selected=null, pending=null, readyPreview=false, revision=0;
 const endpoint='/api/birthday-memory-book/';
 const say=t=>{status.textContent=t;};
 const displayPhotos=()=>{const list=document.getElementById('photo-list');list.replaceChildren();for(const p of photos){const i=document.createElement('img');i.src=p.url;i.alt='Selected memory';list.append(i);}};
 displayPhotos();
 function preview(url){document.getElementById('live').src=url;document.getElementById('full').href=url;}
 if(id)preview('/birthday-memory-book/preview/'+encodeURIComponent(id));
 else { form.reset(); picker.value=''; }
 const data=()=>Object.fromEntries(['envelopeTitle','recipientName','senderName','age','whatsapp','wish','memoryOne','memoryTwo','closing'].map(k=>[k,form.elements[k].value.trim()]));
 async function post(action,body){const r=await fetch(endpoint+action,{method:'POST',headers:{'Content-Type':'application/json','X-Paigaam-WhatsApp':form.elements.whatsapp.value.trim()},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error==='missing_details'?'Complete the required details and add at least one photograph.':j.error||'Could not save');return j;}
 async function resize(file){
  const url=URL.createObjectURL(file);
  try{const image=new Image();image.src=url;await image.decode();const scale=Math.min(1,1500/Math.max(image.naturalWidth,image.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);const b=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8));if(!b||b.size>2*1024*1024)throw Error('Photo could not be compressed below 2 MB.');return b;}finally{URL.revokeObjectURL(url);}
 }
 picker.addEventListener('change',()=>{const files=Array.from(picker.files);if(!files.length)return;if(files.length>9){picker.value='';say('Select at most nine photos.');return;}selected=files;pending=null;readyPreview=false;say(files.length+' photographs selected. Save to preview.');});
 form.addEventListener('input',()=>{revision++;readyPreview=false;});
 async function persist(){
  if(!form.reportValidity())throw Error('Complete the required details.');
  if(!/^\+?[\d\s()-]{8,24}$/.test(form.elements.whatsapp.value)||form.elements.whatsapp.value.replace(/\D/g,'').length<8||form.elements.whatsapp.value.replace(/\D/g,'').length>15)throw Error('Enter a valid WhatsApp number with country code.');
  if(!selected&&!photos.length)throw Error('Choose at least one photograph.');
  const details=data(), savedRevision=revision;
  if(!id){const draft=await post('draft',{customer_data:details});id=draft.id;history.replaceState(null,'','/create/birthday-memory-book?draft='+encodeURIComponent(id));}
  if(selected){
   if(!pending)pending={files:selected,uploaded:[]};
   for(let i=pending.uploaded.length;i<pending.files.length;i++){
    say('Uploading photograph '+(i+1)+' of '+pending.files.length+'…');
    const blob=await resize(pending.files[i]);
    const r=await fetch(endpoint+'upload?kind=photo&id='+encodeURIComponent(id),{method:'POST',headers:{'Content-Type':'image/jpeg'},body:blob});const j=await r.json();if(!r.ok||!j.url)throw Error(j.error||'Photo upload failed');pending.uploaded.push({url:j.url});
   }
   photos=pending.uploaded;selected=null;pending=null;picker.value='';displayPhotos();
  }
  const draft=await post('draft',{id,customer_data:{...details,photos}});
  preview(draft.previewUrl);readyPreview=revision===savedRevision;say(readyPreview?'Saved. Your free preview is ready.':'Details changed while saving. Save again to preview the latest version.');return draft;
 }
 function lock(b){save.disabled=pay.disabled=picker.disabled=b;}
 async function checkout(result){
  if(!window.Razorpay)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=resolve;s.onerror=()=>reject(Error('Checkout could not load.'));document.head.append(s);});
  return new Promise((resolve,reject)=>new window.Razorpay({key:result.keyId,order_id:result.orderId,amount:result.amount,currency:result.currency,name:result.name,description:result.description,modal:{ondismiss:()=>reject(Error('Checkout closed. Your draft is saved.'))},handler:async payment=>{try{const r=await fetch('/api/razorpay/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,...payment})});const j=await r.json();if(!r.ok||!j.url)throw Error('Payment verification pending.');resolve(j.url);}catch(e){reject(e);}}}).open());
 }
 function done(url){const final=new URL(url,location.origin);if(final.origin!==location.origin||!final.pathname.startsWith('/p/'))throw Error('Invalid invitation URL');document.getElementById('link').value=final.href;document.getElementById('open').href=final.href;const qr='/api/qr?url='+encodeURIComponent(final.href);document.getElementById('qr').src=qr;document.getElementById('qr-link').href=qr;form.hidden=true;document.getElementById('result').hidden=false;document.getElementById('copy').onclick=async()=>{try{await navigator.clipboard.writeText(final.href);document.getElementById('copy').textContent='Copied';}catch{document.getElementById('link').select();}};}
 save.addEventListener('click',async()=>{lock(true);try{await persist();}catch(e){say(e.message);}finally{lock(false);}});
 form.addEventListener('submit',async e=>{e.preventDefault();lock(true);try{if(!readyPreview){await persist();say('Review your free preview, then continue to publish.');return;}const result=await post('publish',{id});done(result.razorpay?await checkout(result):result.url);}catch(e){say(e.message);}finally{lock(false);}});
})();