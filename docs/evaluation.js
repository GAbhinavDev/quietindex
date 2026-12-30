globalThis.EVALUATION = {
  "description": "Synthetic labels reviewed by corpus author; omitted IDs grade 0. Held-out queries, not held-out documents.",
  "cases": [
    {
      "query": "library desk",
      "labels": {
        "b": 2,
        "d": 2
      },
      "plain": [
        "b",
        "d"
      ],
      "bm25": [
        "b",
        "d"
      ],
      "plainNdcg": 1,
      "bm25Ndcg": 1
    },
    {
      "query": "garden rain barrel",
      "labels": {
        "e": 2,
        "f": 1
      },
      "plain": [
        "e",
        "f"
      ],
      "bm25": [
        "e",
        "f"
      ],
      "plainNdcg": 1,
      "bm25Ndcg": 1
    },
    {
      "query": "పుస్తకం",
      "labels": {
        "g": 2,
        "h": 2
      },
      "plain": [
        "g",
        "h"
      ],
      "bm25": [
        "g",
        "h"
      ],
      "plainNdcg": 1,
      "bm25Ndcg": 1
    },
    {
      "query": "bicycle repair",
      "labels": {
        "i": 2
      },
      "plain": [],
      "bm25": [],
      "plainNdcg": 0,
      "bm25Ndcg": 0
    }
  ],
  "means": {
    "plain": 0.75,
    "bm25": 0.75
  },
  "large": {
    "documents": 3000,
    "buildMs": 50.00275000000002,
    "medianQueryMs": 0.08520849999999314,
    "queries": 100,
    "serializedIndexBytes": 1279630,
    "note": "Single process, 20 warmups; JSON token/posting encoding excludes document text; not heap size."
  }
};
