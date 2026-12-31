import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyTab } from '../lib/classifier.js';
import { summarizePlanForWindow } from '../lib/planner.js';
import { planGrouping } from '../lib/planner.js';
import { sanitizeSettings } from '../lib/settings.js';
import { cls, makeGroup, makeManaged, makeTab } from './helpers.js';

const settings = (overrides = {}) => sanitizeSettings({ minTabs: 2, ...overrides });

test('creates a group when two ungrouped tabs share a topic', () => {
  const tabs = [makeTab(1, 'https://a.example/1', 'A'), makeTab(2, 'https://b.example/2', 'B')];
  const plan = planGrouping({
    tabs,
    groups: [],
    settings: settings(),
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs') },
  });
  assert.equal(plan.createGroups.length, 1);
  assert.deepEqual(plan.createGroups[0].tabIds, [1, 2]);
  assert.equal(plan.createGroups[0].key, 'builtin:jobs');
  assert.equal(plan.createGroups[0].title, 'Job Hunt');
  assert.equal(plan.createGroups[0].color, 'orange');
  assert.deepEqual(plan.nextManaged, {});
  assert.deepEqual(plan.updateGroups, []);
  assert.deepEqual(plan.ungroupTabIds, []);
  assert.deepEqual(plan.suppressed, {});
});

test('leaves a lone matching tab ungrouped', () => {
  const plan = planGrouping({
    tabs: [makeTab(1, 'https://a.example/1', 'A')],
    groups: [],
    settings: settings(),
    classifications: { 1: cls('builtin:jobs') },
  });
  assert.equal(plan.createGroups.length, 0);
  assert.deepEqual(plan.ungroupTabIds, []);
});

test('honors the minimum group size', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A'),
    makeTab(2, 'https://a.example/2', 'B'),
    makeTab(3, 'https://a.example/3', 'C'),
  ];
  const two = planGrouping({
    tabs: tabs.slice(0, 2),
    groups: [],
    settings: settings({ minTabs: 3 }),
    classifications: { 1: cls('builtin:tech'), 2: cls('builtin:tech') },
  });
  assert.equal(two.createGroups.length, 0);
  const three = planGrouping({
    tabs,
    groups: [],
    settings: settings({ minTabs: 3 }),
    classifications: { 1: cls('builtin:tech'), 2: cls('builtin:tech'), 3: cls('builtin:tech') },
  });
  assert.equal(three.createGroups.length, 1);
  assert.deepEqual(three.createGroups[0].tabIds, [1, 2, 3]);
});

test('adds a new matching tab to an existing managed group', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://a.example/2', 'B', { groupId: 10 }),
    makeTab(3, 'https://a.example/3', 'C'),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs'), 3: cls('builtin:jobs') },
  });
  assert.equal(plan.createGroups.length, 0);
  assert.equal(plan.updateGroups.length, 1);
  assert.equal(plan.updateGroups[0].groupId, 10);
  assert.deepEqual(plan.updateGroups[0].addTabIds, [3]);
  assert.equal(plan.updateGroups[0].title, null);
  assert.equal(plan.updateGroups[0].color, null);
  assert.deepEqual(plan.nextManaged[10].autoTabIds, [1, 2, 3]);
  assert.deepEqual(plan.ungroupTabIds, []);
});

test('ungroups a tab that no longer matches its group', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://a.example/2', 'B', { groupId: 10 }),
    makeTab(3, 'https://docs.example/3', 'C', { groupId: 10 }),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2, 3]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs'), 3: cls('builtin:tech') },
  });
  assert.deepEqual(plan.ungroupTabIds, [3]);
  assert.deepEqual(plan.nextManaged[10].autoTabIds, [1, 2]);
  assert.equal(plan.createGroups.length, 0);
  assert.equal(plan.updateGroups.length, 0);
});

test('removes a managed group when its bucket drops below the minimum', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://a.example/2', 'B', { groupId: 10 }),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:tech') },
  });
  assert.deepEqual(plan.nextManaged, {});
  assert.deepEqual(plan.ungroupTabIds, [1, 2]);
  assert.equal(plan.createGroups.length, 0);
});

test('creates a new topic group from tabs in an emptying managed group', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'Old', { groupId: 10 }),
    makeTab(2, 'https://b.example/2', 'New', { groupId: 10 }),
    makeTab(3, 'https://c.example/3', 'New 2'),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('youtube:learning'), 3: cls('youtube:learning') },
  });
  assert.equal(plan.createGroups.length, 1);
  assert.deepEqual(plan.createGroups[0].tabIds, [2, 3]);
  assert.equal(plan.createGroups[0].title, 'YouTube · Learning');
  assert.deepEqual(plan.ungroupTabIds, [1]);
  assert.deepEqual(plan.nextManaged, {});
});

