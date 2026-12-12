'use strict';

const text = (id, label, maxLength, options = {}) => ({ id, label, maxLength, type: 'text', ...options });
const photo = (n, place, crop) => ({
  id: 'photo' + n,
  type: 'image',
  label: 'Photo ' + n + ' · ' + place,
  alt: 'A shared memory',
  hint: crop + ' photos fit this frame best. JPG, PNG or WebP.',
});
const letterSlots = [
  ['Mailbox', 'For you, on Christmas morning'],
  ['Snowman', 'A note tucked in the snow'],
  ['Market table', 'Something warm for the road'],
  ['Gift under the tree', 'To unwrap when it gets dark'],
  ['Final letter', 'One last thing before you go'],
].map(([place, title], i) => {
  const key = 'letter' + (i + 1);
  return { place, title, key, fields: [key + 'Title', key + 'Body', key + 'Signature'] };
});

const names = [
  text('senderName', 'Your name', 18, { required: true, placeholder: 'Aarav' }),
  text('receiverName', 'Their name', 18, { required: true, placeholder: 'Ananya' }),
  text('coupleName', 'Name on the welcome sign', 18, { hint: 'Leave blank to use both of your names.' }),
  text('fromDate', 'Date on your gift', 28, { default: '25 December' }),
  {
    id: 'avatarStyle',
    type: 'select',
    label: 'Avatars',
    default: 'boy-girl',
    options: [
      { value: 'boy-girl', label: 'Boy / Girl' },
      { value: 'girl-girl', label: 'Girl / Girl' },
      { value: 'boy-boy', label: 'Boy / Boy' },
    ],
  },
  {
    id: 'accentColor',
    type: 'select',
    label: 'Village accent',
    default: 'red',
    options: [
      { value: 'red', label: 'Red' },
      { value: 'teal', label: 'Teal' },
      { value: 'pink', label: 'Pink' },
    ],
  },
  {
    id: 'musicEnabled',
    label: 'Play a Christmas melody when they open the village',
    type: 'boolean',
    default: true,
  },
];

const photoFields = [
  photo(1, 'Memory Lane', 'Portrait'),
  photo(2, 'Memory Lane', 'Portrait'),
  photo(3, 'Memory Lane', 'Portrait'),
  photo(4, 'Heart in the ice', 'Centred square'),
  photo(5, 'Snowman portrait', 'Square'),
  photo(6, 'Market stall', 'Landscape'),
  photo(7, 'Market stall', 'Landscape'),
  photo(8, 'Tree ornament', 'Square'),
  photo(9, 'Tree ornament', 'Square'),
  photo(10, 'Tree ornament', 'Square'),
];
const letterFields = letterSlots.flatMap(
  ({ fields: [title, body, signature], place, title: placeholder }, i) => [
    text(title, 'Letter ' + (i + 1) + ' title', 40, { placeholder }),
    text(body, place + ' letter', 500, {
      type: 'textarea',
      rows: 4,
      hint: 'Leave this blank to hide the letter.',
    }),
    text(signature, 'Sign your letter (optional)', 40),
  ],
);

const sections = [
  'arrival',
  'sledding',
  'welcome',
  'memories',
  'mailbox',
  'ice',
  'snowman',
  'market',
  'tree',
  'finale',
];
module.exports = {
  slug: 'christmas-snow-village',
  family: 'bfday',
  version: 1,
  editable: true,
  name: 'Christmas Snow Village — Big Scroll Edition',
  category: 'Christmas',
  price: 99,
  list_price: 199,
  currency: 'INR',
  backgroundMusic: false,
  displayField: 'receiverName',
  description: 'A whole village to scroll through, made only for the two of you.',
  tags: [
    'christmas',
    'snow',
    'winter',
    '3d',
    'village',
    'scroll',
    'girlfriend',
    'boyfriend',
    'couple',
    'merry christmas',
    '25 december',
    'letter',
    'photos',
    'gift',
    'for girlfriend',
    'for boyfriend',
  ],
  thumbnail_url: '/christmas-snow-village/thumbnail.webp',
  ogImage: '/christmas-snow-village/thumbnail.webp',
  imagePolicy: { maxEdge: 1200, maxBytes: 300000, formats: ['image/jpeg', 'image/webp'] },
  publishedLetterFields: letterSlots.flatMap((slot) => slot.fields),
  letterSlots,
  fields: [
    ...names,
    ...photoFields,
    ...letterFields,
    text('mainMessage', 'Your closing message', 180, {
      type: 'textarea',
      default: 'I’d choose every snowy road again if it led me to you.',
    }),
    text('shortMessage', 'A few words for the tree', 90, {
      placeholder: 'My favourite place is wherever you are.',
    }),
  ],
  steps: [
    {
      title: 'Welcome & Memory Lane',
      heading: 'Make the village yours',
      intro: 'Name the village and hang three photos along its first snowy lane.',
      fields: [...names.map((f) => f.id), 'photo1', 'photo2', 'photo3'],
    },
    { title: 'Mailbox', fields: letterSlots[0].fields },
    { title: 'Ice rink', fields: ['photo4'] },
    { title: 'Snowman', fields: ['photo5', ...letterSlots[1].fields] },
    { title: 'Chocolate market', fields: ['photo6', 'photo7', ...letterSlots[2].fields] },
    {
      title: 'Memory tree',
      fields: ['shortMessage', 'photo8', 'photo9', 'photo10', ...letterSlots[3].fields],
    },
    { title: 'Final gift', fields: ['mainMessage', ...letterSlots[4].fields] },
  ],
  create: {
    eyebrow: 'Christmas Snow Village',
    headline: 'Give them a village for Christmas.',
    intro:
      'Send a snowy story they can explore at their own pace. Hang photos in the village, leave letters to discover and put your names on the welcome sign.',
    fullPreview: true,
    noun: 'Christmas village',
    designHeading: 'A winter walk for two',
    designIntro: 'Glide down the hill, skate across the ice and find your photos on the Christmas tree.',
    scenes: [
      'Sled down the hill and find your welcome sign',
      'Follow your photos to the rink and the chocolate market',
      'Unwrap a final letter beneath the northern lights',
    ],
    previewHelp:
      'Scroll at your own pace or press play for a guided ride. Tap photos and letters to open them.',
    resultLine: 'Send them the village. You can return here to update the letters.',
  },
  demo: {
    senderName: 'Aarav',
    receiverName: 'Ananya',
    musicEnabled: true,
    ...Object.fromEntries(
      [1, 6, 9, 4, 8, 7, 5, 2, 4, 3].map((n, i) => [
        'photo' + (i + 1),
        '/assets/bfday-demo/couple-' + n + '.jpg',
      ]),
    ),
    shortMessage: 'My favourite place is wherever you are.',
    letter1Body:
      'I wanted our Christmas morning to feel a little like this. No hurry, warm socks, snow at the window, and the whole day still ours.',
    letter1Signature: 'Aarav',
    letter2Body:
      'Remember how we said we would build a snowman one day? I think this little fellow was listening.',
    letter3Body: 'The first cup is yours. I saved the marshmallows you like.',
    letter4Body: 'If I could hang a memory on every branch, we’d need a taller tree.',
    letter5Body:
      'However far apart the map says we are, I hope there’s always a small snowy path that leads us back to each other. Merry Christmas, Ananya.',
    letter5Signature: 'With love, Aarav',
  },
  sections,
  theme: {
    bg: '#edf2f5',
    ink: '#273046',
    accent: '#a3425d',
    soft: '#eadbe4',
    motif: 'flame',
    layout: 'story',
  },
};
