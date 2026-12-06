'use strict';
const {validate: baseValidate, InputError} = require('../birthday-paigaam/schema');
const limits = {wish:300,memoryOne:600,memoryTwo:600,closing:800};
function validate(data, options={}) {
  const clean=baseValidate(data,options);
  if(clean.photos.length>9) throw new InputError('validation');
  // Never accept unrelated media or switches from the other birthday design.
  clean.mainPhoto=''; clean.voiceUrl=''; clean.songUrl='';
  for(const [key,max] of Object.entries(limits)){
    const raw=data[key] ?? '';
    if(typeof raw!=='string' || raw.length>max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(raw)) throw new InputError('validation');
    clean[key]=raw.trim().replace(/\r\n?/g,'\n');
  }
  const envelopeTitle=data.envelopeTitle ?? '';
  if(typeof envelopeTitle!=='string' || envelopeTitle.length>28 || /[\u0000-\u001f\u007f]/.test(envelopeTitle)) throw new InputError('validation');
  clean.envelopeTitle=envelopeTitle.trim()||'Happy Birthday';
  if(options.publish && (!clean.recipientName||!clean.senderName||!clean.age||!clean.whatsapp||!clean.wish||!clean.closing||!clean.photos.length)) throw new InputError('missing_details');
  return clean;
}
module.exports={validate,limits};