// TabNest background service worker.
// Watches tab changes, extracts lightweight page context, plans groups, and
// applies them through the Chrome tabs and tabGroups APIs.

import { describeGroup } from '../lib/categories.js';
import { classifyTab } from '../lib/classifier.js';
import { planGrouping, summarizePlanForWindow } from '../lib/planner.js';
import {
  LEARNING_KEY,
  dismissLearnedAnchor,
  learnFromGroups,
  sanitizeLearningProfile,
  updateLearnedRuleForGroup,
} from '../lib/learning.js';
import {
  MANAGED_KEY,
  SETTINGS_KEY,
  SUPPRESSED_KEY,
  sanitizeSettings,
} from '../lib/settings.js';
import { getYouTubeKind, isBlockedUrl, isHttpUrl, parseUrlInfo } from '../lib/url.js';
import { extractPageMeta } from './extract.js';

const META_CACHE_KEY = 'tabnest_meta_cache_v1';
const DEBOUNCE_MS = 650;
const META_TIMEOUT_MS = 1700;
const OEMBED_TIMEOUT_MS = 2200;
const MAX_CACHED_TABS = 500;
const METADATA_CONCURRENCY = 5;

// In-memory caches. They are mirrored to storage.session so a sleeping service
// worker keeps its knowledge of page metadata (important for discarded tabs).
const metaCache = new Map();
const oembedCache = new Map();

let syncTimer = null;
let queue = Promise.resolve();

function serial(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

function scheduleSync(delay = DEBOUNCE_MS) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    serial(async () => {
      try {
        await syncOnce('auto');
      } catch (error) {
        console.warn('[TabNest] automatic sync failed', error);
        scheduleSync(1200);
      }
    });
  }, delay);
}

function cancelScheduledSync() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
}

function withTimeout(promise, ms, fallback) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    Promise.resolve(promise).then(
      (value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      },
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      },
    );
  });
}

function isTransientTabError(error) {
  const message = String(error?.message || error || '').toLowerCase();
  return message.includes('dragging') || message.includes('cannot be edited') || message.includes('tabs cannot be');
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

function normalizeManaged(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, meta] of Object.entries(raw)) {
    const gid = Number(key);
    if (!Number.isFinite(gid) || !meta || typeof meta.key !== 'string') continue;
    out[gid] = {
      key: meta.key,
      title: typeof meta.title === 'string' ? meta.title : '',
      color: typeof meta.color === 'string' ? meta.color : 'grey',
      windowId: Number.isFinite(meta.windowId) ? meta.windowId : undefined,
      autoTabIds: Array.isArray(meta.autoTabIds) ? meta.autoTabIds.filter(Number.isFinite) : [],
      fixedTabIds: Array.isArray(meta.fixedTabIds) ? meta.fixedTabIds.filter(Number.isFinite) : [],
      anchor: meta.anchor === true,
    };
  }
  return out;
}

function cloneManaged(managed) {
  const out = {};
  for (const [key, meta] of Object.entries(managed || {})) {
    out[key] = {
      ...meta,
      autoTabIds: Array.isArray(meta.autoTabIds) ? [...meta.autoTabIds] : [],
      fixedTabIds: Array.isArray(meta.fixedTabIds) ? [...meta.fixedTabIds] : [],
    };
  }
  return out;
}

async function readSettings() {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return sanitizeSettings(data[SETTINGS_KEY]);
}

async function writeSettings(settings) {
  const clean = sanitizeSettings(settings);
  await chrome.storage.local.set({ [SETTINGS_KEY]: clean });
  return clean;
}

async function readManaged() {
  const data = await chrome.storage.local.get(MANAGED_KEY);
  return normalizeManaged(data[MANAGED_KEY]);
}

async function writeManaged(managed) {
  await chrome.storage.local.set({ [MANAGED_KEY]: managed });
}

async function readLearning() {
  try {
    const data = await chrome.storage.local.get(LEARNING_KEY);
    return sanitizeLearningProfile(data[LEARNING_KEY]);
  } catch {
    return sanitizeLearningProfile({});
  }
}

async function writeLearning(profile) {
  const clean = sanitizeLearningProfile(profile);
  await chrome.storage.local.set({ [LEARNING_KEY]: clean });
  return clean;
}

