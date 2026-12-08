'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const config=require('../templates/special-occasion-scrapbook/config');
const schema=require('../templates/special-occasion-scrapbook/schema');
const {render}=require('../templates/special-occasion-scrapbook/render');
const {imagesIn,audioIn}=require('../lib/bfday/fields');
test('strict demo and native registration',()=>{assert.equal(config.price,99);assert.equal(config.category,'Anniversary');assert.equal(schema.validate(config.demo).photos.length,9);assert.ok(require('../templates/bfday').includes(config.slug));});
test('provider whitelist',()=>{assert.deepEqual(schema.provider('https://youtu.be/dQw4w9WgXcQ'),{kind:'youtube',id:'dQw4w9WgXcQ'});assert.equal(schema.provider('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ'),null);assert.equal(schema.provider('javascript:alert(1)'),null);assert.equal(schema.provider('https://open.spotify.com/track/1234567890123456789012').kind,'spotify');});
test('native image and audio ownership references',()=>{const photo='/bfday/uploads/'+'a'.repeat(48)+'.jpg',audio='/bfday/uploads/'+'b'.repeat(48)+'.mp3';const d=schema.validate({recipientName:'A',photos:[{photo}],musicUpload:audio});assert.deepEqual(imagesIn(schema.FIELDS,d),[photo]);assert.deepEqual(audioIn(schema.FIELDS,d),[audio]);assert.throws(()=>schema.validate({recipientName:'A',songs:[{link:'https://evil.test/a'}]}));});
test('safe rendering and preview metadata',()=>{const html=render({customer_data:{recipientName:'<img src=x>',letter:'</script><script>alert(1)</script>'}},{isPreview:true});assert.match(html,/data-preview="true"/);assert.match(html,/noindex/);assert.doesNotMatch(html,/<script>alert|<img src=x>/);assert.match(html,/data-screen="3"/);});

test('null input and empty album render safely',()=>{assert.match(render(null,{}),/<!DOCTYPE html>/);assert.match(render({customer_data:{recipientName:'A',photos:[]}},{isPreview:true}),/Little moments, kept forever/);});

test('custom occasion, safe custom colors and font',()=>{
 const d={recipientName:'A',occasion:'Custom',customOccasion:'Friendship Day',palette:'custom',customBackground:'#123456',customAccent:'#654321',font:'classic'};
 assert.match(render({customer_data:d},{}),/Happy Friendship Day!/);
 assert.match(render({customer_data:d},{}),/--scrapbook-bg:#123456/);
 assert.throws(()=>schema.validate({...d,customBackground:'red;bad'}));
 assert.throws(()=>schema.validate({...d,gifts:[{url:'http://example.com'}]}));
});
test('direct audio links and playlist ordering',()=>{
 assert.deepEqual(schema.provider('https://example.com/music.mp3'),{kind:'audio',url:'https://example.com/music.mp3'});
 assert.equal(schema.provider('http://example.com/music.mp3'),null);
 const html=render({customer_data:{recipientName:'A',songs:[{title:'Later',order:20,link:'https://example.com/a.mp3'},{title:'Earlier',order:1,link:'https://example.com/b.mp3'}]}},{});
 assert.ok(html.indexOf('Earlier')<html.indexOf('Later'));
});
test('every field belongs to one step and client script parses',()=>{
 const ids=config.steps.flatMap(s=>s.fields);
 assert.equal(ids.length,new Set(ids).size);
 assert.deepEqual([...ids].sort(),config.fields.map(f=>f.id).sort());
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 new vm.Script(fs.readFileSync(path.join(__dirname,'../public/special-occasion-scrapbook/scrapbook.js'),'utf8'));
});

test('V5 demo has three playable original tracks and hearts on all four scenes',()=>{const d=schema.validate(config.demo);assert.equal(d.songs.length,3);assert.deepEqual(d.songs.map(s=>schema.provider(s.link).kind),['demo','demo','demo']);const html=render({customer_data:config.demo},{isPreview:true});assert.equal((html.match(/data-track="/g)||[]).length,3);assert.equal((html.match(/scrapbook-mini-hearts scrapbook-hearts-/g)||[]).length,32);assert.match(html,/scrapbook\.js\?v=5/);});
