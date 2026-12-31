// On-device learning. TabNest studies groups the user makes and remembers
// which sites and title words belong together. No network is used.

import { GROUP_COLORS, cleanGroupTitle, isCleanGroupTitle } from './categories.js';
import { normalizeText } from './classifier.js';
import { isBlockedUrl, isHttpUrl, parseUrlInfo } from './url.js';

export const LEARNING_KEY = 'tabnest_learning_v1';
const MAX_LEARNED_GROUPS = 20;
const MAX_DOMAINS = 20;
const MAX_KEYWORDS = 36;
const MAX_EXAMPLES = 200;
const MAX_COUNT = 40;
const MAX_SAMPLE_COUNT = 9999;

// Sites that host many unrelated topics. Title words are a better signal
// there than the host alone.
const SHARED_ROOTS = new Set([
  'google', 'youtube', 'github', 'gitlab', 'reddit', 'medium', 'twitter', 'x',
  'facebook', 'instagram', 'linkedin', 'amazon', 'notion', 'wikipedia',
  'stackoverflow', 'stackexchange', 'pinterest', 'tiktok', 'netflix', 'spotify',
  'microsoft', 'apple', 'outlook', 'live', 'office', 'dropbox',
]);

const RESERVED_KEYS = new Set([
  '__proto__', 'constructor', 'prototype', 'tostring', 'valueof', 'hasownproperty', 'isprototypeof',
]);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'your', 'you', 'yours', 'this', 'that', 'these', 'those',
  'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'does', 'did', 'doing', 'will',
  'would', 'could', 'should', 'can', 'may', 'might', 'must', 'not', 'but', 'all', 'any', 'some',
  'into', 'onto', 'over', 'under', 'about', 'after', 'before', 'between', 'through', 'during',
  'more', 'most', 'best', 'top', 'new', 'now', 'how', 'what', 'why', 'when', 'where', 'who',
  'which', 'than', 'then', 'there', 'here', 'its', 'it', 'is', 'be', 'to', 'of', 'in', 'on',
  'at', 'by', 'as', 'or', 'an', 'a', 'we', 'our', 'us', 'me', 'my', 'i', 'he', 'she', 'they',
  'them', 'their', 'his', 'her', 'also', 'just', 'very', 'too', 'only', 'own', 'same', 'such',
  'get', 'got', 'make', 'made', 'use', 'used', 'using', 'via', 'per', 'vs', 'etc', 'one', 'two',
  'www', 'http', 'https', 'com', 'org', 'net', 'html', 'page', 'pages', 'site', 'website', 'web',
  'home', 'official', 'video', 'videos', 'watch', 'channel', 'login', 'sign', 'search', 'online',
  'free', 'download', 'app', 'apps', 'youtube', 'google', 'facebook', 'twitter', 'instagram',
  'linkedin', 'reddit', 'github', 'amazon', 'spotify', 'netflix', 'tiktok', 'medium', 'wikipedia',
  'untitled', 'document', 'file', 'files', 'folder', 'pdf', 'img', 'image', 'images',
  'don\'t', 'can\'t', 'won\'t', 'it\'s', 'that\'s', 'you\'re', 'we\'re', 'i\'m',
]);

const SHORT_TERMS = new Set(['ai', 'ui', 'ux', 'js', 'ts', 'go', 'c', 'r']);