async function readSuppressed() {
  try {
    const data = await chrome.storage.session.get(SUPPRESSED_KEY);
    const raw = data[SUPPRESSED_KEY];
    const out = {};
    if (raw && typeof raw === 'object') {
      for (const [key, value] of Object.entries(raw)) {
        const id = Number(key);
        if (Number.isFinite(id) && typeof value === 'string') out[id] = value;
      }
    }
    return out;
  } catch {
    return {};
  }
}

async function writeSuppressed(map) {
  try {
    const out = {};
    for (const [key, value] of Object.entries(map || {})) out[key] = value;
    await chrome.storage.session.set({ [SUPPRESSED_KEY]: out });
  } catch (error) {
    console.warn('[TabNest] could not save tab notes', error);
  }
}

async function loadPersistentMetaCache() {
  try {
    const data = await chrome.storage.session.get(META_CACHE_KEY);
    const raw = data[META_CACHE_KEY];
    if (!raw || typeof raw !== 'object') return;
    for (const [key, entry] of Object.entries(raw)) {
      const tabId = Number(key);
      if (!Number.isFinite(tabId) || metaCache.has(tabId)) continue;
      if (entry && typeof entry.url === 'string' && typeof entry.title === 'string') {
        metaCache.set(tabId, { url: entry.url, title: entry.title, meta: entry.meta ?? null });
      }
    }
  } catch {
    // Session storage is a cache only.
  }
}

async function savePersistentMetaCache() {
  try {
    // Keep the newest entries so the cache stays under quota.
    const out = Object.fromEntries([...metaCache.entries()].slice(-MAX_CACHED_TABS));
    await chrome.storage.session.set({ [META_CACHE_KEY]: out });
  } catch {
    // Not fatal: the in-memory cache still works for this worker lifetime.
  }
}

function pruneMetaCache(tabsById) {
  for (const tabId of [...metaCache.keys()]) {
    if (!tabsById.has(tabId)) metaCache.delete(tabId);
  }
}

// ---------------------------------------------------------------------------
// Page metadata
// ---------------------------------------------------------------------------

function getVideoId(rawUrl) {
  const info = parseUrlInfo(rawUrl);
  if (!info) return null;
  if (info.host === 'youtu.be') return info.url.pathname.split('/').filter(Boolean)[0] || null;
  const fromQuery = info.url.searchParams.get('v');
  if (fromQuery) return fromQuery;
  const match = info.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : null;
}

async function getOEmbedChannel(rawUrl) {
  const videoId = getVideoId(rawUrl);
  if (!videoId) return '';
  if (oembedCache.has(videoId)) return oembedCache.get(videoId);
  let channel = '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OEMBED_TIMEOUT_MS);
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    const response = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { signal: controller.signal, credentials: 'omit' },
    );
    if (response.ok) {
      const data = await response.json();
      channel = String(data?.author_name || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    }
  } catch {
    channel = '';
  }
  clearTimeout(timer);
  oembedCache.set(videoId, channel);
  if (oembedCache.size > 300) {
    const oldest = oembedCache.keys().next().value;
    oembedCache.delete(oldest);
  }
  return channel;
}

function sanitizeExtractedMeta(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = (value, limit) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit) : '');
  const list = (value, limit) =>
    (Array.isArray(value) ? value : []).filter((item) => typeof item === 'string').slice(0, limit);
  return {
    description: text(raw.description, 500),
    ogTitle: text(raw.ogTitle, 220),
    ogDescription: text(raw.ogDescription, 500),
    ogType: text(raw.ogType, 60),
    keywords: text(raw.keywords, 500),
    genre: text(raw.genre, 100),
    articleSection: text(raw.articleSection, 100),
    h1: list(raw.h1, 3),
    schemaTypes: list(raw.schemaTypes, 15),
    ldGenre: text(raw.ldGenre, 100),
    ldAuthor: text(raw.ldAuthor, 100),
    ldKeywords: text(raw.ldKeywords, 320),
    channel: text(raw.ytChannel, 100),
  };
}

const stripHash = (value) => String(value || '').split('#')[0];

