'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const Q=require('../src/search'), sample=require('../src/corpus');
class Element {
  constructor(tag) { this.tag=tag; this.children=[]; this.listeners={}; this.value=''; this.dataset={}; }
  append(...xs) { this.children.push(...xs); }
  replaceChildren(...xs) { this.children=[...xs]; }
  addEventListener(name, fn) { this.listeners[name]=fn; }
  click() { return this.listeners.click?.({}); }
}
const ids={}; for (const id of ['docs','files','files-build','clear','query','bonus','bonus-value','sample','build','search','status','plain','bm25','evaluation']) ids[id]=new Element(id);
ids.bonus.value='3'; ids.query.value='"red clock"';
const examples=['red clock','"red clock"','పుస్తకం','bicycle repair'].map(q=>{const b=new Element('button');b.dataset.query=q;return b;});
const document={getElementById:id=>ids[id],createElement:t=>new Element(t),createTextNode:t=>({textContent:t}),querySelectorAll:()=>examples};
let instance;
class Worker {
  constructor() { instance=this; }
  postMessage(m) {
    this.lastId=m.id;
    try {
      if (m.type==='build') { this.docs=m.sample?sample.docs:m.docs; this.index=Q.build(this.docs); this.onmessage({data:{id:m.id,type:'built',count:this.docs.length}}); }
      else if(m.type==='clear') { this.docs=undefined; this.index=undefined; this.onmessage({data:{id:m.id,type:'cleared'}}); }
      else this.onmessage({data:{id:m.id,type:'results',results:Q.search(this.index,m.query,m.phraseBonus),documents:this.docs}});
    } catch(e) { this.onmessage({data:{id:m.id,type:'error',message:e.message}}); }
  }
}
const context=vm.createContext({document,Worker});
vm.runInContext(fs.readFileSync('docs/evaluation.js','utf8'),context);
vm.runInContext(fs.readFileSync('docs/app.js','utf8'),context);
assert.match(ids.status.textContent,/10 sample documents/);
assert.match(ids.plain.children[0].children[0].textContent,/Document a/);
assert.match(ids.bm25.children[0].children[0].textContent,/Document b/);
ids.bonus.value='0'; ids.bonus.listeners.input();
assert.match(ids.bm25.children[0].children[0].textContent,/Document a/);
assert.equal(ids['bonus-value'].textContent,'0');
ids.bonus.value='3'; ids.bonus.listeners.input();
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

(async()=>{
  ids.query.value='café';
  ids.files.files=[{name:'note.md',size:10,text:async()=> 'A café note'}];
  await ids['files-build'].click();
  assert.match(ids.status.textContent,/1 file documents/);
  assert.match(ids.plain.children[0].children[0].textContent,/1: note.md/);
  let resolve;
  ids.files.files=[{name:'slow.txt',size:4,text:()=>new Promise(r=>{resolve=r;})}];
  const staleId=instance.lastId, staleDocs=instance.docs, staleIndex=instance.index;
  const pending=ids['files-build'].click();
  instance.onmessage({data:{id:staleId,type:'results',results:Q.search(staleIndex,'café'),documents:staleDocs}});
  assert.equal(ids.plain.children.length,0);
  ids.clear.click();
  resolve('café'); await pending;
  assert.equal(ids.docs.value,''); assert.equal(ids.query.value,'');
  assert.equal(ids.plain.children.length,0); assert.match(ids.status.textContent,/Cleared/);
  assert.equal(ids.search.disabled,true);
  console.log('PASS local file import, clear and in-flight read cancellation');
})().catch(e=>{console.error(e);process.exitCode=1;});
