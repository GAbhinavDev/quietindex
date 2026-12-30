# QuietIndex — local ranking prototype

This is a small in-memory search core, not a web search engine. It indexes the same documents for two rankings: plain matching counts distinct query terms, while BM25 uses k1=1.2 and b=0.75. Both use OR matching. BM25 adds a fixed 3-point bonus for each distinct quoted phrase found as adjacent normalized tokens separated by whitespace. Quotes must contain whitespace between words; punctuation within a phrase is rejected. Ties use ID order.

Each score is the sum of returned term and phrase contributions. Each contribution points to the first matching original-text range (UTF-16, half-open). Tokenization applies NFKC and lowercase per grapheme cluster and retains the cluster's original extent. This can conservatively include a whole grapheme when normalization expands it. It is not transliteration, stemming, accent removal or a full language-specific tokenizer. `Intl.Segmenter` and Unicode property escapes are required.

`build` accepts at most 10,000 unique string IDs, 200,000 UTF-16 units per document and 5,000,000 total. Queries are capped at 1,024 UTF-16 units. The index and text live in memory. This core does no network, persistence or logging.

## Test

Requires a recent Node.js. `sh run` checks original offsets for decomposed Latin, ligature and Telugu, scoring sums, term order, phrase-versus-unquoted ranking, punctuation and input errors. Evaluation corpus, worker interface, larger-corpus experiment and browser network evidence are still to be added.
