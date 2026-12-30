'use strict';
const assert = require('node:assert/strict');
const { tokenize, build, search } = require('../src/search.js');
const original = 'Cafe\u0301 పుస్తకం';
const tokens = tokenize(original);
assert.equal(tokens[0].term, 'café');
assert.equal(original.slice(tokens[0].start, tokens[0].end), 'Cafe\u0301');
assert.equal(original.slice(tokens[1].start, tokens[1].end), 'పుస్తకం');
const docs = [
  { id: 'a', text: 'red red red red gap clock clock clock clock' },
  { id: 'b', text: 'red clock' },
  { id: 'c', text: original }
];
const index = build(docs);
const loose = search(index, 'red clock'), quoted = search(index, '"red clock"');
assert.equal(loose.bm25[0].id, 'a');
assert.equal(quoted.bm25[0].id, 'b');
assert.deepEqual(loose.plain.map(x => x.id), quoted.plain.map(x => x.id));
assert.ok(quoted.bm25[0].parts.some(p => p.kind === 'phrase' && docs[1].text.slice(p.start, p.end) === 'red clock'));
for (const hit of quoted.bm25) for (const part of hit.parts) {
  const text = docs.find(d => d.id === hit.id).text;
  assert.ok(part.start >= 0 && part.end <= text.length && part.start < part.end);
  assert.ok(part.score > 0);
}
const cafe = search(index, 'CAFÉ').bm25[0];
assert.equal(cafe.id, 'c');
assert.equal(original.slice(cafe.parts[0].start, cafe.parts[0].end), 'Cafe\u0301');
assert.equal(search(index, 'పుస్తకం').bm25[0].id, 'c');
assert.deepEqual(search(index, 'unknown').bm25, []);
assert.deepEqual(search(index, '').plain, []);
assert.deepEqual(search(build([]), 'red').bm25, []);
const punctuation = search(build([{ id: 'p', text: 'red, clock' }]), '"red clock"');
assert.equal(punctuation.bm25[0].parts.some(p => p.kind === 'phrase'), false);
assert.ok(quoted.bm25.every(h => Math.abs(h.score - h.parts.reduce((sum, p) => sum + p.score, 0)) < 1e-12));
assert.throws(() => build([{ id: 'x', text: 'a' }, { id: 'x', text: 'b' }]), /duplicate/);
assert.throws(() => search(index, '"unclosed'), /unclosed quote/);
assert.throws(() => search(index, '"red, clock"'), /whitespace/);
const ligature = '😀 ﬃ';
const ft = tokenize(ligature)[0];
assert.equal(ft.term, 'ffi');
assert.equal(ligature.slice(ft.start, ft.end), 'ﬃ');
assert.deepEqual(quoted.plain.map(h => h.id), ['a', 'b']);
console.log('PASS normalization offsets, term ranking, phrase boost, Telugu and validation');
