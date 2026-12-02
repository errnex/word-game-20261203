// Wordchain Forge — game loop and actions. One job: own the canvas, the
// clock and the screen flow, and wire the state, board, input and renderer.
import { GRID, ROUND_TARGETS, ROUND_TIME, LETTER_VALUES, lengthBonus, streakMultiplier } from './config.js';
import { buildGrid, clearPath, shuffleBoard, findPath, ensureChainWord } from './grid.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND, SCREEN_OVER,
  newState, startRound, scoreWord, rejectReason,
} from './state.js';
import { mulberry32 } from './random.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { tileRect } from './layout.js';
import { stageShot } from './shots.js';
import { sfx } from './sound.js';
import { isWord } from './words.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const game = {
  state: newState(),
  tiles: [],
  rng: mulberry32((Date.now() % 2147483647) || 7),
  resetBoard(seed) {
    this.rng = mulberry32(seed);
    this.tiles = buildGrid(this.rng).tiles;
  },
  previewPoints() {
    const s = this.state;
    if (s.selection.length < 3) return 0;
    const word = s.selection.map((i) => this.tiles[i].letter).join('');
    if (!isWord(word)) return 0;
    if (s.chainLetter && word[0] !== s.chainLetter) return 0;
    if (s.foundSet.has(word)) return 0;
    return Math.round(this.basePoints(s.selection) * streakMultiplier(s.streak));
  },
  basePoints(path) {
    let sum = 0;
    for (const idx of path) {
      const tile = this.tiles[idx];
      const value = LETTER_VALUES[tile.letter] ?? 1;
      sum += tile.gold ? value * 2 : value;
    }
    return sum + lengthBonus(path.length);
  },
  flash(message, kind) {
    const s = this.state;
    s.message = message;
    s.messageKind = kind || 'bad';
    s.messageAt = performance.now();
    statusEl.textContent = message;
  },
  clearSelection() {
    this.state.selection = [];
    this.state.typed = '';
  },
  shuffle() {
    shuffleBoard(this.tiles, this.rng);
    this.clearSelection();
    this.flash('Board shuffled — the chain letter stays the same', 'info');
  },
  submitSelection() {
    const s = this.state;
    if (s.selection.length === 0) return;
    const reason = rejectReason(s, this.tiles, s.selection);
    if (reason) {
      s.wrong += 1;
      s.streak = 0;
      this.flash(reason, 'bad');
      sfx.bad();
      this.clearSelection();
      return;
    }
    const path = s.selection.slice();
    const result = scoreWord(s, this.tiles, path);
    const lastTile = tileRect(path[path.length - 1]);
    s.popups.push({ text: `+${result.points}`, x: lastTile.x + lastTile.w / 2, y: lastTile.y, at: performance.now() });
    this.flash(`${result.word} +${result.points} pts — chain x${result.mult.toFixed(2).replace(/0$/, '')}! Next word starts with ${s.chainLetter}`, 'good');
    statusEl.textContent = `${result.word}, ${result.points} points. Next word starts with ${s.chainLetter}.`;
    sfx.good();
    clearPath(this.tiles, path, this.rng);
    ensureChainWord(this.tiles, s.chainLetter, this.rng);
    this.clearSelection();
  },
  submitTyped() {
    const s = this.state;
    if (!s.typed) return;
    const path = findPath(this.tiles, s.typed);
    if (!path) {
      this.flash(`No path spells ${s.typed} on this board`, 'bad');
      sfx.bad();
      return;
    }
    s.selection = path;
    this.submitSelection();
  },
  startGame() {
    this.state.totalScore = 0;
    this.state.best = Math.max(this.state.best, 0);
    this.state.wordsPlayed = 0;
    this.state.longestWord = '';
    this.state.correct = 0;
    this.state.wrong = 0;
    this.state.bestStreak = 0;
    this.resetBoard((Date.now() % 2147483647) || 7);
    startRound(this.state, 1);
    sfx.round();
  },
  nextRound() {
    const s = this.state;
    if (s.round >= 3) {
      s.screen = SCREEN_OVER;
      s.roundWon = true;
      return;
    }
    this.resetBoard((Date.now() % 2147483647) || 7);
    startRound(s, s.round + 1);
    sfx.round();
  },
  endRound(won) {
    const s = this.state;
    s.roundWon = won;
    if (won && s.round < 3) {
      s.screen = SCREEN_ROUND;
      sfx.round();
    } else {
      s.screen = SCREEN_OVER;
      sfx.over();
    }
  },
};

// Game actions and the live loop live below; no static config table is
// needed here — letter values come from config.js directly.
attachInput(canvas, game);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const s = game.state;
  if (s.screen === SCREEN_PLAY) {
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      game.endRound(s.score >= ROUND_TARGETS[s.round - 1]);
    }
  }
  drawGame(ctx, game);
  requestAnimationFrame(frame);
}

// Screenshot mode: ?shot=start|play|end stages a real game state, then the
// frame is ready as soon as the first paint lands.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.resetBoard(7);
  stageShot(shot, game);
  drawGame(ctx, game);
  window.__shotReady = true;
} else {
  game.resetBoard(7);
  requestAnimationFrame(frame);
}
