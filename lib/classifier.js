// Context classifier. It scores every topic from independent signals and picks
// the strongest match. Custom rules win when they match. No network is needed.

import {
  BUILTIN_CATEGORIES,
  SENSITIVITY_THRESHOLDS,
} from './categories.js';
import { isYouTubeHost, matchesDomainRule, parseUrlInfo } from './url.js';

const DOMAIN_WEIGHT = 12;
const URL_PATTERN_WEIGHT = 9;

const STRONG_WEIGHTS = { title: 5, url: 2.5, desc: 2, h1: 2, channel: 0 };
const TERM_WEIGHTS = { title: 3, url: 1.5, desc: 1, h1: 1, channel: 0 };
const CUSTOM_WEIGHTS = { title: 5, url: 2.5, desc: 2, h1: 2, channel: 2 };
const LEARNED_DOMAIN_WEIGHT = 9;
const LEARNED_DOMAIN_WEAK = 4;
const LEARNED_TITLE_CAP = 12;
const LEARNED_OTHER_CAP = 8;

const normalizedTermsCache = new WeakMap();

export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/[\u2013\u2014]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isWordChar(char) {
  return !!char && /[a-z0-9]/.test(char);
}

// Whole-word / whole-phrase match. Multi-word terms are allowed to contain
// punctuation (for example "ci/cd" or "next.js").
export function containsTerm(normalizedText, term) {
  if (!normalizedText || !term) return false;
  let from = 0;
  while (from <= normalizedText.length) {
    const index = normalizedText.indexOf(term, from);
    if (index === -1) return false;
    const before = index > 0 ? normalizedText[index - 1] : '';
    const after = normalizedText[index + term.length] || '';
    const beforeOk = !isWordChar(term[0]) || !isWordChar(before);
    const afterOk = !isWordChar(term[term.length - 1]) || !isWordChar(after);
    if (beforeOk && afterOk) return true;
    from = index + 1;
  }
  return false;
}

function getNormalizedTerms(terms) {
  if (!Array.isArray(terms) || terms.length === 0) return [];
  let cached = normalizedTermsCache.get(terms);
  if (!cached) {
    cached = terms.map(normalizeText).filter(Boolean);
    normalizedTermsCache.set(terms, cached);
  }
  return cached;
}

function addTermScores(baseScore, terms, weights, ctx) {
  let score = baseScore;
  for (const term of getNormalizedTerms(terms)) {
    if (weights.title && containsTerm(ctx.title, term)) score += weights.title;
    if (weights.url && containsTerm(ctx.urlWords, term)) score += weights.url;
    if (weights.desc && containsTerm(ctx.desc, term)) score += weights.desc;
    if (weights.h1 && containsTerm(ctx.h1, term)) score += weights.h1;
    if (weights.channel && containsTerm(ctx.channel, term)) score += weights.channel;
  }
  return score;
}

