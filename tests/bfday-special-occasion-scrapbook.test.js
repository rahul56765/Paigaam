'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const config=require('../templates/special-occasion-scrapbook/config');
const schema=require('../templates/special-occasion-scrapbook/schema');
const {render}=require('../templates/special-occasion-scrapbook/render');
const {imagesIn,audioIn}=require('../lib/bfday/fields');
test('strict demo and native registration',()=>{assert.equal(config.price,99);assert.equal(config.category,'Anniversary');assert.equal(schema.validate(config.demo).photos.length,6);assert.ok(require('../templates/bfday').includes(config.slug));});
test('provider whitelist',()=>{assert.deepEqual(schema.provider('https://youtu.be/dQw4w9WgXcQ'),{kind:'youtube',id:'dQw4w9WgXcQ'});assert.equal(schema.provider('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ'),null);assert.equal(schema.provider('javascript:alert(1)'),null);assert.equal(schema.provider('https://open.spotify.com/track/1234567890123456789012').kind,'spotify');});
test('native image and audio ownership references',()=>{const photo='/bfday/uploads/'+'a'.repeat(48)+'.jpg',audio='/bfday/uploads/'+'b'.repeat(48)+'.mp3';const d=schema.validate({recipientName:'A',photos:[{photo}],musicUpload:audio});assert.deepEqual(imagesIn(schema.FIELDS,d),[photo]);assert.deepEqual(audioIn(schema.FIELDS,d),[audio]);assert.throws(()=>schema.validate({recipientName:'A',songs:[{link:'https://evil.test/a'}]}));});
test('safe rendering and preview metadata',()=>{const html=render({customer_data:{recipientName:'<img src=x>',letter:'</script><script>alert(1)</script>'}},{isPreview:true});assert.match(html,/data-preview="true"/);assert.match(html,/noindex/);assert.doesNotMatch(html,/<script>alert|<img src=x>/);assert.match(html,/data-screen="3"/);});

test('null input and empty album render safely',()=>{assert.match(render(null,{}),/<!DOCTYPE html>/);assert.match(render({customer_data:{recipientName:'A',photos:[]}},{isPreview:true}),/Little moments, kept forever/);});
