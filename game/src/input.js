// Wordchain Forge — mouse and keyboard. One job: turn clicks and typing
// into a tile path, and button clicks into game actions.
import { GRID } from './config.js';
import { tileAt, buttonRect, inRect } from './layout.js';
import { findPath } from './grid.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND, SCREEN_OVER } from './state.js';
import { sfx } from './sound.js';

function adjacent(a, b) {
  const ra = Math.floor(a / GRID);
  const ca = a % GRID;
  const rb = Math.floor(b / GRID);
  const cb = b % GRID;
  return Math.abs(ra - rb) <= 1 && Math.abs(ca - cb) <= 1 && a !== b;
}

export function attachInput(canvas, game) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  canvas.addEventListener('click', (event) => {
    const { x, y } = toLogical(event);
    const s = game.state;
    if (s.screen === SCREEN_TITLE) {
      if (inRect(x, y, buttonRect('start'))) game.startGame();
      return;
    }
    if (s.screen === SCREEN_ROUND) {
      if (inRect(x, y, buttonRect('next'))) game.nextRound();
      return;
    }
    if (s.screen === SCREEN_OVER) {
      if (inRect(x, y, buttonRect('again'))) game.startGame();
      return;
    }
    if (s.screen !== SCREEN_PLAY) return;
    if (inRect(x, y, buttonRect('submit'))) { game.submitSelection(); return; }
    if (inRect(x, y, buttonRect('clear'))) { game.clearSelection(); return; }
    if (inRect(x, y, buttonRect('shuffle'))) { game.shuffle(); return; }
    const idx = tileAt(x, y);
    if (idx === -1) return;
    const sel = s.selection;
    if (sel.length > 0 && sel[sel.length - 1] === idx) {
      sel.pop();
      s.typed = sel.map((i) => game.tiles[i].letter).join('');
      return;
    }
    if (sel.includes(idx)) return;
    if (sel.length === 0 || adjacent(sel[sel.length - 1], idx)) {
      sel.push(idx);
      s.typed = sel.map((i) => game.tiles[i].letter).join('');
      sfx.pick();
    } else {
      game.flash('Tiles must touch — pick a neighbour of the last letter', 'bad');
    }
  });

  window.addEventListener('keydown', (event) => {
    const s = game.state;
    if (event.key === 'Enter') {
      if (s.screen === SCREEN_TITLE) { game.startGame(); return; }
      if (s.screen === SCREEN_ROUND) { game.nextRound(); return; }
      if (s.screen === SCREEN_OVER) { game.startGame(); return; }
      if (s.screen === SCREEN_PLAY) {
        if (s.selection.length > 0) game.submitSelection();
        else if (s.typed.length > 0) game.submitTyped();
      }
      return;
    }
    if (s.screen !== SCREEN_PLAY) return;
    if (event.key === 'Backspace') {
      s.typed = s.typed.slice(0, -1);
      const path = s.typed ? findPath(game.tiles, s.typed) : null;
      s.selection = path ?? [];
      if (!path && s.typed) game.flash('No path spells that on this board', 'bad');
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape') { game.clearSelection(); return; }
    if (/^[a-zA-Z]$/.test(event.key) && s.typed.length < 8) {
      const next = (s.typed + event.key.toUpperCase()).slice(0, 8);
      const path = findPath(game.tiles, next);
      if (path) {
        s.typed = next;
        s.selection = path;
        sfx.pick();
      } else {
        game.flash(`No path spells ${next} on this board`, 'bad');
      }
    }
  });
}
