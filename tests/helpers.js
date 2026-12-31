export function makeTab(id, url, title = '', extra = {}) {
  return {
    id,
    windowId: 1,
    url,
    title,
    pinned: false,
    groupId: -1,
    status: 'complete',
    index: id,
    ...extra,
  };
}

export function makeGroup(id, title, color, extra = {}) {
  return {
    id,
    windowId: 1,
    title,
    color,
    collapsed: false,
    ...extra,
  };
}

export function makeManaged(key, title, color, autoTabIds = [], fixedTabIds = [], extra = {}) {
  return {
    key,
    title,
    color,
    windowId: 1,
    autoTabIds,
    fixedTabIds,
    ...extra,
  };
}

export function cls(key) {
  return { key };
}
