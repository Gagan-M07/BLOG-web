/** Mirrors the API's allowlist so the UI never renders an unexpected iframe, even for legacy data. */
export const isAllowedMapEmbed = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    if (/^(www\.)?google\.com$/i.test(url.hostname) && url.pathname.startsWith('/maps/embed')) return true;
    if (/^maps\.google\.com$/i.test(url.hostname) && url.pathname.startsWith('/maps')) return true;
    if (/^(www\.)?openstreetmap\.org$/i.test(url.hostname) && url.pathname === '/export/embed.html') return true;
  } catch {
    return false;
  }
  return false;
};

export const isHttpsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
};