test('moves a tab from an emptying managed group into another existing group', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'Old', { groupId: 10 }),
    makeTab(2, 'https://a.example/2', 'Mover', { groupId: 10 }),
    makeTab(3, 'https://b.example/3', 'Keep', { groupId: 11 }),
  ];
  const groups = [
    makeGroup(10, 'Job Hunt', 'orange'),
    makeGroup(11, 'IT & Dev', 'blue'),
  ];
  const managed = {
    10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2]),
    11: makeManaged('builtin:tech', 'IT & Dev', 'blue', [3]),
  };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:tech'), 3: cls('builtin:tech') },
  });
  assert.equal(plan.createGroups.length, 0);
  assert.equal(plan.updateGroups.length, 1);
  assert.equal(plan.updateGroups[0].groupId, 11);
  assert.deepEqual(plan.updateGroups[0].addTabIds, [2]);
  assert.deepEqual(plan.ungroupTabIds, [1]);
  assert.deepEqual(Object.keys(plan.nextManaged), ['11']);
  assert.deepEqual(plan.nextManaged[11].autoTabIds, [2, 3]);
});

test('releases a group the user renamed or recolored', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://b.example/2', 'B', { groupId: 10 }),
  ];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2]) };
  const renamed = planGrouping({
    tabs,
    groups: [makeGroup(10, 'My applications', 'orange')],
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs') },
  });
  assert.deepEqual(renamed.nextManaged, {});
  assert.deepEqual(renamed.releasedGroupIds, [10]);
  assert.deepEqual(renamed.updateGroups, []);
  assert.deepEqual(renamed.ungroupTabIds, []);
  assert.deepEqual(renamed.createGroups, []);
  assert.deepEqual(renamed.suppressed, {});

  const recolored = planGrouping({
    tabs,
    groups: [makeGroup(10, 'Job Hunt', 'blue')],
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs') },
  });
  assert.deepEqual(recolored.nextManaged, {});
  assert.deepEqual(recolored.releasedGroupIds, [10]);
  assert.deepEqual(recolored.createGroups, []);
});

test('remembers a tab the user pulled out of a managed group', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://a.example/2', 'B'),
    makeTab(3, 'https://a.example/3', 'C', { groupId: 10 }),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2, 3]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs'), 3: cls('builtin:jobs') },
  });
  assert.deepEqual(plan.suppressed, { 2: 'https://a.example/2' });
  assert.deepEqual(plan.nextManaged[10].autoTabIds, [1, 3]);
  assert.deepEqual(plan.updateGroups, []);
  assert.deepEqual(plan.ungroupTabIds, []);
});

test('does not recreate a group the user ungrouped', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A'),
    makeTab(2, 'https://a.example/2', 'B'),
    makeTab(3, 'https://a.example/3', 'Fixed'),
  ];
  const managed = {
    10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2], [3]),
  };
  const plan = planGrouping({
    tabs,
    groups: [],
    settings: settings(),
    managedGroups: managed,
    classifications: {
      1: cls('builtin:jobs'),
      2: cls('builtin:jobs'),
      3: cls('builtin:jobs'),
    },
  });
  assert.equal(plan.createGroups.length, 0);
  assert.deepEqual(plan.nextManaged, {});
  assert.equal(plan.suppressed[1], 'https://a.example/1');
  assert.equal(plan.suppressed[2], 'https://a.example/2');
  assert.equal(plan.suppressed[3], 'https://a.example/3');
});

test('respects suppression until the URL changes', () => {
  const tabs = [makeTab(1, 'https://a.example/1', 'A'), makeTab(2, 'https://a.example/2', 'B')];
  const suppressedTabs = { 1: 'https://old.example/1' };
  const plan = planGrouping({
    tabs,
    groups: [],
    settings: settings(),
    suppressedTabs,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs') },
  });
  assert.equal(plan.createGroups.length, 1);
  assert.deepEqual(plan.createGroups[0].tabIds, [1, 2]);
  assert.deepEqual(plan.suppressed, {});

  const blocked = planGrouping({
    tabs,
    groups: [],
    settings: settings(),
    suppressedTabs: { 1: 'https://a.example/1' },
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:jobs') },
  });
  assert.equal(blocked.createGroups.length, 0);
  assert.equal(blocked.suppressed[1], 'https://a.example/1');
});