async function ensureMetadata(tab) {
  if (!tab || !Number.isFinite(tab.id) || !isHttpUrl(tab.url)) return null;
  const title = tab.title || '';
  const cached = metaCache.get(tab.id);
  if (cached && cached.url === tab.url && cached.title === title) return cached.meta;

  if (tab.discarded || tab.status !== 'complete') return null;

  let raw = null;
  try {
    const results = await withTimeout(
      chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractPageMeta }),
      META_TIMEOUT_MS,
      null,
    );
    if (Array.isArray(results) && results[0]?.result && typeof results[0].result === 'object') {
      raw = results[0].result;
    }
  } catch {
    raw = null;
  }

  // If the tab navigated while the script ran, wait for the next update.
  if (raw && typeof raw.url === 'string' && stripHash(raw.url) !== stripHash(tab.url)) {
    return null;
  }

  let meta = sanitizeExtractedMeta(raw);
  const kind = getYouTubeKind(tab.url);
  if (kind) {
    if (!meta) meta = { channel: '' };
    if (!meta.channel && (kind === 'video' || kind === 'shorts' || kind === 'live')) {
      const channel = await getOEmbedChannel(tab.url);
      if (channel) meta.channel = channel;
    }
  }

  metaCache.set(tab.id, { url: tab.url, title, meta });
  return meta;
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

async function getNormalWindows() {
  try {
    const windows = await chrome.windows.getAll({ windowTypes: ['normal'] });
    if (Array.isArray(windows)) return windows;
  } catch {
    // Fall through to a tabs-only query.
  }
  return null;
}

