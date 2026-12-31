import test from 'node:test';
import assert from 'node:assert/strict';

import { describeGroup } from '../lib/categories.js';
import { classifyTab, containsTerm, normalizeText } from '../lib/classifier.js';
import { sanitizeSettings } from '../lib/settings.js';

const defaults = (overrides = {}) => sanitizeSettings(overrides);

function resultFor(title, url, meta = null, userSettings = defaults()) {
  return classifyTab({ title, url }, meta, userSettings);
}

function keyFor(title, url, meta = null, userSettings = defaults()) {
  return resultFor(title, url, meta, userSettings)?.key ?? null;
}

function titleFor(title, url, meta = null, userSettings = defaults()) {
  const result = resultFor(title, url, meta, userSettings);
  return describeGroup(result?.key, userSettings)?.title ?? null;
}

test('whole-word and whole-phrase matching avoids partial hits', () => {
  assert.equal(containsTerm('check your email', 'ai'), false);
  assert.equal(containsTerm('best ai tools', 'ai'), true);
  assert.equal(containsTerm('next.jsx project', 'next.js'), false);
  assert.equal(containsTerm('next.js app', 'next.js'), true);
  assert.equal(containsTerm('job', 'jobs'), false);
  assert.equal(containsTerm(normalizeText('We’re Hiring!'), normalizeText("we're hiring")), true);
  assert.equal(containsTerm('', 'job'), false);
});

test('groups job tabs across boards, ATS sites and company career pages', () => {
  const jobTabs = [
    ['Senior Product Manager at Acme - Careers at Acme', 'https://www.acme.com/careers/123'],
    ['Jobs at Stripe | Stripe', 'https://stripe.com/jobs'],
    ['Careers at Chase | Chase', 'https://www.chase.com/careers'],
    ['Software Engineer | LinkedIn', 'https://www.linkedin.com/jobs/view/12345/'],
    ['Software Engineer job in Austin | Indeed.com', 'https://www.indeed.com/viewjob?jk=abc'],
    ['Customer Success Manager - Greenhouse', 'https://boards.greenhouse.io/acme/jobs/123'],
    ['Open roles at Figma', 'https://www.figma.com/careers/'],
    ['Senior Python Developer', 'https://jobs.acme.com/apply/123'],
  ];
  for (const [title, url] of jobTabs) {
    assert.equal(keyFor(title, url), 'builtin:jobs', title);
    assert.equal(titleFor(title, url), 'Job Hunt', title);
  }
});

test('keeps finance and social pages out of Job Hunt on shared domains', () => {
  assert.equal(keyFor('Stripe Dashboard', 'https://dashboard.stripe.com/payments'), 'builtin:finance');
  assert.equal(keyFor('My Bank Account | Chase', 'https://www.chase.com/personal/checking'), 'builtin:finance');
  assert.equal(keyFor('Sign in | LinkedIn', 'https://www.linkedin.com/login'), 'builtin:social');
  assert.equal(keyFor('LinkedIn', 'https://www.linkedin.com/feed/'), 'builtin:social');
  assert.equal(keyFor('NVIDIA stock price today', 'https://www.marketwatch.com/investing/stock/nvda'), 'builtin:finance');
});

test('groups IT, developer and troubleshooting tabs together', () => {
  const techTabs = [
    ['GitHub - vercel/next.js: The React Framework', 'https://github.com/vercel/next.js'],
    ['python - How to reverse a list? - Stack Overflow', 'https://stackoverflow.com/questions/3940128'],
    ['Python 3.14 documentation', 'https://docs.python.org/3/'],
    ['React - The library for web and native user interfaces', 'https://react.dev/'],
    ['Python 3.14 release notes', 'https://docs.python.org/3/whatsnew/3.14.html'],
    ['How to reset your router and change WiFi password', 'https://example.com/guide'],
    ['Fix Windows 11 Blue Screen error', 'https://example.com/bsod'],
    ['Best wireless headphones 2026 - The Verge', 'https://www.theverge.com/tech/headphones'],
    ['Hacker News', 'https://news.ycombinator.com/'],
    ['Best Budget Laptop Under 500', 'https://example.com/best-budget-laptop'],
  ];
  for (const [title, url] of techTabs) {
    assert.equal(keyFor(title, url), 'builtin:tech', title);
    assert.equal(titleFor(title, url), 'IT & Dev', title);
  }
});

