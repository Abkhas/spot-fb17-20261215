// Layout grammar of the board (LOGICAL units, always 1024x640) and the rules' tuning numbers.
// Everything drawn scales from these numbers; nothing on the HUD is hard-typed text.

export const BOARD = { w: 1024, h: 640 };

export const HEADER = {
  h: 52,
  foundSize: 30,
  pointsSize: 36,
  titleSize: 13,
};

export const PANEL = {
  w: 503,
  h: 464,
  frame: 12,
  gutter: 8,
  labelH: 18,
};

export const SCENE = {
  w: 478,
  h: 437,
  margin: 14,
};

export const FOOTER = {
  y: 528,
  h: 95,
  medallion: 70,
};

// Scoring: base by finds so far, multiplied by the streak tier.
export const SCORE = {
  base: [12, 18, 26],
  baseTierAfter: 10,
  baseTierAfter2: 20,
  streakTierAt: 3,
  multipliers: [1, 2, 3],
  missPenaltySec: 5,
};

export const STAKE = { steps: [0, 50, 100] };

// Rival lock-keeper: claims one unfound difference every interval seconds.
export const RIVAL = { firstAfter: 14, baseInterval: 11 };

// Tools: charges and price in points.
export const TOOLS = {
  hint: { charges: 3, cost: 15 },
  lens: { charges: 2, cost: 20 },
  freeze: { charges: 1, cost: 25 },
};

// LOCK FORK: the two settings of the canal lock and their exact effects.
export const LOCK = {
  open: { pointBonus: 0.15, rivalSpeed: 0.8, driftEvery: 30, label: 'OPEN LOCK' },
  closed: { pointBonus: 0, rivalSpeed: 1.25, hintCostFactor: 2, label: 'CLOSED LOCK' },
};

export const TIME = { perScene: 90 };

export const PALETTE = {
  page: '#f6efdd',
  pageEdge: '#e7dcc2',
  ink: '#22333a',
  inkSoft: '#5a6b6f',
  brass: '#c98a2b',
  gold: '#e8b23f',
  goldDeep: '#a9751f',
  red: '#c53d32',
  redDeep: '#8d2620',
  teal: '#1f6f73',
  tealDeep: '#134a4e',
  ok: '#2f8f6a',
  panelShadow: 'rgba(34, 51, 58, 0.18)',
  crest: '#f2e4c4',
};

export const FONT = {
  display: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
  body: 'Georgia, "Times New Roman", serif',
  mono: '"Cascadia Mono", Consolas, "Courier New", monospace',
};