async function preparePlan({ force = false } = {}) {
  const [settings, managed, storedSuppressed, normalWindows, allTabs, allGroups, storedLearning] =
    await Promise.all([
      readSettings(),
      readManaged(),
      readSuppressed(),
      getNormalWindows(),
      chrome.tabs.query({}),
      chrome.tabGroups.query({}),
      readLearning(),
    ]);

  await loadPersistentMetaCache();

  const windowIds = normalWindows ? new Set(normalWindows.map((win) => win.id)) : null;
  const tabs = allTabs.filter(
    (tab) => Number.isFinite(tab.id) && Number.isFinite(tab.windowId) && (!windowIds || windowIds.has(tab.windowId)),
  );
  const tabsById = new Map(tabs.map((tab) => [tab.id, tab]));
  pruneMetaCache(tabsById);

  const groups = allGroups.filter((group) => !windowIds || windowIds.has(group.windowId));
  const suppressedInput = force ? {} : storedSuppressed;

  // Learn from groups the user made, then add their matching groups as anchors.
  const learned = learnFromGroups({
    profile: storedLearning,
    tabs,
    groups,
    managedGroups: managed,
    settings,
  });
  const learningProfile = learned.profile;
  if (learned.changed) await writeLearning(learningProfile);
  const planningSettings = {
    ...settings,
    learnedGroups: settings.smartLearning === false ? [] : learningProfile.groups,
  };
  const planningManaged = { ...managed, ...learned.anchors };

  // Choose tabs that may be reorganized. Pinned tabs, tabs in user-made groups,
  // fixed tabs inside managed groups and blocked sites are never touched.
  const candidates = [];
  for (const tab of tabs) {
    if (tab.pinned) continue;
    if (!isHttpUrl(tab.url)) continue;
    if (tab.groupId !== -1) {
      const meta = managed[tab.groupId];
      if (!meta) continue;
      if ((meta.fixedTabIds || []).includes(tab.id)) continue;
    }
    if (!force && suppressedInput[tab.id] === tab.url) continue;
    if (isBlockedUrl(tab.url, settings.blockedDomains || [])) continue;
    candidates.push(tab);
  }

  const classifications = {};
  let cursor = 0;
  async function worker() {
    while (cursor < candidates.length) {
      const tab = candidates[cursor];
      cursor += 1;
      try {
        const meta = await ensureMetadata(tab);
        const classification = classifyTab(tab, meta, planningSettings);
        if (classification) classifications[tab.id] = classification;
      } catch (error) {
        console.warn('[TabNest] could not classify tab', tab?.id, error);
      }
    }
  }
  const workerCount = Math.min(METADATA_CONCURRENCY, candidates.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  await savePersistentMetaCache();

  const plan = planGrouping({
    tabs,
    groups,
    settings: planningSettings,
    managedGroups: planningManaged,
    suppressedTabs: suppressedInput,
    classifications,
  });

  return { plan, settings, planningSettings, learning: learningProfile, tabs, groups, managed, windowIds };
}

// ---------------------------------------------------------------------------
// Applying plans
// ---------------------------------------------------------------------------

async function getAliveTabIds(ids, windowId) {
  const alive = [];
  for (const id of ids) {
    try {
      const tab = await chrome.tabs.get(id);
      if (tab && tab.windowId === windowId) alive.push(id);
    } catch {
      // The tab was closed between planning and applying.
    }
  }
  return alive;
}

async function applyPlan(plan, context) {
  const workingManaged = cloneManaged(plan.nextManaged);
  const workingSuppressed = { ...plan.suppressed };
  const managedBefore = new Set(Object.keys(context.managed || {}).map(Number));
  const stats = {
    created: 0,
    updated: 0,
    moved: 0,
    ungrouped: 0,
    released: plan.releasedGroupIds.length,
    retry: false,
  };

  // Create new groups first. Any tab currently in another managed group is
  // pulled into the new group by chrome.tabs.group.
  for (const op of plan.createGroups) {
    const alive = await getAliveTabIds(op.tabIds, op.windowId);
    if (alive.length === 0) continue;
    let newGroupId;
    try {
      newGroupId = await chrome.tabs.group({ tabIds: alive });
    } catch (error) {
      if (isTransientTabError(error)) stats.retry = true;
      console.warn('[TabNest] could not create group', op.key, error);
      continue;
    }
    let actualTitle = op.title;
    let actualColor = op.color;
    try {
      const updated = await chrome.tabGroups.update(newGroupId, { title: op.title, color: op.color });
      if (typeof updated?.title === 'string' && updated.title) actualTitle = updated.title;
      if (typeof updated?.color === 'string' && updated.color) actualColor = updated.color;
    } catch (error) {
      if (isTransientTabError(error)) stats.retry = true;
      try {
        const actual = await chrome.tabGroups.get(newGroupId);
        if (typeof actual?.title === 'string' && actual.title) actualTitle = actual.title;
        if (typeof actual?.color === 'string' && actual.color) actualColor = actual.color;
      } catch {
        // Keep planned values.
      }
      console.warn('[TabNest] could not style new group', error);
    }
    workingManaged[newGroupId] = {
      key: op.key,
      title: actualTitle,
      color: actualColor,
      windowId: op.windowId,
      autoTabIds: alive,
      fixedTabIds: [],
    };
    stats.created += 1;
    stats.moved += alive.length;
  }
  await writeManaged(workingManaged);

  // Move tabs into existing managed groups and update titles/colors.
  for (const op of plan.updateGroups) {
    try {
      await chrome.tabGroups.get(op.groupId);
    } catch {
      delete workingManaged[op.groupId];
      continue;
    }

    if (op.addTabIds.length > 0) {
      const toMove = [];
      for (const id of op.addTabIds) {
        try {
          const tab = await chrome.tabs.get(id);
          if (!tab || tab.windowId !== op.windowId) continue;
          if (tab.groupId === op.groupId) continue;
          // If the user just put this tab into their own group, leave it there.
          // Groups from the plan snapshot are fine even when their old metadata
          // was already dropped (they may be emptying right now).
          if (tab.groupId !== -1 && !workingManaged[tab.groupId] && !managedBefore.has(tab.groupId)) continue;
          toMove.push(id);
        } catch {
          // Tab closed.
        }
      }
      if (toMove.length > 0) {
        try {
          await chrome.tabs.group({ groupId: op.groupId, tabIds: toMove });
          stats.moved += toMove.length;
        } catch (error) {
          if (isTransientTabError(error)) stats.retry = true;
          for (const id of toMove) {
            try {
              await chrome.tabs.group({ groupId: op.groupId, tabIds: [id] });
              stats.moved += 1;
            } catch (innerError) {
              if (isTransientTabError(innerError)) stats.retry = true;
            }
          }
        }
      }
    }

    const update = {};
    if (typeof op.title === 'string') update.title = op.title;
    if (typeof op.color === 'string') update.color = op.color;
    if (Object.keys(update).length > 0) {
      try {
        const updated = await chrome.tabGroups.update(op.groupId, update);
        if (workingManaged[op.groupId]) {
          if (typeof updated?.title === 'string' && updated.title) workingManaged[op.groupId].title = updated.title;
          if (typeof updated?.color === 'string' && updated.color) workingManaged[op.groupId].color = updated.color;
        }
      } catch (error) {
        if (isTransientTabError(error)) stats.retry = true;
        try {
          const actual = await chrome.tabGroups.get(op.groupId);
          if (workingManaged[op.groupId]) {
            if (typeof actual?.title === 'string') workingManaged[op.groupId].title = actual.title;
            if (typeof actual?.color === 'string') workingManaged[op.groupId].color = actual.color;
          }
        } catch {
          // Group vanished.
        }
        console.warn('[TabNest] could not update group', op.groupId, error);
      }
    }
    stats.updated += 1;
  }
  await writeManaged(workingManaged);

  // Remove tabs that no longer belong in any managed group.
  if (plan.ungroupTabIds.length > 0) {
    const live = [];
    for (const id of plan.ungroupTabIds) {
      try {
        const tab = await chrome.tabs.get(id);
        if (!tab || tab.groupId === -1) continue;
        if (!workingManaged[tab.groupId] && !managedBefore.has(tab.groupId)) continue;
        live.push(id);
      } catch {
        // Tab closed.
      }
    }
    if (live.length > 0) {
      try {
        await chrome.tabs.ungroup(live);
        stats.ungrouped += live.length;
      } catch (error) {
        if (isTransientTabError(error)) stats.retry = true;
        for (const id of live) {
          try {
            await chrome.tabs.ungroup([id]);
            stats.ungrouped += 1;
          } catch (innerError) {
            if (isTransientTabError(innerError)) stats.retry = true;
          }
        }
      }
    }
  }

  // Drop metadata for groups that no longer exist after applying.
  let liveGroupIds = null;
  try {
    const groups = await chrome.tabGroups.query({});
    liveGroupIds = new Set(groups.map((group) => group.id));
  } catch {
    liveGroupIds = null;
  }
  if (liveGroupIds) {
    for (const key of Object.keys(workingManaged)) {
      if (!liveGroupIds.has(Number(key))) delete workingManaged[key];
    }
  }
  await writeManaged(workingManaged);
  await writeSuppressed(workingSuppressed);

  let totalGroupedTabs = 0;
  for (const meta of Object.values(workingManaged)) {
    totalGroupedTabs += (meta.autoTabIds?.length || 0) + (meta.fixedTabIds?.length || 0);
  }
  return {
    ...stats,
    changed: stats.created + stats.updated + stats.ungrouped > 0 || stats.moved > 0,
    totalGroups: Object.keys(workingManaged).length,
    totalGroupedTabs,
  };
}

async function syncOnce(reason, { force = false } = {}) {
  if (!force) {
    const { autoGroup } = await readSettings();
    if (!autoGroup) return { skipped: true, reason };
  }
  const context = await preparePlan({ force });
  const summary = await applyPlan(context.plan, context);
  let needsLearningSync = false;
  if (context.settings.smartLearning !== false && context.plan.releasedGroupIds.length > 0) {
    let learningChanged = false;
    for (const gid of context.plan.releasedGroupIds) {
      const meta = context.managed[gid];
      const group = context.groups.find((item) => item.id === gid);
      if (!meta || !group || typeof meta.key !== 'string' || !meta.key.startsWith('learned:')) {
        needsLearningSync = true;
        continue;
      }
      const ruleId = meta.key.slice('learned:'.length);
      const hasRule = context.learning.groups.some((rule) => rule.id === ruleId);
      if (hasRule) {
        if (updateLearnedRuleForGroup(context.learning, ruleId, group)) learningChanged = true;
        needsLearningSync = true;
      } else if (dismissLearnedAnchor(context.learning, gid, group)) {
        learningChanged = true;
      }
    }
    if (learningChanged) {
      const clean = sanitizeLearningProfile(context.learning);
      context.learning = clean;
      await writeLearning(clean);
    }
  }
  summary.reason = reason;
  if (needsLearningSync) scheduleSync(300);
  if (summary.retry) scheduleSync(1000);
  return summary;
}

// ---------------------------------------------------------------------------
// Popup / options actions
// ---------------------------------------------------------------------------

async function buildState(windowId) {
  const context = await preparePlan({ force: false });
  const { plan, settings, planningSettings } = context;
  let targetWindowId = Number.isFinite(windowId) ? windowId : null;
  if (targetWindowId === null) {
    try {
      const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
      if (win && Number.isFinite(win.id)) targetWindowId = win.id;
    } catch {
      // Leave null and show every window below.
    }
  }
  const groups = summarizePlanForWindow(plan, {
    windowId: targetWindowId === null ? undefined : targetWindowId,
  }).map((row) => {
    const info = describeGroup(row.key, planningSettings);
    return {
      ...row,
      name: info?.name || row.title,
      color: info?.color || row.color || 'grey',
      learned: Boolean(info?.learned),
    };
  });
  const hasManagedGroups = Object.values(context.managed).some(
    (meta) => !meta?.anchor || (meta.autoTabIds?.length || 0) > 0,
  );
  return {
    windowId: targetWindowId,
    settings: {
      autoGroup: settings.autoGroup,
      sensitivity: settings.sensitivity,
      minTabs: settings.minTabs,
      smartLearning: settings.smartLearning !== false,
      splitYouTube: settings.splitYouTube,
    },
    groups,
    hasManagedGroups,
  };
}

function handleGetState(windowId) {
  return serial(() => buildState(windowId));
}

function handleGroupNow() {
  cancelScheduledSync();
  return serial(async () => {
    const summary = await syncOnce('manual', { force: true });
    return { ...summary, force: true };
  });
}

function handleSetAuto(enabled) {
  cancelScheduledSync();
  return serial(async () => {
    const settings = await readSettings();
    settings.autoGroup = Boolean(enabled);
    const saved = await writeSettings(settings);
    let summary = null;
    if (saved.autoGroup) {
      summary = await syncOnce('auto-enabled', { force: false });
    }
    return { autoGroup: saved.autoGroup, summary };
  });
}

function handleUngroupAll() {
  cancelScheduledSync();
  return serial(async () => {
    const [managed, suppressed, allGroups, allTabs] = await Promise.all([
      readManaged(),
      readSuppressed(),
      chrome.tabGroups.query({}),
      chrome.tabs.query({}),
    ]);
    const managedIds = new Set(Object.keys(managed).map(Number));
    let groupsRemoved = 0;
    for (const group of allGroups) {
      const meta = managed[group.id];
      if (!meta) continue;
      if (!meta.anchor) {
        groupsRemoved += 1;
        continue;
      }
      // An anchored group belongs to the user. It stays even if TabNest-added
      // tabs are ungrouped, so only count it when no original tab remains.
      const fixed = new Set(meta.fixedTabIds || []);
      const keepsUserTab = allTabs.some((tab) => tab.groupId === group.id && fixed.has(tab.id));
      if (!keepsUserTab) groupsRemoved += 1;
    }
    const targets = allTabs.filter((tab) => {
      if (tab.groupId === -1 || !managedIds.has(tab.groupId)) return false;
      const meta = managed[tab.groupId];
      if (meta.anchor) return (meta.autoTabIds || []).includes(tab.id);
      return true;
    });
    const nextSuppressed = { ...suppressed };
    for (const tab of targets) {
      if (Number.isFinite(tab.id) && isHttpUrl(tab.url)) nextSuppressed[tab.id] = tab.url;
    }
    const ids = targets.map((tab) => tab.id);
    let ungrouped = 0;
    if (ids.length > 0) {
      try {
        await chrome.tabs.ungroup(ids);
        ungrouped = ids.length;
      } catch (error) {
        if (isTransientTabError(error)) {
          // Per-tab fallback below is enough.
        }
        for (const id of ids) {
          try {
            await chrome.tabs.ungroup([id]);
            ungrouped += 1;
          } catch {
            // Tab may already be ungrouped or closed.
          }
        }
      }
    }
    await writeManaged({});
    await writeSuppressed(nextSuppressed);
    return { groupsRemoved, tabsUngrouped: ungrouped };
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return false;
  let work;
  if (message.type === 'GET_STATE') {
    work = handleGetState(message.windowId);
  } else if (message.type === 'GROUP_NOW') {
    work = handleGroupNow();
  } else if (message.type === 'SET_AUTO') {
    work = handleSetAuto(message.enabled);
  } else if (message.type === 'UNGROUP_ALL') {
    work = handleUngroupAll();
  } else {
    return false;
  }
  work.then(
    (result) => sendResponse({ ok: true, ...result }),
    (error) => {
      console.error('[TabNest] action failed', message.type, error);
      sendResponse({ ok: false, error: String(error?.message || error || 'Something went wrong.') });
    },
  );
  return true;
});

// ---------------------------------------------------------------------------
// Badge + keyboard commands
// ---------------------------------------------------------------------------

let badgeTimer = null;

async function flashBadge(text) {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: '#1d1d1f' });
    await chrome.action.setBadgeText({ text });
  } catch {
    return;
  }
  if (badgeTimer) clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => {
    badgeTimer = null;
    chrome.action.setBadgeText({ text: '' }).catch(() => {});
  }, 2600);
}

