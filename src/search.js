'use strict';
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
function tokenize(text) {
  if (typeof text !== 'string') throw new Error('text must be a string');
  let normalized = '';
  const starts = [], ends = [];
  for (const part of segmenter.segment(text)) {
    const s = part.segment.normalize('NFKC').toLowerCase();
    normalized += s;
    for (let i = 0; i < s.length; i++) { starts.push(part.index); ends.push(part.index + part.segment.length); }
  }
  const tokens = [];
  for (const m of normalized.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) {
    tokens.push({ term: m[0], start: starts[m.index], end: ends[m.index + m[0].length - 1] });
  }
  return tokens;
}
function build(input) {
  if (!Array.isArray(input) || input.length > 10000) throw new Error('expected at most 10000 documents');
  const ids = new Set(), postings = new Map(), docs = [];
  let totalLength = 0, totalChars = 0;
  input.forEach((item, d) => {
    if (!item || typeof item.id !== 'string' || !item.id || typeof item.text !== 'string' || item.text.length > 200000) throw new Error('invalid document');
    totalChars += item.text.length;
    if (totalChars > 5000000) throw new Error('corpus exceeds 5000000 characters');
    if (ids.has(item.id)) throw new Error('duplicate document id');
    ids.add(item.id);
    const tokens = tokenize(item.text), terms = new Map();
    tokens.forEach((t, i) => { if (!terms.has(t.term)) terms.set(t.term, []); terms.get(t.term).push(i); });
    for (const [term, positions] of terms) {
      if (!postings.has(term)) postings.set(term, new Map());
      postings.get(term).set(d, positions);
    }
    totalLength += tokens.length;
    docs.push({ id: item.id, text: item.text, tokens, terms });
  });
  return { docs, postings, averageLength: docs.length ? totalLength / docs.length : 0 };
}
function parseQuery(query) {
  if (typeof query !== 'string' || query.length > 1024) throw new Error('query must be at most 1024 characters');
  if ((query.match(/"/g) || []).length % 2) throw new Error('unclosed quote');
  const terms = [...new Set(tokenize(query).map(t => t.term))];
  const phrases = [], seen = new Set();
  for (const m of query.matchAll(/"([^"]*)"/g)) {
    const tokens = tokenize(m[1]);
    for (let i = 1; i < tokens.length; i++) {
      if (!/^\s+$/u.test(m[1].slice(tokens[i - 1].end, tokens[i].start))) throw new Error('quoted phrase must use whitespace between words');
    }
    const phrase = tokens.map(t => t.term), key = JSON.stringify(phrase);
    if (phrase.length >= 2 && !seen.has(key)) { phrases.push(phrase); seen.add(key); }
  }
  return { terms, phrases };
}
function phraseRange(doc, phrase) {
  const positions = doc.terms.get(phrase[0]) || [];
  for (const start of positions) {
    let ok = true;
    for (let j = 1; j < phrase.length; j++) {
      const previous = doc.tokens[start + j - 1], current = doc.tokens[start + j];
      if (!current || current.term !== phrase[j] || !/^\s+$/u.test(doc.text.slice(previous.end, current.start))) { ok = false; break; }
    }
    if (ok) return { start: doc.tokens[start].start, end: doc.tokens[start + phrase.length - 1].end };
  }
  return null;
}
function search(index, query, phraseBonus = 3) {
  if (typeof phraseBonus !== 'number' || !Number.isFinite(phraseBonus) || phraseBonus < 0 || phraseBonus > 5) throw new Error('Phrase bonus must be between 0 and 5');
  const { terms, phrases } = parseQuery(query), candidates = new Set();
  for (const term of terms) for (const d of (index.postings.get(term) || new Map()).keys()) candidates.add(d);
  const plain = [], bm25 = [], N = index.docs.length, avg = index.averageLength || 1;
  for (const d of candidates) {
    const doc = index.docs[d], plainParts = [], rankedParts = [];
    for (const term of terms) {
      const positions = doc.terms.get(term);
      if (!positions) continue;
      const token = doc.tokens[positions[0]], tf = positions.length, df = index.postings.get(term).size;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const score = idf * tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * doc.tokens.length / avg));
      plainParts.push({ kind: 'term', term, score: 1, start: token.start, end: token.end });
      rankedParts.push({ kind: 'term', term, score, start: token.start, end: token.end });
    }
    for (const phrase of phrases) {
      const range = phraseRange(doc, phrase);
      if (range) rankedParts.push({ kind: 'phrase', term: phrase.join(' '), score: phraseBonus, ...range });
    }
    plain.push({ id: doc.id, score: plainParts.length, parts: plainParts });
    bm25.push({ id: doc.id, score: rankedParts.reduce((sum, p) => sum + p.score, 0), parts: rankedParts });
  }
  const order = (a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  plain.sort(order); bm25.sort(order);
  return { plain, bm25 };
}
const QuietIndex = { tokenize, build, search };
if (typeof module !== 'undefined' && module.exports) module.exports = QuietIndex;
if (typeof globalThis !== 'undefined') globalThis.QuietIndex = QuietIndex;
