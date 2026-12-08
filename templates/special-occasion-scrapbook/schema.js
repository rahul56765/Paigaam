'use strict';
const {makeSchema,InputError}=require('../../lib/bfday/fields');
const base=makeSchema(require('./config'));
function provider(value){
 try {
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  if(u.hostname==='paigaam.cc'&&u.pathname==='/special-occasion-scrapbook/demo'&&/^#melody-[123]$/.test(u.hash)&&!u.search)return {kind:'demo',id:Number(u.hash.slice(-1))-1};
  let id='';
  if(['www.youtube.com','youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){
   id=u.pathname==='/watch'?u.searchParams.get('v'):((u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)||[])[1]);
  }else if(u.hostname==='youtu.be')id=u.pathname.slice(1);
  if(/^[A-Za-z0-9_-]{11}$/.test(id||''))return {kind:'youtube',id};
  if(/\.(mp3|m4a|ogg|wav)$/i.test(u.pathname))return {kind:'audio',url:u.href};
  if(u.hostname==='open.spotify.com'){
   const m=u.pathname.match(/^\/(?:intl-[a-z]{2}\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})\/?$/);
   if(m)return {kind:'spotify',id:m[1]};
  }
 }catch{}
 return null;
}
module.exports={...base,provider,validate(data,opts={}){
 const clean=base.validate(data,opts);
 for(const key of ['customBackground','customAccent'])if(clean[key]&&!/^#[0-9a-f]{6}$/i.test(clean[key])){if(opts.mode==='lenient')clean[key]='';else throw new InputError('validation');}
 for(const gift of clean.gifts){if(gift.url){try{const u=new URL(gift.url);if(u.protocol!=='https:'||u.username||u.password)throw Error();}catch{if(opts.mode==='lenient')gift.url='';else throw new InputError('validation');}}}
 for(const song of clean.songs){
  if(song.link&&!provider(song.link)){
   if(opts.mode==='lenient')song.link='';else throw new InputError('validation');
  }
 }
 return clean;
}};