test('separates learning from tech and keeps hobby topics out of Learning', () => {
  assert.equal(keyFor('Python Tutorial - W3Schools', 'https://www.w3schools.com/python/'), 'builtin:tech');
  assert.equal(keyFor('Spanish for Beginners', 'https://example.com/spanish'), 'builtin:learning');
  assert.equal(keyFor('How to Draw for Beginners', 'https://example.com/drawing'), 'builtin:learning');
  assert.equal(
    keyFor('Yoga for Beginners', 'https://www.youtube.com/watch?v=abc', { isYouTube: true, genre: 'Howto & Style', channel: 'Someone' }),
    'youtube:health',
  );
  assert.equal(
    keyFor('Cooking for Beginners', 'https://www.youtube.com/watch?v=abc', { isYouTube: true, genre: 'Howto & Style', channel: 'Someone' }),
    'youtube:food',
  );
  assert.equal(
    keyFor('Guitar for Beginners', 'https://www.youtube.com/watch?v=abc', { isYouTube: true, genre: 'Howto & Style', channel: 'Someone' }),
    'youtube:music',
  );
  assert.equal(
    keyFor('Piano Tutorial for Beginners', 'https://www.youtube.com/watch?v=abc', { isYouTube: true, genre: 'Education', channel: 'Someone' }),
    'youtube:learning',
  );
});

test('uses schema and metadata signals on generic pages', () => {
  assert.equal(keyFor('Aloo Gobi', 'https://example.com/aloo-gobi', { schemaTypes: ['Recipe'] }), 'builtin:food');
  assert.equal(
    keyFor('Senior Product Manager', 'https://example.com/roles/42', { schemaTypes: ['JobPosting'] }),
    'builtin:jobs',
  );
  assert.equal(
    keyFor('Intro to Astronomy', 'https://example.com/astronomy', { schemaTypes: ['Course'] }),
    'builtin:learning',
  );
  assert.equal(
    keyFor('Wireless Headphones', 'https://example.com/p/42', { ogType: 'product', schemaTypes: ['Product'] }),
    'builtin:shopping',
  );
  assert.equal(keyFor('Great playlist', 'https://example.com/mix/42', { schemaTypes: ['MusicPlaylist'] }), 'builtin:music');
  assert.equal(
    keyFor('python tutorial for beginners - Google Search', 'https://www.google.com/search?q=python+tutorial+for+beginners'),
    'builtin:learning',
  );
});

test('classifies YouTube Music, YouTube Learning and general YouTube separately', () => {
  const musicTabs = [
    ['Adele - Hello', 'https://www.youtube.com/watch?v=a', { isYouTube: true, genre: 'Music', channel: 'AdeleVEVO' }],
    ['Shape of You (Official Video)', 'https://www.youtube.com/watch?v=b', { isYouTube: true, genre: 'Music', channel: 'Ed Sheeran' }],
    ['Chill Lofi Beats to Study To', 'https://www.youtube.com/watch?v=c', { isYouTube: true, genre: 'Music', channel: 'Lofi Girl' }],
    ['Best Piano Covers 2026', 'https://www.youtube.com/watch?v=d', { isYouTube: true, genre: 'Music', channel: 'Piano Guy' }],
    ['Some song', 'https://www.youtube.com/watch?v=e', { isYouTube: true, genre: 'Music', channel: 'Artist - Topic' }],
    ['Home - YouTube Music', 'https://music.youtube.com/', { isYouTube: true }],
  ];
  for (const [title, url, meta] of musicTabs) {
    assert.equal(keyFor(title, url, meta), 'youtube:music', title);
    assert.equal(titleFor(title, url, meta), 'YouTube · Music', title);
  }

  const learningTabs = [
    [
      'Python Full Course for Beginners',
      'https://www.youtube.com/watch?v=l1',
      { isYouTube: true, genre: 'Education', channel: 'freeCodeCamp.org' },
    ],
    ['React Crash Course', 'https://www.youtube.com/watch?v=l2', { isYouTube: true, genre: 'Education', channel: 'Traversy Media' }],
    [
      'The power of vulnerability | Brené Brown | TED',
      'https://www.youtube.com/watch?v=l3',
      { isYouTube: true, genre: 'Education', channel: 'TED' },
    ],
    [
      '3Blue1Brown - The essence of calculus',
      'https://www.youtube.com/watch?v=l4',
      { isYouTube: true, genre: 'Education', channel: '3Blue1Brown' },
    ],
    [
      'Machine Learning Full Course',
      'https://www.youtube.com/watch?v=l5',
      { isYouTube: true, genre: 'Education', channel: 'freeCodeCamp.org' },
    ],
  ];
  for (const [title, url, meta] of learningTabs) {
    assert.equal(keyFor(title, url, meta), 'youtube:learning', title);
    assert.equal(titleFor(title, url, meta), 'YouTube · Learning', title);
  }

  const generalTabs = [
    ['Funny Cat Compilation', 'https://www.youtube.com/watch?v=g1', { isYouTube: true, genre: 'Comedy', channel: 'Cats' }],
    ['Home - YouTube', 'https://www.youtube.com/', { isYouTube: true }],
    ['A day in my life', 'https://www.youtube.com/watch?v=g2', { isYouTube: true, genre: 'People & Blogs', channel: 'Vlogger' }],
  ];
  for (const [title, url, meta] of generalTabs) {
    assert.equal(keyFor(title, url, meta), 'youtube:general', title);
    assert.equal(titleFor(title, url, meta), 'YouTube · Videos', title);
  }
});

