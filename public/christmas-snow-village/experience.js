'use strict';

(() => {
  const story = document.querySelector('.csv-story');
  const stage = story.querySelector('.csv-stage');
  const chapters = Array.from(story.querySelectorAll('.csv-chapter'));
  const dots = Array.from(story.querySelectorAll('[data-jump]'));
  const data = JSON.parse(document.getElementById('csv-data').textContent);
  const stops = data.layout.chapters;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = document.querySelector('.csv-dialog');
  const poster = story.querySelector('.csv-poster');
  const canvas = story.querySelector('.csv-canvas');
  const progressBar = story.querySelector('.csv-progress');
  const play = story.querySelector('[data-play]');
  const rail = story.querySelector('.csv-track');
  const controls = story.querySelector('.csv-bottom');
  const cover = story.querySelector('.csv-start');
  const ending = story.querySelector('.csv-goodbye');
  const heart = story.querySelector('.csv-photo--heart');
  const next = story.querySelector('[data-next]');
  const prev = story.querySelector('[data-prev]');
  const musicButton = story.querySelector('[data-music]');
  const status = document.querySelector('#csv-status');
  const validLetters = data.letters.map((entry, i) => (entry.body ? i : -1)).filter((i) => i >= 0);
  const clamp = (p) => Math.max(0, Math.min(1, p));
  const fade = (a, b, p) => clamp((p - a) / (b - a));
  const announce = (message) => {
    status.textContent = message;
  };
  let illustration,
    active = -1,
    frame = 0,
    lastTime = 0,
    lastRender = -Infinity,
    lastProgress = -1;
  let p = 0,
    playing = false,
    inView = true,
    opened = false,
    effectTime = -Infinity;
  let letterIndex = -1,
    opener = null,
    jump = null,
    range = 1,
    playingBeforeDialog = false;
  let resizePending = true;
  document.documentElement.classList.add('csv-enhanced');
  if (reducedMotion.matches) cover.querySelector('.csv-open span').textContent = 'Enter the village';

  function setPlaying(value) {
    playing = value;
    play.setAttribute('aria-label', value ? 'Pause ride' : 'Play ride');
    story.classList.toggle('is-playing', playing);
    if (value) {
      jump = null;
      lastTime = 0;
      schedule();
    }
    lastProgress = -1;
  }
  function interrupt() {
    jump = null;
    if (playing) setPlaying(false);
  }
  function goTo(index) {
    interrupt();
    const stop = stops[Math.max(0, Math.min(stops.length - 1, index))].at;
    const distance = Math.abs(p - stop);
    if (reducedMotion.matches || distance < 0.0005) {
      window.scrollTo(0, stop * range);
      p = stop;
    } else {
      jump = { from: p, to: stop, begin: performance.now(), duration: Math.min(2050, 420 + distance * 2400) };
    }
    schedule();
  }

  let printMode = '',
    printView = null;
  const posterUrl = (i) =>
    '/christmas-snow-village/chapter-' +
    String(i + 1).padStart(2, '0') +
    (printMode === 'portrait' ? '' : '-' + printMode) +
    '.webp?v=2';

  function updatePoster(i) {
    const width = stage.clientWidth,
      height = stage.clientHeight;
    printMode = width / height >= 1.25 ? 'wide' : width / height >= 0.7 ? 'square' : 'portrait';
    const src = posterUrl(i);
    const print = data.prints[printMode];
    const ratio = Math.max(width / print.width, height / print.height);
    const elements = [];
    for (const control of chapters[i].querySelectorAll(
      '.csv-sign,.csv-photo,[data-seal],[data-star],[data-bell]',
    )) {
      const key =
        control.dataset.pin ||
        (control.hasAttribute('data-seal')
          ? 'seal'
          : control.hasAttribute('data-star')
            ? 'star'
            : control.hasAttribute('data-bell')
              ? 'bell'
              : 'sign');
      const [x, y, w, h, seal] = print.views[i][key];
      elements.push({
        control,
        x: (x - print.width / 2) * ratio,
        y: (y - print.height / 2) * ratio,
        w: w * ratio,
        h: h * ratio,
        seal: seal * ratio,
      });
      control.hidden = false;
    }
    printView = { width, height, elements };
    const img = new Image();
    img.src = src;
    img
      .decode()
      .then(() => {
        if (active !== i || illustration || posterUrl(i) !== src) return;
        const old = poster.currentSrc;
        poster.parentElement.querySelectorAll('source').forEach((source) => source.remove());
        poster.src = src;
        if (reducedMotion.matches || !poster.animate || old === img.src || !old) return;
        stage.querySelector('.csv-old')?.remove();
        const previous = new Image();
        previous.className = 'csv-poster csv-old';
        previous.src = old;
        poster.parentElement.after(previous);
        previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340 }).onfinish = () =>
          previous.remove();
      })
      .catch(() => {});
    if (i < stops.length - 1) new Image().src = posterUrl(i + 1);
  }

  function panPrint(p, reduced) {
    if (!printView) return;
    const { width, height, elements } = printView;
    const travel = reduced ? 0 : Math.max(-1, Math.min(1, (p - stops[active].at) * 13));
    const scale = 1 + Math.abs(travel) * 0.058;
    const pan = -travel * width * 0.024;
    poster.style.transform = 'translateX(' + pan + 'px) scale(' + scale + ')';
    for (const { control, x, y, w, h, seal } of elements) {
      const style = control.style;
      style.setProperty('--x', width * 0.5 + x * scale + pan + 'px');
      style.setProperty('--y', height * 0.5 + y * scale + 'px');
      style.setProperty('--w', w * scale + 'px');
      style.setProperty('--h', h * scale + 'px');
      style.setProperty('--seal', Math.max(28, seal * scale) + 'px');
    }
  }

  function changeChapter(i) {
    const focused = chapters[active]?.contains(document.activeElement);
    active = i;
    chapters.forEach((chapter, n) => {
      chapter.classList.toggle('is-active', n === i);
      chapter.inert = n !== i;
      chapter.setAttribute('aria-hidden', String(n !== i));
      if (n === i) dots[n].setAttribute('aria-current', 'step');
      else dots[n].removeAttribute('aria-current');
    });
    prev.disabled = i === 0;
    next.disabled = i === chapters.length - 1;
    if (!illustration && story.dataset.render === 'loading' && i > 0) usePosters();
    else if (!illustration && story.dataset.render === '2d') updatePoster(i);
    if (focused) chapters[i].querySelector('h1,h2').focus({ preventScroll: true });
  }

  function measure() {
    // svh sets a stable travel distance. Mobile browser chrome can expand
    // and contract without shifting the camera to another stretch of road.
    const previousRange = range;
    range = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    if (previousRange > 1 && Math.abs(range - previousRange) > 2 && !playing && !jump) {
      // Preserve the native target, including a flick still in progress.
      window.scrollTo(0, range * clamp(scrollY / previousRange));
    }
    resizePending = false;
    if (active >= 0 && printView) updatePoster(active);
  }
  function schedule() {
    if (!frame && !document.hidden && inView && !dialog.open) frame = requestAnimationFrame(paint);
  }
  function paint(time) {
    frame = 0;
    if (document.hidden || !inView || dialog.open) return;
    if (resizePending) measure();
    // Commit the camera, scroll position and hit targets together. Sending
    // scrollTo while a frame is still in flight can flood a slow compositor.
    // Manual scrolling stays native, so the next draw sees the latest input.
    if (illustration && !illustration.canRender(time)) {
      schedule();
      return;
    }
    const dt = Math.min(160, Math.max(1, time - (lastTime || time - 16)));
    lastTime = time;
    const reduced = reducedMotion.matches;
    let moving = false;
    if (jump) {
      const t = clamp((time - jump.begin) / jump.duration);
      p = jump.from + (jump.to - jump.from) * t * t * (3 - 2 * t);
      window.scrollTo(0, p * range);
      if (t >= 1) jump = null;
    } else if (playing) {
      if (story.dataset.render !== 'loading') p = clamp(p + dt / 57000);
      window.scrollTo(0, p * range);
      if (p >= 1) setPlaying(false);
    } else {
      // Native wheel, touch, scrollbars, PageDown and inertia feed the same
      // camera. Damping is frame-rate independent and never holds a section.
      const goal = clamp(scrollY / range);
      const delta = goal - p;
      moving = !reduced && Math.abs(delta) > 0.000065;
      p = moving ? p + delta * (1 - Math.exp(-dt / 95)) : goal;
    }
    const draw = p !== lastProgress || reduced || time - lastRender >= 31;
    let i = 0;
    while (i + 1 < stops.length && p >= stops[i + 1].start) i++;
    if (i !== active) changeChapter(i);
    const night = fade(0.1, 0.89, p);
    const changed = p !== lastProgress;
    if (changed) {
      stage.style.setProperty('--night', night.toFixed(3));
      stage.style.setProperty('--cover', (1 - fade(0.004, 0.045, p)).toFixed(3));
      cover.inert = p > 0.037 || playing;
      stage.style.setProperty('--final', fade(0.934, 0.982, p).toFixed(3));
      ending.inert = p < 0.951;
      stage.style.setProperty('--aurora', fade(0.743, 0.973, p).toFixed(3));
      stage.style.setProperty('--travel', (p * 100).toFixed(3) + '%');
      const showControls = p > 0.043 || playing || !!drag?.moved;
      story.classList.toggle('in-motion', showControls);
      controls.inert = !showControls;
      heart.classList.toggle('csv-heart-complete', p >= 0.504);
      progressBar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      lastProgress = p;
    }
    if (printView && !illustration) panPrint(p, reduced);
    if (illustration && draw) {
      try {
        lastRender = time;
        illustration.paint({ p, night, time, reduced, effectTime, chapter: chapters[i] });
      } catch (error) {
        console.warn('Using winter prints', error);
        usePosters();
      }
    }
    if (moving || playing || jump || (illustration && !reduced)) schedule();
  }

  function usePosters() {
    illustration?.dispose();
    illustration = null;
    story.classList.remove('csv-webgl');
    story.dataset.render = '2d';
    for (const button of story.querySelectorAll('[data-photo]')) button.hidden = false;
    if (active >= 0) updatePoster(active);
    schedule();
  }

  function startScene() {
    if (!inView || document.hidden || story.dataset.render) return;
    let context;
    // On constrained devices leave the GPU room for motion. High-DPI
    // screens still render above CSS resolution without multisampling.
    const lightweight =
      !reducedMotion.matches && (navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4);
    try {
      context = canvas.getContext('webgl2', {
        alpha: true,
        antialias: !lightweight,
        powerPreference: 'high-performance',
      });
    } catch {
      /* the offline artwork is already in the page */
    }
    if (!context) {
      usePosters();
      return;
    }
    story.dataset.render = 'loading';
    // On a slow connection the ride remains usable from the first tap.
    const delayed = setTimeout(() => {
      if (story.dataset.render === 'loading') usePosters();
    }, 1500);
    import('/christmas-snow-village/scene.mjs?v=2')
      .then((scene) => scene.createScene(canvas, context, data, schedule, lightweight))
      .then((world) => {
        if (context.isContextLost()) {
          world.dispose();
          usePosters();
          return;
        }
        printView = null;
        illustration = world;
        lastProgress = -1;
        story.dataset.render = '3d';
        story.classList.add('csv-webgl');
        schedule();
      })
      .catch((error) => {
        console.warn('Using winter prints', error);
        usePosters();
      })
      .finally(() => clearTimeout(delayed));
  }
  function showDialog(kind, title, place, body = '', signature = '') {
    const image = dialog.querySelector('.csv-dialog-photo');
    const shareLink = dialog.querySelector('.csv-share-link');
    const nextLetter = dialog.querySelector('[data-next-letter]');
    dialog.dataset.kind = kind;
    dialog.scrollTop = 0;
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('.csv-dialog-place').textContent = place;
    dialog.querySelector('.csv-dialog-body').textContent = body;
    dialog.querySelector('.csv-dialog-signature').textContent = signature;
    image.hidden = kind !== 'photo';
    if (image.hidden) image.removeAttribute('src');
    shareLink.hidden = kind !== 'share';
    nextLetter.hidden = kind !== 'letter' || validLetters.length < 2;
    if (dialog.open) return;
    opener = document.activeElement;
    playingBeforeDialog = playing;
    interrupt();
    document.documentElement.classList.add('csv-reading');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.querySelector('[data-close]').focus();
  }

  function closeDialog() {
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    }
  }

  function showLetter(i) {
    const letter = data.letters[i];
    if (!letter?.body) return;
    letterIndex = i;
    showDialog('letter', letter.title, letter.place, letter.body, letter.signature);
  }

  function burst(anchor) {
    if (reducedMotion.matches) return;
    const { left, width, top, height } = anchor.getBoundingClientRect();
    for (let i = 0; i < 24; i++) {
      const flake = document.createElement('i');
      const angle = (i / 24) * Math.PI * 2;
      const distance = 45 + Math.random() * 105;
      flake.className = 'csv-burst';
      flake.setAttribute('aria-hidden', 'true');
      flake.textContent = i % 3 ? '✦' : '♥';
      flake.style.setProperty('--from-x', left + width / 2 + 'px');
      flake.style.setProperty('--from-y', top + height / 2 + 'px');
      flake.style.setProperty('--dx', Math.cos(angle) * distance + 'px');
      flake.style.setProperty('--dy', Math.sin(angle) * distance + 'px');
      flake.style.setProperty('--turn', i * 14 + 'deg');
      flake.style.setProperty('--size', 9 + (i % 4) * 4 + 'px');
      flake.style.setProperty('--color', i % 2 ? '#ffe7a4' : '#f3aac1');
      stage.append(flake);
      flake.addEventListener('animationend', () => flake.remove(), { once: true });
    }
  }

  async function share(control) {
    const link = new URL(data.sharePath, location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: link });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      announce('Village link copied.');
      const label = control.querySelector('span');
      label.textContent = 'Link copied';
      setTimeout(() => {
        label.textContent = 'Share Again';
      }, 2200);
    } catch {
      showDialog('share', 'Share your village', '', 'Copy this link to send your Christmas village.');
      const field = dialog.querySelector('.csv-share-link');
      field.value = link;
      field.focus();
      field.select();
    }
  }

  // Original music-box melody. The audio context only exists after a tap.
  const Audio = window.AudioContext || window.webkitAudioContext;
  const tune = [
    72,
    76,
    79,
    81,
    79,
    76,
    74,
    67,
    69,
    72,
    77,
    76,
    74,
    71,
    72,
    null,
    76,
    79,
    84,
    null,
    83,
    81,
    79,
    76,
    77,
    null,
    76,
    72,
    74,
    71,
    67,
    null,
    72,
    74,
    76,
    79,
    81,
    null,
    84,
    81,
    77,
    76,
    72,
    69,
    71,
    74,
    79,
    null,
    84,
    83,
    79,
    76,
    72,
    null,
    69,
    72,
    77,
    76,
    74,
    71,
    72,
    null,
    null,
    null,
  ];
  let audio;
  let audioTimer;
  let musicOn = false;
  let note = 0;
  let nextNote = 0;

  function chime(midi, start, volume, length) {
    const base = 440 * 2 ** ((midi - 69) / 12);
    for (const [partial, weight] of [
      [1, 1],
      [2.006, 0.22],
      [3.02, 0.07],
    ]) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = base * partial;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume * weight, start + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + length + 0.01);
    }
  }

  function playNotes() {
    if (!musicOn || audio.state !== 'running') return;
    nextNote = Math.max(nextNote, audio.currentTime + 0.03);
    while (nextNote < audio.currentTime + 0.25) {
      const pitch = tune[note % tune.length];
      if (pitch) chime(pitch, nextNote, 0.029, 1.62);
      if (note % 4 === 0) chime([48, 45, 41, 43][Math.floor(note / 4) % 4], nextNote, 0.018, 2.06);
      note++;
      nextNote += note % 4 === 0 ? 0.69 : 0.49;
    }
  }

  function setMusic(on) {
    if (!data.musicEnabled || !Audio || !musicButton) return;
    musicOn = on;
    clearInterval(audioTimer);
    musicButton.setAttribute('aria-pressed', String(on));
    musicButton.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    if (!on) {
      audio?.suspend().catch(() => {});
      return;
    }
    try {
      audio ||= new Audio();
    } catch {
      setMusic(false);
      return;
    }
    audio
      .resume()
      .then(() => {
        if (musicOn) {
          playNotes();
          audioTimer = setInterval(playNotes, 125);
        }
      })
      .catch(() => setMusic(false));
  }

  function ring() {
    if (!Audio || !data.musicEnabled) return;
    try {
      audio ||= new Audio();
    } catch {
      return;
    }
    audio
      .resume()
      .then(() => chime(84, audio.currentTime + 0.02, 0.07, 1.8))
      .catch(() => {});
  }

  // The thin rail supports precise horizontal scrubbing. A vertical swipe
  // starting on it still belongs to the browser.
  let drag = null;
  rail.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, moved: false, bounds: rail.getBoundingClientRect() };
  });
  rail.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id || !event.buttons) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) < 5) return;
    if (!drag.moved) {
      interrupt();
      drag.moved = true;
      rail.setPointerCapture(event.pointerId);
    }
    const goal = clamp((event.clientX - drag.bounds.left) / drag.bounds.width);
    window.scrollTo(0, goal * range);
    schedule();
  });
  window.addEventListener('pointerup', () => {
    drag = null;
  });
  window.addEventListener('pointercancel', () => {
    drag = null;
  });

  story.addEventListener('click', (event) => {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-wish')) {
      showDialog('wish', control.dataset.wish, '', control.querySelector('span').textContent);
    }
    if (control.hasAttribute('data-jump')) goTo(Number(control.dataset.jump));
    if (control === prev) goTo(active - 1);
    if (control === next) goTo(active + 1);
    if (control.hasAttribute('data-open')) {
      if (!opened && !musicOn) setMusic(true);
      opened = true;
      if (reducedMotion.matches) goTo(1);
      else setPlaying(true);
      story.classList.add('in-motion');
    }
    if (control === play) {
      if (playing) interrupt();
      else if (p >= 0.999) goTo(0);
      else setPlaying(true);
    }
    if (control.hasAttribute('data-replay')) goTo(0);
    if (control === musicButton) {
      opened = true;
      setMusic(!musicOn);
    }
    if (control.hasAttribute('data-photo')) {
      const photo = Number(control.dataset.photo);
      if (!data.photos[photo]) return;
      showDialog(
        'photo',
        'A memory of us',
        control.getAttribute('aria-label').replace(/^Enlarge photo \d+ at /, ''),
      );
      const image = dialog.querySelector('.csv-dialog-photo');
      image.alt = 'Photo ' + (photo + 1) + ' from your Christmas village';
      image.src = data.photos[photo];
    }
    if (control.hasAttribute('data-letter-index') || control.hasAttribute('data-seal')) {
      const i = Number(control.dataset.letterIndex ?? control.dataset.seal);
      if (i === 1 && !reducedMotion.matches) {
        illustration?.wiggle();
        burst(control);
        setTimeout(() => {
          if (active === 6 && !dialog.open) showLetter(i);
        }, 290);
      } else showLetter(i);
    }
    if (control.hasAttribute('data-bell') || control.hasAttribute('data-star')) {
      effectTime = performance.now();
      if (control.hasAttribute('data-bell')) ring();
      else announce('The Christmas star is lit.');
      burst(control);
      schedule();
    }
    if (control.hasAttribute('data-share')) share(control);
  });

  story.querySelectorAll('.csv-photo img').forEach((img) => {
    img.addEventListener('error', () => {
      img.hidden = true;
      const button = img.closest('button');
      if (button) button.disabled = true;
    });
  });
  dialog.querySelector('[data-close]').addEventListener('click', closeDialog);
  dialog.querySelector('[data-next-letter]').addEventListener('click', () => {
    const nextIndex = (validLetters.indexOf(letterIndex) + 1) % validLetters.length;
    showLetter(validLetters[nextIndex]);
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('csv-reading');
    opener?.focus({ preventScroll: true });
    if (playingBeforeDialog) setPlaying(true);
    schedule();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });
  window.addEventListener('keydown', (event) => {
    if (dialog.open) {
      if (event.key === 'Escape' && typeof dialog.close !== 'function') closeDialog();
      return;
    }
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)
    )
      return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(active + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    cancelAnimationFrame(frame);
    clearInterval(audioTimer);
    audio?.close().catch(() => {});

    illustration?.dispose();
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    usePosters();
  });
  window.addEventListener('scroll', schedule, { passive: true });
  const resize = () => {
    resizePending = true;
    lastRender = -Infinity;
    lastProgress = -1;
    schedule();
  };
  window.addEventListener('resize', resize, { passive: true });
  reducedMotion.addEventListener('change', resize);
  // Never cancel browser scrolling. A wheel tick or finger takes control
  // immediately, including in the editor's embedded preview.
  window.addEventListener('wheel', interrupt, { passive: true });
  window.addEventListener(
    'touchstart',
    (e) => {
      if (!e.target.closest('button,a,dialog')) interrupt();
    },
    { passive: true },
  );
  window.addEventListener('touchmove', interrupt, { passive: true });
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('button,a,dialog')) interrupt();
    },
    { passive: true },
  );
  window.addEventListener('keydown', (e) => {
    if (e.target.closest('button,a,dialog') && e.key === ' ') return;
    if (['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) interrupt();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      audio?.suspend().catch(() => {});
    } else {
      if (musicOn) audio?.resume().catch(() => {});
      startScene();
      schedule();
    }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        startScene();
        if (musicOn && !document.hidden) audio?.resume().catch(() => {});
        schedule();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        audio?.suspend().catch(() => {});
      }
    }).observe(stage);
  } else startScene();
  schedule();
})();
