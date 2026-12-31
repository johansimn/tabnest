// This function is serialized and injected into pages with chrome.scripting.
// It must be self-contained: no references to imports or outer variables.

export function extractPageMeta() {
  const clip = (value, limit) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
  const metaContent = (selector) => {
    try {
      const node = document.querySelector(selector);
      return node ? node.getAttribute('content') || '' : '';
    } catch {
      return '';
    }
  };
  const host = location.hostname.replace(/^www\./, '').toLowerCase();
  const onYouTube =
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtu.be' ||
    host.endsWith('.youtu.be') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com');

  const output = {
    url: location.href,
    ytChannel: '',
    description: clip(metaContent('meta[name="description"]'), 500),
    ogTitle: clip(metaContent('meta[property="og:title"]'), 220),
    ogDescription: clip(metaContent('meta[property="og:description"]'), 500),
    ogType: clip(metaContent('meta[property="og:type"]'), 60),
    keywords: clip(metaContent('meta[name="keywords"]'), 400),
    genre: clip(metaContent('meta[itemprop="genre"]') || metaContent('meta[property="music:genre"]'), 100),
    articleSection: clip(metaContent('meta[property="article:section"]'), 100),
    h1: [],
    schemaTypes: [],
    ldGenre: '',
    ldAuthor: '',
    ldKeywords: '',
  };

  // Headings are useful when the page title is short or generic.
  try {
    const headings = document.querySelectorAll('h1');
    for (let i = 0; i < headings.length && i < 3; i += 1) {
      const text = clip(headings[i].innerText || headings[i].textContent, 180);
      if (text) output.h1.push(text);
    }
  } catch {
    // Ignore restricted DOM access.
  }

  // Tags help article and video pages without needing the full body text.
  try {
    const tagParts = [];
    const tags = document.querySelectorAll('meta[property="article:tag"], meta[property="og:video:tag"]');
    for (let i = 0; i < tags.length && i < 12; i += 1) {
      const value = clip(tags[i].getAttribute('content'), 60);
      if (value) tagParts.push(value);
    }
    if (tagParts.length) output.keywords = clip(`${output.keywords}, ${tagParts.join(', ')}`, 500);
  } catch {
    // Ignore.
  }

  // Structured data exposes clean types such as JobPosting, Recipe, Course,
  // Product and MusicRecording.
  const schemaTypes = [];
  const authors = [];
  const genres = [];
  const ldKeywords = [];
  let visited = 0;
  const addUnique = (list, value, max) => {
    if (list.length >= max) return;
    const text = clip(value, 60);
    if (text && !list.includes(text)) list.push(text);
  };
  const collectAuthor = (author) => {
    if (!author) return;
    if (typeof author === 'string') {
      addUnique(authors, author, 3);
      return;
    }
    if (Array.isArray(author)) {
      for (const item of author.slice(0, 3)) collectAuthor(item);
      return;
    }
    if (typeof author === 'object' && author.name) {
      if (Array.isArray(author.name)) {
        for (const item of author.name.slice(0, 3)) addUnique(authors, item, 3);
      } else {
        addUnique(authors, author.name, 3);
      }
    }
  };
  const visitLd = (node, depth) => {
    if (!node || depth > 4 || visited > 80) return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length && i < 20; i += 1) visitLd(node[i], depth + 1);
      return;
    }
    if (typeof node !== 'object') return;
    visited += 1;
    if (node['@type']) {
      const rawTypes = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
      for (const type of rawTypes.slice(0, 6)) {
        if (typeof type === 'string') {
          const tail = type.split('/').pop();
          addUnique(schemaTypes, tail, 15);
        }
      }
    }
    if (node.genre) {
      const raw = Array.isArray(node.genre) ? node.genre : [node.genre];
      for (const value of raw.slice(0, 3)) addUnique(genres, value, 3);
    }
    if (node.author) collectAuthor(node.author);
    if (node.keywords) {
      const raw = Array.isArray(node.keywords) ? node.keywords : String(node.keywords).split(',');
      for (const value of raw.slice(0, 12)) addUnique(ldKeywords, value, 12);
    }
    if (node['@graph']) visitLd(node['@graph'], depth + 1);
    if (node.mainEntity) visitLd(node.mainEntity, depth + 1);
    if (node.itemListElement) visitLd(node.itemListElement, depth + 1);
  };
  try {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (let i = 0; i < scripts.length && i < 8; i += 1) {
      const text = scripts[i].textContent || '';
      if (!text || text.length > 220000) continue;
      try {
        visitLd(JSON.parse(text), 0);
      } catch {
        // Ignore malformed structured data.
      }
    }
  } catch {
    // Ignore.
  }
  output.schemaTypes = schemaTypes;
  output.ldGenre = clip(genres.join(', '), 100);
  output.ldAuthor = clip(authors.join(', '), 100);
  output.ldKeywords = clip(ldKeywords.join(', '), 320);

  if (onYouTube) {
    const channelSelectors = [
      'ytd-watch-metadata #owner #channel-name a',
      'ytd-watch-metadata #owner ytd-channel-name a',
      'ytd-watch-metadata ytd-video-owner-renderer #channel-name a',
      '#owner ytd-channel-name a',
      'ytd-video-owner-renderer #channel-name a',
      'ytd-reel-video-renderer[is-active] #channel-name a',
      'ytd-shorts ytd-channel-name a',
      'ytd-channel-name a',
      'ytd-channel-name #text',
    ];
    for (const selector of channelSelectors) {
      try {
        const nodes = document.querySelectorAll(selector);
        for (let i = 0; i < nodes.length && i < 3; i += 1) {
          const text = clip(nodes[i].innerText || nodes[i].textContent, 100);
          if (text) {
            output.ytChannel = text;
            break;
          }
        }
      } catch {
        // Ignore selector failures on YouTube variants.
      }
      if (output.ytChannel) break;
    }
  }

  return output;
}
