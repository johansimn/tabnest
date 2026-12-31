// Pure grouping planner. It turns tabs + classifications into a small set of
// operations: create groups, move tabs into groups, ungroup leftovers, release
// groups the user has edited, and remember tabs the user pulled out.
//
// It never talks to Chrome, so every rule here can be unit tested.

import { describeGroup, isTruncatedTitle } from './categories.js';
import { isBlockedUrl, isHttpUrl } from './url.js';

export function planGrouping({
  tabs = [],
  groups = [],
  settings = {},
  managedGroups = {},
  suppressedTabs = {},
  classifications = {},
} = {}) {
  const minTabs = Number.isInteger(settings.minTabs) && settings.minTabs >= 2 ? settings.minTabs : 2;
  const plannedSettings = { ...settings, minTabs };
  const tabById = new Map(tabs.map((tab) => [tab.id, tab]));
  const actualGroups = new Map(groups.map((group) => [group.id, group]));
  const tabsByGroup = new Map();
  for (const tab of tabs) {
    if (!tab || tab.groupId === undefined || tab.groupId === -1) continue;
    const ids = tabsByGroup.get(tab.groupId);
    if (ids) ids.push(tab.id);
    else tabsByGroup.set(tab.groupId, [tab.id]);
  }
  const classMap =
    classifications instanceof Map
      ? new Map(classifications)
      : new Map(Object.entries(classifications || {}).map(([key, value]) => [Number(key), value]));

  // Copy managed metadata so this function stays pure.
  const managed = new Map();
  for (const [key, meta] of Object.entries(managedGroups || {})) {
    const gid = Number(key);
    if (!Number.isFinite(gid) || !meta || !meta.key) continue;
    managed.set(gid, {
      key: meta.key,
      title: typeof meta.title === 'string' ? meta.title : '',
      color: meta.color,
      windowId: meta.windowId,
      autoTabIds: Array.isArray(meta.autoTabIds) ? [...meta.autoTabIds] : [],
      fixedTabIds: Array.isArray(meta.fixedTabIds) ? [...meta.fixedTabIds] : [],
      anchor: meta.anchor === true,
    });
  }

  // Keep only suppressions whose tab still has the same URL.
  const suppressed = new Map();
  for (const [key, url] of Object.entries(suppressedTabs || {})) {
    const tabId = Number(key);
    const tab = tabById.get(tabId);
    if (tab && tab.url === url) suppressed.set(tabId, url);
  }

  const releasedGroupIds = [];

  // 1. Validate managed groups and reconcile manual edits since the last sync.
  for (const [gid, meta] of [...managed.entries()]) {
    const group = actualGroups.get(gid);
    if (!group) {
      // The group vanished outside TabNest (for example the user ungrouped it).
      // Do not immediately recreate it from the same tabs.
      for (const tabId of [...meta.autoTabIds, ...meta.fixedTabIds]) {
        const tab = tabById.get(tabId);
        if (tab && !tab.pinned && (tab.groupId === -1 || tab.groupId === gid)) {
          suppressed.set(tabId, tab.url);
        }
      }
      managed.delete(gid);
      continue;
    }

    const actualTitle = typeof group.title === 'string' ? group.title : '';
    const titleMatches = actualTitle === meta.title || isTruncatedTitle(actualTitle, meta.title);
    if (!titleMatches || group.color !== meta.color) {
      // The user renamed or recolored this group. It is theirs now.
      releasedGroupIds.push(gid);
      managed.delete(gid);
      continue;
    }

    const currentIds = tabsByGroup.get(gid) || [];
    const currentSet = new Set(currentIds);

    for (const tabId of meta.autoTabIds) {
      if (!currentSet.has(tabId)) {
        const tab = tabById.get(tabId);
        if (tab && !tab.pinned) suppressed.set(tabId, tab.url);
      }
    }

    const newAuto = meta.autoTabIds.filter((tabId) => currentSet.has(tabId));
    const autoSet = new Set(newAuto);
    const newFixed = currentIds.filter((tabId) => !autoSet.has(tabId));
    meta.autoTabIds = newAuto;
    meta.fixedTabIds = newFixed;
    if (group.windowId !== undefined) meta.windowId = group.windowId;
    if (meta.windowId === undefined) {
      const sample = tabById.get(newAuto[0] ?? newFixed[0]);
      if (sample) meta.windowId = sample.windowId;
    }
  }

  // 2. Find one managed target group for each (window, topic key).
  const existingByLookup = new Map();
  const activeInfoByGid = new Map();
  for (const [gid, meta] of [...managed.entries()]) {
    const info = describeGroup(meta.key, plannedSettings);
    if (!info) continue; // Disabled topic or removed custom group: release below.
    const lookup = `${meta.windowId}::${meta.key}`;
    if (existingByLookup.has(lookup)) {
      // Should not happen in normal use. Keep the first group managed and
      // release the duplicate so no tab is moved unexpectedly.
      releasedGroupIds.push(gid);
      managed.delete(gid);
      continue;
    }
    existingByLookup.set(lookup, gid);
    activeInfoByGid.set(gid, info);
  }

  // 3. Collect tabs that TabNest may organize into topic buckets.
  const autoSets = new Map();
  for (const [gid, meta] of managed.entries()) autoSets.set(gid, new Set(meta.autoTabIds));

  const buckets = new Map();
  for (const tab of tabs) {
    if (!tab || !Number.isFinite(tab.id) || !tab.windowId) continue;
    if (tab.pinned) continue;
    if (!isHttpUrl(tab.url)) continue;

    if (tab.groupId !== -1) {
      if (!managed.has(tab.groupId)) continue; // User-made group.
      if (!autoSets.get(tab.groupId)?.has(tab.id)) continue; // User-added fixed tab.
    }
    if (suppressed.get(tab.id) === tab.url) continue;
    if (isBlockedUrl(tab.url, plannedSettings.blockedDomains || [])) continue;

    const classification = classMap.get(tab.id);
    if (!classification || !classification.key) continue;
    const info = describeGroup(classification.key, plannedSettings);
    if (!info) continue;

    const lookup = `${tab.windowId}::${classification.key}`;
    let bucket = buckets.get(lookup);
    if (!bucket) {
      bucket = { windowId: tab.windowId, key: classification.key, info, tabs: [] };
      buckets.set(lookup, bucket);
    }
    bucket.tabs.push(tab);
  }

  // 4. Decide a destination for every candidate tab.
  const assignedTabIds = new Set();
  const nextAutoByGid = new Map();
  for (const gid of managed.keys()) nextAutoByGid.set(gid, []);
  const createGroups = [];

  for (const bucket of buckets.values()) {
    const existingGid = existingByLookup.get(`${bucket.windowId}::${bucket.key}`);
    const fixedCount = existingGid !== undefined ? managed.get(existingGid).fixedTabIds.length : 0;
    if (bucket.tabs.length + fixedCount < minTabs) continue;

    for (const tab of bucket.tabs) assignedTabIds.add(tab.id);
    if (existingGid !== undefined) {
      nextAutoByGid.get(existingGid).push(...bucket.tabs.map((tab) => tab.id));
    } else {
      const info = bucket.info;
      createGroups.push({
        tempId: `new:${bucket.windowId}:${bucket.key}`,
        windowId: bucket.windowId,
        key: bucket.key,
        title: info.title,
        color: info.color,
        tabIds: bucket.tabs.map((tab) => tab.id),
      });
    }
  }

  // 5. Build moves, ungroups, title/color updates and the next managed state.
  const updateGroups = [];
  const ungroupTabIds = [];
  const nextManaged = {};

  for (const [gid, meta] of managed.entries()) {
    const info = activeInfoByGid.get(gid);
    const group = actualGroups.get(gid);
    const assignedAuto = nextAutoByGid.get(gid) || [];

    // Auto tabs with no destination must leave their managed group. Tabs with
    // a destination in another group are moved by the create/update operation.
    for (const tabId of meta.autoTabIds) {
      if (!assignedTabIds.has(tabId)) ungroupTabIds.push(tabId);
    }

    if (!info || !group) {
      // Disabled topic or deleted custom group. Auto tabs are moved or
      // ungrouped above; user-added fixed tabs keep the group as a manual group.
      if (group) releasedGroupIds.push(gid);
      continue;
    }

    const fixed = meta.fixedTabIds;
    if (assignedAuto.length === 0 && fixed.length === 0) {
      // The group will become empty after moves/ungroups.
      continue;
    }

    const actualTitle = typeof group.title === 'string' ? group.title : '';
    const actualColor = group.color;
    const titleNeedsUpdate = actualTitle !== info.title && !isTruncatedTitle(actualTitle, info.title);
    const colorNeedsUpdate = actualColor !== info.color;
    const currentIds = new Set(tabsByGroup.get(gid) || []);
    const addTabIds = assignedAuto.filter((tabId) => !currentIds.has(tabId));

    if (addTabIds.length > 0 || titleNeedsUpdate || colorNeedsUpdate) {
      updateGroups.push({
        groupId: gid,
        windowId: meta.windowId,
        addTabIds,
        title: titleNeedsUpdate ? info.title : null,
        color: colorNeedsUpdate ? info.color : null,
      });
    }

    nextManaged[gid] = {
      key: meta.key,
      // Keep the actual (possibly shortened) title when no title update is sent.
      title: titleNeedsUpdate ? info.title : actualTitle,
      color: colorNeedsUpdate ? info.color : actualColor,
      windowId: meta.windowId,
      autoTabIds: assignedAuto,
      fixedTabIds: fixed,
    };
    if (meta.anchor) nextManaged[gid].anchor = true;
  }

  // Store suppressions as a plain object for chrome.storage.
  const suppressedOut = Object.fromEntries(suppressed);

  return {
    nextManaged,
    createGroups,
    updateGroups,
    ungroupTabIds,
    releasedGroupIds,
    suppressed: suppressedOut,
  };
}

// Build a popup-friendly view from a dry-run plan plus the current tabs.
export function summarizePlanForWindow(plan, { windowId } = {}) {
  const newer = new Map(plan.updateGroups.map((op) => [op.groupId, op]));
  const rows = [];

  for (const [gidKey, meta] of Object.entries(plan.nextManaged)) {
    const gid = Number(gidKey);
    if (windowId !== undefined && meta.windowId !== windowId) continue;
    const op = newer.get(gid);
    const total = meta.autoTabIds.length + meta.fixedTabIds.length;
    if (total === 0) continue;
    rows.push({
      key: meta.key,
      title: meta.title,
      color: meta.color,
      count: total,
      grouped: !op || (op.addTabIds.length === 0 && !op.title),
      pending: op ? op.addTabIds.length : 0,
      existing: true,
    });
  }

  for (const op of plan.createGroups) {
    if (windowId !== undefined && op.windowId !== windowId) continue;
    rows.push({
      key: op.key,
      title: op.title,
      color: op.color,
      count: op.tabIds.length,
      grouped: false,
      pending: op.tabIds.length,
      existing: false,
    });
  }

  return rows.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
}