function clearBadge() {
  if (badgeTimer) {
    clearTimeout(badgeTimer);
    badgeTimer = null;
  }
  chrome.action.setBadgeText({ text: '' }).catch(() => {});
}

chrome.commands.onCommand.addListener((command) => {
  if (command === 'group-now') {
    handleGroupNow().then(
      (result) => flashBadge(result.totalGroups > 0 ? '✓' : '-'),
      (error) => {
        console.warn('[TabNest] shortcut failed', error);
        flashBadge('!');
      },
    );
  } else if (command === 'ungroup-all') {
    handleUngroupAll().then(
      (result) => flashBadge(result.groupsRemoved > 0 ? '↩' : '-'),
      (error) => {
        console.warn('[TabNest] shortcut failed', error);
        flashBadge('!');
      },
    );
  }
});

// ---------------------------------------------------------------------------
// Lifecycle + tab events
// ---------------------------------------------------------------------------

const debounced = () => scheduleSync();

chrome.tabs.onCreated.addListener((tab) => {
  if (tab && Number.isFinite(tab.id)) metaCache.delete(tab.id);
  debounced();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (!changeInfo) return;
  const relevant =
    changeInfo.url !== undefined ||
    changeInfo.title !== undefined ||
    changeInfo.status === 'complete' ||
    changeInfo.pinned !== undefined ||
    changeInfo.groupId !== undefined;
  if (!relevant) return;
  // A URL/title change or a finished load can change page context. Group-only
  // changes keep the cached metadata.
  if (changeInfo.url !== undefined || changeInfo.title !== undefined || changeInfo.status === 'complete') {
    metaCache.delete(tabId);
  }
  debounced();
});

