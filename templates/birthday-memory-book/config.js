'use strict';
module.exports = {
  slug: 'birthday-memory-book', name: 'Birthday Memory Book', category: 'Birthday',
  description: 'An ivory birthday envelope opens into a ring-bound memory book, handwritten memories, a five-photo film strip and a final love letter.',
  price: 99, currency: 'INR', initialStatus: 'published', thumbnail_url: '/birthday-memory-book/cover.svg',
  version: 1, editable: true,
  fields: [
    {id:'envelopeTitle', label:'Envelope letter title', type:'text', required:false, maxLength:28, group:'message'},
    {id:'recipientName', label:'Birthday person', type:'text', required:true, group:'people'},
    {id:'senderName', label:'Your name', type:'text', required:true, group:'people'},
    {id:'age', label:'Turning (optional)', type:'number', required:false, group:'people'},
    {id:'whatsapp', label:'WhatsApp number', type:'text', required:true, group:'people'},
    ...['wish','memoryOne','memoryTwo','closing'].map((id,i)=>({id,label:['Birthday wish','First memory','Second memory','Final letter'][i],type:'textarea',required:i===0||i===3,group:'message'})),
    {id:'photos',label:'Memory photographs',type:'image',group:'photos'}
  ],
  sections: ['envelope','book','memories','film','closing'],
  theme: {bg:'#ad2028',ink:'#79252a',accent:'#ad2028',soft:'#f5ead9'}
};