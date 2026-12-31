import {
  BUILTIN_CATEGORIES,
  COLOR_META,
  GROUP_COLORS,
  describeGroup,
  formatSubgroupTitle,
} from '../lib/categories.js';
import { LEARNING_KEY, sanitizeLearningProfile } from '../lib/learning.js';
import {
  MAX_CUSTOM_GROUPS,
  SETTINGS_KEY,
  cleanCustomLabel,
  createCustomGroupId,
  parseDomainInput,
  parseKeywordInput,
  sanitizeCustomGroup,
  sanitizeSettings,
} from '../lib/settings.js';

const byId = (id) => document.getElementById(id);

const els = {
  saveStatus: byId('saveStatus'),
  saveText: byId('saveText'),
  headerGroupNow: byId('headerGroupNow'),
  headerGroupNowLabel: byId('headerGroupNowLabel'),
  welcomeBanner: byId('welcomeBanner'),
  welcomeDismiss: byId('welcomeDismiss'),
  autoGroup: byId('autoGroup'),
  smartLearning: byId('smartLearning'),
  splitYouTube: byId('splitYouTube'),
  nestedGroups: byId('nestedGroups'),
  topicGrid: byId('topicGrid'),
  customList: byId('customList'),
  customEmpty: byId('customEmpty'),
  addCustomBtn: byId('addCustomBtn'),
  customForm: byId('customForm'),
  customFormTitle: byId('customFormTitle'),
  customName: byId('customName'),
  customParentField: byId('customParentField'),
  customParent: byId('customParent'),
  colorPicker: byId('colorPicker'),
  customDomains: byId('customDomains'),
  customKeywords: byId('customKeywords'),
  customError: byId('customError'),
  customSaveBtn: byId('customSaveBtn'),
  customCancelBtn: byId('customCancelBtn'),
  blockedDomains: byId('blockedDomains'),
  blockedCount: byId('blockedCount'),
  learnedSummary: byId('learnedSummary'),
  learnedList: byId('learnedList'),
  learnedEmpty: byId('learnedEmpty'),
  clearLearning: byId('clearLearning'),
  toast: byId('toast'),
};

const NEW_GROUP_COLORS = ['orange', 'cyan', 'pink', 'purple', 'blue', 'green', 'yellow'];
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let settings = sanitizeSettings({});
let learning = sanitizeLearningProfile({});
let lastSynced = settings;
let editingId = null;
let selectedColor = 'orange';
let saveTimer = null;
let pendingSave = false;
let saveChain = Promise.resolve();
let toastTimer = null;
let groupingNow = false;

const topicControls = new Map();

// ---------------------------------------------------------------------------
// Saving
// ---------------------------------------------------------------------------

function setSaveState(state) {
  els.saveStatus.dataset.state = state;
  els.saveText.textContent =
    state === 'saving' ? 'Saving…' : state === 'error' ? 'Couldn’t save' : 'All changes saved';
}

function persistLatest() {
  // Writes are chained so an older save can never overwrite a newer one.
  saveChain = saveChain.then(async () => {
    const toSave = sanitizeSettings(settings);
    settings = toSave;
    try {
      await chrome.storage.local.set({ [SETTINGS_KEY]: toSave });
      lastSynced = toSave;
      if (!pendingSave && !saveTimer) setSaveState('saved');
    } catch (error) {
      console.error('[TabNest] could not save settings', error);
      setSaveState('error');
    }
  });
  return saveChain;
}

function commitScheduledSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  pendingSave = false;
  persistLatest();
}

function queueSave(immediate = false) {
  pendingSave = true;
  setSaveState('saving');
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (immediate) {
    pendingSave = false;
    persistLatest();
  } else {
    saveTimer = setTimeout(() => {
      saveTimer = null;
      pendingSave = false;
      persistLatest();
    }, 360);
  }
}

async function flushSave() {
  commitScheduledSave();
  await saveChain;
}

function updateSetting(mutate, immediate = false) {
  mutate(settings);
  queueSave(immediate);
}

// ---------------------------------------------------------------------------
// General controls
// ---------------------------------------------------------------------------

function setRadioGroup(name, value) {
  for (const input of document.querySelectorAll(`input[name="${name}"]`)) {
    input.checked = String(input.value) === String(value);
  }
}

