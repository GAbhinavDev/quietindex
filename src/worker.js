'use strict';
importScripts('search.js', 'corpus.js');
let index, documents;
onmessage = ({data}) => {
  try {
    if (data.type === 'build') {
      const input = data.sample ? SAMPLE.docs : data.docs;
      const next = QuietIndex.build(input);
      index = next; documents = input;
      postMessage({id:data.id, type:'built', count:input.length});
    } else if (data.type === 'search') {
      if (!index) throw new Error('Build an index first');
      postMessage({id:data.id, type:'results', results:QuietIndex.search(index,data.query,data.phraseBonus), documents});
    } else if (data.type === 'clear') {
      index=undefined; documents=undefined; postMessage({id:data.id,type:'cleared'});
    } else throw new Error('Unknown worker request');
  } catch (error) { postMessage({id:data.id, type:'error', message:error.message}); }
};
