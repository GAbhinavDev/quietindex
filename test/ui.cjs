'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const Q=require('../src/search'), sample=require('../src/corpus');
class Element {
  constructor(tag) { this.tag=tag; this.children=[]; this.listeners={}; this.value=''; this.dataset={}; }
  append(...xs) { this.children.push(...xs); }
  replaceChildren(...xs) { this.children=[...xs]; }
  addEventListener(name, fn) { this.listeners[name]=fn; }
  click() { this.listeners.click?.({}); }
}
const ids={}; for (const id of ['docs','query','sample','build','search','status','plain','bm25','evaluation']) ids[id]=new Element(id);
ids.query.value='"red clock"';
const examples=['red clock','"red clock"','పుస్తకం','bicycle repair'].map(q=>{const b=new Element('button');b.dataset.query=q;return b;});
const document={getElementById:id=>ids[id],createElement:t=>new Element(t),createTextNode:t=>({textContent:t}),querySelectorAll:()=>examples};
class Worker {
  postMessage(m) {
    try {
      if (m.type==='build') { this.docs=m.sample?sample.docs:m.docs; this.index=Q.build(this.docs); this.onmessage({data:{id:m.id,type:'built',count:this.docs.length}}); }
      else this.onmessage({data:{id:m.id,type:'results',results:Q.search(this.index,m.query),documents:this.docs}});
    } catch(e) { this.onmessage({data:{id:m.id,type:'error',message:e.message}}); }
  }
}
const context=vm.createContext({document,Worker});
vm.runInContext(fs.readFileSync('docs/evaluation.js','utf8'),context);
vm.runInContext(fs.readFileSync('docs/app.js','utf8'),context);
assert.match(ids.status.textContent,/10 sample documents/);
assert.match(ids.plain.children[0].children[0].textContent,/Document a/);
assert.match(ids.bm25.children[0].children[0].textContent,/Document b/);
const card=ids.bm25.children[0], phrase=card.children.find(x=>x.textContent?.startsWith('phrase:'));
phrase.click();
assert.equal(card.children.at(-1).children[1].textContent,'red clock');
examples[0].click();
assert.match(ids.bm25.children[0].children[0].textContent,/Document a/);
ids.docs.value='One café\n\nTwo clocks'; ids.build.click();
assert.match(ids.status.textContent,/2 pasted documents/);
ids.query.value='café'; ids.search.click();
assert.match(ids.plain.children[0].children[0].textContent,/Document 1/);
ids.query.value='"unclosed'; ids.search.click();
assert.match(ids.status.textContent,/unclosed quote/);
assert.equal(ids.plain.children.length,0);
console.log('PASS UI double: corpus, phrase change, highlight and errors');