test('keeps a user-added fixed tab and counts it toward the minimum', () => {
  const tabs = [
    makeTab(1, 'https://a.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://b.example/2', 'B', { groupId: 10 }),
    makeTab(3, 'https://c.example/3', 'Unrelated', { groupId: 10 }),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [1, 2]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings(),
    managedGroups: managed,
    classifications: { 1: cls('builtin:jobs'), 2: cls('builtin:tech'), 3: null },
  });
  // Tab 3 is now fixed. Jobs has one auto tab + one fixed tab, which meets 2.
  assert.deepEqual(plan.nextManaged[10].fixedTabIds, [3]);
  assert.deepEqual(plan.nextManaged[10].autoTabIds, [1]);
  assert.deepEqual(plan.ungroupTabIds, [2]);
  assert.equal(plan.updateGroups.length, 0);
});

test('keeps a managed group that only has fixed tabs', () => {
  const tabs = [makeTab(5, 'https://c.example/5', 'Fixed', { groupId: 10 })];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [], [5]) };
  const plan = planGrouping({ tabs, groups, settings: settings(), managedGroups: managed, classifications: {} });
  assert.deepEqual(plan.nextManaged[10].fixedTabIds, [5]);
  assert.deepEqual(plan.nextManaged[10].autoTabIds, []);
  assert.deepEqual(plan.ungroupTabIds, []);
  assert.equal(plan.updateGroups.length, 0);
});

test('skips pinned tabs, blocked sites and disabled topics', () => {
  const tabs = [
    makeTab(1, 'https://www.linkedin.com/jobs/view/1', 'Job 1', { pinned: true }),
    makeTab(2, 'https://www.linkedin.com/jobs/view/2', 'Job 2', { groupId: 10 }),
    makeTab(3, 'https://www.linkedin.com/jobs/view/3', 'Job 3', { groupId: 10 }),
    makeTab(4, 'https://example.com/docs/1', 'Doc 1'),
    makeTab(5, 'https://example.com/docs/2', 'Doc 2'),
  ];
  const groups = [makeGroup(10, 'Job Hunt', 'orange')];
  const managed = { 10: makeManaged('builtin:jobs', 'Job Hunt', 'orange', [2, 3]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings({ blockedDomains: ['linkedin.com'], disabledCategories: ['docs'] }),
    managedGroups: managed,
    classifications: {
      1: cls('builtin:jobs'),
      2: cls('builtin:jobs'),
      3: cls('builtin:jobs'),
      4: cls('builtin:docs'),
      5: cls('builtin:docs'),
    },
  });
  assert.equal(plan.createGroups.length, 0);
  assert.deepEqual(plan.nextManaged, {});
  assert.deepEqual(plan.ungroupTabIds, [2, 3]);
});

test('disabling a topic releases a group with fixed tabs but leaves those tabs grouped', () => {
  const tabs = [
    makeTab(1, 'https://example.com/docs/1', 'Doc 1', { groupId: 10 }),
    makeTab(2, 'https://example.com/docs/2', 'Doc 2', { groupId: 10 }),
    makeTab(3, 'https://example.com/other', 'Fixed', { groupId: 10 }),
  ];
  const groups = [makeGroup(10, 'Work & Docs', 'blue')];
  const managed = { 10: makeManaged('builtin:docs', 'Work & Docs', 'blue', [1, 2], [3]) };
  const plan = planGrouping({
    tabs,
    groups,
    settings: settings({ disabledCategories: ['docs'] }),
    managedGroups: managed,
    classifications: { 1: cls('builtin:docs'), 2: cls('builtin:docs'), 3: null },
  });
  assert.deepEqual(plan.ungroupTabIds, [1, 2]);
  assert.deepEqual(plan.nextManaged, {});
  assert.deepEqual(plan.releasedGroupIds, [10]);
});

test('supports custom groups with plain titles', () => {
  const customGroups = [
    { id: 'cg_design', label: 'Design', color: 'pink', domains: ['figma.com'], keywords: [] },
  ];
  const tabs = [makeTab(1, 'https://figma.com/1', 'A'), makeTab(2, 'https://figma.com/2', 'B')];
  const plan = planGrouping({
    tabs,
    groups: [],
    settings: settings({ customGroups }),
    classifications: { 1: cls('custom:cg_design'), 2: cls('custom:cg_design') },
  });
  assert.equal(plan.createGroups.length, 1);
  assert.equal(plan.createGroups[0].title, 'Design');
  assert.equal(plan.createGroups[0].color, 'pink');
});

