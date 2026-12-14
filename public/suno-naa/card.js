'use strict';
(() => {
  const $ = (s) => document.querySelector(s),
    d = JSON.parse($('#story').textContent),
    card = $('article');
  const name = d.nickname || d.recipientName || 'jaan';
  const esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;')
      .replaceAll('>', '&gt;');
  const btn = (s, a, cls = 'primary') =>
    `<button class="${cls}" data-act="${a}">${esc(s)}</button>`;
  const link = (s, a) => btn(s, a, 'link');
  const title = (s) => `<h1>${esc(s)}</h1>`;
  const para = (s) => (s ? `<p>${esc(s)}</p>` : '');
  const svg = (body, view = '0 0 300 212', cls = 'art') =>
    `<svg viewBox="${view}" class="${cls}" aria-hidden="true" fill="white" stroke="#512c26" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const heart =
    '<path fill="currentColor" stroke="none" d="M0 10 Q-22 -5 -11 -11 Q-5 -14 0 -7 Q5 -14 11 -11 Q22 -5 0 10"/>';
  const bow = svg(
    '<path fill="#ffbdcc" stroke="#ec829a" d="M32 20Q-4 -14 5 20Q6 33 32 20Q61 34 60 16Q61 -8 32 20M32 21Q21 24 15 45L22 41L25 46Q26 30 32 21Q39 29 41 46L45 41L52 44Q46 25 32 21"/><circle cx="32" cy="20" r="5" stroke="#ec829a" fill="#ff9db6"/>',
    '0 0 65 50',
    'bow',
  );
  $('#bows').innerHTML = Array.from(
    { length: 30 },
    (_, i) =>
      `<div style="transform:rotate(${i % 3 === 0 ? -21 : 18}deg)">${bow}</div>`,
  ).join('');
  function cup(x, flip) {
    return `<g transform="translate(${x} 146) scale(${flip} 1)">
 <g class="steam" fill="none" stroke="#efa96b"><path d="M-14 -22q-8 -8 0 -16t0 -15M7 -23q-8 -8 0 -14t0 -12"/></g>
 <path d="M-37 0C-94 -29 -71 48 -25 31L-28 18Q-64 16 -50 3L-36 12Z"/>
 <path d="M-45 0Q-46 55 0 55Q45 56 45 0" fill="#fff5ec"/>
 <ellipse rx="45" ry="14" fill="#ffdfba"/><ellipse cy="4" rx="38" ry="8" fill="#d68e57" stroke="none"/>
 <g transform="translate(0 33) scale(.83)">${heart}</g></g>`;
  }
  // The ears and bow move with the head, while the paws stay on the cups.
  function teddy(mood) {
    const tea = mood === 'tea',
      sad = mood === 'sad',
      sleepy = mood === 'sleep';
    const half = [1, -1]
      .map(
        (
          side,
        ) => `<g transform="translate(${side === 1 ? 0 : 300} 0) scale(${side} 1)">
      <g class="ear"><circle cx="90" cy="48" r="29"/><circle cx="90" cy="48" r="17" fill="#ffb8a6" stroke="none"/></g>
    </g>`,
      )
      .join('');
    const face = [1, -1]
      .map(
        (
          side,
        ) => `<g transform="translate(${side === 1 ? 0 : 300} 0) scale(${side} 1)">
      <ellipse cx="96" cy="105" rx="17" ry="10" stroke="none" fill="#fa887f"/>
      <path d="M90 103l-2 4m9-4-2 4m9-4-2 4" stroke="#ffd2b7" stroke-width="2"/>
      ${sad ? '<path d="M102 74q9 1 14 -5" fill="none"/>' : ''}
      ${sleepy || mood === 'hug' ? '<path d="M103 90q9 10 19 0" fill="none"/>' : '<g class="blink" stroke="none"><ellipse cx="113" cy="90" rx="7" ry="8.5" fill="#43221e"/><circle cx="111" cy="87" r="2.4" fill="white"/></g>'}
    </g>`,
      )
      .join('');
    return svg(`<ellipse fill="#f8ddd7" stroke="none" cx="150" cy="198" rx="111" ry="10"/>
    <g fill="#dd9662">
      <path d="M108 125Q59 205 150 199Q241 205 192 125Z"/>
      <ellipse cx="150" cy="173" rx="31" ry="22" fill="#ffe2bd" stroke="none"/>
      <ellipse cx="106" cy="183" rx="21" ry="20"/><ellipse cx="194" cy="183" rx="21" ry="20"/>
      <path d="M112 145Q74 175 117 171L149 158L187 173Q219 168 188 142Z" fill="#ef4765"/>
      <circle cx="150" cy="156" r="12" fill="#ff788b"/>
      <g class="head">
        ${half}
        <path d="M150 25C111 25 81 44 73 72C53 91 56 127 88 139C115 151 185 151 212 139C244 127 247 91 227 72C219 44 189 25 150 25Z" fill="#edac74"/>
        <path d="M137 43l-3 -6m16 4v-7m13 9 3-6" stroke="#c7764a"/>
        ${face}
        <ellipse cx="150" cy="106" rx="27" ry="21" stroke="none" fill="#ffebce"/>
        <path d="M142 98C141 92 159 92 158 98Q150 109 142 98Z" fill="#48251c"/>
        ${sad ? '<path d="M142 116q8-8 16 0" fill="none"/>' : sleepy ? '<ellipse cx="150" cy="114" rx="4" ry="5" fill="#67342c"/>' : '<path d="M150 103v6m-12 0q6 8 12 0 6 8 12 0" fill="none"/>'}
        <g transform="translate(209 40) rotate(24)" stroke-width="2.6">
          <path d="M0 0Q-33-30-24 2Q-25 22 0 5Q29 24 25 1Q30-27 0 0Z" fill="#ff6286"/>
          <circle r="7" fill="#ff9eaf"/>
        </g>
      </g>
      ${tea ? cup(99, 1) + cup(201, -1) : ''}
      <ellipse cx="${tea ? 79 : 112}" cy="${tea ? 139 : 153}" rx="16" ry="13"/>
      <ellipse class="paw" cx="${tea ? 221 : 188}" cy="${tea ? 139 : 153}" rx="16" ry="13"/>
    </g>
    <g class="pop" transform="translate(38 45) rotate(-20)">${heart}</g>
    <g class="pop" transform="translate(260 80) rotate(15) scale(.8)">${heart}</g>
    <path d="M38 87v14m-7-7h14m226 23v12m-6-6h12" stroke="#ffb636"/>`);
  }
  function pet(mood = 'happy', animal = d.animal) {
    if (animal === 'Bear') return teddy(mood);
    const sad = mood === 'sad',
      tea = mood === 'tea',
      sleep = mood === 'sleep',
      closed = sleep || mood === 'hug';
    const fur = '#fffdfa',
      ear = ['Panda', 'Penguin'].includes(animal) ? '#514149' : fur;
    let ears = '';
    for (const side of [1, -1]) {
      const shape = {
        Puppy: 'M89 53C73 22 59 52 48 70C6 120 70 157 85 99Q93 76 89 53Z',
        Kitten: 'M81 72L88 14Q90 2 131 41Z',
        Bunny: 'M97 65C49 -36 134 -35 124 49Z',
        Penguin: '',
        Panda: 'M83 72A28 28 0 1 1 123 40Z',
      }[animal];
      ears += `<g transform="translate(${side === 1 ? 0 : 300} 0) scale(${side} 1)"><path class="ear" fill="${ear}" d="${shape}"/></g>`;
    }
    const face = [1, -1]
      .map(
        (
          side,
        ) => `<g transform="translate(${side === 1 ? 0 : 300} 0) scale(${side} 1)">
 ${animal === 'Panda' ? '<ellipse cx="124" cy="91" rx="15" ry="17" fill="#594338"/>' : ''}
 <ellipse cx="105" cy="107" rx="14" ry="8" stroke="none" fill="#ffb0b2"/>
 ${sad ? '<path d="M112 78q8 1 13 -6" fill="none"/>' : ''}
 ${closed ? '<path d="M115 91q8 9 16 0" fill="none"/>' : '<g class="blink"><ellipse cx="123" cy="92" rx="5.4" ry="7" fill="#49241e" stroke="none"/><circle cx="121" cy="89" r="1.8" stroke="none"/></g>'}</g>`,
      )
      .join('');
    return svg(`<ellipse fill="#f6d9d1" stroke="none" cx="150" cy="199" rx="${tea ? 127 : 78}" ry="9"/>
 <g fill="${fur}"><path class="tail" d="M187 181Q213 175 217 159C228 132 255 171 198 195Z"/>
 <path d="M113 122Q62 205 150 198Q238 205 187 122"/>
 <ellipse cx="115" cy="186" rx="17" ry="15"/><ellipse cx="185" cy="186" rx="17" ry="15"/>
 <path fill="#ff657c" d="M104 126Q150 151 196 126L191 145Q150 163 109 145Z"/>
 <path fill="#ffdb56" stroke-width="2.4" d="M150 144l5 8 10 2-8 7 2 10-9-5-9 5 2-10-8-7 10-2Z"/>
 <g class="head">${animal !== 'Puppy' ? ears : ''}
 <path fill="${animal === 'Penguin' ? ear : fur}" d="M150 28C56 25 38 147 150 142C262 147 244 25 150 28Z"/>
 ${animal === 'Penguin' ? '<path stroke="none" d="M150 73C84 5 37 142 150 140C263 142 216 5 150 73"/>' : ''}
 ${animal === 'Puppy' ? ears : ''}${face}
 <path fill="#512c26" d="M145 97q5 -2 10 0q-5 8 -10 0Z"/>
 ${sad ? '<path d="M143 114q7 -8 14 0"/>' : sleep ? '<ellipse cx="150" cy="112" rx="5" ry="4"/>' : '<path fill="#ff94a3" d="M141 107Q150 113 159 107C160 128 140 128 141 107Z"/>'}
 </g>
 ${tea ? cup(99, 1) + cup(201, -1) : ''}
 <ellipse cx="${tea ? 77 : 121}" cy="${tea ? 136 : 154}" rx="15" ry="12"/><ellipse class="paw" cx="${tea ? 223 : 179}" cy="${tea ? 136 : 154}" rx="15" ry="12"/>
 </g>
 <g class="pop" transform="translate(44 39) rotate(-18)">${heart}</g>
 <g transform="translate(244 27) scale(.76)" class="pop">${heart}</g>
 <path stroke="#ffc24a" fill="none" d="M261 66v16m-8-8h16M34 120v12m-6-6h12"/>`);
  }
  let cleanup = () => {},
    actions = {},
    step = 0;
  let lastStrip, lastCoupon;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function burst(x, y) {
    if (reduce.matches) return;
    for (let i = 0; i < 8; i++) {
      const el = document.createElement('i');
      el.className = 'spark';
      el.textContent = i % 2 ? '♥' : '✦';
      document.body.append(el);
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.animate(
        [
          { transform: 'scale(.3)' },
          { opacity: 1, offset: 0.3 },
          {
            transform: `translate(${Math.sin(i * 2) * 84}px,${-42 - Math.random() * 94}px) rotate(${i * 27}deg)`,
            opacity: 0,
          },
        ],
        { duration: 740, easing: 'ease-out' },
      ).onfinish = () => el.remove();
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const mascot = e.target.closest('.art');
    if (b || mascot) burst(e.clientX, e.clientY);
    if (mascot && !reduce.matches)
      mascot.animate(
        [
          { translate: '0 0' },
          { translate: '0 -14px', rotate: '-6deg' },
          { translate: '0 0' },
        ],
        330,
      );
    if (b) actions[b.dataset.act]?.(b);
  });
  function show(html, map = {}, cls = '') {
    cleanup();
    cleanup = () => {};
    actions = map;
    card.className = cls;
    card.innerHTML = html;
    if (!reduce.matches)
      card.animate(
        [
          { opacity: 0.3, transform: 'translateY(14px) scale(.97)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 330, easing: 'ease-out' },
      );
    if (step) card.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  const voice = () =>
    d.musicUpload
      ? `<audio controls preload="none" aria-label="Voice note" src="${esc(d.musicUpload)}"></audio>`
      : '';
  const scenes = [
    () =>
      show(
        pet('tea') +
          title('Suno, ' + name + '…') +
          para(d.opening) +
          btn(d.yes, 'next') +
          link(d.later, 'later'),
        {
          next,
          later: () =>
            show(
              pet('sleep') + title('Take your time') + btn('I’m ready', 'next'),
              { next },
            ),
        },
        'hello',
      ),
    () =>
      show(
        pet('sad') + title('Ek baat…') + para(d.start) + btn('Go on', 'next'),
        { next },
      ),
    () =>
      show(
        pet('sad') +
          title('I’m sorry, ' + name + '.') +
          para(d.sorry) +
          para(d.realise) +
          btn('One more thing', 'next'),
        { next },
        'apology',
      ),
    ...d.jokes.map(
      (j, i) => () =>
        show(
          pet() +
            title('Thoda sa pagal…') +
            para(j) +
            btn(
              i === d.jokes.length - 1 ? 'And you know what?' : 'Another one',
              'next',
            ),
          { next },
          'joke',
        ),
    ),
    ...(d.hearts.length ? [() => reveal(d.hearts, true)] : []),
    ...(d.promises.length ? [() => reveal(d.promises, false)] : []),
  ];
  function next() {
    scenes[++step]();
  }
  function reveal(lines, hearts) {
    const map = {
      next,
      all: () =>
        card.querySelectorAll('.sealed').forEach((b) => map[b.dataset.act](b)),
    };
    const rows = lines
      .map((s, i) => {
        map[i] = (b) => {
          b.classList.toggle('sealed');
          b.textContent = b.classList.contains('sealed')
            ? hearts
              ? '♥'
              : '♡   Tap to reveal'
            : s;
          b.setAttribute('aria-expanded', !b.classList.contains('sealed'));
          b.setAttribute('aria-label', b.textContent);
          if (!reduce.matches)
            b.animate(
              [{ transform: 'rotateX(-80deg)' }, { transform: 'none' }],
              350,
            );
        };
        return btn(
          hearts ? '♥' : '♡   Tap to reveal',
          i,
          'ticket sealed',
        ).replace(
          '<button',
          '<button aria-expanded="false" aria-label="Reveal note ' +
            (i + 1) +
            '"',
        );
      })
      .join('');
    show(
      pet() +
        title(hearts ? 'Little things I adore' : 'My pinky promises') +
        `<div class="${hearts ? 'hearts' : 'tickets'}">${rows}</div>` +
        link('Open all', 'all') +
        btn('Keep going', 'next'),
      map,
      'small',
    );
  }
  const gifts = [
    ['booth', 'Photo booth', booth],
    ['garden', 'Flowers', garden],
    ['record', 'Our playlist', record],
    ['mail', 'Open when…', letters],
    ['hug', 'A little hug', hug],
    ['treat', 'My treat', treat],
  ].filter(
    ([key]) => d[key] === 'Show' && (key !== 'booth' || d.photos.length),
  );
  const firstGift = scenes.length;
  scenes.push(...gifts.map(([, , open]) => open), end);
  function navigation() {
    const index = step - firstGift;
    const nextLabel = gifts[index + 1]?.[1] || 'One last thing';
    return `<nav aria-label="Gift navigation"><small>Gift ${index + 1} of ${gifts.length}</small>${btn(nextLabel + ' →', 'next', 'forward')}${link('← Previous', 'previous')}</nav>`;
  }
  function previous() {
    scenes[--step]();
  }
  function end() {
    show(
      pet('sleep') +
        title('Goodnight, ' + name) +
        voice() +
        para(d.ending) +
        para(d.senderName && '♡ ' + d.senderName) +
        (lastStrip ? link('Save our strip ↓', 'saveStrip') : '') +
        (lastCoupon ? link('Save coupon ↓', 'saveCoupon') : '') +
        btn('Read again', 'again') +
        link('← Previous', 'previous'),
      {
        previous,
        saveStrip: () => save(lastStrip, 'our-photos'),
        saveCoupon: () => save(lastCoupon, 'my-treat'),
        again: () => {
          step = 0;
          lastStrip = lastCoupon = null;
          scenes[0]();
        },
      },
      'night',
    );
  }
  function save(canvas, file) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    });
  }
  function paper(h) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = { White: 'white', Cream: '#fff5e1', Blush: '#ffe2ed' }[
      d.frame
    ];
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#552932';
    ctx.textAlign = 'center';
    return [c, ctx];
  }
  function line(ctx, s, y, size = 35) {
    ctx.font = '800 ' + size + 'px Nunito, sans-serif';
    ctx.fillText(s, 320, y, 568);
  }
  async function strip() {
    const footer = d.photos.length * 462 + 106;
    const [c, ctx] = paper(footer + 78);
    await document.fonts.ready;
    for (const [i, item] of d.photos.entries()) {
      const img = new Image();
      img.src = item.photo;
      await img.decode();
      const y = 24 + i * 462;
      const scale = Math.max(584 / img.width, 390 / img.height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(28, y, 584, 390);
      ctx.clip();
      ctx.filter = {
        Mono: 'grayscale(1)',
        Warm: 'sepia(.38)',
        Original: 'none',
      }[d.filter];
      ctx.drawImage(
        img,
        320 - (img.width * scale) / 2,
        y + 195 - (img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
      ctx.restore();
      line(ctx, item.caption || '♡', y + 437, 30);
    }
    line(ctx, d.strip, footer - 37, 42);
    // Both download buttons export this same strip, including its own footer.
    ctx.fillStyle = '#e8a6b3';
    ctx.fillRect(88, footer, 464, 2);
    ctx.fillStyle = '#a53855';
    line(ctx, 'PAIGAAM   ♥   paigaam.cc', footer + 49, 28);
    return c;
  }
  function booth() {
    let stopped = false,
      flipped = false;
    const machine = `<div class="machine">${pet()}<div class="printer"><span></span><b>♥</b></div></div>`;
    show(
      title('Our photo booth') +
        machine +
        '<div class="feed"></div><div class="controls">' +
        btn('Print our strip', 'print') +
        '</div>' +
        navigation(),
      { next, previous, print },
      'booth',
    );
    cleanup = () => {
      stopped = true;
    };
    const controls = $('.controls'),
      feed = $('.feed');
    async function print() {
      controls.textContent = 'Loading photos…';
      card.classList.add('ready');
      let c;
      try {
        c = await strip();
      } catch {
        controls.innerHTML =
          para('A photo didn’t load.') + btn('Try again', 'print');
        return;
      }
      if (stopped) return;
      const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      if (!reduce.matches) {
        for (let i = 3; i; i--) {
          controls.innerHTML = '<strong>' + i + '</strong>';
          await pause(520);
          if (stopped) return;
        }
        card.classList.add('printing');
        const flash = document.createElement('div');
        flash.className = 'flash';
        card.append(flash);
        flash.onanimationend = () => flash.remove();
        card.animate([{ background: '#fff5aa' }, { background: 'white' }], 450);
      }
      controls.innerHTML = 'Printing…';
      feed.append(c);
      // The top of the feed is exactly the printer slot. Move a single continuous
      // sheet behind that mask, with the visible region growing at the same rate.
      const h = c.offsetHeight;
      if (!reduce.matches) {
        const n = d.photos.length,
          duration = 900 + n * 780,
          frames = [{ offset: 0, progress: 0 }];
        for (let i = 1; i <= n; i++) {
          frames.push(
            { offset: ((i - 0.25) / n) * 0.9, progress: (i / n) * 0.94 },
            { offset: (i / n) * 0.9, progress: (i / n) * 0.94 },
          );
        }
        frames.push({ offset: 1, progress: 1 });
        c.animate(
          frames.map(({ offset, progress }) => ({
            offset,
            transform: 'translateY(' + (progress - 1) * 100 + '%)',
          })),
          duration,
        );
        const roll = feed.animate(
          frames.map(({ offset, progress }) => ({
            offset,
            height: h * progress + 'px',
          })),
          duration,
        );
        await roll.finished;
        if (stopped) return;
        card.classList.remove('printing');
        c.animate(
          [
            { transform: 'rotate(0)' },
            { transform: 'rotate(2deg)' },
            { transform: 'rotate(-1deg)' },
            { transform: 'none' },
          ],
          550,
        );
      }
      feed.insertAdjacentHTML(
        'beforeend',
        '<div hidden class="reverse">' +
          para(d.secret) +
          para(d.senderName && 'Love, ' + d.senderName + ' ♡') +
          voice() +
          '</div>',
      );
      lastStrip = c;
      c.hidden = false;
      const reverse = $('.reverse');
      controls.innerHTML =
        btn('Flip it over', 'flip') +
        btn('Save strip ↓', 'save', 'ticket') +
        link('Print again', 'booth');
      Object.assign(actions, {
        save: () => save(c, 'our-photos'),
        booth,
        flip: (b) => {
          flipped = !flipped;
          c.hidden = flipped;
          reverse.hidden = !flipped;
          if (!flipped) reverse.querySelector('audio')?.pause();
          if (!reduce.matches)
            feed.animate(
              [
                { transform: 'perspective(700px) rotateY(88deg)' },
                { transform: 'none' },
              ],
              480,
            );
          b.textContent = flipped ? 'See photos' : 'Flip it over';
          feed.scrollIntoView({
            block: 'nearest',
            behavior: reduce.matches ? 'instant' : 'smooth',
          });
        },
      });
    }
  }
  function garden() {
    const flower = {
      Tulips: '🌷',
      Daisies: '🌼',
      Sunflowers: '🌻',
      Roses: '🌹',
    }[d.flower];
    show(
      title('For you, ' + name) +
        '<div class="vase">🪴</div>' +
        btn('Water the flowers', 'water') +
        navigation(),
      {
        next,
        previous,
        water: (b) => {
          $('.vase').innerHTML =
            Array.from(
              { length: 5 },
              (_, i) => `<span style="--i:${i - 2}">${flower}</span>`,
            ).join('') + '<b>🎀</b>';
          b.outerHTML = para(d.petal) + link('Grow again', 'again');
          actions.again = garden;
        },
      },
    );
  }
  function letters() {
    const map = { next, previous };
    show(
      title('Open when…') +
        d.letters
          .map(({ when, words }, i) => {
            map[i] = (b) => {
              const n = b.nextElementSibling;
              n.hidden = !n.hidden;
              b.setAttribute('aria-expanded', !n.hidden);
            };
            return (
              btn('💌  ' + when, i, 'gift') +
              '<section class="reverse" hidden>' +
              para(words) +
              '</section>'
            );
          })
          .join('') +
        navigation(),
      map,
    );
  }
  function hug() {
    show(
      title('A little hug') +
        '<div class="pair">' +
        pet('hug') +
        pet('hug', d.animal === 'Bear' ? 'Kitten' : 'Bear') +
        '</div><div class="response"></div>' +
        btn('Hold for a hug', 'hold') +
        navigation(),
      {
        next,
        previous,
        hold: () => {
          if (!holding) start();
        },
      },
    );
    const b = $('.primary');
    let holding = false,
      timer;
    function start() {
      holding = true;
      card.classList.add('holding');
      b.textContent = '♡';
      timer = setTimeout(
        () => {
          $('.response').innerHTML = para(d.hugText);
          b.outerHTML = link('Another hug', 'again');
          actions.again = hug;
          burst(innerWidth / 2, innerHeight / 2);
        },
        reduce.matches ? 0 : 1350,
      );
    }
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      if (!holding) start();
    };
    b.onpointercancel = () => {
      clearTimeout(timer);
      holding = false;
      card.classList.remove('holding');
      b.textContent = 'Hold for a hug';
    };
    cleanup = () => clearTimeout(timer);
  }
  function foodArt({ label, photo }) {
    if (photo) return `<img src="${esc(photo)}" alt="">`;
    const face =
      '<g stroke="none" fill="#54281d"><circle cx="52" cy="62" r="3"/><circle cx="76" cy="62" r="3"/><ellipse cx="45" cy="67" rx="5" ry="3" fill="#ff9a94"/><ellipse cx="83" cy="67" rx="5" ry="3" fill="#ff9a94"/></g><path d="M59 65q5 7 10 0" fill="none" stroke-width="2.5"/>';
    let shape;
    if (/momo|dumpling|bao|dim sum/i.test(label)) {
      shape =
        '<ellipse cx="64" cy="78" rx="52" ry="17" fill="#ffa4b5"/><path fill="#fff5db" d="M25 65Q24 51 48 35Q46 19 59 27Q67 13 74 26Q87 21 81 36Q109 54 101 72C93 91 25 91 25 65Z"/><path d="M44 49L55 35M59 46L63 34M75 47L72 35M87 48L79 38" fill="none" stroke="#e0a16d"/>';
    } else if (/pizza/i.test(label)) {
      shape =
        '<path fill="#ffcc56" d="M17 31Q64 7 111 31L72 94Q64 102 57 94Z"/><path fill="#ed9653" d="M14 23Q64-5 114 23Q122 33 108 39Q64 17 20 39Q6 33 14 23Z"/><g fill="#ff6750" stroke="#c54432" stroke-width="2"><circle cx="44" cy="45" r="9"/><circle cx="81" cy="40" r="8"/><circle cx="64" cy="82" r="6"/></g><path d="M53 34l7 3m32 8-5 5" stroke="#638b40"/>';
    } else if (/coffee|shake|boba|smoothie|juice/i.test(label)) {
      shape =
        '<path d="M75 36L92 7H103L84 40" fill="#ff7598"/><path d="M33 32Q33 19 46 21Q51 7 62 16Q78 9 85 23Q95 22 95 34" fill="#fff5dd"/><path d="M32 37H96L88 88Q64 97 40 88Z" fill="#d59463"/><path d="M34 39Q52 56 69 44T94 43L95 35H33" fill="#fff1c7" stroke="none"/><rect x="27" y="29" width="74" height="10" rx="5" fill="#ffdee6"/><path d="M45 76l1 7" stroke="white"/>';
    } else if (/tea|chai/i.test(label)) {
      shape =
        '<path d="M51 23q-8-6 0-15m14 14q-8-6 0-15m14 14q-8-6 0-15" stroke="#c58962" fill="none"/><ellipse cx="64" cy="86" rx="51" ry="10" fill="#ffb8bf"/><path d="M92 48C131 32 121 80 93 72L94 63Q111 59 101 54Z"/><path d="M28 40Q28 91 64 87Q100 91 100 40" fill="#fff6ed"/><ellipse cx="64" cy="40" rx="36" ry="11" fill="#bd7444"/><path d="M45 39q7-4 15-3" stroke="#ffe5bc"/>';
    } else if (/ice.?cream|gelato|kulfi/i.test(label)) {
      shape =
        '<path d="M39 60L60 98Q64 103 68 98L89 60" fill="#f1b55f"/><circle cx="64" cy="44" r="32" fill="#ffacc1"/><path d="M34 38Q25 45 31 54Q23 76 40 76H87Q107 74 97 55Q101 45 94 38" fill="#ffacc1"/><path d="M46 32l5-4m13 8 6 3m10-10 3 5" stroke="#fff3d6" stroke-width="5"/>';
    } else if (/maggi|noodle|ramen|pasta/i.test(label)) {
      shape =
        '<path d="M72 41L108 6M79 44L119 18"/><path d="M24 46Q21 27 39 30Q46 13 56 27Q66 14 78 28Q96 21 103 46Z" fill="#ffc654"/><path d="M38 40q3-10 13-6t15 1q9-10 19 5" fill="none" stroke="#c67e27"/><path d="M18 42H110Q101 92 64 91Q27 92 18 42Z" fill="#ffacb7"/>';
    } else if (/burger/i.test(label)) {
      shape =
        '<rect x="19" y="60" width="90" height="28" rx="13" fill="#edac56"/><rect x="15" y="49" width="98" height="18" rx="9" fill="#91482d"/><path d="M17 42L22 55L40 50L68 59L87 49L108 53L111 41" fill="#95cf68"/><path d="M16 43C15-3 113-3 112 43Z" fill="#ffc568"/><path d="M47 25l3 1m15-5 2 1m12 6 3-1" stroke="white"/>';
      return svg(
        shape +
          face
            .replace('<g ', '<g transform="translate(0 -31)" ')
            .replace('<path ', '<path transform="translate(0 -31)" '),
        '0 0 128 105',
        'dish',
      );
    } else if (/chocolat|brownie/i.test(label)) {
      shape =
        '<rect x="31" y="10" width="66" height="81" rx="4" fill="#9e5c44"/><path d="M53 11V41M75 11V41M32 27H96"/><path d="M27 37L43 43L60 37L80 43L101 37V94H27Z" fill="#ffb4c3"/>';
    } else {
      shape =
        '<ellipse cx="64" cy="85" rx="53" ry="9" fill="#ffc5d0"/><circle cx="64" cy="22" r="8" fill="#ffcb55"/><path d="M20 79C20 8 108 8 108 79Z" fill="#ffdfaa"/><path d="M37 49l8-8" stroke="white" stroke-width="6"/>';
    }
    return svg(shape + face, '0 0 128 105', 'dish');
  }
  function treat() {
    const map = { next, previous };
    const rows = d.foods
      .map((item, i) => {
        const s = item.label;
        map[i] = () => {
          const [c, ctx] = paper(d.place ? 730 : 630);
          ctx.strokeStyle = '#ea839a';
          ctx.lineWidth = 4;
          ctx.setLineDash([14, 10]);
          ctx.strokeRect(18, 18, 604, c.height - 36);
          line(ctx, '♡   PAIGAAM   ♡', 90);
          line(ctx, 'One date with ' + name, 180, 42);
          ctx.fillStyle = '#d83961';
          line(ctx, s, 300, 68);
          ctx.fillStyle = '#552932';
          line(ctx, d.extra, 394);
          line(ctx, 'Valid whenever you’re ready', 476);
          if (d.place) line(ctx, d.place, 558);
          line(
            ctx,
            d.senderName ? 'From ' + d.senderName : 'My treat ♡',
            c.height - 60,
          );
          show(
            '<div class="coupon"></div>' +
              btn('Save coupon ↓', 'save') +
              link('Choose again', 'again') +
              navigation(),
            { save: () => save(c, 'my-treat'), again: treat, next, previous },
          );
          lastCoupon = c;
          $('.coupon').append(c);
        };
        return `<button class="food" data-act="${i}">${foodArt(item)}<span>${esc(s)}</span></button>`;
      })
      .join('');
    show(
      title('My treat!') +
        para('Agli baar kya khaayein?') +
        '<div class="menu">' +
        rows +
        '</div>' +
        navigation(),
      map,
      'small',
    );
  }
  function record(index = 0) {
    const song = d.playlist[index];
    const cover = d.cover || d.photos[0]?.photo;
    const player = song?.player;
    const source = player?.src
      ? `<iframe class="${player.provider}" title="${player.provider} music player" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" src="${esc(player.src)}"></iframe>`
      : player
        ? para('Open this link in ' + player.provider + ' to listen.')
        : song
          ? `<audio controls src="${esc(song.url)}" preload="none"></audio>`
          : btn('Play melody', 'play');
    show(
      title(song?.title || d.song) +
        '<div class="disc">' +
        (cover ? '<img alt="" src="' + esc(cover) + '">' : '♥') +
        '</div>' +
        para(d.dedication) +
        source +
        (song
          ? '<a target="_blank" rel="noopener noreferrer" href="' +
            esc(song.url) +
            '">Open ' +
            (player?.provider || 'song') +
            ' ↗</a>'
          : '') +
        (d.playlist.length > 1 ? btn('Next song', 'skip', 'ticket') : '') +
        navigation(),
      {
        next,
        previous,
        skip: () => record((index + 1) % d.playlist.length),
        play,
      },
    );
    const disc = $('.disc'),
      audio = card.querySelector('audio');
    if (player?.src) disc.classList.add('spin');
    if (audio) {
      audio.onplay = () => disc.classList.add('spin');
      audio.onpause = () => disc.classList.remove('spin');
    }
    let ctx;
    function play(b) {
      if (ctx) {
        ctx.close();
        ctx = null;
        b.textContent = 'Play melody';
        disc.classList.remove('spin');
        return;
      }
      ctx = new AudioContext();
      b.textContent = 'Stop';
      disc.classList.add('spin');
      const notes = [
        523, 659, 784, 988, 880, 784, 659, 587, 493, 587, 659, 784, 659, 587,
        523, 392,
      ];
      for (let i = 0; i < 64; i++) {
        const o = ctx.createOscillator(),
          g = ctx.createGain(),
          t = ctx.currentTime + i * 0.32;
        o.frequency.value = notes[i % 16];
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 1.5);
        if (i === 63) {
          const current = ctx;
          o.onended = () => {
            if (ctx === current) play(b);
          };
        }
      }
    }
    cleanup = () => {
      const old = ctx;
      ctx = null;
      old?.close();
      audio?.pause();
    };
  }
  scenes[0]();
})();
