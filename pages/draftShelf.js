'use strict';
const { esc } = require('../lib/layout');

module.exports = function draftShelf(rows, picking, token) {
  const cards = rows.map(row => `
    <article>
      <h2>${esc(row.title || 'Untitled Paigaam')}</h2>
      <p>${esc(row.status)} · ${esc(row.subtitle)} · ${esc(row.created_at)} UTC</p>
      <small>${esc(row.id)}</small>
      <form method="post">
        <input type="hidden" name="token" value="${token}">
        <input type="hidden" name="id" value="${esc(row.id)}">
        <a target="_blank" rel="noreferrer" href="${esc(row.preview)}">Preview ↗</a>
        <button name="action" value="${picking ? 'save' : 'restore'}">${picking ? 'Save here' : 'Restore to admin'}</button>
      </form>
    </article>`).join('');
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>Saved · Paigaam</title>
    <style>
    *{box-sizing:border-box}body{margin:0;background:#faf6ef;color:#36272a;font:16px/1.5 system-ui}
    main{max-width:900px;margin:auto;padding:32px 16px}header,form{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    h1,h2{font:normal 34px Georgia,serif;margin:0}h2{font-size:24px}
    p,small{color:#705c59;margin:6px 0}a{color:#823049;padding:12px 0}
    button,header a{font:inherit;background:#76243e;color:white;border:none;border-radius:30px;padding:12px 18px;text-decoration:none;cursor:pointer}
    input[type=search],article{background:white;border:1px solid #eadbd1;border-radius:16px;padding:16px}
    input[type=search]{width:100%;font:inherit;margin:22px 0 6px}
    section{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,325px),1fr));margin-top:14px}
    article{overflow-wrap:anywhere;display:flex;flex-direction:column}article[hidden]{display:none}
    form{margin-top:auto;padding-top:18px}
    </style></head><body><main>
    <header><h1>${picking ? 'Choose a Paigaam' : 'Saved Paigaams'}</h1>
    <a href="${picking ? '?' : '?add=1'}">${picking ? 'View saved' : '+ Add Paigaam'}</a></header>
    <input type="search" aria-label="Search Paigaams" placeholder="Search by name, status or ID">
    <p role="status"></p><section>${cards}</section>
    <script>
    const search = document.querySelector('input[type=search]');
    const cards = Array.from(document.querySelectorAll('article'));
    function filter(){
      const query = search.value.trim().toLowerCase();
      let count = 0;
      for(const card of cards){
        card.hidden = !card.textContent.toLowerCase().includes(query);
        if(!card.hidden) count++;
      }
      document.querySelector('[role=status]').textContent = count ? count + (count === 1 ? ' Paigaam' : ' Paigaams') :
        query ? 'No matching Paigaams.' : '${picking ? 'No Paigaams available.' : 'No saved Paigaams yet. Choose Add Paigaam to start.'}';
    }
    search.addEventListener('input', filter);
    filter();
    </script></main></body></html>`;
};
