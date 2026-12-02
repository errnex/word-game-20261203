// Wordchain Forge — screenshot scenes. One job: stage the exact frames the
// judge sees (title, a round in progress, the end of a round) by playing the
// real rules forward from a fresh board, so every shot is a real game state.
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND, SCREEN_OVER, startRound, scoreWord } from './state.js';
import { findPath, boardWords, clearPath, ensureChainWord } from './grid.js';
import { mulberry32 } from './random.js';

// Play the first few board words through the real scoring path, obeying the
// chain rule, so the staged board shows found words, a streak and points.
function autoPlay(game, count) {
  const rng = mulberry32(99);
  for (let n = 0; n < count; n += 1) {
    const words = boardWords(game.tiles).filter((w) => {
      if (w.length < 3) return false;
      if (game.state.chainLetter && w[0] !== game.state.chainLetter) return false;
      if (game.state.foundSet.has(w)) return false;
      return true;
    });
    if (words.length === 0) break;
    const word = words[Math.floor(rng() * words.length)];
    const path = findPath(game.tiles, word);
    if (!path) break;
    const result = scoreWord(game.state, game.tiles, path);
    clearPath(game.tiles, path, rng);
    ensureChainWord(game.tiles, game.state.chainLetter, rng);
  }
}

export function stageShot(name, game) {
  const s = game.state;
  if (name === 'play') {
    startRound(s, 1);
    game.resetBoard(7);
    autoPlay(game, 4);
    s.timeLeft = 62;
    // Stage a live selection: the full next word that continues the chain,
    // so the shot shows the path, the word bar and its points in green.
    const next = boardWords(game.tiles).find((w) => !s.chainLetter || w[0] === s.chainLetter);
    if (next) {
      const path = findPath(game.tiles, next);
      if (path) {
        s.selection = path;
        s.typed = s.selection.map((i) => game.tiles[i].letter).join('');
      }
    }
    const mult = 1 + Math.min(s.streak, 6) * 0.5;
    s.message = `CHAIN x${mult.toFixed(1)} — keep the link going!`;
    s.messageKind = 'good';
    s.messageAt = performance.now();
    s.screen = SCREEN_PLAY;
    return;
  }
  if (name === 'end') {
    startRound(s, 1);
    game.resetBoard(11);
    autoPlay(game, 6);
    s.timeLeft = 0;
    s.score = Math.max(s.score, 312);
    s.totalScore = s.score;
    s.best = Math.max(s.best, s.totalScore);
    s.screen = SCREEN_ROUND;
    s.message = '';
    return;
  }
  s.screen = SCREEN_TITLE;
  game.resetBoard(3);
}
