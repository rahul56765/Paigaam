'use strict';

// Only build iframe URLs from known hosts and validated provider IDs.
function playerFor(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname;
  const parts = url.pathname.split('/').filter(Boolean);
  if (['open.spotify.com', 'play.spotify.com'].includes(host)) {
    if (parts[0]?.startsWith('intl-')) parts.shift();
    if (parts[0] === 'embed') parts.shift();
    const [type, id] = parts;
    if (
      ['track', 'album', 'playlist', 'episode', 'show'].includes(type) &&
      /^[a-zA-Z0-9]{22}$/.test(id)
    ) {
      return {
        provider: 'Spotify',
        src: 'https://open.spotify.com/embed/' + type + '/' + id,
      };
    }
    return { provider: 'Spotify' };
  }
  // Short Spotify redirects need the app to resolve them.
  if (['spotify.link', 'spotify.app.link', 'spoti.fi'].includes(host))
    return { provider: 'Spotify' };
  if (
    [
      'youtu.be',
      'www.youtu.be',
      'youtube.com',
      'www.youtube.com',
      'm.youtube.com',
      'music.youtube.com',
      'www.youtube-nocookie.com',
    ].includes(host)
  ) {
    const id = host.endsWith('youtu.be')
      ? parts[0]
      : ['shorts', 'embed', 'live'].includes(parts[0])
        ? parts[1]
        : url.searchParams.get('v');
    const list = url.searchParams.get('list');
    const base = 'https://www.youtube-nocookie.com/embed/';
    if (/^[\w-]{11}$/.test(id)) return { provider: 'YouTube', src: base + id };
    if (list && /^[\w-]+$/.test(list))
      return { provider: 'YouTube', src: base + 'videoseries?list=' + list };
    return { provider: 'YouTube' };
  }
  return null;
}
module.exports = { playerFor };
