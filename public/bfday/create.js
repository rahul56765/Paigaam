'use strict';
/**
 * Boyfriend Day family generator behaviour — shared by every member.
 *
 * Reads the template's field spec from <script id="bfSpec"> (emitted by
 * pages/bfdayCreate.js from templates/<slug>/config.js) and drives:
 *   · step navigation + per-step required checks
 *   · list fields (add / remove / reorder rows; defaults pre-filled)
 *   · photo fields (client re-encode → upload to the draft → live preview)
 *   · the LIVE preview pane (debounced POST to /<slug>/preview-frame → srcdoc)
 *   · draft save, preview dialog, publish, the share result
 * Nothing sender-typed is ever written with innerHTML.
 */
(function () {
  var specNode = document.getElementById('bfSpec');
  var form = document.getElementById('bfForm');
  if (!specNode || !form) return;
  var spec;
  try { spec = JSON.parse(specNode.textContent); } catch (e) { return; }

  var SLUG = spec.slug;
  var LAST_STEP = spec.lastStep;
  var FIELDS = spec.fields;

  var steps = Array.prototype.slice.call(form.querySelectorAll('.step'));
  var progress = Array.prototype.slice.call(document.querySelectorAll('#progress li'));
  var counter = document.getElementById('stepCounter');
  var errorBox = document.getElementById('formError');
  var status = document.getElementById('status');
  var backBtn = document.getElementById('back');
  var nextBtn = document.getElementById('next');
  var review = document.getElementById('review');
  var previewBtn = document.getElementById('savePreview');
  var previewState = document.getElementById('previewState');
  var publishBtn = document.getElementById('publish');
  var dialog = document.getElementById('previewDialog');
  var frameHost = document.getElementById('frameHost');
  var liveFrame = document.getElementById('liveFrame');

  var step = 0;
  var draftId = spec.editPublished ? spec.editPublished.id : null;
  var previewUrl = null;

  window.wizardAdoptDraft = function (id, purl) { draftId = id; if (purl) previewUrl = purl; };
  window.wizardDiscardDraft = function (id) { /* stale draft simply expires */ };

  // resume.js hook: apply a saved value to a full control (lists, photos).
  window.wizardApplyField = function (id, v) {
    var c = controls[id];
    if (c && typeof c.set === 'function') { c.set(v); changed(); return false; }
    return true; // plain inputs: let resume.js set .value directly
  };
  var controls = {};      // field id -> { get(), focus(), rows? }

  function el(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var MESSAGES = {
    event_schedule_required: 'Add a date and HH:mm time for each custom event, or choose Follow main wedding / Follow reception.',
    invalid_utc_offset: 'Use a signed UTC offset such as +05:30 (between −14:00 and +14:00).',
    invalid_time: 'Use 24-hour HH:mm times, such as 06:45 or 19:00.',
    atelier_audio_url: 'Each song’s audio link must use HTTPS without a username or password. Use a direct MP3, WAV or OGG link, or leave it blank.',
    itinerary_capacity: 'The itinerary fits up to 4 days and 10 entries in total. Remove an entry before adding another.',
    itinerary_incomplete: 'Add at least one day with a day heading, time, event and venue for every entry.',
    invalid_music_link: 'Use a direct HTTPS audio file URL or an HTTPS YouTube link.',
    atelier_spotify_url: 'Use an HTTPS playlist link from open.spotify.com, or leave the Spotify field blank.',
    validation: 'Something in there is a little too long or not quite right — check it and try again.',
    limit: 'That is a lot for one day. Try again a bit later.',
    storage_unavailable: 'Publishing is paused right now. Your draft is safe — try again shortly.',
    payments_offline: 'Payments are being switched on — check back shortly. Your draft is safe.',
    forbidden: 'This Paigaam is no longer editable here.',
    not_found: 'This draft has wandered off. Reload and start again.',
    too_large: 'That photo is too large — try a smaller one.',
    invalid_image: 'That file is not a photo we can use (JPG, PNG or WebP).',
    invalid_audio: 'Choose a valid MP3, M4A, OGG or WAV song, up to 15 MB.',
    invalid_colour: 'Use a six-digit colour such as #D94D79, or leave it blank for the original colour.',
    invalid_music_link: 'Use an HTTPS direct MP3, M4A, OGG or WAV URL, or a YouTube link. Music-service share pages cannot play as background audio.',
    duplicate_event: 'Each celebration card design can appear once. Choose a different design or remove the duplicate.',
  };

  function setError(message) {
    if (!errorBox) return;
    if (message) { errorBox.textContent = message; errorBox.hidden = false; }
    else { errorBox.textContent = ''; errorBox.hidden = true; }
  }
  function say(message) { if (status) status.textContent = message || ''; }

  /* ---------------------------------------------------- change tracking */

  var liveTimer = 0, liveBusy = false, liveAgain = false;

  function changed() {
    scheduleLivePreview();
  }

  function counterFor(input, max) {
    var note = make('p', 'count');
    note.setAttribute('aria-hidden', 'true');
    function update() {
      var n = input.value.length;
      note.textContent = n > max * 0.75 ? n + ' / ' + max : '';
    }
    input.addEventListener('input', update);
    update();
    return note;
  }

  /* ------------------------------------------------------------- photos */

  var draftPending = null;

  function ensureDraft() {
    if (draftId) return Promise.resolve(draftId);
    if (!draftPending) {
      draftPending = saveDraft().then(function () { return draftId; }, function (err) { draftPending = null; throw err; });
    }
    return draftPending;
  }

  var couponMountPending = null, couponMountedDraft = '';
  function mountReviewCoupon() {
    var panel = el('pc-inline-checkout');
    if (!(Number(spec.price) > 0) || !panel || !window.PaigaamCouponFlow || !window.PaigaamCouponFlow.mountInline) return;
    if (couponMountPending) return couponMountPending;
    couponMountPending = ensureDraft().then(function (id) {
      if (step !== LAST_STEP || document.getElementById('pc-inline-checkout') !== panel || couponMountedDraft === id) return;
      couponMountedDraft = id;
      panel.setAttribute('data-product-id', id);
      return window.PaigaamCouponFlow.mountInline({ panel_id: 'pc-inline-checkout', button_id: 'publish', product_id: id, product_type: 'paigaam', button_suffix: ' & publish this Paigaam' });
    }).catch(function () { var message = el('pc-inline-status'); if (message) message.textContent = 'Price check unavailable. Check your connection and try again.'; }).finally(function () { couponMountPending = null; });
    return couponMountPending;
  }

  /** Client-side re-encode: long edge ≤1600px. Preserve alpha only for opted-in logo fields. */
  function prepareImage(file, preserveTransparency) {
    if (!file || ['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) < 0) return Promise.reject({ code: 'invalid_image' });
    if (file.size > 15 * 1024 * 1024) return Promise.reject({ code: 'too_large' });
    var source = URL.createObjectURL(file);
    var image = new Image();
    return new Promise(function (resolve, reject) {
      image.onload = function () {
        try {
          if (!image.naturalWidth || !image.naturalHeight) throw { code: 'invalid_image' };
          var canvas = document.createElement('canvas');
          var policy = spec.imagePolicy;
          var scale = Math.min(1, (policy ? policy.maxEdge : 1600) / Math.max(image.naturalWidth, image.naturalHeight));
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          var ctx = canvas.getContext('2d');
          if (!ctx) throw { code: 'invalid_image' };
          if (!preserveTransparency) {
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          var maxBytes = policy ? policy.maxBytes : 2 * 1024 * 1024;
          function encode(quality) {
            canvas.toBlob(function (blob) {
              if (!blob || blob.size <= maxBytes || !policy) return done(blob);
              if (quality > 0.56) return encode(quality - 0.13);
              if (Math.min(canvas.width, canvas.height) < 62) return done(blob);
              canvas.width = Math.round(canvas.width * 0.82);
              canvas.height = Math.round(canvas.height * 0.82);
              ctx.fillStyle = '#fff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
              encode(0.82);
            }, 'image/jpeg', quality);
          }
          var done = function (blob) {
            canvas.width = canvas.height = 1;
            if (!blob) return reject({ code: 'invalid_image' });
            if (blob.size > maxBytes) return reject({ code: 'too_large' });
            resolve(blob);
          };
          if (preserveTransparency) canvas.toBlob(done, 'image/png');
          else encode(0.82);
        } catch (err) { reject(err && err.code ? err : { code: 'invalid_image' }); }
      };
      image.onerror = function () { reject({ code: 'invalid_image' }); };
      image.src = source;
    }).then(function (blob) { URL.revokeObjectURL(source); return blob; },
      function (err) { URL.revokeObjectURL(source); throw err; });
  }

  function uploadBlob(blob) {
    return ensureDraft().then(function (id) {
      return fetch('/api/' + SLUG + '/upload?id=' + encodeURIComponent(id), {
        method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg' }, body: blob, credentials: 'same-origin',
      });
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok || !body.url) { var err = new Error('upload'); err.code = (body && body.error) || 'request_failed'; throw err; }
        return body.url;
      });
    });
  }

  /** A photo picker: thumbnail, choose/replace, remove. Value = upload URL or ''. */
  function photoControl(host, f, labelText) {
    var value = '';
    host.textContent = '';
    host.classList.add('bf-photo');
    var thumb = make('div', 'bf-photo__thumb');
    var img = make('img');
    img.alt = '';
    var mediaName = f.preserveTransparency ? 'logo' : 'photo';
    var emptyText = f.preserveTransparency ? 'No logo yet — your editable initials will appear.' : 'No photo yet — the design’s own illustration plays.';
    var empty = make('span', 'bf-photo__empty', emptyText);
    thumb.appendChild(img); thumb.appendChild(empty);
    if (f.preserveTransparency) thumb.classList.add('bf-photo__thumb--alpha');
    var tools = make('div', 'bf-photo__tools');
    var choose = make('button', 'button secondary', 'Choose a ' + mediaName);
    choose.type = 'button';
    var remove = make('button', 'button text-button', 'Remove');
    remove.type = 'button';
    var file = make('input');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp';
    file.hidden = true;
    file.setAttribute('aria-label', labelText || f.label);
    var note = make('p', 'hint bf-photo__note');
    note.setAttribute('aria-live', 'polite');
    tools.appendChild(choose); tools.appendChild(remove); tools.appendChild(file);
    host.appendChild(thumb); host.appendChild(tools); host.appendChild(note);

    function paint(src) {
      img.hidden = !src; empty.hidden = !!src;
      if (src) img.src = src; else img.removeAttribute('src');
      choose.textContent = value || src ? 'Replace ' + mediaName : 'Choose a ' + mediaName;
      remove.hidden = !value;
    }
    paint('');

    function pickFile() { if (!choose.disabled) file.click(); }
    choose.addEventListener('click', pickFile);
    if (f.tapToPick) {
      thumb.classList.add('bf-photo__thumb--pickable');
      thumb.setAttribute('role', 'button');
      thumb.setAttribute('tabindex', '0');
      thumb.setAttribute('aria-label', 'Tap the logo preview to choose or replace it');
      thumb.addEventListener('click', pickFile);
      thumb.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pickFile(); }
      });
    }
    remove.addEventListener('click', function () { value = ''; paint(''); note.textContent = ''; changed(); });
    file.addEventListener('change', function () {
      var picked = file.files && file.files[0];
      file.value = '';
      if (!picked) return;
      setError('');
      choose.disabled = true;
      note.textContent = 'Preparing your ' + mediaName + '…';
      var local = null;
      prepareImage(picked, f.preserveTransparency).then(function (blob) {
        local = URL.createObjectURL(blob);
        paint(local);
        note.textContent = 'Uploading…';
        return uploadBlob(blob);
      }).then(function (url) {
        value = url;
        paint(url);
        note.textContent = 'Added.';
        changed();
      }).catch(function (err) {
        paint(value);
        note.textContent = '';
        setError(MESSAGES[err && err.code] || 'That photo didn’t upload. Check your connection and try again.');
      }).then(function () {
        choose.disabled = false;
        if (local) setTimeout(function () { URL.revokeObjectURL(local); }, 4000);
      });
    });

    return {
      get: function () { return value; },
      set: function (v) { value = typeof v === 'string' ? v : ''; paint(value); },
      focus: function () { choose.focus(); },
    };
  }

  /** Opt-in uploaded music: store only the server's local URL, never file bytes. */
  function audioControl(host, f) {
    var value = '';
    var player = make('audio');
    player.controls = true;
    player.preload = 'none';
    player.setAttribute('aria-label', f.label);
    player.style.maxWidth = '100%';
    var choose = make('button', 'button secondary', 'Upload a song');
    choose.type = 'button';
    var remove = make('button', 'button text-button', 'Remove');
    remove.type = 'button';
    var file = make('input');
    file.type = 'file';
    file.accept = '.mp3,.m4a,.ogg,.wav,audio/mpeg,audio/mp4,audio/ogg,audio/wav';
    file.hidden = true;
    file.setAttribute('aria-label', f.label);
    var note = make('p', 'hint');
    note.setAttribute('aria-live', 'polite');
    host.appendChild(player); host.appendChild(choose); host.appendChild(remove); host.appendChild(file); host.appendChild(note);
    function paint() {
      player.pause();
      if (value) player.src = value; else player.removeAttribute('src');
      player.load();
      player.hidden = !value; remove.hidden = !value;
      choose.textContent = value ? 'Replace song' : 'Upload a song';
    }
    paint();
    choose.addEventListener('click', function () { file.click(); });
    remove.addEventListener('click', function () {
      value = ''; paint(); note.textContent = ''; changed();
      if (draftId) saveDraft().catch(function () { /* saveDraft shows the error */ });
    });
    file.addEventListener('change', function () {
      var picked = file.files && file.files[0];
      file.value = '';
      if (!picked) return;
      setError('');
      if (picked.size > 15 * 1024 * 1024) { setError('That song is too large. Choose a file up to 15 MB.'); return; }
      var match = /\.(mp3|m4a|ogg|wav)$/i.exec(picked.name);
      if (!match) { setError('Choose an MP3, M4A, OGG or WAV audio file.'); return; }
      var mime = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' }[match[1].toLowerCase()];
      choose.disabled = true; remove.disabled = true;
      note.textContent = 'Uploading song…';
      ensureDraft().then(function (id) {
        return fetch('/api/' + SLUG + '/upload-audio?id=' + encodeURIComponent(id), {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': mime }, body: picked,
        });
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          if (!response.ok || !body.url) { var err = new Error('upload'); err.code = body.error || 'request_failed'; throw err; }
          value = body.url; paint(); changed();
          return saveDraft();
        });
      }).then(function () { note.textContent = 'Song added and saved.'; }).catch(function (err) {
        note.textContent = '';
        setError(err.code === 'too_large' ? 'That song is too large. Choose a file up to 15 MB.' :
          err.code === 'invalid_audio' ? 'That file is not valid MP3, M4A, OGG or WAV audio.' :
          MESSAGES[err.code] || 'That song didn’t save. Check your connection and try again.');
      }).then(function () { choose.disabled = false; remove.disabled = false; });
    });
    return {
      get: function () { return value; },
      set: function (v) { value = typeof v === 'string' && /^\/bfday\/uploads\/[a-f0-9]{48}\.(mp3|m4a|ogg|wav)$/.test(v) ? v : ''; paint(); },
      focus: function () { choose.focus(); },
    };
  }

  /* ----------------------------------------------------- scalar controls */

  /** A client-built scalar control (inside list rows). */
  function scalarControl(f, initial, labelText) {
    var wrap = make('div', 'field field--sub');
    var id = 'f-' + Math.random().toString(36).slice(2, 10);
    if (f.type === 'image') {
      var cap = make('span', 'label', labelText);
      var host = make('div');
      wrap.appendChild(cap); wrap.appendChild(host);
      var photo = photoControl(host, f, labelText);
      if (initial) photo.set(initial);
      return { el: wrap, get: photo.get, focus: photo.focus };
    }
    var label = make('label', '', labelText);
    label.setAttribute('for', id);
    var input;
    if (f.type === 'textarea') { input = make('textarea'); input.rows = f.rows || 4; }
    else if (f.type === 'select') {
      input = make('select');
      if (f.default === undefined) { var none = make('option', '', 'Choose…'); none.value = ''; input.appendChild(none); }
      f.options.forEach(function (o) { var opt = make('option', '', o.label); opt.value = o.value; input.appendChild(opt); });
    } else {
      input = make('input');
      input.type = f.type === 'number' ? 'number' : (f.type === 'url' ? 'url' : (f.type === 'date' ? 'date' : 'text'));
      input.autocomplete = 'off';
      if (f.type === 'number') { input.min = f.min; input.max = f.max; input.step = 1; }
    }
    input.id = id;
    if (f.maxLength && f.type !== 'number' && f.type !== 'select') input.maxLength = f.maxLength;
    if (f.placeholder && f.type !== 'select') input.placeholder = f.placeholder;
    if (initial != null && initial !== '') input.value = String(initial);
    else if (f.type === 'select' && f.default !== undefined) input.value = f.default;
    input.addEventListener('input', changed);
    input.addEventListener('change', changed);
    wrap.appendChild(label);
    wrap.appendChild(input);
    if (f.maxLength && (f.type === 'text' || f.type === 'textarea')) wrap.appendChild(counterFor(input, f.maxLength));
    return {
      el: wrap,
      get: function () { return f.type === 'select' ? input.value : input.value.trim(); },
      focus: function () { input.focus(); },
    };
  }

  /* --------------------------------------------------------------- lists */

  function listControl(f) {
    var host = form.querySelector('[data-list="' + f.id + '"]');
    var addBtn = form.querySelector('[data-add="' + f.id + '"]');
    var rows = [];
    // This template explicitly permits truly empty event and photo lists.
    // Keep the established single-blank-row behaviour for every existing design.
    var minRows = SLUG === 'sita-kalyanam' ? f.minItems : Math.max(1, f.minItems);

    function renumber() {
      rows.forEach(function (row, i) {
        row.num.textContent = f.itemLabel + ' ' + (i + 1);
        row.up.disabled = i === 0;
        row.down.disabled = i === rows.length - 1;
        row.remove.disabled = rows.length <= minRows;
      });
      if (addBtn) addBtn.disabled = rows.length >= f.maxItems;
    }

    function addRow(value, focus) {
      if (rows.length >= f.maxItems) return;
      var node = make('div', 'bf-row');
      var head = make('div', 'bf-row__head');
      var num = make('span', 'bf-row__num');
      var tools = make('div', 'bf-row__tools');
      function tool(text, label) { var b = make('button', 'bf-tool', text); b.type = 'button'; b.setAttribute('aria-label', label); tools.appendChild(b); return b; }
      var up = tool('↑', 'Move up'), down = tool('↓', 'Move down'), remove = tool('✕', 'Remove');
      head.appendChild(num); head.appendChild(tools);
      node.appendChild(head);
      var row = { node: node, num: num, up: up, down: down, remove: remove, parts: {} };
      if (f.item) {
        var c = scalarControl(f.item, value, f.itemLabel);
        c.el.classList.add('bf-row__solo');
        row.parts.value = c;
        node.appendChild(c.el);
      } else {
        f.shape.forEach(function (sub) {
          var initial = value && typeof value === 'object' ? value[sub.id] : '';
          var c = scalarControl(sub, initial, sub.label + (sub.required ? ' *' : ''));
          row.parts[sub.id] = c;
          node.appendChild(c.el);
        });
      }
      up.addEventListener('click', function () { move(row, -1); });
      down.addEventListener('click', function () { move(row, 1); });
      remove.addEventListener('click', function () {
        var i = rows.indexOf(row);
        if (i < 0 || rows.length <= minRows) return;
        rows.splice(i, 1); host.removeChild(node); renumber(); changed();
        var next = rows[Math.min(i, rows.length - 1)];
        if (next) next.remove.focus(); else if (addBtn) addBtn.focus();
      });
      rows.push(row);
      host.appendChild(node);
      renumber();
      if (focus) { var first = row.parts[Object.keys(row.parts)[0]]; if (first) first.focus(); }
    }

    function move(row, delta) {
      var i = rows.indexOf(row), j = i + delta;
      if (i < 0 || j < 0 || j >= rows.length) return;
      rows.splice(i, 1); rows.splice(j, 0, row);
      rows.forEach(function (r) { host.appendChild(r.node); });
      renumber(); changed();
      (delta < 0 ? row.up : row.down).focus();
    }

    (f.default && f.default.length ? f.default : (minRows ? [null] : [])).forEach(function (v) { addRow(v, false); });
    while (rows.length < f.minItems) addRow(null, false);
    if (addBtn) addBtn.addEventListener('click', function () { addRow(null, true); changed(); });

    return {
      rows: rows,
      get: function () {
        return rows.map(function (row) {
          if (f.item) return row.parts.value.get();
          var out = {};
          f.shape.forEach(function (sub) { out[sub.id] = row.parts[sub.id].get(); });
          return out;
        });
      },
      set: function (v) {
        if (!Array.isArray(v)) return;
        if (SLUG === 'sita-kalyanam') {
          rows.forEach(function (row) { host.removeChild(row.node); });
          rows.length = 0;
        } else {
          rows.slice().forEach(function (row) { row.remove.click(); });
        }
        v.forEach(function (item) {
          addRow(item, false);
          if (item && typeof item === 'object') {
            var row = rows[rows.length - 1];
            Object.keys(item).forEach(function (k) { if (row.parts[k] && row.parts[k].set) row.parts[k].set(item[k]); });
          }
        });
        while (rows.length < f.minItems) addRow(null, false);
        renumber(); changed();
      },
      focus: function () { if (addBtn) addBtn.focus(); },
    };
  }

  /* ------------------------------------------------------------ wire up */

  FIELDS.forEach(function (f) {
    if (f.editor === 'nested-itinerary') {
      controls[f.id] = window.PaigaamItineraryEditor(f, form.querySelector('[data-list="' + f.id + '"]'), form.querySelector('[data-add="' + f.id + '"]'), { make: make, scalarControl: scalarControl, changed: changed });
      return;
    }
    if (f.type === 'list') { controls[f.id] = listControl(f); return; }
    if (f.type === 'audio') {
      var audioHost = form.querySelector('[data-audio="' + f.id + '"]');
      if (audioHost) controls[f.id] = audioControl(audioHost, f);
      return;
    }
    if (f.type === 'image') {
      var host = form.querySelector('[data-image="' + f.id + '"]');
      if (host) controls[f.id] = photoControl(host, f, f.label);
      return;
    }
    var input = el('f-' + f.id);
    if (!input) return;
    input.addEventListener('input', changed);
    input.addEventListener('change', changed);
    if (f.slider) {
      var rangeValue = form.querySelector('[data-range-value-for="' + f.id + '"]');
      if (rangeValue) {
        var updateRangeValue = function () { rangeValue.textContent = input.value + (f.unit || ''); };
        input.addEventListener('input', updateRangeValue);
        input.addEventListener('change', updateRangeValue);
        updateRangeValue();
      }
    }
    if (f.id === 'bgmSong') {
      // The shared background-song field: the "no song" checkbox wins over
      // whatever is typed, and unchecking restores the input.
      var none = el('f-bgmSong-none');
      var saved = '';
      if (none) none.addEventListener('change', function () {
        if (none.checked) { saved = input.value; input.value = ''; input.disabled = true; }
        else { input.disabled = false; input.value = saved; }
        changed();
      });
      controls[f.id] = {
        get: function () { return (none && none.checked) ? 'none' : input.value.trim(); },
        set: function (v) { if (none) none.checked = (v === 'none'); input.value = (v === 'none') ? '' : String(v || ''); input.disabled = !!(none && none.checked); },
        focus: function () { (none && none.checked ? none : input).focus(); },
      };
      return;
    }
    var note = form.querySelector('[data-count-for="f-' + f.id + '"]');
    if (note && f.maxLength) {
      var update = function () { var n = input.value.length; note.textContent = n > f.maxLength * 0.75 ? n + ' / ' + f.maxLength : ''; };
      input.addEventListener('input', update); update();
    }
    if (f.type === 'boolean') {
      controls[f.id] = {
        get: function () { return input.checked; },
        set: function (v) { input.checked = v === true; },
        focus: function () { input.focus(); },
      };
      return;
    }
    controls[f.id] = {
      get: function () { return f.type === 'select' ? input.value : input.value.trim(); },
      set: function (v) { input.value = String(v == null ? '' : v); if (f.slider && rangeValue) rangeValue.textContent = input.value + (f.unit || ''); },
      focus: function () { input.focus(); },
    };
  });

  // Opt-in family frame editor. Other image slots and template flows are unchanged.
  if (SLUG === 'patra-vivah' && window.PaigaamFamilyEditor) {
    window.PaigaamFamilyEditor(form, controls);
  }

  if (spec.editPublished) {
    FIELDS.forEach(function (f) { if (controls[f.id]) controls[f.id].set(spec.editPublished.data[f.id]); });
  }

  function collect() {
    var data = {};
    FIELDS.forEach(function (f) { if (controls[f.id]) data[f.id] = controls[f.id].get(); });
    return data;
  }

  /* ---------------------------------------------------------- validation */

  function fieldById(id) { for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].id === id) return FIELDS[i]; return null; }

  /** First problem in the given step's fields, as { message, focus } — or null. */
  function problemIn(index) {
    var ids = spec.stepFields[index] || [];
    for (var i = 0; i < ids.length; i++) {
      var f = fieldById(ids[i]), c = controls[ids[i]];
      if (!f || !c) continue;
      if (f.editor === 'nested-itinerary') { var nestedProblem = c.problem(); if (nestedProblem) return nestedProblem; continue; }
      if (f.type !== 'list') {
        if (f.required && f.type !== 'boolean' && !c.get()) return { message: f.label + ' — this one is needed.', focus: c.focus };
        if (f.type === 'url' && c.get() && !/^https?:\/\/\S+$/i.test(c.get())) return { message: f.label + ' — that link should start with https://', focus: c.focus };
        continue;
      }
      if (!f.shape) continue;
      for (var r = 0; r < c.rows.length; r++) {
        var row = c.rows[r], filled = false, missing = null;
        for (var s = 0; s < f.shape.length; s++) {
          var sub = f.shape[s], v = row.parts[sub.id].get();
          if (v) filled = true; else if (sub.required && !missing) missing = sub;
        }
        if (filled && missing) return { message: f.itemLabel + ' ' + (r + 1) + ' needs “' + missing.label + '” (or remove it).', focus: row.parts[missing.id].focus };
        if (SLUG === 'sita-kalyanam' && f.id === 'events' && filled && (row.parts.schedule.get() || 'custom') === 'custom') {
          if (!row.parts.date.get()) return { message: 'Event ' + (r + 1) + ' needs a custom date, or choose a linked schedule.', focus: row.parts.date.focus };
          if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.parts.time.get())) return { message: 'Event ' + (r + 1) + ' needs a 24-hour HH:mm time, or choose a linked schedule.', focus: row.parts.time.focus };
        }
      }
    }
    return null;
  }

  function validateStep(index) {
    var problem = problemIn(index);
    if (!problem) return true;
    setError(problem.message);
    if (problem.focus) problem.focus();
    return false;
  }

  function validateAll() {
    for (var i = 0; i < LAST_STEP; i++) {
      var problem = problemIn(i);
      if (problem) { show(i); setError(problem.message); if (problem.focus) problem.focus(); return false; }
    }
    return true;
  }

  /* ---------------------------------------------------------- navigation */

  function show(index) {
    step = Math.max(0, Math.min(LAST_STEP, index));
    steps.forEach(function (section) { section.hidden = Number(section.getAttribute('data-step')) !== step; });
    progress.forEach(function (item, i) {
      item.classList.toggle('is-current', i === step);
      item.classList.toggle('is-done', i < step);
    });
    if (counter) counter.textContent = 'Step ' + pad(step + 1) + ' of ' + pad(LAST_STEP + 1);
    backBtn.hidden = step === 0;
    nextBtn.hidden = step === LAST_STEP;
    setError('');
    var heading = steps[step] && steps[step].querySelector('h2');
    if (heading && typeof heading.focus === 'function') heading.focus();
    if (step === LAST_STEP) { renderReview(); mountReviewCoupon(); }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!validateStep(step)) return;
    show(step + 1);
  });
  backBtn.addEventListener('click', function () { show(step - 1); });
  progress.forEach(function (item, i) {
    item.addEventListener('click', function () {
      if (i > LAST_STEP) return;
      if (i <= step) { show(i); return; }
      for (var s = step; s < i; s++) if (!validateStep(s)) { if (s !== step) show(s); validateStep(s); return; }
      show(i);
    });
  });

  /* -------------------------------------------------------------- review */

  function shown(f, v) {
    if (f.type === 'boolean') return v ? 'On' : 'Off';
    if (f.type === 'select') {
      var key = v || f.default || '';
      for (var i = 0; i < f.options.length; i++) if (f.options[i].value === key) return f.options[i].label;
      return '';
    }
    if (f.type === 'number') return v !== '' && v != null ? String(v) : (f.default != null ? String(f.default) : '');
    return v || (typeof f.default === 'string' ? f.default : '');
  }

  function renderReview() {
    if (!review) return;
    var data = collect();
    var rows = [];
    FIELDS.forEach(function (f) {
      var v = data[f.id];
      if (f.type === 'audio') { rows.push([f.label, v ? 'Your uploaded song ✓' : 'No uploaded song']); return; }
      if (f.type === 'image') { rows.push([f.label, v ? 'Your photo ✓' : 'The designed illustration']); return; }
      if (f.editor === 'nested-itinerary') {
        rows.push([f.label, v.length + ' days · ' + v.reduce(function (n, day) { return n + day.events.length; }, 0) + ' entries on one page']);
        return;
      }
      if (f.type === 'list') {
        var items = (v || []).filter(function (x) {
          if (typeof x === 'string') return !!x;
          return x && Object.keys(x).some(function (k) { return !!x[k]; });
        });
        var n = items.length || (f.default || []).length;
        var first = items[0] != null ? items[0] : (f.default || [])[0];
        if (first && typeof first === 'object') {
          var sub = f.shape.filter(function (s) { return s.type === 'text' || s.type === 'textarea'; })[0];
          first = sub ? first[sub.id] : '';
        }
        first = typeof first === 'string' ? first : '';
        var summary = n + ' × ' + f.itemLabel.toLowerCase() + (first ? ' — “' + (first.length > 70 ? first.slice(0, 70) + '…' : first) + '”' : '');
        rows.push([f.label, summary]);
        return;
      }
      var text = shown(f, v);
      if (text) rows.push([f.label, text]);
    });
    review.textContent = '';
    // Text is assigned, never interpolated — the review must not render markup.
    rows.forEach(function (r) {
      var row = make('div', 'review-row');
      row.appendChild(make('span', 'lbl', r[0]));
      row.appendChild(make('span', 'val', r[1]));
      review.appendChild(row);
    });
  }

  /* ------------------------------------------------------------ requests */

  function request(url, payload) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'same-origin',
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok) {
          var err = new Error((body && body.error) || 'request_failed');
          err.code = (body && body.error) || 'request_failed';
          throw err;
        }
        return body;
      });
    });
  }

  var saveChain = Promise.resolve();
  function saveDraft() {
    var run = saveChain.then(function () {
      say('Saving…');
      var data = collect();
      if (spec.editPublished) {
        Object.keys(data).forEach(function (id) {
          if (data[id] === spec.editPublished.data[id]) delete data[id];
        });
      }
      return request('/api/' + SLUG + '/draft', { id: draftId, customer_data: data, editPublished: spec.editPublished ? true : undefined }).then(function (body) {
        draftId = body.id;
        previewUrl = body.previewUrl;
        say('Saved.');
        return body;
      });
    });
    saveChain = run.catch(function () { /* keep the chain alive */ });
    return run.catch(function (err) {
      say('');
      setError(MESSAGES[err.code] || 'That didn’t save. Check your connection and try again.');
      throw err;
    });
  }

  /* -------------------------------------------------- the live preview */

  function refreshLivePreview() {
    if (!liveFrame) return;
    if (liveBusy) { liveAgain = true; return; }
    liveBusy = true;
    fetch('/' + SLUG + '/preview-frame', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_data: spec.editPublished ? Object.assign({}, spec.editPublished.data, collect()) : collect() }), credentials: 'same-origin',
    }).then(function (response) {
      if (!response.ok) return null;          // rate-limited or offline: keep the last good frame
      return response.text();
    }).then(function (markup) {
      if (!markup) return;
      if (spec.imagePolicy && liveFrame.contentWindow) {
        var win = liveFrame.contentWindow;
        var previousScroll = win.scrollY;
        if (previousScroll > 0) liveFrame.addEventListener('load', function () {
          liveFrame.contentWindow.scrollTo({ top: previousScroll, behavior: 'instant' });
        }, { once: true });
      }
      liveFrame.srcdoc = markup;
    }).catch(function () { /* keep the last good frame */ })
      .then(function () {
        liveBusy = false;
        if (liveAgain) { liveAgain = false; scheduleLivePreview(); }
      });
  }

  function scheduleLivePreview() {
    if (!liveFrame) return;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(refreshLivePreview, 450);
  }

  /* ------------------------------------------------ preview + publish */

  if (previewBtn) {
    previewBtn.addEventListener('click', function () {
      if (!validateAll()) return;
      previewBtn.disabled = true;
      saveDraft().then(function () {
        if (previewState) previewState.textContent = 'Saved. It’s ready to send.';
        if (publishBtn && !(Number(spec.price) > 0)) publishBtn.disabled = false;
        openPreview();
      }).catch(function () { /* message already shown */ })
        .then(function () { previewBtn.disabled = false; });
    });
  }

  function openPreview() {
    if (!previewUrl || !frameHost) return;
    frameHost.textContent = '';
    var frame = document.createElement('iframe');
    frame.src = previewUrl;
    frame.title = 'Your Paigaam';
    frameHost.appendChild(frame);
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    else window.open(previewUrl, '_blank', 'noopener');
  }

  var closeBtn = el('closePreview');
  if (closeBtn && dialog) {
    closeBtn.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { if (frameHost) frameHost.textContent = ''; });
  }
  var fullscreenBtn = el('fullscreen');
  if (fullscreenBtn) fullscreenBtn.addEventListener('click', function () { if (previewUrl) window.open(previewUrl, '_blank', 'noopener'); });

  if (publishBtn) {
    publishBtn.addEventListener('click', function () {
      clearTimeout(autoTimer);
      publishBtn.disabled = true;
      say(spec.editPublished ? 'Saving letters…' : 'Publishing…');
      saveDraft() // one tap: the latest typing goes with it
        .then(function (saved) { return spec.editPublished ? saved : request('/api/' + SLUG + '/publish', { id: draftId }); })
        .then(function (body) {
          // Paid template → the server hands us off to the Razorpay checkout.
          if (body && body.razorpay) { return window.PaigaamPay.open({ order: body, inlineCoupon: true }).then(function (pay) { showResult(pay.url); }); }
          showResult(body.url);
        })
        .catch(function (err) {
          publishBtn.disabled = false;
          say('');
          setError((window.PaigaamCouponError && window.PaigaamCouponError(err)) || MESSAGES[err.code] || 'Publishing didn’t work. Try again in a moment.');
        });
    });
  }

  function showResult(url) {
    clearTimeout(autoTimer);
    if (typeof arguments[0] !== 'string' || !/^(https?:\/\/|\/)/.test(arguments[0])) { console.error('bad publish result'); return; } // GUARD
    var wizard = el('wizard');
    var result = el('publishedResult');
    if (wizard) wizard.hidden = true;
    if (!result) return;
    result.hidden = false;
    var input = el('publishedUrl');
    if (input) input.value = url;
    var open = el('openPublished');
    if (open) open.href = url;
    var edit = el('editPublishedLetters');
    if (edit && draftId) edit.href = '/create/' + SLUG + '?edit=' + encodeURIComponent(draftId);
    var wa = el('whatsapp');
    if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent('I made you something. ' + url);
    var qr = el('qrImage');
    if (qr) qr.src = '/api/qr?url=' + encodeURIComponent(url);
    var title = el('resultTitle');
    if (title) title.focus();
    if (window.scrollTo) window.scrollTo(0, 0);
  }

  var copyBtn = el('copyLink');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var input = el('publishedUrl');
      var shareStatus = el('shareStatus');
      if (!input) return;
      var done = function (ok) { if (shareStatus) shareStatus.textContent = ok ? 'Link copied.' : 'Couldn’t copy — select the link and copy it by hand.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(input.value).then(function () { done(true); }, function () { done(false); });
      } else {
        input.select();
        done(document.execCommand && document.execCommand('copy'));
      }
    });
  }

  show(0);
  refreshLivePreview();

  /* ---------------- autosave (added): typing pauses 4s → draft saved ---------------- */
  var autoTimer = 0;
  form.addEventListener('input', function () {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () {
      if (!spec.editPublished && draftId) { saveDraft().catch(function () {}); }
    }, 4000);
  });
})();