test('can merge YouTube topics with regular topic groups', () => {
  const userSettings = defaults({ splitYouTube: false });
  const music = ['Adele - Hello', 'https://www.youtube.com/watch?v=a', { isYouTube: true, genre: 'Music' }];
  const learning = [
    'Python Full Course for Beginners',
    'https://www.youtube.com/watch?v=l1',
    { isYouTube: true, genre: 'Education', channel: 'freeCodeCamp.org' },
  ];
  const general = ['Funny Cat Compilation', 'https://www.youtube.com/watch?v=g1', { isYouTube: true, genre: 'Comedy' }];
  assert.equal(keyFor(...music, userSettings), 'builtin:music');
  assert.equal(titleFor(...music, userSettings), 'Music');
  assert.equal(keyFor(...learning, userSettings), 'builtin:learning');
  assert.equal(titleFor(...learning, userSettings), 'Learning');
  assert.equal(keyFor(...general, userSettings), 'builtin:general');
  assert.equal(titleFor(...general, userSettings), 'Videos');
});

test('falls back safely for non-YouTube pages without enough context', () => {
  assert.equal(keyFor('Medium', 'https://medium.com/'), null);
  assert.equal(keyFor('Growing tomatoes in containers', 'https://example.com/garden/tomatoes'), null);
  assert.equal(keyFor('chrome://extensions', 'chrome://extensions'), null);
  assert.equal(keyFor('Test', 'not a url'), null);
});

test('custom groups take priority over built-in topics', () => {
  const userSettings = defaults({
    customGroups: [
      {
        id: 'cg_design',
        label: 'Design',
        color: 'pink',
        domains: ['figma.com'],
        keywords: ['design', 'wireframe'],
      },
    ],
  });
  assert.equal(keyFor('Design file - Figma', 'https://www.figma.com/file/abc', null, userSettings), 'custom:cg_design');
  assert.equal(titleFor('Design file - Figma', 'https://www.figma.com/file/abc', null, userSettings), 'Design');
  assert.equal(
    keyFor(
      'UI Design Tutorial',
      'https://www.youtube.com/watch?v=x',
      { isYouTube: true, genre: 'Education', channel: 'Design Channel' },
      userSettings,
    ),
    'custom:cg_design',
  );
  assert.equal(keyFor('Wireframe basics for apps', 'https://example.com/wireframes', null, userSettings), 'custom:cg_design');
  assert.equal(keyFor('Aloo Gobi Recipe', 'https://example.com/aloo-gobi', null, userSettings), 'builtin:food');
  // A custom group that is missing or has no rules never matches.
  assert.equal(keyFor('Design file - Figma', 'https://www.figma.com/file/abc', null, defaults()), 'builtin:docs');
});

test('disabled topics are not used, and disabled YouTube Videos falls back to nothing', () => {
  const userSettings = defaults({ disabledCategories: ['docs', 'general'] });
  assert.equal(keyFor('Design file - Figma', 'https://www.figma.com/file/abc', null, userSettings), null);
  assert.equal(
    keyFor('Funny Cat Compilation', 'https://www.youtube.com/watch?v=g1', { isYouTube: true, genre: 'Comedy' }, userSettings),
    null,
  );
  assert.equal(
    keyFor('Adele - Hello', 'https://www.youtube.com/watch?v=a', { isYouTube: true, genre: 'Music' }, userSettings),
    'youtube:music',
  );
});

