'use strict';

(() => {
  const story = document.querySelector('.csv-story');
  const stage = document.querySelector('.csv-stage');
  const chapters = Array.from(document.querySelectorAll('.csv-chapter'));
  const dots = Array.from(document.querySelectorAll('[data-jump]'));
  const data = JSON.parse(document.querySelector('#csv-data').textContent);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.min(1, Math.max(0, value));
  const dialog = document.querySelector('.csv-dialog');
  const poster = document.querySelector('.csv-poster');
  const canvas = document.querySelector('.csv-canvas');
  const progressBar = document.querySelector('.csv-progress');
  const indexLabel = document.querySelector('.csv-index');
  const next = document.querySelector('[data-next]');
  const prev = document.querySelector('[data-prev]');
  const musicButton = document.querySelector('[data-music]');
  const status = document.querySelector('#csv-status');
  const validLetters = data.letters.map((entry, i) => entry.body ? i : -1).filter(i => i >= 0);
  const desktopPointer = matchMedia('(pointer: fine)').matches;
  const lenis = desktopPointer && !reducedMotion.matches && window.Lenis
    ? new window.Lenis({ autoRaf: true, duration: 0.92, allowNestedScroll: true })
    : null;
  let illustration = null;
  let inView = true;
  let active = -1;
  let lastProgress = -1;
  let lastRender = 0;
  let frame = 0;
  let opened = false;
  let effectTime = -Infinity;
  let letterIndex = -1;
  let opener = null;

  document.documentElement.classList.add('csv-enhanced');
  dialog.setAttribute('data-lenis-prevent', '');

  function announce(message) {
    status.textContent = message;
  }

  function range() {
    return Math.max(1, story.offsetHeight - stage.offsetHeight);
  }

  function goTo(index) {
    const i = Math.max(0, Math.min(chapters.length - 1, index));
    const end = data.starts[i + 1] || 1;
    // Enter a chapter past its boundary so resizing browser chrome cannot skip it.
    const stop = i === chapters.length - 1 ? 1
      : i === 0 ? 0 : data.starts[i] + (end - data.starts[i]) * (i === 5 ? 0.76 : 0.37);
    const target = window.scrollY + story.getBoundingClientRect().top + stop * range();
    if (lenis) lenis.scrollTo(target, { immediate: reducedMotion.matches });
    else window.scrollTo({ top: target, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function posterUrl(i) {
    return '/christmas-snow-village/chapter-' + String(i + 1).padStart(2, '0') + '.webp';
  }

  function changeChapter(i) {
    const previous = chapters[active];
    const moveFocus = previous && previous.contains(document.activeElement);
    active = i;
    chapters.forEach((chapter, n) => {
      chapter.classList.toggle('is-active', n === i);
      chapter.inert = n !== i;
      chapter.setAttribute('aria-hidden', n === i ? 'false' : 'true');
      if (n === i) dots[n].setAttribute('aria-current', 'step');
      else dots[n].removeAttribute('aria-current');
    });
    const number = String(i + 1).padStart(2, '0');
    indexLabel.firstChild.nodeValue = number + ' ';
    prev.disabled = i === 0;
    next.disabled = i === chapters.length - 1;
    document.querySelector('[data-scroll-hint]').textContent = i === 0 ? 'Scroll to explore' : '';
    if (!illustration) poster.src = posterUrl(i);
    if (i < chapters.length - 1 && !illustration) {
      const preload = new Image();
      preload.src = posterUrl(i + 1);
    }
    if (moveFocus) chapters[i].querySelector('h1,h2').focus({ preventScroll: true });
  }

  function paint(time) {
    frame = 0;
    if (document.hidden || !inView) return;
    const progress = clamp(-story.getBoundingClientRect().top / range());
    let i = data.starts.length - 1;
    while (data.starts[i] > progress) i--;
    if (active !== i) changeChapter(i);
    const local = clamp((progress - data.starts[i]) / ((data.starts[i + 1] || 1) - data.starts[i]));
    const night = clamp((progress - 0.28) / 0.52);
    const moved = progress !== lastProgress;
    if (moved) {
      story.style.setProperty('--night', night.toFixed(3));
      story.style.setProperty('--aurora', (clamp((progress - 0.87) / 0.11) * 0.75).toFixed(3));
      story.style.setProperty('--heart', clamp((local - 0.67) / 0.08).toFixed(2));
      story.querySelector('.csv-photo--round').classList.toggle('csv-heart-complete', local >= 0.75);
      progressBar.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
      progressBar.firstElementChild.style.transform = 'scaleX(' + progress + ')';
      lastProgress = progress;
    }
    if (illustration) {
      if (moved || reducedMotion.matches || time - lastRender >= 31) {
        lastRender = time;
        illustration.paint({ i, local, night, opened, time, reduced: reducedMotion.matches, effectTime, chapter: chapters[i] });
      }
      if (!reducedMotion.matches) schedule();
    }
  }

  function schedule() {
    if (!frame && !document.hidden && inView) frame = requestAnimationFrame(paint);
  }

  function usePosters() {
    illustration?.dispose();
    illustration = null;
    story.classList.remove('csv-webgl');
    story.dataset.render = '2d';
    if (active >= 0) poster.src = posterUrl(active);
    schedule();
  }

  function startScene() {
    if (!inView || document.hidden || story.dataset.render) return;
    // Do not download the module graph or the models if WebGL is unavailable.
    let context;
    try {
      context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch { /* a functioning 2D story is already visible */ }
    if (!context) {
      story.dataset.render = '2d';
      return;
    }
    story.dataset.render = 'loading';
    import('/christmas-snow-village/scene.mjs').then(scene => scene.createScene(canvas, context, data, schedule))
      .then(world => {
        if (context.isContextLost()) { world.dispose(); usePosters(); return; }
        illustration = world;
        story.classList.add('csv-webgl');
        story.dataset.render = '3d';
        schedule();
      }).catch(usePosters);
  }

  function showDialog(kind, title, place, body = '', signature = '') {
    const image = dialog.querySelector('.csv-dialog-photo');
    const shareLink = dialog.querySelector('.csv-share-link');
    const nextLetter = dialog.querySelector('[data-next-letter]');
    dialog.dataset.kind = kind;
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
    lenis?.stop();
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
      const angle = i / 24 * Math.PI * 2;
      const distance = 45 + Math.random() * 105;
      flake.className = 'csv-burst';
      flake.setAttribute('aria-hidden', 'true');
      flake.textContent = i % 3 ? '✦' : '♥';
      flake.style.setProperty('--from-x', (left + width / 2) + 'px');
      flake.style.setProperty('--from-y', (top + height / 2) + 'px');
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
      try { await navigator.share({ title: document.title, url: link }); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(link);
      announce('Village link copied.');
      const label = control.querySelector('span');
      label.textContent = 'Link copied';
      setTimeout(() => { label.textContent = 'Share Again'; }, 2200);
    } catch {
      showDialog('share', 'Share your village', '', 'Copy this link to send your Christmas village.');
      const field = dialog.querySelector('.csv-share-link');
      field.value = link;
      field.focus();
      field.select();
    }
  }

  // Original sixteen-note bell phrase. The audio context only exists after a tap.
  const Audio = window.AudioContext || window.webkitAudioContext;
  const tune = [72, 76, 79, 81, 79, 76, 74, 67, 69, 72, 77, 76, 74, 71, 72, null];
  let audio;
  let audioTimer;
  let musicOn = false;
  let note = 0;
  let nextNote = 0;

  function chime(midi, start, volume, length) {
    const base = 440 * 2 ** ((midi - 69) / 12);
    for (const [partial, weight] of [[1, 1], [2.006, 0.22], [3.02, 0.07]]) {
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
      if (pitch) chime(pitch, nextNote, 0.045, 1.3);
      if (note % 4 === 0) chime([48, 45, 41, 43][Math.floor(note / 4) % 4], nextNote, 0.023, 1.65);
      note++;
      nextNote += note % 4 === 0 ? 0.56 : 0.41;
    }
  }

  function setMusic(on) {
    if (!data.musicEnabled || !Audio || !musicButton) return;
    musicOn = on;
    clearInterval(audioTimer);
    musicButton.setAttribute('aria-pressed', String(on));
    musicButton.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    if (!on) { audio?.suspend().catch(() => {}); return; }
    try { audio ||= new Audio(); }
    catch { setMusic(false); return; }
    audio.resume().then(() => {
      if (musicOn) { playNotes(); audioTimer = setInterval(playNotes, 125); }
    }).catch(() => setMusic(false));
  }

  function ring() {
    if (!Audio || !data.musicEnabled) return;
    try { audio ||= new Audio(); }
    catch { return; }
    audio.resume().then(() => chime(84, audio.currentTime + 0.02, 0.07, 1.8)).catch(() => {});
  }

  story.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-jump')) goTo(Number(control.dataset.jump));
    if (control === prev) goTo(active - 1);
    if (control === next) goTo(active + 1);
    if (control.hasAttribute('data-open')) {
      if (!opened) setMusic(true);
      opened = true;
      story.classList.add('csv-opened');
      goTo(1);
    }
    if (control.hasAttribute('data-replay')) goTo(0);
    if (control === musicButton) setMusic(!musicOn);
    if (control.hasAttribute('data-photo')) {
      const photo = Number(control.dataset.photo);
      if (!data.photos[photo]) return;
      showDialog('photo', 'A memory of us', control.getAttribute('aria-label').replace(/^Enlarge photo \d+ at /, ''));
      const image = dialog.querySelector('.csv-dialog-photo');
      image.alt = 'Photo ' + (photo + 1) + ' from your Christmas village';
      image.src = data.photos[photo];
    }
    if (control.hasAttribute('data-letter-index')) {
      const i = Number(control.dataset.letterIndex);
      if (i === 1 && !reducedMotion.matches) {
        illustration?.wiggle();
        burst(control);
        setTimeout(() => { if (active === 6 && !dialog.open) showLetter(i); }, 290);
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

  story.querySelectorAll('.csv-photo img').forEach(img => {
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
  dialog.addEventListener('close', () => { lenis?.start(); opener?.focus({ preventScroll: true }); });
  dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });
  window.addEventListener('keydown', event => {
    if (dialog.open) {
      if (event.key === 'Escape' && typeof dialog.close !== 'function') closeDialog();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(active + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    cancelAnimationFrame(frame);
    clearInterval(audioTimer);
    audio?.close().catch(() => {});
    lenis?.destroy();
    illustration?.dispose();
  });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); usePosters(); });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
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
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.create({ trigger: story, start: 'top top', end: 'bottom bottom', onUpdate: schedule, onRefresh: schedule });
    lenis?.on('scroll', window.ScrollTrigger.update);
  }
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
