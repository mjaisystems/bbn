/**
 * Smart Full-Profile Progressive Search Engine for Bhudev Business Group.
 * Indexes every searchable field of a business profile and filters live
 * as the user adds more keywords (e.g., "dance" -> "dance teacher" -> "dance teacher ahmedabad").
 */

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function buildSearchCorpus(biz) {
  const parts = [
    biz.businessName,
    biz.tagline,
    biz.category,
    Array.isArray(biz.services) ? biz.services.join(' ') : biz.services,
    Array.isArray(biz.keywords) ? biz.keywords.join(' ') : biz.keywords,
    biz.description,
    biz.city,
    biz.area,
    biz.state,
    biz.pincode,
    biz.ownerName,
    biz.samajChapter,
  ];
  return normalizeText(parts.filter(Boolean).join(' '));
}

export function tokenizeQuery(query) {
  const norm = normalizeText(query);
  if (!norm) return [];
  return [...new Set(norm.split(' ').filter(Boolean))];
}

function getFieldMatchInfo(biz, tokens) {
  const fields = [
    { label: 'Business Name', text: normalizeText(biz.businessName), weight: 10 },
    { label: 'Category', text: normalizeText(biz.category), weight: 7 },
    {
      label: 'Services & Tags',
      text: normalizeText([
        ...(Array.isArray(biz.services) ? biz.services : [biz.services]),
        ...(Array.isArray(biz.keywords) ? biz.keywords : [biz.keywords]),
      ].join(' ')),
      weight: 7,
    },
    {
      label: 'Location',
      text: normalizeText(`${biz.city || ''} ${biz.area || ''} ${biz.state || ''} ${biz.pincode || ''}`),
      weight: 6,
    },
    { label: 'Tagline', text: normalizeText(biz.tagline), weight: 4 },
    { label: 'About Profile', text: normalizeText(biz.description), weight: 2 },
    { label: 'Owner', text: normalizeText(`${biz.ownerName || ''} ${biz.samajChapter || ''}`), weight: 2 },
  ];

  let score = 0;
  const matchedIn = new Set();

  for (const token of tokens) {
    for (const field of fields) {
      if (field.text.includes(token)) {
        score += field.weight;
        matchedIn.add(field.label);
      }
    }
  }

  return { score, matchedIn: [...matchedIn] };
}

function extractSnippet(text, tokens, maxLength = 140) {
  const raw = String(text || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();

  let firstIdx = -1;
  for (const t of tokens) {
    const idx = lower.indexOf(t);
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }

  if (firstIdx === -1 || raw.length <= maxLength) {
    return raw.length > maxLength ? `${raw.slice(0, maxLength).trim()}...` : raw;
  }

  const start = Math.max(0, firstIdx - 40);
  const end = Math.min(raw.length, start + maxLength);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < raw.length ? '...' : '';
  return `${prefix}${raw.slice(start, end).trim()}${suffix}`;
}

/**
 * Filters and ranks businesses based on progressive multi-token matching
 * across the entire profile, plus optional Category & City filters.
 */
export function filterAndRankBusinesses(businesses, query, categoryFilter = 'All', cityFilter = 'All') {
  const tokens = tokenizeQuery(query);
  const normPhrase = normalizeText(query);

  const results = [];

  for (const biz of businesses) {
    if (categoryFilter && categoryFilter !== 'All' && biz.category !== categoryFilter) {
      continue;
    }
    if (cityFilter && cityFilter !== 'All' && (biz.city || '').toLowerCase() !== cityFilter.toLowerCase()) {
      continue;
    }

    const corpus = biz.searchCorpus || buildSearchCorpus(biz);

    if (tokens.length === 0) {
      results.push({
        business: biz,
        score: biz.featured ? 100 : 1,
        matchedIn: [],
        snippet: extractSnippet(biz.description || biz.tagline, [], 130),
        tokens: [],
      });
      continue;
    }

    // Progressive AND-match across all tokens anywhere in the full profile
    const matchesAllTokens = tokens.every((token) => corpus.includes(token));
    if (!matchesAllTokens) {
      continue;
    }

    const { score: fieldScore, matchedIn } = getFieldMatchInfo(biz, tokens);
    let totalScore = fieldScore;

    if (normPhrase && normalizeText(biz.businessName).includes(normPhrase)) {
      totalScore += 25;
    } else if (normPhrase && corpus.includes(normPhrase)) {
      totalScore += 12;
    }

    if (biz.featured) {
      totalScore += 5;
    }

    results.push({
      business: biz,
      score: totalScore,
      matchedIn,
      snippet: extractSnippet(biz.description || biz.tagline, tokens, 145),
      tokens,
    });
  }

  results.sort((a, b) => {
    const aSponsored = Boolean(a.business.sponsored);
    const bSponsored = Boolean(b.business.sponsored);
    if (aSponsored !== bSponsored) return bSponsored ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    return (a.business.businessName || '').localeCompare(b.business.businessName || '');
  });

  return results;
}
