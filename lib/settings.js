// Settings shape, defaults and input cleanup shared by the extension pages.

import {
  BUILTIN_BY_KEY,
  GROUP_COLORS,
  MAX_TABS_OPTIONS,
  SENSITIVITY_THRESHOLDS,
  cleanGroupTitle,
} from './categories.js';

export const SETTINGS_KEY = 'tabnest_settings_v1';
export const MANAGED_KEY = 'tabnest_managed_v1';
export const SUPPRESSED_KEY = 'tabnest_suppressed_v1';
export const MAX_CUSTOM_GROUPS = 40;
const CUSTOM_LABEL_LIMIT = 26;

export const DEFAULT_SETTINGS = Object.freeze({
  autoGroup: true,
  sensitivity: 'balanced',
  minTabs: 2,
  smartLearning: true,
  splitYouTube: true,
  nestedGroups: false,
  disabledCategories: [],
  customGroups: [],
  blockedDomains: [],
});

export function normalizeDomainRule(value) {
  let text = String(value ?? '').trim().toLowerCase();
  if (!text) return '';
  text = text.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  text = text.replace(/^www\./, '').replace(/^\*\./, '');
  text = text.replace(/[?#].*$/, '');
  text = text.replace(/\/+$/, '');
  if (!text || /\s/.test(text)) return '';
  // Keep a host plus an optional path prefix, e.g. "linkedin.com/jobs".
  return text;
}

function cleanList(items, clean, limit = Infinity) {
  const out = [];
  const seen = new Set();
  for (const item of items) {
    const normalized = clean(item);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
    if (out.length >= limit) break;
  }
  return out;
}

export function parseDomainInput(text) {
  return cleanList(String(text ?? '').split(/[\n,]+/), normalizeDomainRule);
}

export function normalizeKeyword(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export function parseKeywordInput(text) {
  return cleanList(String(text ?? '').split(/[\n,]+/), normalizeKeyword);
}

export function cleanCustomLabel(value) {
  return cleanGroupTitle(value, CUSTOM_LABEL_LIMIT);
}

export function sanitizeCustomGroup(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const label = cleanCustomLabel(raw.label);
  if (!label) return null;
  let parent = cleanCustomLabel(raw.parent);
  if (parent.toLowerCase() === label.toLowerCase()) parent = '';
  const idRaw = String(raw.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const id = idRaw || `custom_${index + 1}`;
  const domains = cleanList(Array.isArray(raw.domains) ? raw.domains : [], normalizeDomainRule, 60);
  const keywords = cleanList(Array.isArray(raw.keywords) ? raw.keywords : [], normalizeKeyword, 80);
  if (domains.length === 0 && keywords.length === 0) return null;
  const group = {
    id,
    label,
    color: GROUP_COLORS.includes(raw.color) ? raw.color : 'cyan',
    domains,
    keywords,
  };
  if (parent) group.parent = parent;
  return group;
}

export function sanitizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const validCategoryKeys = new Set(Object.keys(BUILTIN_BY_KEY));
  const disabledCategories = [];
  for (const key of Array.isArray(source.disabledCategories) ? source.disabledCategories : []) {
    if (typeof key === 'string' && validCategoryKeys.has(key) && !disabledCategories.includes(key)) {
      disabledCategories.push(key);
    }
  }

  const customGroups = [];
  const usedIds = new Set();
  const rawCustom = Array.isArray(source.customGroups) ? source.customGroups.slice(0, MAX_CUSTOM_GROUPS) : [];
  rawCustom.forEach((rawGroup, index) => {
    const group = sanitizeCustomGroup(rawGroup, index);
    if (!group || usedIds.has(group.id)) return;
    usedIds.add(group.id);
    customGroups.push(group);
  });

  const blockedDomains = cleanList(
    Array.isArray(source.blockedDomains) ? source.blockedDomains : [],
    normalizeDomainRule,
    200,
  );

  return {
    autoGroup: typeof source.autoGroup === 'boolean' ? source.autoGroup : DEFAULT_SETTINGS.autoGroup,
    sensitivity: Object.prototype.hasOwnProperty.call(SENSITIVITY_THRESHOLDS, source.sensitivity)
      ? source.sensitivity
      : DEFAULT_SETTINGS.sensitivity,
    minTabs: MAX_TABS_OPTIONS.includes(source.minTabs) ? source.minTabs : DEFAULT_SETTINGS.minTabs,
    smartLearning:
      typeof source.smartLearning === 'boolean' ? source.smartLearning : DEFAULT_SETTINGS.smartLearning,
    splitYouTube: typeof source.splitYouTube === 'boolean' ? source.splitYouTube : DEFAULT_SETTINGS.splitYouTube,
    nestedGroups:
      typeof source.nestedGroups === 'boolean' ? source.nestedGroups : DEFAULT_SETTINGS.nestedGroups,
    disabledCategories,
    customGroups,
    blockedDomains,
  };
}

export function createCustomGroupId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `cg_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `cg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
