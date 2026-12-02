// Wordchain Forge — the letter board. One job: build a board that always
// hides real words, find a path for a typed word, and refill after a clear.
import { GRID, GOLD_CHANCE, LETTER_BAG } from './config.js';
import { WORDS, isWord } from './words.js';
import { pick, shuffleInPlace } from './random.js';

const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

export function newTile(rng, letter) {
  return { letter: letter ?? pick(rng, LETTER_BAG), gold: rng() < GOLD_CHANCE };
}

// Plant a word on empty cells by a random adjacent walk; false if it
// does not fit, so the builder just tries another word or spot.
function plantWord(cells, word, rng) {
  const empties = [];
  for (let i = 0; i < GRID * GRID; i += 1) if (!cells[i]) empties.push(i);
  shuffleInPlace(rng, empties);
  for (const start of empties) {
    const path = [start];
    const used = new Set([start]);
    let ok = true;
    for (let k = 1; k < word.length; k += 1) {
      const cur = path[path.length - 1];
      const r = Math.floor(cur / GRID);
      const c = cur % GRID;
      const next = [];
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID) continue;
        const idx = nr * GRID + nc;
        if (!used.has(idx) && !cells[idx]) next.push(idx);
      }
      if (next.length === 0) { ok = false; break; }
      const chosen = pick(rng, next);
      path.push(chosen);
      used.add(chosen);
    }
    if (!ok) continue;
    for (let k = 0; k < word.length; k += 1) cells[path[k]] = word[k];
    return path;
  }
  return null;
}

export function buildGrid(rng) {
  const cells = new Array(GRID * GRID).fill(null);
  const planted = [];
  const candidates = shuffleInPlace(rng, WORDS.filter((w) => w.length >= 4 && w.length <= 6).slice());
  for (const word of candidates) {
    if (planted.length >= 4) break;
    if (plantWord(cells, word, rng)) planted.push(word);
  }
  const tiles = cells.map((letter) => newTile(rng, letter));
  return { tiles, planted };
}

// Depth-first search for an adjacent path spelling `word` (no tile reused).
export function findPath(tiles, word) {
  const path = [];
  const used = new Set();
  function dfs(pos, idx) {
    if (idx === word.length) return true;
    const r = Math.floor(pos / GRID);
    const c = pos % GRID;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID) continue;
      const n = nr * GRID + nc;
      if (used.has(n) || tiles[n].letter !== word[idx]) continue;
      used.add(n);
      path.push(n);
      if (dfs(n, idx + 1)) return true;
      path.pop();
      used.delete(n);
    }
    return false;
  }
  for (let i = 0; i < tiles.length; i += 1) {
    if (tiles[i].letter !== word[0]) continue;
    used.clear();
    path.length = 0;
    used.add(i);
    path.push(i);
    if (word.length === 1 || dfs(i, 1)) return path.slice();
  }
  return null;
}

// Every dictionary word currently spelled somewhere on the board.
export function boardWords(tiles) {
  const found = [];
  for (const word of WORDS) {
    if (findPath(tiles, word)) found.push(word);
  }
  return found;
}

// Clear the tiles at `path`, let the tiles above fall, spawn fresh letters.
export function clearPath(tiles, path, rng) {
  const cleared = new Set(path);
  for (let col = 0; col < GRID; col += 1) {
    const column = [];
    for (let row = GRID - 1; row >= 0; row -= 1) {
      const idx = row * GRID + col;
      if (!cleared.has(idx)) column.push(tiles[idx]);
    }
    while (column.length < GRID) column.push(newTile(rng));
    for (let row = GRID - 1; row >= 0; row -= 1) {
      tiles[row * GRID + col] = column[GRID - 1 - row];
    }
  }
}

export function shuffleBoard(tiles, rng) {
  const letters = tiles.map((t) => t.letter);
  shuffleInPlace(rng, letters);
  for (let i = 0; i < tiles.length; i += 1) tiles[i].letter = letters[i];
}

// The chain rule must never dead-end: after a word ends in `letter`, make
// sure the board still spells at least one word starting with it — shuffle
// the letters a few times, and if that fails, plant such a word outright.
export function ensureChainWord(tiles, letter, rng) {
  if (!letter) return true;
  const hasChain = () => boardWords(tiles).some((w) => w[0] === letter);
  if (hasChain()) return true;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    shuffleBoard(tiles, rng);
    if (hasChain()) return true;
  }
  const candidates = WORDS.filter((w) => w[0] === letter && w.length >= 4 && w.length <= 5);
  if (candidates.length === 0) return false;
  const word = pick(rng, candidates);
  const start = Math.floor(rng() * tiles.length);
  const path = [start];
  const used = new Set([start]);
  for (let k = 1; k < word.length; k += 1) {
    const cur = path[path.length - 1];
    const r = Math.floor(cur / GRID);
    const c = cur % GRID;
    const next = [];
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID) continue;
      const idx = nr * GRID + nc;
      if (!used.has(idx)) next.push(idx);
    }
    if (next.length === 0) return false;
    const chosen = pick(rng, next);
    path.push(chosen);
    used.add(chosen);
  }
  for (let k = 0; k < word.length; k += 1) {
    tiles[path[k]].letter = word[k];
    tiles[path[k]].gold = false;
  }
  return true;
}

export { isWord };
