'use strict';
const text = (id, label, value = '', maxLength = 70) => ({
  id,
  label,
  type: 'text',
  default: value,
  maxLength,
});
const note = (id, label, value = '') => ({
  id,
  label,
  type: 'textarea',
  default: value,
  maxLength: 650,
  rows: 4,
});
const select = (id, label, options) => ({
  id,
  label,
  type: 'select',
  options,
  default: options[0],
});
const list = (id, label, values = [], maxItems = 8) => ({
  id,
  label,
  type: 'list',
  minItems: 0,
  maxItems,
  item: { type: 'text', maxLength: 140 },
  default: values,
});
const toggle = (id, label) => select(id, label, ['Show', 'Hide']);
const groups = [
  [
    'Hello',
    'Make it theirs',
    [
      {
        ...text('recipientName', 'Their name', '', 36),
        required: true,
        placeholder: 'Ananya',
      },
      text('nickname', 'Nickname', '', 24),
      text('senderName', 'Your signature', '', 40),
      select('palette', 'Colour', ['Rose', 'Lilac', 'Peach', 'Sky', 'Butter']),
      select('animal', 'Little messenger', [
        'Bear',
        'Puppy',
        'Kitten',
        'Bunny',
        'Panda',
        'Penguin',
      ]),
      text('opening', 'Invitation', 'Do minute milenge?'),
      text('yes', 'Open button', 'Haan, bolo'),
      text('later', 'Pause button', 'Maybe later'),
    ],
  ],
  [
    'Your words',
    'Tell them what you understood',
    [
      text(
        'start',
        'First thought',
        'I’ve been thinking about our conversation.',
      ),
      note(
        'sorry',
        'What happened?',
        'I’m sorry I hurt you. I should have taken the time to understand what you were telling me.',
      ),
      note(
        'realise',
        'What do you understand now?',
        'You deserved my full attention. I want to hear how this felt for you, whenever you’re ready.',
      ),
      list('jokes', 'Inside jokes (optional)'),
      list('hearts', 'Little things you adore about them', [], 15),
      list(
        'promises',
        'Promises',
        [
          'I’ll let you finish before I respond.',
          'I’ll ask what you need instead of guessing.',
          'If I need a break, I’ll tell you when I can talk.',
          'I’ll follow through on what I say.',
        ],
        6,
      ),
    ],
  ],
  [
    'Photos',
    'Print your memories',
    [
      toggle('booth', 'Photo booth'),
      {
        id: 'photos',
        type: 'list',
        label: 'Photos in print order',
        minItems: 0,
        maxItems: 8,
        itemLabel: 'Photo',
        addLabel: 'Add a photo',
        shape: [
          { id: 'photo', type: 'image', label: 'Photograph', required: true },
          text('caption', 'Caption', '', 42),
        ],
        hint: 'The booth appears when you add photos. Use landscape photos for the best fit.',
      },
      select('frame', 'Strip border', ['White', 'Blush', 'Cream']),
      select('filter', 'Film', ['Original', 'Mono', 'Warm']),
      text('strip', 'Photo strip title', 'Us, being us ♡', 38),
      note(
        'secret',
        'A memory on the back',
        'One of my favourite moments with you.',
      ),
      {
        id: 'musicUpload',
        type: 'audio',
        label: 'Your voice note',
        hint: 'Optional MP3, M4A, OGG or WAV up to 15 MB. Plays on the back of the strip and before the closing note.',
      },
    ],
  ],
  [
    'Gifts',
    'Choose their surprises',
    [
      toggle('garden', 'Bouquet'),
      select('flower', 'Favourite flower', [
        'Tulips',
        'Daisies',
        'Roses',
        'Sunflowers',
      ]),
      note('petal', 'Bouquet tag', 'A little colour for your day.'),
      toggle('hug', 'Virtual hug'),
      text('hugText', 'Hug message', 'A little hug for whenever you need one.'),
      toggle('treat', 'Date coupon'),
      {
        id: 'foods',
        type: 'list',
        label: 'Their favourite treats',
        itemLabel: 'Treat',
        addLabel: 'Add a treat',
        minItems: 0,
        maxItems: 8,
        hint: 'Use the illustrated menu or add a photo of their favourite dish. A custom dish without a photo gets a little serving platter.',
        shape: [
          { ...text('label', 'Food or drink', '', 48), required: true },
          { id: 'photo', type: 'image', label: 'Your food photo (optional)' },
        ],
        default: [
          'Momos',
          'Pizza',
          'Cold coffee',
          'Chai',
          'Ice cream',
          'Maggi',
          'Burger',
          'Chocolate',
        ].map((label) => ({ label })),
      },
      text('place', 'Favourite place'),
      text('extra', 'Coupon extra', 'Unlimited bakbak and the last bite'),
    ],
  ],
  [
    'Letters',
    'Write some open-when notes',
    [
      toggle('mail', 'Envelopes'),
      {
        id: 'letters',
        type: 'list',
        label: 'Open when…',
        minItems: 0,
        maxItems: 5,
        itemLabel: 'Envelope',
        shape: [
          { ...text('when', 'Open when…'), required: true },
          { ...note('words', 'Letter'), required: true },
        ],
        default: [
          {
            when: 'you need a breather',
            words:
              'Drop your shoulders. Take a slow breath. You can leave the rest for a little later.',
          },
          {
            when: 'you miss me',
            words: 'I’d love to hear about your day. Even the tiny bits.',
          },
          {
            when: 'you can’t sleep',
            words:
              'Imagine the softest pillow and the quiet sound of rain. Goodnight, sleepyhead.',
          },
          {
            when: 'you need a cheerleader',
            words: 'I see how hard you’re trying. I’m proud of you.',
          },
          {
            when: 'you feel alone',
            words:
              'I’m here to listen. You don’t have to have the words ready.',
          },
        ],
      },
    ],
  ],
  [
    'Goodnight',
    'Music and a final note',
    [
      toggle('record', 'Record player'),
      text('song', 'Record title', 'A little tune for you'),
      { id: 'cover', type: 'image', label: 'Record cover and link preview' },
      {
        id: 'playlist',
        type: 'list',
        label: 'Songs from YouTube or Spotify',
        itemLabel: 'Song',
        addLabel: 'Add a song',
        minItems: 0,
        maxItems: 5,
        hint: 'Paste a YouTube or Spotify share link, or a direct HTTPS audio file. Leave empty for a music-box melody.',
        shape: [
          text('title', 'Song title (optional)'),
          {
            id: 'url',
            type: 'url',
            label: 'YouTube, Spotify or audio link',
            placeholder: 'https://open.spotify.com/track/…',
            required: true,
          },
        ],
      },
      note('dedication', 'Dedication', 'This made me think of you.'),
      note(
        'ending',
        'Closing message',
        'I know a cute card can’t fix what happened. I’ll show you through my actions. Take your time, okay?',
      ),
    ],
  ],
];
module.exports = {
  slug: 'suno-naa',
  family: 'bfday',
  name: 'Suno Naa',
  category: 'Apology',
  price: 0,
  currency: 'INR',
  version: 1,
  editable: true,
  backgroundMusic: false,
  displayField: 'recipientName',
  thumbnail_url: '',
  description:
    'A personal apology with a little animated messenger, pinky promises, a photo booth and six little gifts.',
  fields: groups.flatMap((g) => g[2]),
  steps: groups.map(([title, heading, fields], i) => ({
    title,
    heading,
    intro: [
      'Pick the name they hear from you and a character to carry your note.',
      'Name the moment, how it affected them and what you’ll do differently.',
      'Add your pictures in order and leave a message on the back.',
      'Choose which gifts to include and add their favourite treats.',
      'Each envelope holds a note they can revisit whenever they like.',
      'Add a song or keep the music-box tune, then sign off in your own words.',
    ][i],
    fields: fields.map((f) => f.id),
  })),
  create: {
    headline: 'Suno naa…',
    intro:
      'Say sorry in your own words. Add photos, promises and small surprises.',
    noun: 'apology',
    eyebrow: 'Suno Naa',
    scenes: [
      'A little messenger',
      'Your apology',
      'Promises and surprise gifts',
    ],
    previewCta: 'Tap through your card',
    previewHelp: 'Follow the gifts one at a time. Use Previous to revisit one.',
    resultLine: 'Your little delivery is ready.',
  },
  demo: {
    recipientName: 'Ananya',
    nickname: 'Nini',
    senderName: 'Avi',
    sorry: 'Tum apna din bata rahi thi aur main phone dekh raha tha.',
    realise:
      'You had to ask me twice to listen. I made you feel ignored. That was unfair to you.',
    jokes: [
      'My brain when you say “theek hai” … searching for a signal.',
      'Remember when we ordered one plate of momos to share? Very optimistic.',
    ],
    hearts: [
      'Your tiny shoulder dance when the food arrives.',
      'Your voice notes that start with “short mein batati hoon”.',
      'You remember exactly how much ginger I like in my chai.',
    ],
    promises: [
      'Phone away when we talk.',
      'I’ll ask about the rest of your day tonight.',
      'I’ll listen before I explain.',
      'I’ll make time for our walks.',
    ],
    photos: [6, 7, 9].map((n, i) => ({
      photo: '/assets/bfday-demo/couple-' + n + '.jpg',
      caption: ['Just us', 'That smile!', 'My favourite hello'][i],
    })),
    secret:
      'You held both cups so I could tie my shoe. I still think about that.',
    place: 'Our chai spot',
  },
  sections: ['hello', 'apology', 'promises', 'gifts', 'goodnight'],
  theme: {
    bg: '#FFE8EF',
    ink: '#48272B',
    accent: '#E43A66',
    soft: '#FFF9F9',
    motif: 'heart',
    layout: 'cinematic',
  },
};
