const SENSITIVITY_LABELS = {
  strict: 'Strict',
  balanced: 'Balanced',
  broad: 'Broad',
};

const els = {
  hero: document.getElementById('hero'),
  heroTitle: document.getElementById('heroTitle'),
  heroSub: document.getElementById('heroSub'),
  autoToggle: document.getElementById('autoToggle'),
  rulePill: document.getElementById('rulePill'),
  windowSub: document.getElementById('windowSub'),
  countPill: document.getElementById('countPill'),
  groupList: document.getElementById('groupList'),
  emptyState: document.getElementById('emptyState'),
  emptyTitle: document.getElementById('emptyTitle'),
  emptyCopy: document.getElementById('emptyCopy'),
  groupNowBtn: document.getElementById('groupNowBtn'),
  groupNowLabel: document.getElementById('groupNowLabel'),
  ungroupBtn: document.getElementById('ungroupBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  settingsLink: document.getElementById('settingsLink'),
  feedback: document.getElementById('feedback'),
};

const UNGROUP_LABEL = 'Ungroup TabNest groups';
const GROUP_LABEL = 'Group tabs now';

let state = null;
let windowId;
let busy = false;
let refreshToken = 0;
let pendingRefreshTimer = null;
let autoRefreshAttempts = 0;

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function setFeedback(text, tone = '') {
  els.feedback.textContent = text || '';
  els.feedback.className = `feedback${tone ? ` ${tone}` : ''}`;
}

async function sendMessage(message) {
  let response;
  try {
    response = await chrome.runtime.sendMessage(message);
  } catch (error) {
    throw new Error('TabNest is not responding. Reload the extension and try again.');
  }
  if (!response) throw new Error('TabNest did not answer. Reload the extension and try again.');
  if (!response.ok) throw new Error(response.error || 'Something went wrong.');
  return response;
}

async function getWindowId() {
  try {
    const win = await chrome.windows.getCurrent();
    return win?.id;
  } catch {
    return undefined;
  }
}

function cancelPendingRefresh() {
  if (pendingRefreshTimer) {
    clearTimeout(pendingRefreshTimer);
    pendingRefreshTimer = null;
  }
}

function scheduleAutoRefresh() {
  cancelPendingRefresh();
  if (!state || busy) return;
  const autoOn = Boolean(state.settings?.autoGroup);
  const hasReady = Array.isArray(state.groups) && state.groups.some((group) => !group.grouped);
  if (!autoOn || !hasReady || autoRefreshAttempts >= 3) return;
  autoRefreshAttempts += 1;
  pendingRefreshTimer = setTimeout(() => {
    pendingRefreshTimer = null;
    if (!busy) refresh(false);
  }, 1150);
}

function applyControls() {
  if (!state) {
    els.autoToggle.disabled = true;
    els.groupNowBtn.disabled = true;
    els.ungroupBtn.disabled = true;
    return;
  }
  const autoOn = Boolean(state.settings?.autoGroup);
  els.autoToggle.disabled = busy;
  els.autoToggle.setAttribute('aria-checked', String(autoOn));
  els.groupNowBtn.disabled = busy;
  els.ungroupBtn.disabled = busy || !state.hasManagedGroups;
  els.ungroupBtn.textContent = UNGROUP_LABEL;
  if (!els.groupNowBtn.classList.contains('loading')) {
    els.groupNowLabel.textContent = GROUP_LABEL;
  }
}

function setPrimaryBusy(loading, label) {
  els.groupNowBtn.classList.toggle('loading', loading);
  els.groupNowBtn.disabled = loading || busy;
  if (label) els.groupNowLabel.textContent = label;
  if (!loading) els.groupNowLabel.textContent = GROUP_LABEL;
}

function renderHero() {
  const settings = state.settings || {};
  const autoOn = Boolean(settings.autoGroup);
  els.hero.classList.toggle('off', !autoOn);
  els.autoToggle.setAttribute('aria-checked', String(autoOn));
  els.heroTitle.textContent = autoOn ? 'Watching your tabs.' : 'Auto-grouping is off.';
  els.heroSub.textContent = autoOn
    ? settings.smartLearning !== false
      ? 'Sorted by context and the groups you make.'
      : 'New tabs are sorted by what they are about.'
    : 'Turn it on and new tabs sort themselves.';
  const styleLabel = SENSITIVITY_LABELS[settings.sensitivity] || SENSITIVITY_LABELS.balanced;
  const minTabs = Number.isFinite(settings.minTabs) ? settings.minTabs : 2;
  els.rulePill.textContent = `${styleLabel} · ${minTabs}+ tabs`;
  els.rulePill.title = `${styleLabel} grouping. A group needs at least ${minTabs} matching tabs.`;
}

function makeGroupRow(group) {
  const color = typeof group.color === 'string' && /^[a-z]+$/.test(group.color) ? group.color : 'grey';
  const row = document.createElement('div');
  row.className = 'group-row';
  row.setAttribute('role', 'listitem');
  row.title = `${group.name || group.title} · ${plural(group.count, 'tab')}`;

  const mark = document.createElement('span');
  mark.className = `group-mark tint-${color}`;
  mark.setAttribute('aria-hidden', 'true');

  const info = document.createElement('div');
  info.className = 'group-info';
  const name = document.createElement('span');
  name.className = 'group-name';
  name.textContent = group.name || group.title || 'Group';
  const meta = document.createElement('span');
  meta.className = 'group-meta';
  let metaText = plural(group.count, 'tab');
  if (group.learned) metaText += ' · Learned';
  if (group.existing && group.pending > 0) {
    metaText += ` · ${group.pending} to add`;
  }
  meta.textContent = metaText;
  info.append(name, meta);

  const status = document.createElement('span');
  status.className = `status ${group.grouped ? 'status-grouped' : 'status-ready'}`;
  status.textContent = group.grouped ? '✓ Grouped' : 'Ready';

  row.append(mark, info, status);
  return row;
}

function renderGroups() {
  const settings = state.settings || {};
  const autoOn = Boolean(settings.autoGroup);
  const minTabs = Number.isFinite(settings.minTabs) ? settings.minTabs : 2;
  const groups = Array.isArray(state.groups) ? state.groups : [];
  const readyCount = groups.filter((group) => !group.grouped).length;

  els.groupList.replaceChildren();
  els.groupList.setAttribute('aria-busy', 'false');

  if (groups.length === 0) {
    els.groupList.hidden = true;
    els.emptyState.hidden = false;
    els.countPill.hidden = true;
    els.emptyTitle.textContent = autoOn ? 'Nothing to group yet.' : 'Auto-grouping is paused.';
    els.emptyCopy.textContent = autoOn
      ? `Open ${minTabs} or more tabs about the same thing. They’ll come together here.`
      : 'Turn auto-grouping back on, or press “Group tabs now” whenever you want a tidy-up.';
    els.windowSub.textContent = autoOn ? 'No matches in this window yet.' : 'Paused. No matches waiting.';
    return;
  }

  els.groupList.hidden = false;
  els.emptyState.hidden = true;
  els.countPill.hidden = false;
  els.countPill.textContent = plural(groups.length, 'group');

  for (const group of groups) {
    els.groupList.append(makeGroupRow(group));
  }

  if (readyCount > 0) {
    els.windowSub.textContent = autoOn
      ? `${plural(readyCount, 'group')} ready to sort.`
      : 'Ready when you are.';
  } else {
    els.windowSub.textContent = 'All sorted in this window.';
  }
}

function renderState() {
  if (!state) return;
  renderHero();
  renderGroups();
  applyControls();
  scheduleAutoRefresh();
}

function renderLoading() {
  els.autoToggle.disabled = true;
  els.groupNowBtn.disabled = true;
  els.ungroupBtn.disabled = true;
  els.emptyState.hidden = true;
  els.groupList.hidden = false;
  els.groupList.setAttribute('aria-busy', 'true');
  els.countPill.hidden = true;
  els.windowSub.textContent = 'Checking your tabs…';
  const rowTemplate = document.createElement('div');
  rowTemplate.className = 'skeleton-row';
  rowTemplate.setAttribute('aria-hidden', 'true');
  const icon = document.createElement('span');
  icon.className = 'skeleton skeleton-icon';
  const lines = document.createElement('span');
  lines.className = 'skeleton-lines';
  const lineWide = document.createElement('span');
  lineWide.className = 'skeleton skeleton-line wide';
  const lineShort = document.createElement('span');
  lineShort.className = 'skeleton skeleton-line short';
  lines.append(lineWide, lineShort);
  const pill = document.createElement('span');
  pill.className = 'skeleton skeleton-pill';
  rowTemplate.append(icon, lines, pill);
  els.groupList.replaceChildren(rowTemplate.cloneNode(true), rowTemplate.cloneNode(true));
}

function renderError(error) {
  cancelPendingRefresh();
  els.groupList.replaceChildren();
  els.groupList.hidden = true;
  els.groupList.setAttribute('aria-busy', 'false');
  els.emptyState.hidden = false;
  els.countPill.hidden = true;
  els.emptyTitle.textContent = 'Couldn’t read your tabs.';
  els.emptyCopy.textContent = 'Reload TabNest from chrome://extensions, then open this popup again.';
  els.windowSub.textContent = 'Something went wrong.';
  els.autoToggle.disabled = true;
  els.groupNowBtn.disabled = true;
  els.ungroupBtn.disabled = true;
  setFeedback(error?.message || 'Could not load TabNest.', 'error');
}

async function refresh(showSkeleton = false) {
  if (showSkeleton) renderLoading();
  cancelPendingRefresh();
  const token = ++refreshToken;
  try {
    const message = { type: 'GET_STATE' };
    if (Number.isFinite(windowId)) message.windowId = windowId;
    const result = await sendMessage(message);
    if (token !== refreshToken) return;
    if (Number.isFinite(result.windowId)) windowId = result.windowId;
    state = result;
    renderState();
  } catch (error) {
    if (token !== refreshToken) return;
    renderError(error);
  }
}

async function onGroupNow() {
  if (busy) return;
  busy = true;
  cancelPendingRefresh();
  setFeedback('');
  setPrimaryBusy(true, 'Grouping…');
  applyControls();
  let feedback = '';
  let tone = '';
  try {
    const result = await sendMessage({ type: 'GROUP_NOW' });
    autoRefreshAttempts = 0;
    await refresh(false);
    const totalGroups = Number(result.totalGroups) || 0;
    const moved = Number(result.moved) || 0;
    if (totalGroups === 0) {
      feedback = 'No groups to make yet. Open a few tabs on the same topic.';
      tone = 'neutral';
    } else if (moved > 0) {
      feedback = `Grouped ${plural(moved, 'tab')} into ${plural(totalGroups, 'group')}.`;
    } else if ((Number(result.updated) || 0) > 0 || (Number(result.ungrouped) || 0) > 0) {
      feedback = `Groups updated: ${plural(totalGroups, 'group')} active.`;
    } else {
      feedback = `Already tidy: ${plural(totalGroups, 'group')} in place.`;
    }
  } catch (error) {
    feedback = error?.message || 'Could not group tabs. Try again.';
    tone = 'error';
  } finally {
    busy = false;
    setPrimaryBusy(false);
    applyControls();
    setFeedback(feedback, tone);
  }
}

async function onUngroupAll() {
  if (busy || !state?.hasManagedGroups) return;
  busy = true;
  cancelPendingRefresh();
  setFeedback('');
  els.ungroupBtn.disabled = true;
  els.ungroupBtn.textContent = 'Ungrouping…';
  els.groupNowBtn.disabled = true;
  els.autoToggle.disabled = true;
  let feedback = '';
  let tone = '';
  try {
    const result = await sendMessage({ type: 'UNGROUP_ALL' });
    autoRefreshAttempts = 0;
    await refresh(false);
    const ungrouped = Number(result.tabsUngrouped) || 0;
    if ((Number(result.groupsRemoved) || 0) > 0 || ungrouped > 0) {
      feedback = `Ungrouped ${plural(ungrouped, 'tab')}.`;
    } else {
      feedback = 'No TabNest groups to ungroup.';
      tone = 'neutral';
    }
  } catch (error) {
    feedback = error?.message || 'Could not ungroup tabs. Try again.';
    tone = 'error';
  } finally {
    busy = false;
    applyControls();
    setFeedback(feedback, tone);
  }
}

async function onToggleAuto() {
  if (busy || !state) return;
  busy = true;
  cancelPendingRefresh();
  const next = !state.settings?.autoGroup;
  setFeedback('');
  applyControls();
  let feedback = '';
  let tone = '';
  try {
    await sendMessage({ type: 'SET_AUTO', enabled: next });
    autoRefreshAttempts = 0;
    await refresh(false);
    if (next) {
      feedback = 'Auto-grouping is on. New tabs will sort themselves.';
    } else {
      feedback = 'Auto-grouping paused. Your groups stay where they are.';
      tone = 'neutral';
    }
  } catch (error) {
    feedback = error?.message || 'Could not change auto-grouping. Try again.';
    tone = 'error';
  } finally {
    busy = false;
    applyControls();
    setFeedback(feedback, tone);
  }
}

function openSettings() {
  try {
    chrome.runtime.openOptionsPage();
    window.close();
  } catch {
    window.open(chrome.runtime.getURL('options/options.html'), '_blank');
    window.close();
  }
}

els.groupNowBtn.addEventListener('click', onGroupNow);
els.ungroupBtn.addEventListener('click', onUngroupAll);
els.autoToggle.addEventListener('click', onToggleAuto);
els.settingsBtn.addEventListener('click', openSettings);
els.settingsLink.addEventListener('click', openSettings);

async function init() {
  renderLoading();
  windowId = await getWindowId();
  await refresh(false);
}

init();
