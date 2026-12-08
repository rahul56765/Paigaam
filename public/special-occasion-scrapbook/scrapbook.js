'use strict';
(function(){
 const root=document.querySelector('.scrapbook-page');if(!root)return;
 const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
 const d=JSON.parse($('#scrapbook-data').textContent), screens=$$('[data-screen]'), spreads=$$('.scrapbook-spread');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let audio=null,demoUrl=null;let page=0,spread=0,opened=false,opening=false,typed=false,typing=0,active=-1,player=null,spotify=null,generation=0,lastSpark=0;
 const copy=$('.scrapbook-letter-live'),skip=$('[data-skip]'),media=$('[data-media]'),playerBox=$('.scrapbook-player'),keep=$('[data-keep]'),note=$('.scrapbook-player-note');
 keep.checked=d.background;
 function finishLetter(){clearInterval(typing);copy.textContent=d.letter;skip.hidden=true;}
 function typeLetter(){if(typed)return;typed=true;if(reduce)return;const chars=Array.from(d.letter);let i=0;copy.textContent='';skip.hidden=false;typing=setInterval(()=>{i+=Math.max(1,Math.ceil(chars.length/280));copy.textContent=chars.slice(0,i).join('');if(i>=chars.length)finishLetter();},23);}
 function show(i){if(!opened&&i>0)return;if(turnCleanup)showSpread();page=Math.max(0,Math.min(3,i));screens.forEach((s,n)=>s.hidden=n!==page);$('[data-page]').textContent='0'+(page+1)+' / 04';$('[data-back]').disabled=page===0;$('[data-next]').disabled=page===3||(!opened&&page===0);if(page===1)typeLetter();else if(typed)finishLetter();if(page!==3&&!keep.checked&&active!==-1)stop();const heading=screens[page].querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});}
 function heart(x,y){if(reduce)return;const h=document.createElement('span');h.className='scrapbook-heart';h.textContent='♥';h.style.left=x+'px';h.style.top=y+'px';h.style.setProperty('--scrapbook-x',(Math.random()*110-55)+'px');root.append(h);setTimeout(()=>h.remove(),1350);}
 $('[data-no]').onclick=()=>{$('[data-no]').disabled=true;$('.scrapbook-sad').hidden=false;$('.scrapbook-intro').classList.add('scrapbook-rejected');};
 $('[data-yes]').onclick=()=>{if(opening||opened)return;opening=true;$('.scrapbook-sad').hidden=true;$('.scrapbook-intro').classList.remove('scrapbook-rejected');$('[data-yes]').disabled=true;$('[data-no]').disabled=true;$('.scrapbook-envelope').classList.add('scrapbook-opening');if(!reduce)for(let i=0;i<22;i++)setTimeout(()=>heart(innerWidth*(.25+Math.random()*.5),innerHeight*(.4+Math.random()*.4)),i*30);setTimeout(()=>{opened=true;opening=false;show(1);},reduce?0:1150);};
 
 $$('[data-go]').forEach(b=>b.onclick=()=>show(+b.dataset.go));$('[data-back]').onclick=()=>show(page-1);$('[data-next]').onclick=()=>show(page+1);skip.onclick=finishLetter;
 $('[data-restart]').onclick=()=>{stop();opened=false;typed=false;clearInterval(typing);$('.scrapbook-envelope').classList.remove('scrapbook-opening');$('.scrapbook-sad').hidden=true;$('.scrapbook-intro').classList.remove('scrapbook-rejected');$('[data-no]').disabled=false;$('[data-yes]').disabled=false;spread=0;showSpread();show(0);};
 let turning=false,turnCleanup=null;const book=$('.scrapbook-book');
 function showSpread(){if(turnCleanup)turnCleanup();spreads.forEach((s,i)=>{s.hidden=i!==spread;s.style.visibility='';});$('[data-count]').textContent=(spread+1)+' / '+spreads.length;$('[data-spread="-1"]').disabled=spread===0;$('[data-spread="1"]').disabled=spread===spreads.length-1;}
 function turnTo(target){
  if(target===spread||target<0||target>=spreads.length)return;
  if(turnCleanup)turnCleanup();
  const previous=spread,old=spreads[previous],next=spreads[target],forward=target>previous,rect=old.getBoundingClientRect();
  // The destination is committed BEFORE optional presentation work.
  spread=target;showSpread();
  if(reduce||!book||!rect.height)return;
  let overlay,sheet,shade,timer;let completed=false;
  const finish=()=>{if(completed)return;completed=true;clearTimeout(timer);[overlay,sheet,shade].forEach(n=>{if(n)n.remove();});next.style.visibility='';turnCleanup=null;turning=false;};
  turnCleanup=finish;turning=true;timer=setTimeout(finish,1200);
  try{
   const leaf=(source,index)=>source.children[index].cloneNode(true);
   overlay=document.createElement('div');overlay.className='scrapbook-spread scrapbook-turn-base';overlay.style.height=rect.height+'px';overlay.setAttribute('aria-hidden','true');overlay.inert=true;overlay.appendChild(forward?leaf(old,0):leaf(next,0));overlay.appendChild(forward?leaf(next,1):leaf(old,1));
   sheet=document.createElement('div');sheet.className='scrapbook-turn-sheet '+(forward?'scrapbook-forward':'scrapbook-backward');sheet.inert=true;sheet.setAttribute('aria-hidden','true');sheet.style.height=rect.height+'px';
   const face=(node,reverse)=>{const el=document.createElement('div');el.className='scrapbook-turn-face'+(reverse?' scrapbook-reverse':'');el.appendChild(node);return el;};sheet.appendChild(face(leaf(old,forward?1:0),false));sheet.appendChild(face(leaf(next,forward?0:1),true));
   shade=document.createElement('div');shade.className='scrapbook-turn-shadow';shade.style.height=rect.height+'px';
   book.appendChild(overlay);book.appendChild(shade);book.appendChild(sheet);
   next.style.visibility='hidden';
   sheet.addEventListener('transitionend',e=>{if(e.target===sheet&&e.propertyName==='transform')finish();});
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(completed)return;shade.classList.add('scrapbook-active');sheet.classList.add('scrapbook-turning');}));
  }catch(err){finish();}
 }
 $$('[data-spread]').forEach(b=>b.onclick=()=>turnTo(spread+Number(b.dataset.spread)));
 const dialog=$('.scrapbook-lightbox');
 $$('[data-photo]').forEach(b=>b.onclick=()=>{const p=d.photos[+b.dataset.photo];if(!p||!p.photo)return;dialog.querySelector('img').src=p.photo;dialog.querySelector('img').alt=p.caption||'Memory';dialog.querySelector('p').textContent=p.caption||'';dialog.showModal();});
 $('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});dialog.addEventListener('close',()=>dialog.querySelector('img').removeAttribute('src'));
 function spinning(yes){root.classList.toggle('scrapbook-playing',!!yes);}
 function stop(){generation++;spinning(false);if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null;}if(demoUrl){URL.revokeObjectURL(demoUrl);demoUrl=null;}if(player){try{player.destroy();}catch{}player=null;}if(spotify){try{spotify.destroy();}catch{}spotify=null;}media.replaceChildren();playerBox.hidden=true;active=-1;$$('[data-track]').forEach(b=>b.setAttribute('aria-pressed','false'));note.textContent='';}
 $('[data-stop]').onclick=stop;
 keep.onchange=()=>{if(!keep.checked&&page!==3)stop();};
 let ytPromise,spPromise;
 function loadYT(){if(window.YT&&window.YT.Player)return Promise.resolve(window.YT);if(!ytPromise)ytPromise=new Promise((resolve,reject)=>{window.onYouTubeIframeAPIReady=()=>resolve(window.YT);const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>reject(new Error('YouTube unavailable'));document.head.append(s);setTimeout(()=>reject(new Error('YouTube timeout')),15000);});return ytPromise;}
 function loadSpotify(){if(!spPromise)spPromise=new Promise((resolve,reject)=>{window.onSpotifyIframeApiReady=resolve;const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;s.onerror=()=>reject(new Error('Spotify unavailable'));document.head.append(s);setTimeout(()=>reject(new Error('Spotify timeout')),15000);});return spPromise;}
 function makeDemoTune(index){const sampleRate=16000,notes=[[60,64,67,72,67,64,62,65,69,74,69,65,64,67,72,76],[57,60,64,69,64,60,55,59,62,67,62,59,60,64,67,72],[65,69,72,77,72,69,64,67,71,76,71,67,65,69,72,77]][index];if(!notes)throw Error('Invalid demo melody');const dur=.48,n=Math.floor(sampleRate*dur*notes.length),b=new ArrayBuffer(44+n*2),v=new DataView(b);function str(o,s){[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));}str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++){let t=i/sampleRate,k=Math.floor(t/dur),x=t-k*dur,f=440*2**((notes[k]-69)/12),env=Math.min(1,x/.015)*Math.exp(-5*x)*Math.min(1,(dur-x)/.04),w=(Math.sin(2*Math.PI*f*x)+.22*Math.sin(4*Math.PI*f*x))*.3*env;v.setInt16(44+i*2,w*32767,true);}return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));}
 async function play(i){if(active===i){stop();return;}stop();const t=d.tracks[i];if(!t)return;const token=generation;active=i;playerBox.hidden=false;$('[data-now]').textContent=t.title||'Our song';$$('[data-track]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.track===i)));
 const host=document.createElement('div');media.append(host);
 try{
 if(t.kind==='audio'||t.kind==='demo'){const a=document.createElement('audio');audio=a;a.controls=true;if(t.kind==='demo'){demoUrl=makeDemoTune(t.id);a.src=demoUrl;}else a.src=t.url;a.addEventListener('play',()=>{if(token===generation)spinning(true);});['pause','ended','error'].forEach(ev=>a.addEventListener(ev,()=>{if(token===generation){spinning(false);if(ev==='error')note.textContent='This audio could not be played. Check the file or link.';}}));host.append(a);a.play().catch(()=>{if(token===generation)note.textContent='Tap play to start your audio.';});}
 else if(t.kind==='youtube'){note.textContent='If music does not start automatically, press play in the video.';const YT=await loadYT();if(token!==generation)return;player=new YT.Player(host,{width:'100%',height:240,videoId:t.id,playerVars:{autoplay:1,playsinline:1,origin:location.origin},events:{onStateChange:e=>{if(token===generation)spinning(e.data===1);},onError:()=>{if(token===generation){spinning(false);note.textContent='This video may not allow embedded playback. Open it on YouTube.';}}}});}
 else if(t.kind==='spotify'){note.textContent='Tap play in Spotify. Some tracks offer only a preview or require sign-in.';const api=await loadSpotify();if(token!==generation)return;api.createController(host,{uri:'spotify:track:'+t.id,width:'100%',height:152},c=>{if(token!==generation){try{c.destroy();}catch{}return;}spotify=c;c.addListener('playback_update',e=>{if(token===generation)spinning(!e.data.isPaused&&!e.data.isBuffering);});});}
 if(t.kind==='youtube'||t.kind==='spotify'){const link=document.createElement('a');link.href=t.kind==='youtube'?'https://www.youtube.com/watch?v='+t.id:'https://open.spotify.com/track/'+t.id;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open on '+(t.kind==='youtube'?'YouTube':'Spotify')+' ↗';link.className='scrapbook-gift';media.append(link);}
 }catch{if(token===generation){spinning(false);note.textContent='The embedded player could not load. Check your internet connection.';if(t.kind==='demo')return;const a=document.createElement('a');a.href=t.kind==='youtube'?'https://www.youtube.com/watch?v='+t.id:t.kind==='spotify'?'https://open.spotify.com/track/'+t.id:t.url;a.target='_blank';a.rel='noopener noreferrer';a.className='scrapbook-gift';a.textContent='Open original track ↗';media.append(a);}}
 }
 $$('[data-track]').forEach(b=>b.onclick=()=>play(+b.dataset.track));
 showSpread();show(0);
})();