function buildTopicGrid() {
  els.topicGrid.replaceChildren();
  topicControls.clear();
  for (const category of BUILTIN_CATEGORIES) {
    const displayName = category.key === 'general' ? 'YouTube Videos' : category.label;
    const card = document.createElement('label');
    card.className = 'topic-card';
    card.title = category.example || category.description;

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.category = category.key;
    input.setAttribute('aria-label', `${displayName}: ${category.description}`);

    const mark = document.createElement('span');
    mark.className = `topic-mark tint-${category.color}`;
    mark.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'topic-text';
    const name = document.createElement('span');
    name.className = 'topic-name';
    name.textContent = displayName;
    const desc = document.createElement('span');
    desc.className = 'topic-desc';
    desc.textContent = category.description;
    text.append(name, desc);

    const check = document.createElement('span');
    check.className = 'topic-check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';

    card.append(input, mark, text, check);

    input.addEventListener('change', () => {
      card.classList.toggle('is-off', !input.checked);
      const disabled = new Set(settings.disabledCategories);
      if (input.checked) disabled.delete(category.key);
      else disabled.add(category.key);
      settings.disabledCategories = [...disabled];
      queueSave(true);
    });

    topicControls.set(category.key, { input, card });
    els.topicGrid.append(card);
  }
}

function syncTopicChecks() {
  const disabled = new Set(settings.disabledCategories);
  for (const [key, control] of topicControls.entries()) {
    const isOff = disabled.has(key);
    control.input.checked = !isOff;
    control.card.classList.toggle('is-off', isOff);
  }
}

function updateBlockedCount() {
  const count = parseDomainInput(els.blockedDomains.value).length;
  els.blockedCount.textContent =
    count === 0 ? 'No sites excluded' : `${count} site${count === 1 ? '' : 's'} excluded`;
}

// ---------------------------------------------------------------------------
// Custom groups
// ---------------------------------------------------------------------------

function defaultNewColor() {
  return NEW_GROUP_COLORS[settings.customGroups.length % NEW_GROUP_COLORS.length];
}

function buildColorPicker() {
  els.colorPicker.replaceChildren();
  for (const color of GROUP_COLORS) {
    const meta = COLOR_META[color] || { label: color, solid: '#999999' };
    const label = document.createElement('label');
    label.className = 'swatch';
    label.title = meta.label;

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'customColor';
    input.value = color;
    input.setAttribute('aria-label', meta.label);
    input.addEventListener('change', () => {
      if (input.checked) selectedColor = color;
    });

    const dot = document.createElement('span');
    dot.className = 'swatch-dot';
    dot.style.background = meta.solid;

    label.append(input, dot);
    els.colorPicker.append(label);
  }
}

function setSelectedColor(color) {
  selectedColor = GROUP_COLORS.includes(color) ? color : 'orange';
  for (const input of els.colorPicker.querySelectorAll('input')) {
    input.checked = input.value === selectedColor;
  }
}

function hideCustomError() {
  els.customError.textContent = '';
  els.customError.hidden = true;
}

function showCustomError(message) {
  els.customError.textContent = message;
  els.customError.hidden = false;
}

function syncNestedControls() {
  els.customParentField.hidden = settings.nestedGroups !== true;
}

function openCustomForm(group = null) {
  editingId = group ? group.id : null;
  els.customFormTitle.textContent = group ? 'Edit custom group' : 'New custom group';
  els.customName.value = group ? group.label : '';
  els.customParent.value = group ? group.parent || '' : '';
  els.customDomains.value = group ? group.domains.join(', ') : '';
  els.customKeywords.value = group ? group.keywords.join(', ') : '';
  setSelectedColor(group ? group.color : defaultNewColor());
  syncNestedControls();
  els.customSaveBtn.textContent = group ? 'Save changes' : 'Add group';
  hideCustomError();
  els.customForm.hidden = false;
  els.addCustomBtn.hidden = true;
  els.customForm.scrollIntoView({
    block: 'nearest',
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
  });
  els.customName.focus({ preventScroll: true });
}

function closeCustomForm() {
  editingId = null;
  els.customForm.hidden = true;
  els.addCustomBtn.hidden = false;
  hideCustomError();
  els.customForm.reset();
}

