# QuietIndex — local ranking prototype

This is a small in-memory search core, not a web search engine. It indexes the same documents for two rankings: plain matching counts distinct query terms, while BM25 uses k1=1.2 and b=0.75. Both use OR matching. BM25 adds a fixed 3-point bonus for each distinct quoted phrase found as adjacent normalized tokens separated by whitespace. Quotes must contain whitespace between words; punctuation within a phrase is rejected. Ties use ID order.

Each score is the sum of returned term and phrase contributions. Each contribution points to the first matching original-text range (UTF-16, half-open). Tokenization applies NFKC and lowercase per grapheme cluster and retains the cluster's original extent. This can conservatively include a whole grapheme when normalization expands it. It is not transliteration, stemming, accent removal or a full language-specific tokenizer. `Intl.Segmenter` and Unicode property escapes are required.

`build` accepts at most 10,000 unique string IDs, 200,000 UTF-16 units per document and 5,000,000 total. Queries are capped at 1,024 UTF-16 units. The index and text live in memory. This core does no network, persistence or logging.

## Test

Requires a recent Node.js. `sh run` checks original offsets for decomposed Latin, ligature and Telugu, scoring sums, term order, phrase-versus-unquoted ranking, punctuation and input errors. Evaluation corpus, worker interface, larger-corpus experiment and browser network evidence are still to be added.
## Local demo and evaluation

From the repository root, serve the static files on loopback: `python3 -m http.server 8765 --bind 127.0.0.1`, then open `http://127.0.0.1:8765/docs/`. Stop the server with Ctrl-C. The UI uses a dedicated worker for indexing and searching, renders scores and selectable original-text ranges, and accepts pasted documents separated by blank lines. It displays the top 20; the worker scores all candidates. On the sample, unquoted `red clock` puts a first in BM25; quoting it adds 3 to b and moves b to the top. Telugu and a failed lexical search are also included.

`src/corpus.js` is an original synthetic set of 10 descriptions. Its author assigned and manually reviewed grades 0–2 (unlisted ids are 0). The two tuning queries and four evaluation queries are disjoint, but all share the documents; this tiny, single-reviewer set cannot support general relevance claims. The evaluation implements gain `2^grade - 1` and log2 discount at 10. In the checked-in sample report, mean nDCG@10 is 0.75 for each ranking: three perfect queries and a zero for `bicycle repair`, which has no lexical overlap with its relevant “cycle wheel … fix” document. There is no synonym or semantic matching.

`node test/evaluate.cjs docs/evaluation.js` regenerates the local report, including a deterministic 3,000-record generated corpus. The checked-in timing was collected on Apple M1, macOS 27.4, Node 25.8.2 on Dec 30, 2026. Build was about 50 ms; median of 100 queries after 20 warmups was about 0.085 ms across five repeated query types, including an absent query. It is one in-process sample, not browser latency or a scaling claim. The 1,279,630-byte size is a UTF-8 JSON encoding of token and posting structures, excluding text, not heap occupancy. Timing varies by machine and workload.

## Network observation

On Dec 30, 2026, Chrome 159.0.8154.113 on macOS opened the local HTTP demo. The Python server listed seven initial GETs for the page, CSS, scripts and worker imports. After the worker loaded, DevTools Network (All, recording) showed no entries while indexing two pasted synthetic documents, searching Telugu and clicking a contribution. The server logged no further requests during those actions. Console did show one **attempt**, Chrome DevTools' `/.well-known/appspecific/com.chrome.devtools.json` probe, blocked by the page's `connect-src 'none'` CSP; it was not a successful request or an app search request. This is a manual observation of that session, not proof against extensions, other browser versions, or host compromise. The app itself has no fetch, storage, logging or analytics, and queries/documents are sent to the worker only. No self-hosted web search is implemented or connected.

`sh run` checks the core, worker protocol, nDCG/sample phrase change, generated workload and UI logic using a DOM/worker double. The live browser check above additionally exercised the worker and highlights. No remote, hosted demo or CI run is claimed.
