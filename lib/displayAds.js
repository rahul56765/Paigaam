'use strict';

// The publisher ID identifies the account; a real AdSense unit ID is required
// before a placement is rendered. Unconfigured placements occupy no space.
function displayAd(placement) {
  const key = { home: 'ADSENSE_HOME_SLOT', catalogue: 'ADSENSE_CATALOGUE_SLOT' }[placement];
  if (!key || process.env.ADSENSE_ENABLED !== 'true') return '';
  const slot = String(process.env[key] || process.env.ADSENSE_DISPLAY_SLOT || '').trim();
  if (!/^\d{10}$/.test(slot)) return '';
  return `<style>
    .paigaam-display-ad{box-sizing:border-box;width:100%;max-width:960px;margin:24px auto;padding:8px 12px;text-align:center}
    .paigaam-display-ad .paigaam-ad-slot{display:block;width:250px;height:100px;margin:0 auto}
    @media(min-width:340px){.paigaam-display-ad .paigaam-ad-slot{width:300px;height:100px}}
    @media(min-width:360px){.paigaam-display-ad .paigaam-ad-slot{width:320px;height:100px}}
    @media(min-width:520px){.paigaam-display-ad .paigaam-ad-slot{width:468px;height:60px}}
    @media(min-width:800px){.paigaam-display-ad .paigaam-ad-slot{width:728px;height:90px}}
    @media(max-width:290px){.paigaam-display-ad,.paigaam-display-ad .paigaam-ad-slot{display:none}}
    .paigaam-display-ad .paigaam-ad-label{display:none;margin-bottom:8px;font:12px/1.5 system-ui,sans-serif;color:#615760}
    .paigaam-display-ad:has(ins[data-ad-status="filled"]) .paigaam-ad-label{display:block}
    .paigaam-display-ad ins.adsbygoogle[data-ad-status="unfilled"]{display:none!important}
    .paigaam-display-ad:has(ins[data-ad-status="unfilled"]),.paigaam-display-ad[hidden]{display:none!important}
  </style><aside class="paigaam-display-ad" aria-label="Advertisement">
    <span class="paigaam-ad-label">Advertisement</span>
    <ins class="adsbygoogle paigaam-ad-slot" data-ad-client="ca-pub-4583053827931361" data-ad-slot="${slot}"></ins>
    <script>(function(){
      var script=document.currentScript, box=script.parentElement, unit=box.querySelector('ins.adsbygoogle');
      function sync(){var state=unit.getAttribute('data-ad-status');if(state==='unfilled')box.hidden=true;else if(state==='filled')box.hidden=false;}
      new MutationObserver(sync).observe(unit,{attributes:true,attributeFilter:['data-ad-status']});
      sync();
      if(getComputedStyle(unit).display==='none')return;
      try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(e){box.hidden=true;}
    })();</script>
  </aside>`;
}
module.exports = { displayAd };