function normalizeTitleKey(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function cleanDomain(value) {
  const text = String(value ?? '').trim().toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  if (!text || text.length > 80) return '';
  if (RESERVED_KEYS.has(text)) return '';
  if (!/^[a-z0-9.-]+$/.test(text) || text.startsWith('.') || text.endsWith('.') || text.includes('..')) return '';
  return text;
}

function cleanKeyword(value) {
  const text = normalizeText(value).trim().slice(0, 40);
  if (!text || RESERVED_KEYS.has(text) || STOP_WORDS.has(text)) return '';
  if (!/^[a-z0-9][a-z0-9'+#.-]*$/.test(text)) return '';
  if (text.length < 2 && !SHORT_TERMS.has(text)) return '';
  return text;
}

function cleanCountMap(raw, maxItems, cleanValue) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const merged = new Map();
  let seen = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (seen >= maxItems * 4) break;
    seen += 1;
    const clean = cleanValue(key);
    if (!clean) continue;
    const count = Math.max(1, Math.min(MAX_COUNT, Math.round(Number(value)) || 1));
    merged.set(clean, Math.max(merged.get(clean) || 0, count));
  }
  return Object.fromEntries(
    [...merged.entries()].sort((a, b) => b[1] - a[1]).slice(0, maxItems),
  );
}

function cleanExamples(raw) {
  const out = [];
  const seen = new Set();
  for (const item of Array.isArray(raw) ? raw : []) {
    const text = String(item ?? '').toLowerCase();
    if (!/^[a-f0-9]{8,24}$/.test(text) || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= MAX_EXAMPLES) break;
  }
  return out;
}

function sanitizeRule(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const title = cleanGroupTitle(raw.title);
  if (!title) return null;
  const idRaw = String(raw.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const id = idRaw || `lg_${index + 1}`;
  const color = GROUP_COLORS.includes(raw.color) ? raw.color : 'cyan';
  const domains = cleanCountMap(raw.domains, MAX_DOMAINS, cleanDomain);
  const keywords = cleanCountMap(raw.keywords, MAX_KEYWORDS, cleanKeyword);
  if (Object.keys(domains).length === 0 && Object.keys(keywords).length === 0) return null;
  const examples = cleanExamples(raw.examples);
  let sampleCount = Math.max(0, Math.min(MAX_SAMPLE_COUNT, Math.round(Number(raw.sampleCount)) || 0));
  if (examples.length > sampleCount) sampleCount = examples.length;
  const updatedAt = Number.isFinite(raw.updatedAt) && raw.updatedAt > 0 ? Math.round(raw.updatedAt) : 0;
  return { id, title, color, domains, keywords, sampleCount, examples, updatedAt };
}

export function sanitizeLearningProfile(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const groups = [];
  const usedIds = new Set();
  const usedTitles = new Set();
  const rawGroups = Array.isArray(source.groups) ? source.groups : [];
  for (let index = 0; index < rawGroups.length && groups.length < MAX_LEARNED_GROUPS; index += 1) {
    const rule = sanitizeRule(rawGroups[index], index);
    const titleKey = rule ? normalizeTitleKey(rule.title) : '';
    if (!rule || usedIds.has(rule.id) || usedTitles.has(titleKey)) continue;
    usedIds.add(rule.id);
    usedTitles.add(titleKey);
    groups.push(rule);
  }

  const dismissed = {};
  const rawDismissed = source.dismissed && typeof source.dismissed === 'object' && !Array.isArray(source.dismissed)
    ? source.dismissed
    : {};
  for (const [key, entry] of Object.entries(rawDismissed)) {
    const gid = Number(key);
    if (!Number.isInteger(gid) || gid <= 0 || !entry || typeof entry !== 'object') continue;
    const title = typeof entry.title === 'string' ? entry.title.slice(0, 80) : '';
    if (!title) continue;
    const color = GROUP_COLORS.includes(entry.color) ? entry.color : 'grey';
    dismissed[String(gid)] = { title, color };
  }

  return { groups, dismissed };
}

function createLearnedId(usedIds = new Set()) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    let raw;
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      raw = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    } else {
      raw = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    }
    const id = `lg_${raw}`;
    if (!usedIds.has(id)) return id;
  }
  return `lg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function exampleKey(info) {
  return fnv1a(`${info.host}${info.pathname}${info.search}`);
}

function hostRoot(host) {
  const parts = String(host || '').toLowerCase().replace(/^www\./, '').split('.');
  if (parts.length <= 2) return parts[0] || '';
  const secondLast = parts[parts.length - 2];
  const last = parts[parts.length - 1];
  if (secondLast.length <= 3 && last.length === 2) return parts[parts.length - 3] || '';
  return secondLast;
}

function isSharedHost(host) {
  return SHARED_ROOTS.has(hostRoot(host));
}

function titleTokens(title) {
  const normalized = normalizeText(title);
  const raw = normalized.match(/[a-z0-9][a-z0-9'+#.]*/g) || [];
  const out = [];
  const seen = new Set();
  for (const token of raw) {
    const clean = token.replace(/[.'#-]+$/g, '');
    if (!clean || seen.has(clean) || RESERVED_KEYS.has(clean)) continue;
    if (clean.length < 3 && !SHORT_TERMS.has(clean)) continue;
    if (clean.length > 40) continue;
    if (STOP_WORDS.has(clean)) continue;
    if (/^\d+$/.test(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 8) break;
  }
  return out;
}

function trimCountMap(map, maxItems) {
  const entries = Object.entries(map);
  if (entries.length <= maxItems) return;
  entries.sort((a, b) => b[1] - a[1]);
  for (const key of Object.keys(map)) delete map[key];
  for (const [key, value] of entries.slice(0, maxItems)) map[key] = value;
}

function incrementCount(map, key, maxItems) {
  if (!key) return;
  map[key] = Math.min(MAX_COUNT, (Number(map[key]) || 0) + 1);
  if (Object.keys(map).length > maxItems * 2) trimCountMap(map, maxItems);
}

function isEligibleTab(tab, settings) {
  if (!tab || tab.pinned || !isHttpUrl(tab.url)) return false;
  return !isBlockedUrl(tab.url, settings.blockedDomains || []);
}

function addExamples(rule, groupTabs, settings) {
  const seen = new Set(rule.examples);
  let added = 0;
  for (const tab of groupTabs) {
    if (!isEligibleTab(tab, settings)) continue;
    const info = parseUrlInfo(tab.url);
    if (!info) continue;
    const key = exampleKey(info);
    if (!key || seen.has(key)) continue;
    const domain = cleanDomain(info.host);
    if (domain && !isSharedHost(domain)) incrementCount(rule.domains, domain, MAX_DOMAINS);
    for (const token of titleTokens(tab.title)) incrementCount(rule.keywords, token, MAX_KEYWORDS);
    seen.add(key);
    rule.examples.push(key);
    if (rule.examples.length > MAX_EXAMPLES) rule.examples.splice(0, rule.examples.length - MAX_EXAMPLES);
    rule.sampleCount = Math.min(MAX_SAMPLE_COUNT, rule.sampleCount + 1);
    added += 1;
  }
  trimCountMap(rule.domains, MAX_DOMAINS);
  trimCountMap(rule.keywords, MAX_KEYWORDS);
  return added;
}

function buildAnchors({ profile, groups, managedGroups }) {
  const anchors = {};
  const taken = new Set();
  for (const group of groups) {
    if (!group || !Number.isFinite(group.id) || managedGroups[group.id]) continue;
    if (profile.dismissed[String(group.id)]) continue;
    const title = typeof group.title === 'string' ? group.title : '';
    if (!isCleanGroupTitle(title)) continue;
    const color = GROUP_COLORS.includes(group.color) ? group.color : 'cyan';
    const rule = profile.groups.find((item) => item.title === title && item.color === color);
    if (!rule) continue;
    const lookup = `${group.windowId}::learned:${rule.id}`;
    if (taken.has(lookup)) continue;
    taken.add(lookup);
    anchors[group.id] = {
      key: `learned:${rule.id}`,
      title: rule.title,
      color: rule.color,
      windowId: group.windowId,
      autoTabIds: [],
      fixedTabIds: [],
      anchor: true,
    };
  }
  return anchors;
}

export function learnFromGroups({
  profile: rawProfile,
  tabs = [],
  groups = [],
  managedGroups = {},
  settings = {},
  now = Date.now(),
} = {}) {
  const initial = sanitizeLearningProfile(rawProfile);
  const before = JSON.stringify(initial);
  if (settings.smartLearning === false) {
    return { profile: initial, changed: false, anchors: {} };
  }

  let profile = initial;
  const groupById = new Map(groups.map((group) => [group.id, group]));
  const tabsByGroup = new Map();
  for (const tab of tabs) {
    if (!tab || !Number.isFinite(tab.id) || tab.groupId === undefined || tab.groupId === -1) continue;
    const list = tabsByGroup.get(tab.groupId);
    if (list) list.push(tab);
    else tabsByGroup.set(tab.groupId, [tab]);
  }

  // Drop dismissals when the group is gone or the user changed it.
  for (const key of Object.keys(profile.dismissed)) {
    const group = groupById.get(Number(key));
    const entry = profile.dismissed[key];
    if (!group || group.title !== entry.title || group.color !== entry.color) {
      delete profile.dismissed[key];
    }
  }

  for (const group of groups) {
    if (!group || !Number.isFinite(group.id)) continue;
    const groupTabs = tabsByGroup.get(group.id) || [];
    const meta = managedGroups[group.id];

    if (meta) {
      // A TabNest group is not a new example. For a learned group, tabs the
      // user added by hand still teach the rule.
      if (typeof meta.key === 'string' && meta.key.startsWith('learned:')) {
        const ruleId = meta.key.slice('learned:'.length);
        const rule = profile.groups.find((item) => item.id === ruleId);
        if (rule) {
          const autoSet = new Set(Array.isArray(meta.autoTabIds) ? meta.autoTabIds : []);
          const handAdded = groupTabs.filter((tab) => !autoSet.has(tab.id));
          if (addExamples(rule, handAdded, settings) > 0) rule.updatedAt = now;
        }
      }
      continue;
    }

    if (profile.dismissed[String(group.id)]) continue;
    const rawTitle = typeof group.title === 'string' ? group.title : '';
    if (!isCleanGroupTitle(rawTitle)) continue;
    const title = cleanGroupTitle(rawTitle);
    if (!title) continue;
    const color = GROUP_COLORS.includes(group.color) ? group.color : 'cyan';
    const key = normalizeTitleKey(title);
    let rule = profile.groups.find((item) => normalizeTitleKey(item.title) === key);
    let isNew = false;
    if (!rule) {
      if (profile.groups.length >= MAX_LEARNED_GROUPS) continue;
      rule = {
        id: createLearnedId(new Set(profile.groups.map((item) => item.id))),
        title,
        color,
        domains: {},
        keywords: {},
        sampleCount: 0,
        examples: [],
        updatedAt: now,
      };
      profile.groups.push(rule);
      isNew = true;
    } else {
      let touched = false;
      if (rule.title !== title) {
        rule.title = title;
        touched = true;
      }
      if (rule.color !== color) {
        rule.color = color;
        touched = true;
      }
      if (touched) rule.updatedAt = now;
    }
    const added = addExamples(rule, groupTabs, settings);
    if (added > 0) rule.updatedAt = now;
    if (isNew && Object.keys(rule.domains).length === 0 && Object.keys(rule.keywords).length === 0) {
      profile.groups = profile.groups.filter((item) => item.id !== rule.id);
    }
  }

  profile = sanitizeLearningProfile(profile);
  const changed = before !== JSON.stringify(profile);
  const anchors = buildAnchors({
    profile,
    groups,
    managedGroups,
  });
  return { profile, changed, anchors };
}

// When the user renames or recolors a learned group, move the rule with it
// instead of leaving an old rule behind.
export function updateLearnedRuleForGroup(profile, ruleId, group) {
  if (!profile || !Array.isArray(profile.groups) || !group) return false;
  const rule = profile.groups.find((item) => item && item.id === ruleId);
  if (!rule) return false;
  let changed = false;
  const title = cleanGroupTitle(group.title);
  if (title && rule.title !== title) {
    rule.title = title;
    changed = true;
  }
  if (GROUP_COLORS.includes(group.color) && rule.color !== group.color) {
    rule.color = group.color;
    changed = true;
  }
  if (changed) rule.updatedAt = Date.now();
  return changed;
}

// A forgotten rule must not be learned again from the same group at once.
export function dismissLearnedAnchor(profile, groupId, group) {
  if (!profile || !group || !Number.isFinite(groupId)) return false;
  const title = typeof group.title === 'string' ? group.title.slice(0, 80) : '';
  if (!title) return false;
  if (!profile.dismissed || typeof profile.dismissed !== 'object') profile.dismissed = {};
  profile.dismissed[String(groupId)] = {
    title,
    color: GROUP_COLORS.includes(group.color) ? group.color : 'grey',
  };
  return true;
}