function makeChip(text, kind = '') {
  const chip = document.createElement('span');
  chip.className = `chip${kind ? ` ${kind}` : ''}`;
  chip.textContent = text;
  chip.title = text;
  return chip;
}

function customGroupTitle(group) {
  return describeGroup(`custom:${group.id}`, settings)?.name || group.label;
}

function renderCustomList() {
  els.customList.replaceChildren();
  const groups = settings.customGroups;
  els.customEmpty.hidden = groups.length > 0;

  for (const group of groups) {
    const card = document.createElement('article');
    card.className = 'custom-card';
    card.dataset.id = group.id;

    const mark = document.createElement('span');
    mark.className = `custom-mark tint-${group.color}`;
    mark.setAttribute('aria-hidden', 'true');

    const info = document.createElement('div');
    info.className = 'custom-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'custom-title-row';
    const name = document.createElement('span');
    name.className = 'custom-name';
    name.textContent = customGroupTitle(group);
    const dot = document.createElement('span');
    dot.className = 'custom-color-dot';
    const meta = COLOR_META[group.color] || { solid: '#999999', label: group.color };
    dot.style.background = meta.solid;
    dot.title = meta.label;
    titleRow.append(name, dot);

    const chips = document.createElement('div');
    chips.className = 'chips';
    const shownDomains = group.domains.slice(0, 3);
    const shownKeywords = group.keywords.slice(0, 3);
    for (const domain of shownDomains) chips.append(makeChip(domain, 'domain'));
    for (const keyword of shownKeywords) chips.append(makeChip(keyword));
    const hiddenCount =
      group.domains.length - shownDomains.length + (group.keywords.length - shownKeywords.length);
    if (hiddenCount > 0) chips.append(makeChip(`+${hiddenCount} more`, 'more'));

    info.append(titleRow, chips);

    const actions = document.createElement('div');
    actions.className = 'custom-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-text-btn';
    editBtn.dataset.action = 'edit';
    editBtn.textContent = 'Edit';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'icon-text-btn danger';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.textContent = 'Delete';
    actions.append(editBtn, deleteBtn);

    card.append(mark, info, actions);
    els.customList.append(card);
  }
}

function onCustomSubmit(event) {
  event.preventDefault();
  const label = cleanCustomLabel(els.customName.value);
  const parent = cleanCustomLabel(els.customParent.value);
  const domains = parseDomainInput(els.customDomains.value);
  const keywords = parseKeywordInput(els.customKeywords.value);

  if (!label) {
    showCustomError('Give this group a name.');
    els.customName.focus();
    return;
  }
  if (settings.nestedGroups === true && parent && parent.toLowerCase() === label.toLowerCase()) {
    showCustomError('The parent name must be different from the group name.');
    els.customParent.focus();
    return;
  }
  if (domains.length === 0 && keywords.length === 0) {
    showCustomError('Add at least one website or keyword so TabNest knows what belongs here.');
    if (els.customDomains.value.trim()) els.customKeywords.focus();
    else els.customDomains.focus();
    return;
  }
  const wantedTitle =
    settings.nestedGroups === true ? formatSubgroupTitle(parent, label) : label;
  const duplicate = settings.customGroups.some((group) => {
    if (group.id === editingId) return false;
    return customGroupTitle(group).toLowerCase() === wantedTitle.toLowerCase();
  });
  if (duplicate) {
    showCustomError('You already have a custom group with that name.');
    els.customName.focus();
    return;
  }
  if (!editingId && settings.customGroups.length >= MAX_CUSTOM_GROUPS) {
    showCustomError(`You can add up to ${MAX_CUSTOM_GROUPS} custom groups.`);
    return;
  }

  const clean = sanitizeCustomGroup({
    id: editingId || createCustomGroupId(),
    label,
    parent,
    color: selectedColor,
    domains,
    keywords,
  });
  if (!clean) {
    showCustomError('Check the name and rules, then try again.');
    return;
  }

  const wasEditing = Boolean(editingId);
  if (wasEditing) {
    settings.customGroups = settings.customGroups.map((group) => (group.id === editingId ? clean : group));
  } else {
    settings.customGroups = [...settings.customGroups, clean];
  }
  closeCustomForm();
  renderCustomList();
  queueSave(true);
  showToast(wasEditing ? 'Custom group updated.' : 'Custom group added.');
}