chrome.tabs.onRemoved.addListener((tabId) => {
  metaCache.delete(tabId);
  debounced();
});

chrome.tabs.onAttached.addListener((tabId) => {
  metaCache.delete(tabId);
  debounced();
});

chrome.tabs.onDetached.addListener((tabId) => {
  metaCache.delete(tabId);
  debounced();
});

if (chrome.tabs.onReplaced) {
  chrome.tabs.onReplaced.addListener((addedTabId, removedTabId) => {
    metaCache.delete(addedTabId);
    metaCache.delete(removedTabId);
    debounced();
  });
}

for (const eventName of ['onCreated', 'onUpdated', 'onRemoved']) {
  const event = chrome.tabGroups?.[eventName];
  if (event && typeof event.addListener === 'function') event.addListener(debounced);
}

chrome.windows.onCreated.addListener(debounced);
chrome.windows.onRemoved.addListener(debounced);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && (changes[SETTINGS_KEY] || changes[LEARNING_KEY])) {
    // Settings and learned rules live in storage so popup and options stay in
    // sync. Re-plan shortly after any change. Worker writes settle after one
    // extra pass because a stable profile is not written again.
    scheduleSync(400);
  }
});

chrome.runtime.onInstalled.addListener((details) => {
  clearBadge();
  serial(async () => {
    const data = await chrome.storage.local.get(SETTINGS_KEY);
    // Store a clean settings object (and defaults on first install).
    await writeSettings(sanitizeSettings(data[SETTINGS_KEY]));
  }).catch((error) => console.warn('[TabNest] could not initialize settings', error));
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html#welcome') }).catch(() => {});
  }
  scheduleSync(900);
});

chrome.runtime.onStartup.addListener(() => {
  clearBadge();
  scheduleSync(700);
});

// In case Chrome started this worker after an update without onInstalled.
chrome.action.setBadgeText({ text: '' }).catch(() => {});
