'use strict';
const $ = id => document.getElementById(id);
const worker = new Worker('../src/worker.js');
let sequence = 0, generation = 0, ready = false, corpusLabel = '', pendingLabel = '';
function send(data) { worker.postMessage({...data, id:++sequence}); }
function build(sample) {
  generation++;
  const docs = $('docs').value.split(/\n\s*\n/u).filter(s=>s.trim()).map((text,i)=>({id:String(i+1),text}));
  $('plain').replaceChildren(); $('bm25').replaceChildren();
  pendingLabel=sample?'sample':'pasted'; ready=false; $('search').disabled=true; $('status').textContent='Building in worker…';
  send({type:'build',sample,docs});
}
async function buildFiles() {
  const token=++generation, files=[...$('files').files];
  sequence++; // Invalidate any older result while file reads are pending.
  ready=false; $('search').disabled=true; $('plain').replaceChildren(); $('bm25').replaceChildren();
  if (!files.length) { $('status').textContent='Select files first'; return; }
  if (files.length>10000 || files.some(f=>f.size>200000) || files.reduce((n,f)=>n+f.size,0)>5000000) { $('status').textContent='File selection exceeds limits'; return; }
  $('status').textContent='Reading selected files locally…'; pendingLabel='file';
  try {
    const docs=await Promise.all(files.map(async (f,i)=>({id:`${i+1}: ${f.name}`,text:await f.text()})));
    if(token!==generation) return;
    send({type:'build',sample:false,docs});
  } catch(e) { if(token===generation) $('status').textContent='Could not read selected files'; }
}
function clearAll() {
  generation++; ready=false; $('search').disabled=true; $('docs').value=''; $('files').value=''; $('query').value='';
  $('plain').replaceChildren(); $('bm25').replaceChildren(); $('status').textContent='Clearing…';
  send({type:'clear'});
}
function search() {
  if (!ready) return;
  $('plain').replaceChildren(); $('bm25').replaceChildren();
  $('status').textContent='Searching in worker…'; send({type:'search',query:$('query').value,phraseBonus:Number($('bonus').value)});
}
function node(tag, text, className) {
  const el=document.createElement(tag); if (text !== undefined) el.textContent=text;
  if (className) el.className=className; return el;
}
function showColumn(id, rows, documents) {
  const target=$(id); target.replaceChildren();
  if (!rows.length) { target.append(node('p','No matching terms.','muted')); return; }
  if (rows.length>20) target.append(node('p',`Showing top 20 of ${rows.length}.`,'muted'));
  for (const [position, row] of rows.slice(0,20).entries()) {
    const doc=documents.find(d=>d.id===row.id), card=node('article',undefined,'result');
    card.append(node('h4',`${position+1}. Document ${row.id}`),node('p',`Score ${row.score.toFixed(3)}`,'score'));
    const excerpt=node('p','Choose a contribution to highlight it.','excerpt');
    for (const part of row.parts) {
      const button=node('button',`${part.kind}: ${part.term} · +${part.score.toFixed(3)}`,'part');
      button.type='button'; button.addEventListener('click',()=>{
        excerpt.replaceChildren(document.createTextNode(doc.text.slice(0,part.start)),
          node('mark',doc.text.slice(part.start,part.end)),document.createTextNode(doc.text.slice(part.end)));
      });
      card.append(button);
    }
    card.append(excerpt); target.append(card);
  }
}
worker.onmessage = ({data}) => {
  if (data.id !== sequence) return;
  if (data.type==='error') { $('status').textContent=data.message; $('search').disabled=!ready; return; }
  if (data.type==='cleared') $('status').textContent='Cleared active index and inputs';
  if (data.type==='built') { ready=true; corpusLabel=`${data.count} ${pendingLabel} documents`; $('search').disabled=false; $('status').textContent=`Indexed ${corpusLabel}`; search(); }
  if (data.type==='results') {
    showColumn('plain',data.results.plain,data.documents); showColumn('bm25',data.results.bm25,data.documents);
    $('status').textContent=`Indexed ${corpusLabel} · search complete`;
  }
};
worker.onerror = () => { ready=false; $('search').disabled=true; $('status').textContent='Worker failed to load. Serve this page over local HTTP.'; };
$('files-build').addEventListener('click',buildFiles);
$('clear').addEventListener('click',clearAll);
$('sample').addEventListener('click',()=>build(true));
$('build').addEventListener('click',()=>build(false));
$('search').addEventListener('click',search);
$('bonus').addEventListener('input',()=>{ $('bonus-value').textContent=$('bonus').value; search(); });
$('query').addEventListener('keydown',e=>{if(e.key==='Enter') search();});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{ $('query').value=b.dataset.query; search(); }));
const ev=$('evaluation'), intro=node('p',EVALUATION.description);
ev.append(intro);
const table=node('table'), head=node('tr');
for (const s of ['Held-out query','Plain nDCG@10','BM25 nDCG@10']) head.append(node('th',s));
table.append(head);
for (const c of EVALUATION.cases) {
  const tr=node('tr'); for (const s of [c.query,c.plainNdcg.toFixed(3),c.bm25Ndcg.toFixed(3)]) tr.append(node('td',s)); table.append(tr);
}
ev.append(table,node('p',`Mean: plain ${EVALUATION.means.plain.toFixed(3)}, BM25 ${EVALUATION.means.bm25.toFixed(3)}. ${EVALUATION.large.documents} generated records: median ${EVALUATION.large.medianQueryMs.toFixed(3)} ms over ${EVALUATION.large.queries} queries, encoded index ${EVALUATION.large.serializedIndexBytes} bytes. ${EVALUATION.large.note}`));
build(true);
