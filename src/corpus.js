'use strict';
// Original synthetic descriptions and author-assigned relevance grades.
const SAMPLE = {
  docs: [
    { id: 'a', text: 'Red red red red marker beside a clock clock clock clock on the workbench.' },
    { id: 'b', text: 'The red clock hangs above the library desk.' },
    { id: 'c', text: 'A blue clock marks the opening hour for the reading room.' },
    { id: 'd', text: 'A volunteer sorts returned books at the library desk.' },
    { id: 'e', text: 'The garden rain barrel collects water for seedlings.' },
    { id: 'f', text: 'A barrel stores tools near the garden gate.' },
    { id: 'g', text: 'ఈ పుస్తకం గ్రంథాలయంలో పిల్లలకు అందుబాటులో ఉంది.' },
    { id: 'h', text: 'పుస్తకం తిరిగి ఇవ్వడానికి కౌంటర్ వద్ద అడగండి.' },
    { id: 'i', text: 'A cycle wheel needs a fix at the neighborhood workshop.' },
    { id: 'j', text: 'Tea and biscuits are served after the evening concert.' }
  ],
  tuning: [
    { query: 'red clock', relevance: { a: 1, b: 2, c: 1 } },
    { query: '"red clock"', relevance: { b: 2, a: 1, c: 1 } }
  ],
  evaluation: [
    { query: 'library desk', relevance: { b: 2, d: 2 } },
    { query: 'garden rain barrel', relevance: { e: 2, f: 1 } },
    { query: 'పుస్తకం', relevance: { g: 2, h: 2 } },
    { query: 'bicycle repair', relevance: { i: 2 } }
  ]
};
if (typeof module !== 'undefined' && module.exports) module.exports = SAMPLE;
if (typeof globalThis !== 'undefined') globalThis.SAMPLE = SAMPLE;
