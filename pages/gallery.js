'use strict';

const { esc } = require('../lib/layout');
const { displayAd } = require('../lib/displayAds');
const { bySlug, occasionForCategory } = require('../lib/occasions');
const { storefrontPage, wave, categories, matchesCategory, card } = require('../lib/storefront');

const GALLERY_CONTROLS = `
<style>
.stationery--catalogue{overflow-x:clip}
.stationery--catalogue .stationery-header{position:sticky;top:0;z-index:40}
[data-gallery] .gallery-sticky{position:sticky;top:var(--gallery-nav-height,58px);z-index:30;background:var(--paper);box-shadow:0 4px 9px #3f303d15}
[data-gallery] .stationery-catalogue-head{padding:10px 0 12px}
[data-gallery] .stationery-catalogue-head h1{font-size:clamp(2rem,5vw,3.45rem)}
[data-gallery] .stationery-catalogue-head p{margin:5px 0 2px}
[data-gallery] .stationery-categories{margin:0 auto;padding:4px 3px 7px}
[data-gallery] .gallery-topline{display:flex;align-items:center;gap:8px;text-align:left}
[data-gallery] .gallery-topline h1{flex:1;text-align:center}
[data-gallery] .gallery-back{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 6px;font-weight:600;flex-shrink:0;text-decoration:none}
[data-gallery] .gallery-back svg{width:20px;height:20px}
[data-gallery] .gallery-topline::after{content:"";width:59px;flex-shrink:0}
[data-gallery] .gallery-toolbar{padding:7px 0 10px}
[data-gallery] .gallery-toolbar h2 em{font:400 1.03em/1 var(--stationery-script);letter-spacing:0}
[data-gallery] .gallery-toolbar h2{font-size:clamp(1.65rem,4vw,2.6rem);margin:0 0 7px}
[data-gallery] .gallery-search{display:flex;align-items:center;gap:8px;position:relative}
[data-gallery] .gallery-search-field{display:flex;align-items:center;gap:8px;flex:1;min-width:0;border:1px solid var(--stationery-line);border-radius:999px;background:var(--white);padding:0 10px}
[data-gallery] .gallery-search-field svg{width:19px;height:19px;flex-shrink:0}
[data-gallery] .gallery-search-field input{font:inherit;color:var(--plum);min-height:44px;width:100%;min-width:0;background:transparent;border:0;outline-offset:-2px}
[data-gallery] .gallery-submit,[data-gallery] .gallery-filter summary{display:inline-flex;align-items:center;justify-content:center;gap:5px;font:600 .95rem/1 var(--stationery-sans);min-height:44px;border-radius:999px;padding:0 12px;white-space:nowrap;border:1px solid var(--plum);cursor:pointer}
[data-gallery] .gallery-submit{background:var(--plum);color:var(--white)}
[data-gallery] .gallery-filter summary{background:var(--paper);color:var(--plum);list-style:none}
[data-gallery] .gallery-filter summary::-webkit-details-marker{display:none}
[data-gallery] .gallery-filter summary svg{width:18px;height:18px}
[data-gallery] .gallery-filter[open] summary{background:var(--rose)}
[data-gallery] .gallery-filter-panel{position:absolute;right:0;top:calc(100% + 6px);z-index:2;width:min(320px,100%);max-height:40vh;overflow:auto;padding:14px;display:grid;gap:10px;background:var(--paper);border:1px solid var(--stationery-line);border-radius:12px;box-shadow:var(--stationery-shadow)}
[data-gallery] .gallery-filter-panel label{display:grid;gap:3px;text-align:left;font-weight:600}
[data-gallery] .gallery-filter-panel select{min-height:44px;width:100%;font:inherit;color:var(--plum);background:var(--white);border:1px solid var(--stationery-line);border-radius:8px;padding:5px 8px}
[data-gallery] .gallery-filter-panel a{min-height:36px;display:grid;place-items:center;text-decoration:underline}
[data-gallery] .stationery-catalogue{padding-top:14px}
[data-gallery] .stationery-card__art img{object-fit:contain;object-position:center}
[data-gallery] .stationery-card__art:empty::after,[data-gallery] .stationery-card__art.is-unavailable::after{content:"Preview unavailable";position:absolute;inset:0;display:grid;place-items:center;font-size:.85rem;background:var(--rose-pale)}
@media(min-width:761px){[data-gallery] .gallery-sticky{top:var(--gallery-nav-height,68px)}[data-gallery] .gallery-search{max-width:680px;margin-inline:auto}}
@media(max-width:480px){[data-gallery] .gallery-topline h1{font-size:clamp(1.65rem,6.6vw,2.15rem)}[data-gallery] .gallery-topline::after{display:none}[data-gallery] .gallery-back{padding:0}[data-gallery] .gallery-search{gap:5px}[data-gallery] .gallery-submit,[data-gallery] .gallery-filter summary{padding:0 8px}[data-gallery] .gallery-search-field{padding:0 7px}}
@media(max-height:520px){[data-gallery] .stationery-catalogue-head p{display:none}[data-gallery] .stationery-catalogue-head{padding:2px 0}[data-gallery] .gallery-topline h1{font-size:1.75rem}[data-gallery] .gallery-toolbar h2{font-size:1.4rem;margin-bottom:3px}[data-gallery] .gallery-toolbar{padding:3px 0 5px}}
</style>`;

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
  <div class="gallery-sticky">
  <section class="stationery-catalogue-head">
    <div class="stationery-wrap">
      <div class="gallery-topline"><a class="gallery-back" href="/" aria-label="Back to Paigaam"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>Back</a><h1>Explore <em>Templates</em></h1></div>
      <p class="stationery-lined"><span>Find the perfect invitation for your occasion.</span></p>
      ${categories(occasion, href)}
    </div>
    ${wave()}
  </section>
  <div class="gallery-toolbar stationery-wrap">
    <h2 class="stationery-lined"><span><em data-category-title>All Templates</em></span></h2>
    <form class="gallery-search" action="/templates" method="get" role="search">
      <input type="hidden" name="occasion" value="${esc(occasion)}" data-gallery-occasion>
      <label class="gallery-search-field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" name="q" value="${esc(query)}" placeholder="Search templates" aria-label="Search templates" enterkeyhint="search">
      </label>
      <button type="submit" class="gallery-submit">Search</button>
      <details class="gallery-filter">
        <summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>Filter${price !== 'all' || sort !== 'newest' ? ' •' : ''}</summary>
        <div class="gallery-filter-panel">
          <label>Price<select name="price">${options(PRICE_FILTERS, price)}</select></label>
          <label>Sort<select name="sort">${options(SORT_FILTERS, sort)}</select></label>
          <button type="submit" class="stationery-button">Apply filters</button>
          <a href="/templates">Reset all filters</a>
        </div>
      </details>
    </form>
  </div>
  </div>
  <section class="stationery-catalogue stationery-wrap">
    <div class="stationery-grid" id="tplGrid">${list.map((tpl, index) => card(tpl, { hidden: !matchesCategory(tpl, occasion), eager: index < 2 })).join('')}</div>
    <p class="stationery-empty" data-empty${visible ? ' hidden' : ''}>No templates match these filters. <a href="/templates">View all templates</a></p>
    <span class="stationery-sr" data-count role="status">${visible} templates</span>
    ${!query && visible >= 6 ? displayAd('catalogue') : ''}
  </section>
