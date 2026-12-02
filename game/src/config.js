// Wordchain Forge — tuning, letter values and look. One job: every number
// and colour the rest of the game reads, so balancing is a one-file edit.
export const GRID = 5;
export const ROUND_TIME = 90;
export const ROUND_TARGETS = [150, 300, 500];
export const TIME_BONUS_PER_WORD = 4;
export const TIME_MAX = 99;
export const MIN_WORD = 3;
export const GOLD_CHANCE = 0.12;

// Scrabble-style letter values: rare letters pay, common ones are cheap.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
  L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
  W: 4, X: 8, Y: 4, Z: 10,
};

// Weighted bag for filler letters: common letters show up more often.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export const COLORS = {
  bg: '#14102a',
  bg2: '#1e1745',
  panel: '#241c52',
  panelEdge: '#3d2f7a',
  ink: '#f5efe0',
  dim: '#b9aed6',
  gold: '#ffc53d',
  ember: '#ff7a3d',
  green: '#3ddc97',
  red: '#ff5d6c',
  blue: '#5aa9ff',
  tile: '#f7f1dd',
  tileInk: '#241c3d',
  tileGold: '#ffd76a',
  tileGoldInk: '#5a3a00',
};

export function lengthBonus(len) {
  if (len >= 8) return 70;
  if (len >= 7) return 50;
  if (len >= 6) return 30;
  if (len >= 5) return 15;
  return 0;
}

// Streak multiplier: +0.5 per word in the streak, capped at x4.
export function streakMultiplier(streak) {
  return 1 + Math.min(streak, 6) * 0.5;
}
