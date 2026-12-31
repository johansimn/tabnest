import test from 'node:test';
import assert from 'node:assert/strict';

import { cleanGroupTitle, isCleanGroupTitle } from '../lib/categories.js';
import {
  dismissLearnedAnchor,
  learnFromGroups,
  sanitizeLearningProfile,
  updateLearnedRuleForGroup,
} from '../lib/learning.js';
import { sanitizeSettings } from '../lib/settings.js';
import { makeGroup, makeManaged, makeTab } from './helpers.js';

const settings = (overrides = {}) => sanitizeSettings(overrides);

test('learns clean patterns from a group the user made and reuses them', () => {
  const tabs = [
    makeTab(1, 'https://www.seriouseats.com/chicken-recipe', 'Oven Baked Chicken Recipe', { groupId: 10 }),
    makeTab(2, 'https://www.seriouseats.com/pasta-recipe', 'Easy Pasta Recipe', { groupId: 10 }),
    makeTab(3, 'https://www.youtube.com/watch?v=abc', 'Chicken Recipe Video', { groupId: 10 }),
  ];
  const groups = [makeGroup(10, 'Recipes', 'green')];
  const first = learnFromGroups({
    profile: null,
    tabs,
    groups,
    managedGroups: {},
    settings: settings(),
    now: 1000,
  });
  assert.equal(first.changed, true);
  assert.equal(first.profile.groups.length, 1);
  const rule = first.profile.groups[0];
  assert.equal(rule.title, 'Recipes');
  assert.equal(rule.color, 'green');
  assert.equal(rule.sampleCount, 3);
  assert.equal(rule.domains['seriouseats.com'], 2);
  assert.equal(rule.domains['youtube.com'], undefined);
  assert.equal(rule.keywords.recipe, 3);
  assert.equal(rule.keywords.chicken, 2);
  assert.equal(rule.keywords.pasta, 1);
  assert.equal(rule.keywords.video, undefined);
  assert.equal(rule.updatedAt, 1000);
  assert.equal(first.anchors[10].key, `learned:${rule.id}`);
  assert.equal(first.anchors[10].title, 'Recipes');
  assert.equal(first.anchors[10].color, 'green');
  assert.equal(first.anchors[10].anchor, true);

  const second = learnFromGroups({
    profile: first.profile,
    tabs,
    groups,
    managedGroups: {},
    settings: settings(),
    now: 2000,
  });
  assert.equal(second.changed, false);
  assert.equal(second.profile.groups[0].sampleCount, 3);
  assert.equal(second.profile.groups[0].updatedAt, 1000);
  assert.equal(second.anchors[10].key, `learned:${rule.id}`);

  const withNewTab = [...tabs, makeTab(4, 'https://www.seriouseats.com/soup-recipe', 'Soup Recipe', { groupId: 10 })];
  const third = learnFromGroups({
    profile: second.profile,
    tabs: withNewTab,
    groups,
    managedGroups: {},
    settings: settings(),
    now: 2500,
  });
  assert.equal(third.changed, true);
  assert.equal(third.profile.groups[0].sampleCount, 4);
  assert.equal(third.profile.groups[0].keywords.recipe, 4);
  assert.equal(third.profile.groups[0].updatedAt, 2500);
});

test('skips managed groups, pinned tabs, excluded sites and titles with emoji', () => {
  const tabs = [
    makeTab(1, 'https://jobs.example/role', 'Open Role', { groupId: 20 }),
    makeTab(2, 'https://pinned.example/page', 'Pinned Page', { groupId: 10, pinned: true }),
    makeTab(3, 'https://blocked.example/secret', 'Secret Recipe', { groupId: 30 }),
    makeTab(4, 'https://allowed.example/soup', 'Cooking Soup', { groupId: 30 }),
    makeTab(5, 'https://emoji.example/one', 'Food One', { groupId: 40 }),
    makeTab(6, 'https://emoji.example/two', 'Food Two', { groupId: 40 }),
  ];
  const groups = [
    makeGroup(20, 'Job Hunt', 'orange'),
    makeGroup(10, 'Pinned only', 'blue'),
    makeGroup(30, 'Cooking', 'orange'),
    makeGroup(40, '🍲 Food', 'red'),
  ];
  const result = learnFromGroups({
    profile: null,
    tabs,
    groups,
    managedGroups: { 20: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1]) },
    settings: settings({ blockedDomains: ['blocked.example'] }),
  });
  assert.equal(result.profile.groups.length, 1);
  const rule = result.profile.groups[0];
  assert.equal(rule.title, 'Cooking');
  assert.equal(rule.sampleCount, 1);
  assert.equal(rule.domains['allowed.example'], 1);
  assert.equal(rule.domains['blocked.example'], undefined);
  assert.equal(Object.keys(result.anchors).length, 1);
  assert.equal(result.anchors[30].key, `learned:${rule.id}`);
  assert.equal(result.anchors[10], undefined);
  assert.equal(result.anchors[20], undefined);
  assert.equal(result.anchors[40], undefined);
});

