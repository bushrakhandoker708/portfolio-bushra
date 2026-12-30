/* What the released model (phi-diagnose-v3.json) answers to the four example sentences. A test runs the model again and compares. */
export const BENCH = {
 "en": {
  "step": "energy",
  "gap": 1.6786,
  "scores": [
   [
    "energy",
    0.8639
   ],
   [
    "interval",
    -0.8147
   ],
   [
    "clarify",
    -1.2068
   ],
   [
    "stopping",
    -1.7124
   ]
  ]
 },
 "bn": {
  "step": "energy",
  "gap": 1.113,
  "scores": [
   [
    "energy",
    0.3235
   ],
   [
    "interval",
    -0.7894
   ],
   [
    "clarify",
    -0.7941
   ],
   [
    "stopping",
    -1.2542
   ]
  ]
 },
 "banglish": {
  "step": "energy",
  "gap": 1.5007,
  "scores": [
   [
    "energy",
    0.617
   ],
   [
    "interval",
    -0.8838
   ],
   [
    "clarify",
    -1.0438
   ],
   [
    "stopping",
    -1.6075
   ]
  ]
 },
 "other": {
  "step": "interval",
  "gap": 0.7516,
  "scores": [
   [
    "interval",
    0.142
   ],
   [
    "clarify",
    -0.6096
   ],
   [
    "stopping",
    -0.9087
   ],
   [
    "energy",
    -0.9142
   ]
  ]
 }
};
