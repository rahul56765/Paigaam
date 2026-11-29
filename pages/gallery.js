'use strict';

const { esc } = require('../lib/layout');
const { bySlug, occasionForCategory } = require('../lib/occasions');
const { storefrontPage, wave, categories, matchesCategory, card } = require('../lib/storefront');

const PRICE_FILTERS = [['all', 'All prices'], ['free', 'Free'], ['under', 'Under ₹300'], ['over', '₹300 and above']];
const SORT_FILTERS = [['newest', 'Latest'], ['popular', 'Popular'], ['price-asc', 'Price, low to high'], ['price-desc', 'Price, high to low']];

function gallery(templates, state = {}, opts = {}) {
  const query = String(state.q || '').trim();
  const occasion = String(state.occasion || 'all').toLowerCase();
  const price = PRICE_FILTERS.some(([value]) => value === state.price) ? state.price : 'all';
  const sort = SORT_FILTERS.some(([value]) => value === state.sort) ? state.sort : 'newest';
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const scores = opts.popularScores || {};
  const list = templates.filter(tpl => {
    const amount = Number(tpl.price);
    if (price === 'free' && amount !== 0) return false;
    if (price === 'under' && (amount <= 0 || amount >= 300)) return false;
    if (price === 'over' && amount < 300) return false;
    const aliases = occasionForCategory(tpl.category)?.aliases || [];
    const content = [tpl.name, tpl.category, tpl.description, ...(tpl.tags || []), ...aliases].join(' ').toLowerCase();
    return terms.every(term => content.includes(term));
  });
  if (sort === 'popular') list.sort((a, b) => (scores[b.slug] || 0) - (scores[a.slug] || 0) || (b.popularRank || 0) - (a.popularRank || 0));
  if (sort === 'price-asc') list.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort === 'price-desc') list.sort((a, b) => Number(b.price) - Number(a.price));

  const href = value => {
    const params = new URLSearchParams();
    if (value !== 'all') params.set('occasion', value);
    if (query) params.set('q', query);
    if (price !== 'all') params.set('price', price);
    if (sort !== 'newest') params.set('sort', sort);
    return params.size ? '/templates?' + params : '/templates';
  };
  const visible = list.filter(tpl => matchesCategory(tpl, occasion)).length;
  const categoryName = bySlug[occasion]?.name || '';
  const options = (items, current) => items.map(([value, label]) => `<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`).join('');

  return storefrontPage(categoryName ? `${categoryName} — Explore Templates | Paigaam` : 'Explore Templates — Paigaam', `
<main data-category-region data-gallery>
  <section class="stationery-catalogue-head">
    <div class="stationery-wrap">
      <h1>Explore <em>Templates</em></h1>
      <p class="stationery-lined"><span>Find the perfect invitation for your occasion.</span></p>
      ${categories(occasion, href)}
    </div>
    ${wave()}
  </section>
  <section class="stationery-catalogue stationery-wrap">
    <h2 class="stationery-lined"><span><em data-category-title>All Templates</em></span></h2>
    <details class="stationery-gallery-filter"${query || price !== 'all' || sort !== 'newest' ? ' open' : ''}>
      <summary>Search &amp; filter</summary>
      <form action="/templates" method="get" role="search">
        <input type="hidden" name="occasion" value="${esc(occasion)}" data-gallery-occasion>
        <label>Search templates<input type="search" name="q" value="${esc(query)}"></label>
        <label>Price<select name="price">${options(PRICE_FILTERS, price)}</select></label>
        <label>Sort<select name="sort">${options(SORT_FILTERS, sort)}</select></label>
        <button type="submit" class="stationery-button">Apply</button>
      </form>
    </details>
    <div class="stationery-grid" id="tplGrid">${list.map((tpl, index) => card(tpl, { hidden: !matchesCategory(tpl, occasion), eager: index < 2 })).join('')}</div>
    <p class="stationery-empty" data-empty${visible ? ' hidden' : ''}>No templates match these filters. <a href="/templates">View all templates</a></p>
    <span class="stationery-sr" data-count role="status">${visible} templates</span>
  </section>
</main>`, { current: '/templates', surface: 'catalogue' });
}

module.exports = { gallery };