test('supports optional sub-group titles and updates existing managed groups', () => {
  const customGroups = [
    {
      id: 'cg_research',
      label: 'Research',
      parent: 'Plans',
      color: 'cyan',
      domains: ['research.example'],
      keywords: [],
    },
  ];
  const tabs = [makeTab(1, 'https://research.example/1', 'A'), makeTab(2, 'https://research.example/2', 'B')];
  const flat = planGrouping({
    tabs,
    groups: [],
    settings: settings({ customGroups }),
    classifications: { 1: cls('custom:cg_research'), 2: cls('custom:cg_research') },
  });
  assert.equal(flat.createGroups[0].title, 'Research');
  const nested = planGrouping({
    tabs,
    groups: [],
    settings: settings({ nestedGroups: true, customGroups }),
    classifications: { 1: cls('custom:cg_research'), 2: cls('custom:cg_research') },
  });
  assert.equal(nested.createGroups[0].title, 'Plans · Research');

  const existingTabs = [
    makeTab(1, 'https://research.example/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://research.example/2', 'B', { groupId: 10 }),
  ];
  const existing = planGrouping({
    tabs: existingTabs,
    groups: [makeGroup(10, 'Research', 'cyan')],
    settings: settings({ nestedGroups: true, customGroups }),
    managedGroups: { 10: makeManaged('custom:cg_research', 'Research', 'cyan', [1, 2]) },
    classifications: { 1: cls('custom:cg_research'), 2: cls('custom:cg_research') },
  });
  assert.equal(existing.updateGroups.length, 1);
  assert.equal(existing.updateGroups[0].title, 'Plans · Research');
  assert.equal(existing.nextManaged[10].title, 'Plans · Research');
});

test('adds matching tabs to a learned anchor group without changing its title or color', () => {
  const learnedGroups = [
    {
      id: 'lg_recipes',
      title: 'Recipes',
      color: 'green',
      domains: { 'seriouseats.com': 2 },
      keywords: { recipe: 2 },
      sampleCount: 2,
    },
  ];
  const tabs = [
    makeTab(1, 'https://www.seriouseats.com/chicken', 'Chicken recipe', { groupId: 10 }),
    makeTab(2, 'https://www.seriouseats.com/soup', 'Soup recipe'),
  ];
  const plan = planGrouping({
    tabs,
    groups: [makeGroup(10, 'Recipes', 'green')],
    settings: { ...settings(), learnedGroups },
    managedGroups: { 10: makeManaged('learned:lg_recipes', 'Recipes', 'green', [], [], { anchor: true }) },
    classifications: { 2: cls('learned:lg_recipes') },
  });
  assert.equal(plan.createGroups.length, 0);
  assert.equal(plan.updateGroups.length, 1);
  assert.equal(plan.updateGroups[0].groupId, 10);
  assert.deepEqual(plan.updateGroups[0].addTabIds, [2]);
  assert.equal(plan.updateGroups[0].title, null);
  assert.equal(plan.updateGroups[0].color, null);
  assert.deepEqual(plan.nextManaged[10].autoTabIds, [2]);
  assert.deepEqual(plan.nextManaged[10].fixedTabIds, [1]);
  assert.equal(plan.nextManaged[10].title, 'Recipes');
  assert.equal(plan.nextManaged[10].color, 'green');
  assert.equal(plan.nextManaged[10].anchor, true);
});

test('does not release a group whose title Chrome shortened', () => {
  const customGroups = [
    {
      id: 'cg_long',
      label: 'Quarterly Planning',
      color: 'blue',
      domains: ['example.com'],
      keywords: [],
    },
  ];
  const wanted = 'Quarterly Planning';
  const actual = wanted.slice(0, 12);
  const tabs = [
    makeTab(1, 'https://example.com/1', 'A', { groupId: 10 }),
    makeTab(2, 'https://example.com/2', 'B', { groupId: 10 }),
    makeTab(3, 'https://example.com/3', 'C'),
  ];
  const plan = planGrouping({
    tabs,
    groups: [makeGroup(10, actual, 'blue')],
    settings: settings({ customGroups }),
    managedGroups: { 10: makeManaged('custom:cg_long', wanted, 'blue', [1, 2]) },
    classifications: {
      1: cls('custom:cg_long'),
      2: cls('custom:cg_long'),
      3: cls('custom:cg_long'),
    },
  });
  assert.deepEqual(plan.releasedGroupIds, []);
  assert.equal(plan.updateGroups.length, 1);
  assert.deepEqual(plan.updateGroups[0].addTabIds, [3]);
  assert.equal(plan.updateGroups[0].title, null);
  assert.equal(plan.nextManaged[10].title, actual);
});