test('tabs added by hand to a learned group teach the rule, auto tabs do not', () => {
  const profile = sanitizeLearningProfile({
    groups: [
      {
        id: 'lg_food',
        title: 'Recipes',
        color: 'green',
        domains: { 'base.example': 1 },
        keywords: { base: 1 },
        sampleCount: 1,
      },
    ],
  });
  const tabs = [
    makeTab(1, 'https://auto.example/one', 'Auto Tab Alpha', { groupId: 10 }),
    makeTab(2, 'https://hand.example/soup', 'Hand Added Soup', { groupId: 10 }),
  ];
  const result = learnFromGroups({
    profile,
    tabs,
    groups: [makeGroup(10, 'Recipes', 'green')],
    managedGroups: { 10: makeManaged('learned:lg_food', 'Recipes', 'green', [1]) },
    settings: settings(),
    now: 3000,
  });
  assert.equal(result.changed, true);
  const rule = result.profile.groups[0];
  assert.equal(rule.sampleCount, 2);
  assert.equal(rule.domains['hand.example'], 1);
  assert.equal(rule.domains['auto.example'], undefined);
  assert.equal(rule.keywords.soup, 1);
  assert.equal(rule.keywords.alpha, undefined);
  assert.equal(rule.updatedAt, 3000);
  assert.deepEqual(result.anchors, {});
});

test('a forgotten pattern stays dismissed until the group changes', () => {
  const tabs = [
    makeTab(1, 'https://recipes.example/one', 'Soup Recipe', { groupId: 10 }),
    makeTab(2, 'https://recipes.example/two', 'Pasta Recipe', { groupId: 10 }),
  ];
  const group = makeGroup(10, 'Recipes', 'green');
  const dismissed = sanitizeLearningProfile({
    groups: [],
    dismissed: { 10: { title: 'Recipes', color: 'green' } },
  });
  const locked = learnFromGroups({
    profile: dismissed,
    tabs,
    groups: [group],
    managedGroups: {},
    settings: settings(),
  });
  assert.equal(locked.profile.groups.length, 0);
  assert.deepEqual(locked.anchors, {});
  assert.ok(locked.profile.dismissed['10']);

  const changed = learnFromGroups({
    profile: locked.profile,
    tabs,
    groups: [makeGroup(10, 'Baking', 'green')],
    managedGroups: {},
    settings: settings(),
  });
  assert.equal(changed.profile.groups.length, 1);
  assert.equal(changed.profile.groups[0].title, 'Baking');
  assert.equal(changed.anchors[10].key, `learned:${changed.profile.groups[0].id}`);
  assert.equal(changed.profile.dismissed['10'], undefined);

  const profile = sanitizeLearningProfile({ groups: changed.profile.groups, dismissed: {} });
  assert.equal(dismissLearnedAnchor(profile, 10, makeGroup(10, 'Baking', 'pink')), true);
  assert.deepEqual(profile.dismissed['10'], { title: 'Baking', color: 'pink' });
});

test('renaming or recoloring a learned group updates its rule', () => {
  const profile = sanitizeLearningProfile({
    groups: [
      {
        id: 'lg_food',
        title: 'Recipes',
        color: 'green',
        domains: { 'seriouseats.com': 2 },
        keywords: { recipe: 2 },
        sampleCount: 2,
      },
    ],
  });
  assert.equal(updateLearnedRuleForGroup(profile, 'lg_food', makeGroup(10, 'Weeknight Cooking', 'pink')), true);
  assert.equal(profile.groups[0].title, 'Weeknight Cooking');
  assert.equal(profile.groups[0].color, 'pink');
  assert.equal(updateLearnedRuleForGroup(profile, 'missing', makeGroup(10, 'Other', 'blue')), false);
});

test('sanitizeLearningProfile cleans rules, merges bad data and filters dismissals', () => {
  const clean = sanitizeLearningProfile({
    groups: [
      {
        id: 'lg_1',
        title: '📚 Study',
        color: 'not-a-color',
        domains: { 'www.Example.com': 99, 'not a domain': 3, '__proto__': 2 },
        keywords: { Focus: 3, the: 5, 'bad key': 2, '!!!': 2 },
        sampleCount: 1,
        examples: ['ABCDEF12', 'bad', 'abcdef12'],
      },
      { id: 'lg_1', title: 'Duplicate', domains: { 'dup.example': 1 } },
      { id: 'lg_study_dup', title: 'Study', domains: { 'study.example': 1 } },
      { id: 'lg_empty', title: 'No features' },
      { id: 'lg_emoji', title: '🎨', domains: { 'art.example': 1 } },
    ],
    dismissed: {
      10: { title: 'My Group', color: 'green' },
      x: { title: 'Bad key' },
      11: { title: '', color: 'blue' },
      12: { title: 'Bad color', color: 'nope' },
    },
  });
  assert.equal(clean.groups.length, 1);
  const rule = clean.groups[0];
  assert.equal(rule.id, 'lg_1');
  assert.equal(rule.title, 'Study');
  assert.equal(rule.color, 'cyan');
  assert.deepEqual(rule.domains, { 'example.com': 40 });
  assert.deepEqual(rule.keywords, { focus: 3 });
  assert.deepEqual(rule.examples, ['abcdef12']);
  assert.equal(rule.sampleCount, 1);
  assert.deepEqual(clean.dismissed, {
    10: { title: 'My Group', color: 'green' },
    12: { title: 'Bad color', color: 'grey' },
  });

  assert.equal(cleanGroupTitle('🎨 Design'), 'Design');
  assert.equal(cleanGroupTitle('  🍲  Soup   Night '), 'Soup Night');
  assert.equal(isCleanGroupTitle('Design'), true);
  assert.equal(isCleanGroupTitle('🎨 Design'), false);
  assert.equal(isCleanGroupTitle('  Recipes  '), false);
  assert.equal(isCleanGroupTitle('A title that is far too long for a Chrome tab group'), false);

  const manyDismissed = {};
  for (let index = 1; index <= 120; index += 1) {
    manyDismissed[index] = { title: `Group ${index}`, color: 'blue' };
  }
  const many = sanitizeLearningProfile({ dismissed: manyDismissed });
  assert.equal(Object.keys(many.dismissed).length, 120);
  assert.ok(many.dismissed['1']);
});
