// Small URL helpers shared by the classifier, planner, and service worker.

export function parseUrlInfo(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    let pathname = url.pathname || '/';
    try {
      pathname = decodeURIComponent(pathname);
    } catch {
      // Keep the encoded path when it contains broken escapes.
    }
    let search = url.search || '';
    try {
      search = decodeURIComponent(search).replace(/\+/g, ' ');
    } catch {
      // Keep the encoded query when it contains broken escapes.
    }
    return {
      url,
      protocol: url.protocol,
      host,
      pathname,
      search,
      pathAndQuery: `${pathname}${search}`.toLowerCase(),
    };
  } catch {
    return null;
  }
}

function hostMatchesDomain(host, domain) {
  const cleanHost = String(host || '').toLowerCase().replace(/^www\./, '');
  const cleanDomain = String(domain || '').toLowerCase().replace(/^www\./, '').replace(/^\*\./, '').replace(/\/+$/, '');
  if (!cleanHost || !cleanDomain) return false;
  if (/[/:?#]/.test(cleanDomain)) return false;
  return cleanHost === cleanDomain || cleanHost.endsWith(`.${cleanDomain}`);
}

// A rule can be a host ("example.com") or a host plus a path prefix
// ("linkedin.com/jobs"). Every subdomain of the host also matches.
export function matchesDomainRule(host, pathAndQuery, rule) {
  const cleanRule = String(rule || '').trim().toLowerCase();
  if (!cleanRule) return false;
  const slash = cleanRule.indexOf('/');
  if (slash === -1) return hostMatchesDomain(host, cleanRule);
  const domain = cleanRule.slice(0, slash);
  const pathPrefix = cleanRule.slice(slash);
  if (!hostMatchesDomain(host, domain)) return false;
  return String(pathAndQuery || '').toLowerCase().includes(pathPrefix);
}

export function isHttpUrl(rawUrl) {
  return typeof rawUrl === 'string' && /^https?:\/\//i.test(rawUrl);
}

export function isBlockedUrl(rawUrl, blockedDomains = []) {
  const info = parseUrlInfo(rawUrl);
  if (!info) return false;
  return blockedDomains.some((rule) => matchesDomainRule(info.host, info.pathAndQuery, rule));
}

export function isYouTubeHost(host) {
  const clean = String(host || '').toLowerCase().replace(/^www\./, '');
  return (
    clean === 'youtube.com' ||
    clean.endsWith('.youtube.com') ||
    clean === 'youtu.be' ||
    clean.endsWith('.youtu.be') ||
    clean === 'youtube-nocookie.com' ||
    clean.endsWith('.youtube-nocookie.com')
  );
}

export function getYouTubeKind(rawUrl) {
  const info = parseUrlInfo(rawUrl);
  if (!info || !isYouTubeHost(info.host)) return null;
  if (info.host === 'music.youtube.com') return 'music';
  const path = info.pathname.toLowerCase();
  if (info.host === 'youtu.be' || path.startsWith('/watch')) return 'video';
  if (path.startsWith('/shorts/')) return 'shorts';
  if (path.startsWith('/live/')) return 'live';
  if (path.startsWith('/playlist')) return 'playlist';
  if (path.startsWith('/results')) return 'search';
  if (path.startsWith('/@') || path.startsWith('/channel/') || path.startsWith('/c/') || path.startsWith('/user/')) {
    return 'channel';
  }
  if (path === '/' || path === '') return 'home';
  return 'other';
}