function deleteCustomGroup(group) {
  const title = customGroupTitle(group);
  const confirmed = window.confirm(
    `Delete “${title}”? Any tabs currently grouped by this rule will be ungrouped on the next sort.`,
  );
  if (!confirmed) return;
  settings.customGroups = settings.customGroups.filter((item) => item.id !== group.id);
  if (editingId === group.id) closeCustomForm();
  renderCustomList();
  queueSave(true);
  showToast('Custom group deleted.');
}

// ---------------------------------------------------------------------------
// Smart learning
// ---------------------------------------------------------------------------

async function persistLearning() {
  const toSave = sanitizeLearningProfile(learning);
  learning = toSave;
  try {
    await chrome.storage.local.set({ [LEARNING_KEY]: toSave });
  } catch (error) {
    console.error('[TabNest] could not save learned patterns', error);
    showToast('Could not save learned patterns.', true);
  }
}

function renderLearning() {
  const hasGroups = learning.groups.length > 0;
  els.learnedEmpty.hidden = hasGroups;
  els.clearLearning.hidden = !hasGroups;
  if (settings.smartLearning === false) {
    els.learnedSummary.textContent = hasGroups
      ? 'Learning is paused. Saved patterns stay here until you forget them.'
      : 'Learning is paused. Turn it on to study groups you make in Chrome.';
  } else if (hasGroups) {
    els.learnedSummary.textContent = `Learning is on. ${plural(learning.groups.length, 'pattern')} remembered on this device.`;
  } else {
    els.learnedSummary.textContent = 'Learning is on. Make a group in Chrome to teach TabNest.';
  }

  els.learnedList.replaceChildren();
  const groups = [...learning.groups].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  for (const rule of groups) {
    const card = document.createElement('article');
    card.className = 'custom-card';
    card.dataset.id = rule.id;

    const mark = document.createElement('span');
    mark.className = `custom-mark tint-${rule.color}`;
    mark.setAttribute('aria-hidden', 'true');

    const info = document.createElement('div');
    info.className = 'custom-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'custom-title-row';
    const name = document.createElement('span');
    name.className = 'custom-name';
    name.textContent = rule.title;
    const dot = document.createElement('span');
    dot.className = 'custom-color-dot';
    const meta = COLOR_META[rule.color] || { solid: '#999999', label: rule.color };
    dot.style.background = meta.solid;
    dot.title = meta.label;
    titleRow.append(name, dot);

    const features = [
      ...Object.entries(rule.domains).map(([value, count]) => ({ value, count, kind: 'domain' })),
      ...Object.entries(rule.keywords).map(([value, count]) => ({ value, count, kind: 'keyword' })),
    ].sort((a, b) => b.count - a.count);
    const shown = features.slice(0, 4);
    const chips = document.createElement('div');
    chips.className = 'chips';
    for (const feature of shown) {
      chips.append(makeChip(feature.value, feature.kind === 'domain' ? 'domain' : ''));
    }
    if (features.length > shown.length) {
      chips.append(makeChip(`+${features.length - shown.length} more`, 'more'));
    }

    const count = document.createElement('span');
    count.className = 'learned-meta';
    count.textContent = `Learned from ${plural(rule.sampleCount, 'tab')}`;

    info.append(titleRow, chips, count);

    const actions = document.createElement('div');
    actions.className = 'custom-actions';
    const forgetBtn = document.createElement('button');
    forgetBtn.type = 'button';
    forgetBtn.className = 'icon-text-btn danger';
    forgetBtn.dataset.action = 'forget';
    forgetBtn.textContent = 'Forget';
    actions.append(forgetBtn);

    card.append(mark, info, actions);
    els.learnedList.append(card);
  }
}

async function forgetLearnedGroup(ruleId) {
  const rule = learning.groups.find((item) => item.id === ruleId);
  if (!rule) return;
  learning = sanitizeLearningProfile({
    ...learning,
    groups: learning.groups.filter((item) => item.id !== ruleId),
  });
  renderLearning();
  await persistLearning();
  showToast('Learned group forgotten.');
}

async function clearLearnedGroups() {
  if (learning.groups.length === 0) return;
  const confirmed = window.confirm(
    'Forget all learned groups? Built-in topics and custom groups stay as they are.',
  );
  if (!confirmed) return;
  learning = sanitizeLearningProfile({ ...learning, groups: [] });
  renderLearning();
  await persistLearning();
  showToast('Learned patterns cleared.');
}

