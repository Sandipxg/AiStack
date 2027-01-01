/**
 * Shared, typo-tolerant search ranking used by the search page, the MCP server,
 * and the client-side command palette. Pure TypeScript with no server imports.
 */

const WORD_RE = /[a-z0-9]+/g;
const MIN_FUZZY_LENGTH = 5;

export interface SearchableItem {
  title: string;
  body: string;
  featured?: boolean;
}

export interface PreparedQuery {
  raw: string;
  terms: string[];
}

export function prepareQuery(query: string): PreparedQuery {
  const raw = query.toLowerCase().trim().replace(/\s+/g, " ");
  const terms = raw.match(WORD_RE) ?? [];
  return { raw, terms };
}

/** True if `a` and `b` differ by at most 1 edit (insert, delete, substitute, or adjacent swap). */
export function withinOneEdit(a: string, b: string): boolean {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (a === b) return true;

  if (la === lb) {
    let i = 0;
    while (i < la && a.charCodeAt(i) === b.charCodeAt(i)) i++;
    if (i + 1 < la && a.charCodeAt(i) === b.charCodeAt(i + 1) && a.charCodeAt(i + 1) === b.charCodeAt(i)) {
      let j = i + 2;
      while (j < la && a.charCodeAt(j) === b.charCodeAt(j)) j++;
      return j === la;
    }
    let j = i + 1;
    while (j < la && a.charCodeAt(j) === b.charCodeAt(j)) j++;
    return j === la;
  }

  const [s, l] = la < lb ? [a, b] : [b, a];
  let i = 0;
  let j = 0;
  while (i < s.length && j < l.length) {
    if (s.charCodeAt(i) === l.charCodeAt(j)) {
      i++;
      j++;
    } else {
      if (i !== j) return false;
      j++;
    }
  }
  return true;
}

function hasFuzzyWord(text: string, term: string): boolean {
  if (term.length < MIN_FUZZY_LENGTH) return false;
  const words = text.match(WORD_RE);
  if (!words) return false;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (Math.abs(w.length - term.length) <= 1 && withinOneEdit(w, term)) return true;
  }
  return false;
}

function scoreTerm(title: string, body: string, term: string): number {
  if (title.includes(term)) {
    const words = title.match(WORD_RE);
    if (words) {
      if (words.includes(term)) return 10;
      if (words.some((w) => w.startsWith(term))) return 7;
    }
    return 4;
  }
  if (hasFuzzyWord(title, term)) return 5;
  if (body.includes(term)) {
    const words = body.match(WORD_RE);
    if (words && words.includes(term)) return 3;
    return 1.5;
  }
  if (hasFuzzyWord(body, term)) return 1;
  return 0;
}

/** Score one item against a prepared query. Returns -1 when any term fails to match. */
export function scoreSearchItem(item: SearchableItem, query: PreparedQuery): number {
  if (!query.terms.length) return -1;
  const title = item.title.toLowerCase();
  const body = item.body.toLowerCase();
  let score = 0;
  for (let i = 0; i < query.terms.length; i++) {
    const s = scoreTerm(title, body, query.terms[i]);
    if (s === 0) return -1;
    score += s;
  }
  if (title === query.raw) score += 50;
  else if (title.startsWith(query.raw) && !/[a-z0-9]/.test(title[query.raw.length] ?? "")) score += 15;
  if (item.featured) score += 0.5;
  return score;
}