test('sensitivity changes how easily a topic is picked', () => {
  const strict = defaults({ sensitivity: 'strict' });
  const balanced = defaults({ sensitivity: 'balanced' });
  const broad = defaults({ sensitivity: 'broad' });
  assert.equal(keyFor('Python', 'https://example.com/python', null, strict), null);
  assert.equal(keyFor('Python', 'https://example.com/python', null, balanced), null);
  assert.equal(keyFor('Python', 'https://example.com/python', null, broad), 'builtin:tech');
  assert.equal(keyFor('Tutorial', 'https://example.com/guide', null, strict), null);
  assert.equal(keyFor('Tutorial', 'https://example.com/guide', null, balanced), 'builtin:learning');
  assert.equal(keyFor('Senior Product Manager', 'https://example.com/roles/42', null, strict), null);
  assert.equal(
    keyFor('Senior Product Manager', 'https://example.com/roles/42', { schemaTypes: ['JobPosting'] }, strict),
    'builtin:jobs',
  );
});

test('describeGroup returns plain titles and supports learned groups', () => {
  assert.equal(describeGroup('builtin:jobs', defaults()).title, 'Job Hunt');
  assert.equal(describeGroup('youtube:learning', defaults()).title, 'YouTube · Learning');
  assert.equal(describeGroup('youtube:general', defaults()).title, 'YouTube · Videos');
  assert.equal(describeGroup('builtin:general', defaults()).title, 'Videos');
  assert.equal(describeGroup('builtin:jobs', defaults({ disabledCategories: ['jobs'] })), null);
  assert.equal(describeGroup('custom:missing', defaults()), null);
  assert.equal(describeGroup('nonsense', defaults()), null);

  const learned = {
    ...defaults(),
    learnedGroups: [
      {
        id: 'lg_recipes',
        title: 'Recipes',
        color: 'green',
        domains: { 'seriouseats.com': 2 },
        keywords: { recipe: 2 },
        sampleCount: 2,
      },
    ],
  };
  const info = describeGroup('learned:lg_recipes', learned);
  assert.equal(info.title, 'Recipes');
  assert.equal(info.color, 'green');
  assert.equal(info.learned, true);
  assert.equal(describeGroup('learned:lg_recipes', defaults()), null);
  assert.equal(describeGroup('learned:lg_recipes', { ...learned, smartLearning: false }), null);
});

test('optional sub-groups add a parent prefix to custom group titles', () => {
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
  assert.equal(describeGroup('custom:cg_research', defaults({ customGroups })).title, 'Research');
  const nested = defaults({ customGroups, nestedGroups: true });
  assert.equal(describeGroup('custom:cg_research', nested).title, 'Plans · Research');
  assert.equal(describeGroup('custom:cg_research', nested).name, 'Plans · Research');
  const longGroups = [
    {
      id: 'cg_long',
      label: 'A very long child group name too',
      parent: 'A very long parent group name indeed',
      color: 'cyan',
      domains: ['long.example'],
      keywords: [],
    },
  ];
  const longTitle = describeGroup('custom:cg_long', defaults({ customGroups: longGroups, nestedGroups: true })).title;
  assert.ok(longTitle.length <= 32);
});

test('learned groups use sites, title words and the sensitivity threshold', () => {
  const learnedGroups = [
    {
      id: 'lg_recipes',
      title: 'Recipes',
      color: 'green',
      domains: { 'seriouseats.com': 2 },
      keywords: { recipe: 3, chicken: 1 },
      sampleCount: 3,
    },
  ];
  const userSettings = { ...defaults(), learnedGroups };
  assert.equal(
    keyFor('Oven Baked Chicken Recipe', 'https://www.seriouseats.com/chicken', null, userSettings),
    'learned:lg_recipes',
  );
  assert.equal(titleFor('Oven Baked Chicken Recipe', 'https://www.seriouseats.com/chicken', null, userSettings), 'Recipes');
  assert.equal(
    keyFor('Quick Chicken Recipe', 'https://example.com/chicken', null, userSettings),
    'learned:lg_recipes',
  );
  assert.equal(keyFor('Growing tomatoes in containers', 'https://example.com/garden', null, userSettings), null);
  assert.notEqual(
    keyFor('Quick Chicken Recipe', 'https://example.com/chicken', null, { ...userSettings, smartLearning: false }),
    'learned:lg_recipes',
  );
  assert.equal(
    keyFor('Oven Baked Chicken Recipe', 'https://www.seriouseats.com/chicken', null, { ...userSettings, sensitivity: 'strict' }),
    'learned:lg_recipes',
  );
});
