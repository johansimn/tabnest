import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SETTINGS,
  cleanCustomLabel,
  createCustomGroupId,
  normalizeDomainRule,
  normalizeKeyword,
  parseDomainInput,
  parseKeywordInput,
  sanitizeCustomGroup,
  sanitizeSettings,
} from '../lib/settings.js';

test('defaults are sensible and safe', () => {
  const settings = sanitizeSettings(undefined);
  assert.deepEqual(settings, {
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
  assert.equal(DEFAULT_SETTINGS.minTabs, 2);
  assert.equal(DEFAULT_SETTINGS.autoGroup, true);
  assert.equal(DEFAULT_SETTINGS.smartLearning, true);
  assert.equal(Object.hasOwn(DEFAULT_SETTINGS, 'emojis'), false);
});

test('invalid settings fall back to defaults', () => {
  const settings = sanitizeSettings({
    autoGroup: 'yes',
    sensitivity: 'extreme',
    minTabs: 99,
    smartLearning: 'yes',
    emojis: true,
    splitYouTube: null,
    nestedGroups: 'yes',
    disabledCategories: ['jobs', 'jobs', 'not-a-topic', 42],
    blockedDomains: ['https://www.Example.com/path?x=1', 'example.com', '', 'not a domain'],
    customGroups: 'nope',
  });
  assert.equal(settings.autoGroup, true);
  assert.equal(settings.sensitivity, 'balanced');
  assert.equal(settings.minTabs, 2);
  assert.equal(settings.smartLearning, true);
  assert.equal(settings.splitYouTube, true);
  assert.equal(settings.nestedGroups, false);
  assert.equal(Object.hasOwn(settings, 'emojis'), false);
  assert.deepEqual(settings.disabledCategories, ['jobs']);
  assert.deepEqual(settings.blockedDomains, ['example.com/path', 'example.com']);
  assert.deepEqual(settings.customGroups, []);
});

test('domain input is normalized, deduplicated and keeps optional paths', () => {
  assert.equal(normalizeDomainRule('https://www.LinkedIn.com/jobs/?q=1#top'), 'linkedin.com/jobs');
  assert.equal(normalizeDomainRule('*.example.com'), 'example.com');
  assert.equal(normalizeDomainRule('  Example.COM  '), 'example.com');
  assert.equal(normalizeDomainRule('not a domain'), '');
  assert.equal(normalizeDomainRule(''), '');
  assert.deepEqual(parseDomainInput('figma.com, https://www.figma.com/\nDribbble.com, figma.com'), ['figma.com', 'dribbble.com']);
  assert.deepEqual(parseDomainInput(''), []);
});

test('keyword input keeps phrases and deduplicates case-insensitively', () => {
  assert.equal(normalizeKeyword('  Design   System '), 'design system');
  assert.deepEqual(parseKeywordInput('Design System, design   system\nWireframe, wireframe,'), ['design system', 'wireframe']);
  assert.deepEqual(parseKeywordInput(','), []);
});

test('custom groups are cleaned and empty groups are dropped', () => {
  const clean = sanitizeCustomGroup({
    id: 'cg_1',
    label: '  Design   projects ',
    emoji: 'ignored',
    color: 'pink',
    domains: ['https://www.figma.com/', 'figma.com', 'dribbble.com'],
    keywords: ['Design System', 'wireframe', 'design system'],
  });
  assert.deepEqual(clean, {
    id: 'cg_1',
    label: 'Design projects',
    color: 'pink',
    domains: ['figma.com', 'dribbble.com'],
    keywords: ['design system', 'wireframe'],
  });

  assert.equal(cleanCustomLabel('🎨 Design projects'), 'Design projects');
  assert.equal(cleanCustomLabel('🎨'), '');
  assert.equal(sanitizeCustomGroup({ label: 'Empty', domains: [], keywords: [] }), null);
  assert.equal(sanitizeCustomGroup({ label: '', domains: ['x.com'] }), null);
  assert.equal(sanitizeCustomGroup({ label: '🎨', domains: ['x.com'] }), null);
  assert.equal(sanitizeCustomGroup(null), null);

  const minimal = sanitizeCustomGroup({ id: 'cg 2!', label: 'Course work', domains: ['canvas.example'], keywords: [] });
  assert.equal(Object.hasOwn(minimal, 'emoji'), false);
  assert.equal(minimal.id, 'cg2');
  assert.equal(minimal.color, 'cyan');
});

test('settings sanitize custom groups, colors and duplicate ids', () => {
  const settings = sanitizeSettings({
    customGroups: [
      { id: 'same', label: 'One', color: 'orange', domains: ['one.example'], keywords: [] },
      { id: 'same', label: 'Two', color: 'not-a-color', domains: ['two.example'], keywords: [] },
      { id: 'three', label: 'Three', color: 'purple', domains: [], keywords: ['alpha', 'beta'] },
      { id: 'empty', label: 'Empty', domains: [], keywords: [] },
    ],
  });
  // The duplicate id is dropped, and the empty group never survives.
  assert.equal(settings.customGroups.length, 2);
  assert.deepEqual(settings.customGroups.map((group) => group.id), ['same', 'three']);
  assert.equal(settings.customGroups[0].color, 'orange');
  assert.equal(settings.customGroups[1].color, 'purple');
  assert.equal(Object.hasOwn(settings.customGroups[1], 'emoji'), false);
});

test('custom groups keep an optional plain parent name', () => {
  const group = sanitizeCustomGroup({
    id: 'cg_research',
    label: 'Research',
    parent: ' 🎨  Plans ',
    domains: ['research.example'],
  });
  assert.equal(group.parent, 'Plans');
  const same = sanitizeCustomGroup({
    id: 'cg_same',
    label: 'Plans',
    parent: 'plans',
    domains: ['plans.example'],
  });
  assert.equal(Object.hasOwn(same, 'parent'), false);
  const settings = sanitizeSettings({ nestedGroups: true, customGroups: [group] });
  assert.equal(settings.nestedGroups, true);
  assert.equal(settings.customGroups[0].parent, 'Plans');
});

test('custom group ids are URL-safe and unique-ish', () => {
  const first = createCustomGroupId();
  const second = createCustomGroupId();
  assert.match(first, /^cg_[a-z0-9]+$/);
  assert.notEqual(first, second);
});
