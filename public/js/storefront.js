'use strict';

(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = !reducedMotion.matches;
  if (document.body.hasAttribute('data-storefront-create')) {
    const menu = document.querySelector('.stationery-menu');
    const links = document.querySelector('.stationery-menu__links');
    if (menu && links) {
      function setMenu(open) {
        document.body.classList.toggle('nav-open', open);
        menu.setAttribute('aria-expanded', String(open));
      }
      menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
      links.addEventListener('click', () => setMenu(false));
      document.addEventListener('keydown', event => { if (event.key === 'Escape') setMenu(false); });
    }
  }

  const envelope = document.querySelector('.stationery-envelope');

  if (motion && envelope) {
    try {
      if (!sessionStorage.getItem('paigaam-opened-envelope')) {
        sessionStorage.setItem('paigaam-opened-envelope', '1');
        document.body.classList.add('stationery-opening');
      }
    } catch { /* The final stationery composition is available without storage. */ }
  }

  const region = document.querySelector('[data-category-region]');
  if (region) {
    const gallery = region.hasAttribute('data-gallery');
    const links = [...region.querySelectorAll('[data-category]:is(a)')];
    const cards = [...region.querySelectorAll('[data-card]')];
    const carousel = region.querySelector('[data-carousel]');
    const contents = carousel || region.querySelector('#tplGrid');
    const controls = [...region.querySelectorAll('[data-carousel-direction]')];
    const empty = region.querySelector('[data-empty]');
    const count = region.querySelector('[data-count]');
    const categoryTitle = region.querySelector('[data-category-title]');
    const categoryField = region.querySelector('[data-gallery-occasion]');

    const updateArrows = () => {
      if (!carousel) return;
      const max = carousel.scrollWidth - carousel.clientWidth;
      controls[0].disabled = carousel.scrollLeft < 2;
      controls[1].disabled = carousel.scrollLeft >= max - 2;
    };

    function select(link, animate) {
      const category = link.dataset.category;
      for (const item of links) item.setAttribute('aria-current', String(item === link));
      let visible = 0;
      for (const card of cards) {
        card.hidden = category !== 'all' && card.dataset.category !== category;
        if (!card.hidden) visible++;
      }
      if (empty) empty.hidden = visible > 0;
      if (count) count.textContent = `${visible} template${visible === 1 ? '' : 's'}`;
      if (categoryTitle) categoryTitle.textContent = category === 'all' ? 'All Templates' : link.textContent.trim();
      if (categoryField) categoryField.value = category;
      if (animate && contents) {
        contents.classList.remove('is-switching');
        requestAnimationFrame(() => contents.classList.add('is-switching'));
      }
      if (carousel) carousel.scrollLeft = 0;
      updateArrows();
    }

    for (const link of links) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(link, true);
        if (gallery && location.href !== link.href) history.pushState(null, '', link.href);
        window.paTrack?.('template_filter_used', { occasion: link.dataset.category });
      });
    }
    if (gallery) {
      const syncLocation = () => {
        const key = new URLSearchParams(location.search).get('occasion') || 'all';
        const link = links.find(item => item.dataset.category === key);
        if (link) select(link, false);
        else if (categoryTitle && key !== categoryField?.value) location.reload();
      };
      syncLocation();
      addEventListener('popstate', syncLocation);
      window.addEventListener('DOMContentLoaded', () => window.paTrack?.('template_collection_viewed', { count: cards.length }));
    }
    if (carousel) {
      controls.forEach(button => button.addEventListener('click', () => {
        const card = cards.find(item => !item.hidden);
        if (!card) return;
        const step = card.offsetWidth + parseFloat(getComputedStyle(carousel).columnGap);
        carousel.scrollBy({ left: step * Number(button.dataset.carouselDirection), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }));
      carousel.addEventListener('scroll', updateArrows, { passive: true });
      new ResizeObserver(updateArrows).observe(carousel);
      updateArrows();
    }
  }

  const ribbon = document.querySelector('.stationery-ribbon');
  if (ribbon && motion) {
    const toggle = ribbon.querySelector('.stationery-ribbon__toggle');
    const viewport = ribbon.querySelector('.stationery-ribbon__window');
    const track = ribbon.querySelector('.stationery-ribbon__track');
    const items = ribbon.querySelector('.stationery-ribbon__items');
    function repeatRibbon() {
      track.querySelectorAll('[data-ribbon-copy]').forEach(node => node.remove());
      const width = items.getBoundingClientRect().width;
      if (!width) return;
      const times = 1 + Math.ceil(viewport.clientWidth / width);
      for (let i = 0; i < times; i++) {
        const copy = items.cloneNode(true);
        copy.dataset.ribbonCopy = '';
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
        track.append(copy);
      }
      ribbon.style.setProperty('--marquee-distance', width + 'px');
      ribbon.style.setProperty('--marquee-duration', Math.max(5, width / 37) + 's');
    }
    toggle.addEventListener('click', () => {
      const paused = ribbon.classList.toggle('is-paused');
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', paused ? 'Resume announcements' : 'Pause announcements');
      toggle.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
      if (!paused) toggle.blur();
    });
    new ResizeObserver(repeatRibbon).observe(viewport);
    document.fonts?.ready.then(repeatRibbon);
  }

  if (motion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (target.matches('[data-how]')) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
        }
        target.classList.toggle('is-visible', isIntersecting);
      }
    }, { threshold: .1 });
    document.querySelectorAll('[data-how],.stationery-seal,.stationery-ribbon').forEach(node => observer.observe(node));
  }

  if (motion) {
    let down;
    let active = 0;
    const colors = ['#E9D5E6', '#94758F', '#75596f', '#d6b5ce'];
    function hearts(x, y, quantity) {
      if (reducedMotion.matches) return;
      for (let i = 0; i < quantity && active < 20; i++) {
        active++;
        const heart = document.createElement('i');
        heart.className = 'stationery-heart';
        heart.setAttribute('aria-hidden', 'true');
        const style = heart.style;
        style.left = x + 'px';
        style.top = y + 'px';
        style.setProperty('--heart-color', colors[i % colors.length]);
        style.setProperty('--heart-size', 6 + Math.random() * 6 + 'px');
        style.setProperty('--heart-x', (i - (quantity - 1) / 2) * 12 + (Math.random() - .5) * 7 + 'px');
        style.setProperty('--heart-y', -23 - Math.random() * 22 + 'px');
        style.setProperty('--heart-rotate', (Math.random() - .5) * 45 + 'deg');
        document.body.append(heart);
        setTimeout(() => { heart.remove(); active--; }, 670);
      }
    }
    document.addEventListener('pointerdown', event => {
      down = event.isPrimary ? { x: event.clientX, y: event.clientY, scrollX, scrollY } : null;
    }, { passive: true });
    document.addEventListener('pointercancel', () => { down = null; }, { passive: true });
    document.addEventListener('click', event => {
      const start = down;
      down = null;
      if (!start || !event.detail || event.button !== 0 || Math.hypot(start.x - event.clientX, start.y - event.clientY) > 10 || start.scrollX !== scrollX || start.scrollY !== scrollY) return;
      if (getSelection()?.type === 'Range' || event.target.closest('input,textarea,select,label,[contenteditable],[data-sensitive],#payPublish,#publish,#pc-inline-checkout,.pc-modal,[class*="razorpay"],[class*="upload"],[id*="upload" i]')) return;
      hearts(event.clientX, event.clientY, event.target.closest('[data-card]') ? 4 : 2);
    }, { passive: true });
    const completed = document.querySelector('[data-invitation-success]');
    if (completed) {
      const key = 'paigaam-celebrated:' + location.pathname;
      let first = true;
      try {
        first = !sessionStorage.getItem(key);
        sessionStorage.setItem(key, '1');
      } catch { /* The completed page still works without storage. */ }
      if (first) {
        completed.classList.add('is-revealing');
        setTimeout(() => {
          const check = completed.querySelector('.stationery-success__check').getBoundingClientRect();
          hearts(check.x + check.width / 2, check.y + check.height / 2, 4);
        }, 280);
      }
    }
  }

  document.querySelectorAll('[data-preview-device]').forEach(section => {
    const frame = section.querySelector('[data-device-frame]');
    const deviceButtons = section.querySelectorAll('[data-device]');
    if (!frame) return;
    for (const button of deviceButtons) button.addEventListener('click', () => {
      frame.dataset.mode = button.dataset.device;
      deviceButtons.forEach(control => {
        const active = button === control;
        control.setAttribute('aria-pressed', String(active));
        control.classList.toggle('stationery-button--soft', !active);
      });
    });
  });

  for (const shell of document.querySelectorAll('.stationery-device__body')) {
    const frame = shell.querySelector('iframe');
    if (!frame || !('ResizeObserver' in window)) continue;
    const update = () => {
      const width = shell.parentElement.dataset.mode === 'tablet' ? Math.max(shell.clientWidth, 650) : Math.max(shell.clientWidth, 360);
      const scale = shell.clientWidth / width;
      if (!scale) return;
      frame.style.width = width + 'px';
      frame.style.height = Math.round(shell.clientHeight / scale) + 'px';
      frame.style.transform = `scale(${scale})`;
    };
    new ResizeObserver(update).observe(shell);
    update();
  }

  for (const frame of document.querySelectorAll('[data-preview-pages]')) {
    const root = frame.closest('[data-preview-device]');
    const index = root?.querySelector('[data-page-index]');
    const host = index?.querySelector('[data-page-controls]');
    if (!host) continue;
    let sceneObserver;
    function bindPages() {
      let doc;
      try { doc = frame.contentDocument; } catch { return; }
      if (!doc?.body) return;
      const sections = [...doc.querySelectorAll('main > section, [data-section], [data-scene], main > article')].filter(node => {
        if (!node.matches('section,article,div') || node.matches('[hidden], [aria-hidden="true"]')) return false;
        const box = node.getBoundingClientRect();
        return box.height >= 48 && box.width >= 100 && !node.parentElement.closest('[data-section],[data-scene]');
      }).slice(0, 16);
      if (sections.length < 2) { index.hidden = true; return; }
      sceneObserver?.disconnect();
      host.replaceChildren();
      const tabs = sections.map((section, position) => {
        const title = section.querySelector('h1,h2,h3')?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 48) || section.getAttribute('aria-label') || `Page ${position + 1}`;
        const button = document.createElement('button');
        button.type = 'button';
        const image = [...section.querySelectorAll('img')].find(item => item.currentSrc && item.complete && item.naturalWidth >= 48);
        if (image) {
          const url = new URL(image.currentSrc, frame.src || location.href);
          if (url.origin === location.origin) {
            const poster = document.createElement('img');
            poster.src = url.href;
            poster.alt = '';
            poster.loading = 'lazy';
            poster.decoding = 'async';
            button.append(poster);
          }
        }
        const label = document.createElement('span');
        label.textContent = title;
        button.append(label);
        button.setAttribute('aria-pressed', String(position === 0));
        button.addEventListener('click', () => {
          section.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
          tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
        });
        host.append(button);
        return button;
      });
      index.querySelector('[data-page-count]').textContent = `(${sections.length})`;
      index.hidden = false;
      if (!frame.contentWindow.IntersectionObserver) return;
      sceneObserver = new frame.contentWindow.IntersectionObserver(entries => {
        const current = entries.find(item => item.isIntersecting);
        if (current) tabs.forEach((tab, key) => tab.setAttribute('aria-pressed', String(sections[key] === current.target)));
      }, { rootMargin: '-8% 0px -64% 0px' });
      sections.forEach(section => sceneObserver.observe(section));
    }
    frame.addEventListener('load', bindPages);
    if (frame.contentDocument?.readyState === 'complete') bindPages();
  }

  const shareBlock = document.querySelector('[data-share-url]');
  if (shareBlock) {
    const url = shareBlock.dataset.shareUrl;
    const field = shareBlock.querySelector('input[readonly]');
    const copyButton = shareBlock.querySelector('[data-copy-link]');
    const shareButton = shareBlock.querySelector('[data-share-link]');
    const status = shareBlock.querySelector('[role="status"]');
    let copyTimer;
    async function copy() {
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
        else {
          field.select();
          if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
        }
        copyButton.textContent = '✓ Copied!';
        copyButton.classList.add('is-copied');
        status.textContent = 'Invitation link copied.';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyButton.textContent = 'Copy Link';
          copyButton.classList.remove('is-copied');
        }, 1800);
        return true;
      } catch {
        field.focus();
        field.select();
        status.textContent = 'The link is selected. Copy it from the address field.';
        return false;
      }
    }
    copyButton.addEventListener('click', copy);
    shareButton.addEventListener('click', async () => {
      if (!navigator.share) {
        if (await copy()) status.textContent = 'Link copied. Paste it into a message to share your invitation.';
        return;
      }
      try { await navigator.share({ title: 'Your Paigaam invitation', url }); }
      catch (error) { if (error.name !== 'AbortError') await copy(); }
    });
    const download = document.querySelector('[data-qr-download]');
    download.addEventListener('click', () => {
      const label = download.querySelector('span');
      label.textContent = 'Downloading…';
      setTimeout(() => { label.textContent = 'Download QR Code'; }, 1700);
    });
  }

  for (const image of document.querySelectorAll('.stationery-card__art img')) {
    if (image.complete) continue;
    image.classList.add('is-loading');
    const finish = () => image.classList.remove('is-loading');
    image.addEventListener('load', finish, { once: true });
    image.addEventListener('error', finish, { once: true });
  }
})();
