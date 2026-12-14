# Suno Naa

Run the Paigaam server with Node 24. Open /suno-naa/demo to try the sample story or /create/suno-naa to make a card. The shared bfday engine handles validation, uploads, owner previews and publishing.

The booth uses up to eight uploaded images. It draws the full strip once, then animates a clipped paper feed and exports the same canvas locally. A blank photo list hides the booth. The voice note is optional and also appears on the last card. The record player uses a synthesized tune when the playlist is empty.

Test with node --test tests/bfday-engine.test.js. Nunito is bundled under the SIL Open Font License in public/suno-naa/OFL.txt.

Gifts appear one by one in this order: photo booth, bouquet, record player, letters, hug and date coupon. Hidden gifts drop out of the sequence. The ending offers downloads of the printed strip and chosen coupon.

The default character is an original animated teddy. The song editor accepts up to five links with optional titles. Standard Spotify and YouTube URLs use the providers’ embedded players. Short Spotify redirects open externally. The providers control playback and preview limits.