function buildContext(tab, meta) {
  const info = parseUrlInfo(tab?.url);
  if (!info) return null;
  const cleanHost = info.host.replace(/^www\./, '');
  const isYT = isYouTubeHost(info.host);
  const titleSource = tab?.title || meta?.ogTitle || '';
  const urlWords = normalizeText(`${info.pathname} ${info.search}`).replace(/[^a-z0-9']+/g, ' ');
  const h1Raw = Array.isArray(meta?.h1) ? meta.h1.join(' ') : meta?.h1 || '';
  const schemaTypes = (Array.isArray(meta?.schemaTypes) ? meta.schemaTypes : meta?.schemaTypes ? [meta.schemaTypes] : [])
    .map((type) => String(type || '').toLowerCase().trim())
    .filter(Boolean);
  return {
    cleanHost,
    host: info.host,
    pathAndQuery: info.pathAndQuery,
    title: normalizeText(titleSource),
    urlWords,
    desc: normalizeText([
      meta?.description,
      meta?.ogDescription,
      meta?.keywords,
      meta?.ldKeywords,
      meta?.articleSection,
    ].filter(Boolean).join(' ')),
    h1: normalizeText(h1Raw),
    channel: normalizeText(meta?.channel || meta?.ytChannel || meta?.ldAuthor || ''),
    genre: normalizeText(meta?.genre || meta?.ldGenre || ''),
    ogType: String(meta?.ogType || '').toLowerCase(),
    schemaTypes,
    isYT,
  };
}

const YOUTUBE_GENRE_HINTS = {
  music: { music: 16 },
  gaming: { gaming: 15 },
  education: { learning: 15 },
  'science & technology': { tech: 8, learning: 3 },
  'news & politics': { news: 15 },
  'travel & events': { travel: 15 },
  sports: { health: 7 },
};

const LEARNING_CHANNELS = [
  'mit opencourseware', 'khan academy', 'freecodecamp', 'freecodecamp.org', 'crashcourse', 'crash course',
  'ted-ed', 'ted ed', 'coursera', 'edx', 'harvard university', 'stanford', 'yale courses', '3blue1brown',
  'veritasium', 'kurzgesagt', 'numberphile', 'computerphile', 'physics girl', 'the organic chemistry tutor',
  'professor leonard', 'math antics', 'big think', 'philosophy tube', 'study hall',
];
const TECH_CHANNELS = [
  'fireship', 'traversy media', 'the net ninja', 'programming with mosh', 'codewithmosh', 'academind',
  'web dev simplified', 'kevin powell', 'codevolution', 'tech with tim', 'networkchuck', 'linus tech tips',
  'jayztwocents', 'gamers nexus',
];
const MUSIC_CHANNELS = [
  't-series', 'sony music', 'warner music', 'atlantic records', 'columbia records', 'universal music',
  'interscope', 'republic records', 'rca records', 'island records', 'capitol records', 'dreamville',
];
const GAMING_CHANNELS = [
  'mrbeast gaming', 'markiplier', 'pewdiepie', 'jacksepticeye', 'dantdm', 'ishowspeed', 'kai cenat',
  'technoblade', 'game grumps', 'vanossgaming',
];
const FOOD_CHANNELS = [
  'tasty', 'binging with babish', 'joshua weissman', 'adam ragusea', 'ethan chlebowski', 'sorted food',
  'bon appetit', 'food wishes', 'chef john', 'sam the cooking guy', 'cooking tree', 'maangchi',
];

function addChannelListScore(scores, channel, patterns, key, points) {
  if (!channel) return;
  for (const pattern of patterns) {
    if (channel.includes(pattern)) {
      scores[key] += points;
      return;
    }
  }
}

function applyYouTubeSignals(scores, ctx) {
  if (!ctx.isYT) return;
  if (ctx.cleanHost === 'music.youtube.com') {
    scores.music += 22;
  }
  if (ctx.genre) {
    const hints = YOUTUBE_GENRE_HINTS[ctx.genre] || YOUTUBE_GENRE_HINTS[ctx.genre.replace(/\band\b/g, '&')];
    if (hints) {
      for (const [key, value] of Object.entries(hints)) {
        if (Object.prototype.hasOwnProperty.call(scores, key)) scores[key] += value;
      }
    }
  }
  if (ctx.channel) {
    if (ctx.channel.includes('vevo') || ctx.channel.endsWith(' - topic')) {
      scores.music += 12;
    } else if (ctx.channel === 'ted' || ctx.channel.startsWith('tedx') || ctx.channel.startsWith('ted ')) {
      scores.learning += 9;
    }
    addChannelListScore(scores, ctx.channel, LEARNING_CHANNELS, 'learning', 10);
    addChannelListScore(scores, ctx.channel, TECH_CHANNELS, 'tech', 5);
    addChannelListScore(scores, ctx.channel, MUSIC_CHANNELS, 'music', 10);
    addChannelListScore(scores, ctx.channel, GAMING_CHANNELS, 'gaming', 6);
    addChannelListScore(scores, ctx.channel, FOOD_CHANNELS, 'food', 7);
  }
}

function applySchemaSignals(scores, ctx) {
  const types = ctx.schemaTypes;
  if (types.includes('jobposting')) scores.jobs += 18;
  if (types.includes('recipe')) scores.food += 16;
  if (types.includes('course') || types.includes('courseinstance') || types.includes('learningresource')) {
    scores.learning += 16;
  }
  if (types.includes('product') || ctx.ogType.includes('product')) scores.shopping += 12;
  if (
    types.some((type) =>
      ['musicrecording', 'musicalbum', 'musicplaylist', 'musicvideoobject', 'musiccomposition'].includes(type))
  ) {
    scores.music += 14;
  }
}

function scoreCustomGroup(group, ctx) {
  let score = 0;
  for (const rule of group.domains || []) {
    if (matchesDomainRule(ctx.host, ctx.pathAndQuery, rule)) {
      score += DOMAIN_WEIGHT;
      break;
    }
  }
  score = addTermScores(score, group.keywords || [], CUSTOM_WEIGHTS, ctx);
  return score;
}

function scoreLearnedRule(rule, ctx) {
  let score = 0;
  for (const [ruleDomain, count] of Object.entries(rule.domains || {})) {
    if (matchesDomainRule(ctx.host, ctx.pathAndQuery, ruleDomain)) {
      score += (Number(count) || 0) >= 2 ? LEARNED_DOMAIN_WEIGHT : LEARNED_DOMAIN_WEAK;
      break;
    }
  }
  let titleScore = 0;
  let otherScore = 0;
  const terms = Object.entries(rule.keywords || {})
    .map(([term, count]) => ({ term: normalizeText(term), count: Number(count) || 1 }))
    .filter((item) => Boolean(item.term))
    .sort((a, b) => b.count - a.count);
  for (const { term, count } of terms) {
    // Title hits count most. Each term counts once, using its best context.
    const strength = 2 + Math.min(4, Math.max(1, count));
    if (containsTerm(ctx.title, term)) {
      titleScore += strength;
    } else if (containsTerm(ctx.channel, term)) {
      otherScore += Math.max(1, strength - 1);
    } else if (containsTerm(ctx.h1, term)) {
      otherScore += Math.max(1, strength - 2);
    } else if (containsTerm(ctx.desc, term)) {
      otherScore += Math.max(1, strength - 2);
    } else if (containsTerm(ctx.urlWords, term)) {
      otherScore += Math.max(1, strength - 2);
    }
  }
  score += Math.min(LEARNED_TITLE_CAP, titleScore) + Math.min(LEARNED_OTHER_CAP, otherScore);
  return score;
}

function scoreBuiltinCategories(ctx, disabled) {
  const scores = {};
  for (const category of BUILTIN_CATEGORIES) {
    if (category.key === 'general' || disabled.has(category.key)) continue;
    let score = 0;
    let hasJobUrlSignal = false;
    for (const rule of category.domains) {
      if (matchesDomainRule(ctx.host, ctx.pathAndQuery, rule)) {
        score += DOMAIN_WEIGHT;
        break;
      }
    }
    for (const pattern of category.urlPatterns) {
      if (ctx.pathAndQuery.includes(pattern)) {
        score += URL_PATTERN_WEIGHT;
        if (category.key === 'jobs') hasJobUrlSignal = true;
        break;
      }
    }
    score = addTermScores(score, category.strong, STRONG_WEIGHTS, ctx);
    score = addTermScores(score, category.keywords, TERM_WEIGHTS, ctx);
    if (category.key === 'jobs') {
      if (/^(jobs|careers|career|job)\./.test(ctx.cleanHost) || ctx.cleanHost.endsWith('.jobs')) {
        score += 9;
        hasJobUrlSignal = true;
      }
      // A careers/jobs URL is deliberate context. It should win even when the
      // same company domain also matches another topic (for example a bank).
      if (hasJobUrlSignal) score += 8;
    }
    scores[category.key] = score;
  }
  applySchemaSignals(scores, ctx);
  applyYouTubeSignals(scores, ctx);
  return scores;
}

export function classifyTab(tab, meta, settings) {
  if (!tab || !tab.url) return null;
  const ctx = buildContext(tab, meta);
  if (!ctx) return null;
  const threshold = SENSITIVITY_THRESHOLDS[settings?.sensitivity] ?? SENSITIVITY_THRESHOLDS.balanced;
  const disabled = new Set(Array.isArray(settings?.disabledCategories) ? settings.disabledCategories : []);

  // Custom groups are deliberate user choices, so they always win when they
  // reach the sensitivity threshold.
  let bestCustom = null;
  for (const group of Array.isArray(settings?.customGroups) ? settings.customGroups : []) {
    if (!group || !group.id || !group.label) continue;
    const score = scoreCustomGroup(group, ctx);
    if (score >= threshold && (!bestCustom || score > bestCustom.score)) {
      bestCustom = { group, score };
    }
  }
  if (bestCustom) return { key: `custom:${bestCustom.group.id}` };

  // Learned rules come next. They are based on groups the user made, so they
  // beat generic built-in topics when the signal is strong enough.
  let bestLearned = null;
  if (settings?.smartLearning !== false) {
    for (const rule of Array.isArray(settings?.learnedGroups) ? settings.learnedGroups : []) {
      if (!rule || !rule.id || !rule.title) continue;
      const score = scoreLearnedRule(rule, ctx);
      if (score < threshold) continue;
      if (
        !bestLearned ||
        score > bestLearned.score ||
        (score === bestLearned.score && (rule.sampleCount || 0) > (bestLearned.rule.sampleCount || 0))
      ) {
        bestLearned = { rule, score };
      }
    }
  }
  if (bestLearned) return { key: `learned:${bestLearned.rule.id}` };

  const scores = scoreBuiltinCategories(ctx, disabled);
  let bestKey = null;
  let bestScore = 0;
  let bestPriority = -1;
  for (const category of BUILTIN_CATEGORIES) {
    if (category.key === 'general' || disabled.has(category.key)) continue;
    const score = scores[category.key] ?? 0;
    if (score <= 0) continue;
    if (score > bestScore || (score === bestScore && category.priority > bestPriority)) {
      bestKey = category.key;
      bestScore = score;
      bestPriority = category.priority;
    }
  }

  if (bestKey && bestScore >= threshold) {
    const key = ctx.isYT && settings?.splitYouTube !== false ? `youtube:${bestKey}` : `builtin:${bestKey}`;
    return { key };
  }

  if (ctx.isYT && !disabled.has('general')) {
    return { key: settings?.splitYouTube !== false ? 'youtube:general' : 'builtin:general' };
  }

  return null;
}
