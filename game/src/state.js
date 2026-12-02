// Wordchain Forge — game state and scoring. One job: hold the round, the
// score, the streak and the chain rule, and turn a word into points.
import {
  GRID, MIN_WORD, ROUND_TARGETS, ROUND_TIME, TIME_BONUS_PER_WORD, TIME_MAX,
  LETTER_VALUES, lengthBonus, streakMultiplier,
} from './config.js';
import { isWord } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

export function newState() {
  return {
    screen: SCREEN_TITLE,
    round: 1,
    score: 0,
    totalScore: 0,
    best: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: ROUND_TIME,
    chainLetter: null,
    lastWord: null,
    found: [],
    foundSet: new Set(),
    wordsPlayed: 0,
    longestWord: '',
    correct: 0,
    wrong: 0,
    selection: [],
    typed: '',
    message: '',
    messageKind: '',
    messageAt: 0,
    popups: [],
    roundWon: false,
    reason: '',
  };
}

export function startRound(state, round) {
  state.screen = SCREEN_PLAY;
  state.round = round;
  state.score = 0;
  state.streak = 0;
  state.timeLeft = ROUND_TIME;
  state.chainLetter = null;
  state.lastWord = null;
  state.found = [];
  state.foundSet = new Set();
  state.selection = [];
  state.typed = '';
  state.message = `ROUND ${round} — target ${ROUND_TARGETS[round - 1]} points`;
  state.messageKind = 'info';
  state.messageAt = performance.now();
  state.popups = [];
}

// Points for a word on `tiles` at `path`, before the streak multiplier.
export function wordBasePoints(tiles, path) {
  let sum = 0;
  for (const idx of path) {
    const tile = tiles[idx];
    const value = LETTER_VALUES[tile.letter] ?? 1;
    sum += tile.gold ? value * 2 : value;
  }
  return sum + lengthBonus(path.length);
}

export function scoreWord(state, tiles, path) {
  const word = path.map((i) => tiles[i].letter).join('');
  const base = wordBasePoints(tiles, path);
  const mult = streakMultiplier(state.streak);
  const points = Math.round(base * mult);
  state.score += points;
  state.totalScore += points;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.wordsPlayed += 1;
  state.correct += 1;
  state.timeLeft = Math.min(TIME_MAX, state.timeLeft + TIME_BONUS_PER_WORD);
  state.chainLetter = word[word.length - 1];
  state.lastWord = word;
  state.found.unshift({ word, points });
  if (state.found.length > 9) state.found.pop();
  state.foundSet.add(word);
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.best = Math.max(state.best, state.totalScore);
  return { word, points, mult };
}

// Why a word is rejected: the exact line the player sees.
export function rejectReason(state, tiles, path) {
  const word = path.map((i) => tiles[i].letter).join('');
  if (path.length < MIN_WORD) return `TOO SHORT — words need ${MIN_WORD}+ letters`;
  if (state.chainLetter && word[0] !== state.chainLetter) {
    return `CHAIN BROKEN — next word must start with ${state.chainLetter}`;
  }
  if (state.foundSet.has(word)) return `${word} ALREADY FOUND — chain on from ${word[word.length - 1]}`;
  if (!isWord(word)) return `${word} IS NOT IN THE WORD BOOK`;
  return '';
}

export function gridSize() {
  return GRID;
}