</main>
<script>
(function(){
  var root=document.querySelector('[data-gallery]');
  var nav=document.getElementById('siteNav');
  if(!root)return;
  function measure(){if(nav)root.style.setProperty('--gallery-nav-height',nav.getBoundingClientRect().height+'px');}
  measure();
  if(nav&&window.ResizeObserver)new ResizeObserver(measure).observe(nav);
  window.addEventListener('resize',measure);
  var back=root.querySelector('.gallery-back');
  try{var from=new URL(document.referrer);if(from.origin===location.origin&&!from.pathname.startsWith('/templates')&&!from.pathname.startsWith('/create'))back.href=from.href;}catch(e){}
  var details=root.querySelector('.gallery-filter');
  document.addEventListener('click',function(e){if(details.open&&!details.contains(e.target))details.open=false;});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&details.open){details.open=false;details.querySelector('summary').focus();}});
  root.querySelectorAll('.stationery-categories a').forEach(function(a){a.addEventListener('click',function(e){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    requestAnimationFrame(function(){var grid=root.querySelector('#tplGrid'),sticky=root.querySelector('.gallery-sticky');if(grid&&sticky&&grid.getBoundingClientRect().top<sticky.getBoundingClientRect().bottom)window.scrollTo({top:Math.max(0,window.scrollY+grid.getBoundingClientRect().top-sticky.getBoundingClientRect().bottom-12),behavior:'instant'});});
  });});
  root.querySelectorAll('.stationery-card__art img').forEach(function(img){
    function fail(){img.hidden=true;img.parentElement.classList.add('is-unavailable');}
    img.addEventListener('error',fail,{once:true});
    if(img.complete&&!img.naturalWidth)fail();
  });
})();
</script>`, { current: '/templates', surface: 'catalogue', description: 'Browse customizable digital invitation websites, birthday surprises, wedding invites and anniversary greetings. Find a design, preview it and make it yours with Paigaam.', headExtra: GALLERY_CONTROLS });
}

module.exports = { gallery };