test('groups job, YouTube Music and YouTube Learning tabs separately end to end', () => {
  const userSettings = settings();
  const raw = [
    [makeTab(1, 'https://www.linkedin.com/jobs/view/101', 'Product Manager | LinkedIn'), {}],
    [makeTab(2, 'https://boards.greenhouse.io/acme/jobs/202', 'Designer - Acme'), {}],
    [
      makeTab(3, 'https://www.youtube.com/watch?v=music1', 'Rick Astley - Never Gonna Give You Up (Official Video)'),
      { isYouTube: true, genre: 'Music', channel: 'Rick Astley' },
    ],
    [
      makeTab(4, 'https://www.youtube.com/watch?v=music2', 'Adele - Hello'),
      { isYouTube: true, genre: 'Music', channel: 'AdeleVEVO' },
    ],
    [
      makeTab(5, 'https://www.youtube.com/watch?v=learn1', 'Python Full Course for Beginners'),
      { isYouTube: true, genre: 'Education', channel: 'freeCodeCamp.org' },
    ],
    [
      makeTab(6, 'https://www.youtube.com/watch?v=learn2', 'React Crash Course'),
      { isYouTube: true, genre: 'Education', channel: 'Traversy Media' },
    ],
    [
      makeTab(7, 'https://www.youtube.com/watch?v=cat1', 'Funny Cat Compilation'),
      { isYouTube: true, genre: 'Comedy', channel: 'Cats' },
    ],
    [
      makeTab(8, 'https://www.youtube.com/watch?v=cat2', 'Best Fails of the Week'),
      { isYouTube: true, genre: 'Comedy', channel: 'Fails' },
    ],
  ];
  const tabs = raw.map(([tab]) => tab);
  const classifications = {};
  raw.forEach(([tab, meta], index) => {
    const result = classifyTab(tab, meta, userSettings);
    assert.ok(result, `tab ${index + 1} should be classified`);
    classifications[tab.id] = result;
  });
  const plan = planGrouping({ tabs, groups: [], settings: userSettings, classifications });
  const byKey = Object.fromEntries(plan.createGroups.map((group) => [group.key, group]));
  assert.deepEqual(Object.keys(byKey).sort(), [
    'builtin:jobs',
    'youtube:general',
    'youtube:learning',
    'youtube:music',
  ]);
  assert.equal(byKey['builtin:jobs'].title, 'Job Hunt');
  assert.equal(byKey['youtube:music'].title, 'YouTube · Music');
  assert.equal(byKey['youtube:learning'].title, 'YouTube · Learning');
  assert.equal(byKey['youtube:general'].title, 'YouTube · Videos');
  assert.deepEqual(byKey['youtube:music'].tabIds, [3, 4]);
  assert.deepEqual(byKey['youtube:learning'].tabIds, [5, 6]);
  assert.deepEqual(byKey['youtube:general'].tabIds, [7, 8]);
});

test('summarizes grouped, ready and pending rows for a window', () => {
  const plan = {
    nextManaged: {
      10: { windowId: 1, key: 'builtin:jobs', title: 'Job Hunt', color: 'orange', autoTabIds: [1, 2, 5], fixedTabIds: [] },
      11: { windowId: 1, key: 'builtin:tech', title: 'IT & Dev', color: 'blue', autoTabIds: [6, 7], fixedTabIds: [] },
      12: { windowId: 2, key: 'builtin:news', title: 'News', color: 'red', autoTabIds: [8, 9], fixedTabIds: [] },
    },
    createGroups: [
      { tempId: 'new:1:youtube:learning', windowId: 1, key: 'youtube:learning', title: 'YouTube · Learning', color: 'purple', tabIds: [3, 4] },
    ],
    updateGroups: [
      { groupId: 10, addTabIds: [5], title: null, color: null },
    ],
  };
  const rows = summarizePlanForWindow(plan, { windowId: 1 });
  assert.equal(rows.length, 3);
  const jobs = rows.find((row) => row.key === 'builtin:jobs');
  const tech = rows.find((row) => row.key === 'builtin:tech');
  const learning = rows.find((row) => row.key === 'youtube:learning');
  assert.equal(jobs.count, 3);
  assert.equal(jobs.grouped, false);
  assert.equal(jobs.pending, 1);
  assert.equal(tech.grouped, true);
  assert.equal(tech.pending, 0);
  assert.equal(learning.grouped, false);
  assert.equal(learning.count, 2);
  assert.equal(rows.some((row) => row.key === 'builtin:news'), false);
});