// ---------------------------------------------------------------------------
// Toasts, group now, welcome, navigation
// ---------------------------------------------------------------------------

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function showToast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.className = `toast show${isError ? ' error' : ''}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastTimer = null;
    els.toast.className = 'toast';
  }, 3600);
}

async function onGroupNow() {
  if (groupingNow) return;
  groupingNow = true;
  els.headerGroupNow.disabled = true;
  els.headerGroupNow.classList.add('loading');
  els.headerGroupNowLabel.textContent = 'Grouping…';
  try {
    if (pendingSave || saveTimer) await flushSave();
    let response;
    try {
      response = await chrome.runtime.sendMessage({ type: 'GROUP_NOW' });
    } catch {
      throw new Error('TabNest did not answer. Reload the extension and try again.');
    }
    if (!response) throw new Error('TabNest did not answer. Reload the extension and try again.');
    if (!response.ok) throw new Error(response.error || 'Could not group tabs.');
    const totalGroups = Number(response.totalGroups) || 0;
    const moved = Number(response.moved) || 0;
    if (totalGroups === 0) {
      showToast('No groups to make yet. Open a few tabs on the same topic.');
    } else if (moved > 0) {
      showToast(`Grouped ${plural(moved, 'tab')} into ${plural(totalGroups, 'group')}.`);
    } else if ((Number(response.updated) || 0) > 0 || (Number(response.ungrouped) || 0) > 0) {
      showToast(`Groups updated: ${plural(totalGroups, 'group')} active.`);
    } else {
      showToast(`Already tidy: ${plural(totalGroups, 'group')} in place.`);
    }
  } catch (error) {
    showToast(error?.message || 'Could not group tabs. Try again.', true);
  } finally {
    groupingNow = false;
    els.headerGroupNow.disabled = false;
    els.headerGroupNow.classList.remove('loading');
    els.headerGroupNowLabel.textContent = 'Group open tabs';
  }
}

function dismissWelcome() {
  els.welcomeBanner.hidden = true;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {
    // Keeping the hash is harmless.
  }
}

const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const navSections = navLinks
  .map((link) => byId(link.dataset.target))
  .filter((section) => Boolean(section));
let navTick = false;

function updateActiveNav() {
  if (navSections.length === 0) return;
  const offset = 150;
  let activeId = navSections[0].id;
  for (const section of navSections) {
    if (section.getBoundingClientRect().top <= offset) activeId = section.id;
  }
  const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
  if (nearBottom) activeId = navSections[navSections.length - 1].id;
  for (const link of navLinks) {
    const active = link.dataset.target === activeId;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

function onScroll() {
  if (navTick) return;
  navTick = true;
  requestAnimationFrame(() => {
    navTick = false;
    updateActiveNav();
  });
}

// ---------------------------------------------------------------------------
// Initial render + events
// ---------------------------------------------------------------------------

function renderAll() {
  els.autoGroup.checked = settings.autoGroup;
  els.smartLearning.checked = settings.smartLearning;
  els.splitYouTube.checked = settings.splitYouTube;
  els.nestedGroups.checked = settings.nestedGroups === true;
  setRadioGroup('sensitivity', settings.sensitivity);
  setRadioGroup('minTabs', settings.minTabs);
  syncNestedControls();
  syncTopicChecks();
  els.blockedDomains.value = settings.blockedDomains.join('\n');
  updateBlockedCount();
  renderCustomList();
  renderLearning();
}

async function loadSettings() {
  try {
    const stored = await chrome.storage.local.get([SETTINGS_KEY, LEARNING_KEY]);
    settings = sanitizeSettings(stored[SETTINGS_KEY]);
    learning = sanitizeLearningProfile(stored[LEARNING_KEY]);
  } catch (error) {
    console.warn('[TabNest] could not load settings', error);
    settings = sanitizeSettings({});
    learning = sanitizeLearningProfile({});
    setSaveState('error');
  }
  lastSynced = settings;
}

function sameValue(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Keep this page in sync when the popup or another options tab saves settings.
function applyStoredSettings(raw) {
  const incoming = sanitizeSettings(raw);
  const local = sanitizeSettings(settings);
  if (sameValue(incoming, local)) {
    lastSynced = incoming;
    return;
  }
  // Take the stored values, but keep fields that have unsaved local edits.
  const merged = { ...incoming };
  for (const key of Object.keys(merged)) {
    if (!sameValue(local[key], lastSynced[key])) merged[key] = local[key];
  }
  const next = sanitizeSettings(merged);
  lastSynced = incoming;
  if (sameValue(next, local)) return;
  settings = next;
  if (editingId && !settings.customGroups.some((group) => group.id === editingId)) {
    closeCustomForm();
  }
  renderAll();
}

function watchStoredSettings() {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes[SETTINGS_KEY]) {
      applyStoredSettings(changes[SETTINGS_KEY].newValue);
    }
    if (changes[LEARNING_KEY]) {
      const incoming = sanitizeLearningProfile(changes[LEARNING_KEY].newValue);
      if (!sameValue(incoming, learning)) {
        learning = incoming;
        renderLearning();
      }
    }
  });
}

function bindEvents() {
  els.autoGroup.addEventListener('change', () => {
    updateSetting((draft) => { draft.autoGroup = els.autoGroup.checked; }, true);
  });
  els.smartLearning.addEventListener('change', () => {
    updateSetting((draft) => { draft.smartLearning = els.smartLearning.checked; }, true);
    renderLearning();
  });
  els.splitYouTube.addEventListener('change', () => {
    updateSetting((draft) => { draft.splitYouTube = els.splitYouTube.checked; }, true);
  });
  els.nestedGroups.addEventListener('change', () => {
    updateSetting((draft) => { draft.nestedGroups = els.nestedGroups.checked; }, true);
    syncNestedControls();
    renderCustomList();
  });

  for (const input of document.querySelectorAll('input[name="sensitivity"]')) {
    input.addEventListener('change', () => {
      if (input.checked) updateSetting((draft) => { draft.sensitivity = input.value; }, true);
    });
  }
  for (const input of document.querySelectorAll('input[name="minTabs"]')) {
    input.addEventListener('change', () => {
      if (input.checked) updateSetting((draft) => { draft.minTabs = Number(input.value); }, true);
    });
  }

  els.blockedDomains.addEventListener('input', () => {
    settings.blockedDomains = parseDomainInput(els.blockedDomains.value);
    updateBlockedCount();
    queueSave(false);
  });
  els.blockedDomains.addEventListener('blur', () => {
    const normalized = parseDomainInput(els.blockedDomains.value);
    settings.blockedDomains = normalized;
    const next = normalized.join('\n');
    if (els.blockedDomains.value !== next) els.blockedDomains.value = next;
    updateBlockedCount();
    queueSave(false);
  });

  els.addCustomBtn.addEventListener('click', () => openCustomForm(null));
  els.customCancelBtn.addEventListener('click', () => closeCustomForm());
  els.customForm.addEventListener('submit', onCustomSubmit);
  els.customList.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('button[data-action]') : null;
    if (!target) return;
    const card = target.closest('.custom-card');
    if (!card) return;
    const group = settings.customGroups.find((item) => item.id === card.dataset.id);
    if (!group) return;
    if (target.dataset.action === 'edit') openCustomForm(group);
    else if (target.dataset.action === 'delete') deleteCustomGroup(group);
  });

  els.learnedList.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('button[data-action="forget"]') : null;
    if (!target) return;
    const card = target.closest('.custom-card');
    if (card) forgetLearnedGroup(card.dataset.id);
  });
  els.clearLearning.addEventListener('click', clearLearnedGroups);

  els.headerGroupNow.addEventListener('click', onGroupNow);
  els.welcomeDismiss.addEventListener('click', dismissWelcome);
  window.addEventListener('scroll', onScroll, { passive: true });

  // Do not lose a just-typed exclusion list if the tab closes quickly.
  const flushBeforeLeaving = () => {
    if (pendingSave || saveTimer) {
      pendingSave = false;
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      persistLatest();
    }
  };
  window.addEventListener('beforeunload', flushBeforeLeaving);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushBeforeLeaving();
  });
}

async function init() {
  if (location.hash === '#welcome') els.welcomeBanner.hidden = false;
  buildTopicGrid();
  buildColorPicker();
  await loadSettings();
  renderAll();
  bindEvents();
  watchStoredSettings();
  updateActiveNav();
}

init();
