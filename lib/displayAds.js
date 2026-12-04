'use strict';

// The publisher ID identifies the account; a real AdSense unit ID is required
// before a placement is rendered. Unconfigured placements occupy no space.
function displayAd(placement) {
  const key = { home: 'ADSENSE_HOME_SLOT', catalogue: 'ADSENSE_CATALOGUE_SLOT' }[placement];
  if (!key || process.env.ADSENSE_ENABLED !== 'true') return '';
  const slot = String(process.env[key] || process.env.ADSENSE_DISPLAY_SLOT || '').trim();
  if (!/^\d{10}$/.test(slot)) return '';
  return `<aside class="paigaam-display-ad" aria-label="Advertisement" style="box-sizing:border-box;width:100%;max-width:960px;margin:32px auto;padding:12px 16px;text-align:center">
    <span style="display:block;margin-bottom:10px;font:12px/1.5 system-ui,sans-serif;color:#615760">Advertisement</span>
    <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-4583053827931361" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>
    <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
  </aside>`;
}
module.exports = { displayAd };
