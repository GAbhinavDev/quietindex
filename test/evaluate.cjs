'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Q = require('../src/search.js');
const sample = require('../src/corpus.js');
function dcg(grades) {
  return grades.slice(0, 10).reduce((s, g, i) => s + (2 ** g - 1) / Math.log2(i + 2), 0);
}
function ndcg(ranking, labels) {
  const ideal = dcg(Object.values(labels).sort((a, b) => b - a));
  return ideal ? dcg(ranking.map(r => labels[r.id] || 0)) / ideal : 0;
}
assert.equal(ndcg([{id:'b'}, {id:'a'}], {a:1,b:2}), 1);
assert.ok(ndcg([{id:'a'}, {id:'b'}], {a:1,b:2}) < 1);
assert.equal(ndcg([], {i:2}), 0);
const index = Q.build(sample.docs);
const cases = sample.evaluation.map(c => {
  const r = Q.search(index, c.query);
  return { query:c.query, labels:c.relevance, plain:r.plain.map(x=>x.id), bm25:r.bm25.map(x=>x.id),
    plainNdcg:ndcg(r.plain,c.relevance), bm25Ndcg:ndcg(r.bm25,c.relevance) };
});
assert.equal(cases.find(c => c.query === 'bicycle repair').bm25Ndcg, 0);
assert.equal(Q.search(index, 'red clock').bm25[0].id, 'a');
assert.equal(Q.search(index, '"red clock"').bm25[0].id, 'b');
const large = Array.from({length:3000}, (_, i) => ({
  id:String(i).padStart(4,'0'), text:`Synthetic record ${i} ${i%7===0?'garden rain barrel':'library desk'} topic${i%97} ${i%11===0?'పుస్తకం':'reading room'}.`
}));
const start = performance.now(), big = Q.build(large), buildMs = performance.now()-start;
const queries = ['garden barrel','library desk','topic42','పుస్తకం','absent token'];
for (let i=0;i<20;i++) Q.search(big,queries[i%queries.length]);
const times=[];
for (let i=0;i<100;i++) {
  const t=performance.now(); Q.search(big,queries[i%queries.length]); times.push(performance.now()-t);
}
times.sort((a,b)=>a-b);
// A reproducible UTF-8 JSON encoding of token/posting data, not JS heap occupancy.
const encoded = JSON.stringify({docs:big.docs.map(d=>({id:d.id,tokens:d.tokens})),
  postings:[...big.postings].map(([term, m])=>[term,[...m]])});
const report = {description:'Synthetic labels reviewed by corpus author; omitted IDs grade 0. Held-out queries, not held-out documents.',
  cases, means:{plain:cases.reduce((s,c)=>s+c.plainNdcg,0)/cases.length, bm25:cases.reduce((s,c)=>s+c.bm25Ndcg,0)/cases.length},
  large:{documents:large.length, buildMs, medianQueryMs:(times[49]+times[50])/2, queries:100,
    serializedIndexBytes:Buffer.byteLength(encoded), note:'Single process, 20 warmups; JSON token/posting encoding excludes document text; not heap size.'}};
if (process.argv[2]) fs.writeFileSync(process.argv[2], 'globalThis.EVALUATION = '+JSON.stringify(report,null,2)+';\n');
console.log(JSON.stringify(report,null,2));
console.log('PASS nDCG, phrase and reproducible generated workload');
