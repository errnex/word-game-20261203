// Wordchain Forge — everything the player sees. One job: paint the HUD, the
// board, the side panel and every screen on one 1280x800 canvas, dense and
// readable at a glance, even shrunk to a contact sheet.
import { COLORS, GRID, LETTER_VALUES, MIN_WORD, ROUND_TARGETS, ROUND_TIME } from './config.js';
import { WORDS } from './words.js';
import { W, H, tileRect, panelRect, buttonRect, inRect } from './layout.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND, SCREEN_OVER } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  ctx.fill();
  if (frac > 0) {
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bg2);
  g.addColorStop(1, COLORS.bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let x = 24; x < W; x += 48) {
    for (let y = 24; y < H; y += 48) ctx.fillRect(x, y, 3, 3);
  }
}

function drawHud(ctx, state) {
  rr(ctx, 0, 0, W, 92, 0);
  ctx.fillStyle = '#100b26';
  ctx.fill();
  text(ctx, 'WORDCHAIN FORGE', 48, 34, 30, COLORS.gold, 800);
  text(ctx, 'every word chains from the last', 48, 64, 15, COLORS.dim, 600);
  text(ctx, 'SCORE', 430, 26, 14, COLORS.dim, 700);
  text(ctx, String(state.totalScore), 430, 58, 34, COLORS.ink, 800);
  text(ctx, `BEST ${state.best}`, 560, 58, 16, COLORS.dim, 700);
  const streak = `STREAK x${(1 + Math.min(state.streak, 6) * 0.5).toFixed(2).replace(/0$/, '')}  •  ${state.streak} in a row`;
  text(ctx, 'STREAK', 700, 26, 14, COLORS.dim, 700);
  text(ctx, streak, 700, 58, 20, state.streak >= 3 ? COLORS.ember : COLORS.ink, 800);
  text(ctx, `ROUND ${state.round} / 3`, 1010, 26, 14, COLORS.dim, 700);
  const target = ROUND_TARGETS[state.round - 1];
  text(ctx, `${state.score} / ${target}`, 1010, 58, 20, COLORS.ink, 800);
  bar(ctx, 1010, 76, 220, 8, state.score / target, COLORS.green);
  const t = Math.max(0, state.timeLeft);
  // Timer lives under the HUD, full width, so it is visible at a glance.
  bar(ctx, 48, 94, W - 96, 10, t / ROUND_TIME, t <= 15 ? COLORS.red : COLORS.gold);
  text(ctx, `${Math.ceil(t)}s`, W - 40, 99, 13, t <= 15 ? COLORS.red : COLORS.gold, 800, 'right');
}

function drawGrid(ctx, game) {
  const { tiles, state } = game;
  const sel = state.selection;
  // Connecting path line under the tiles.
  if (sel.length > 1) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    sel.forEach((idx, i) => {
      const r = tileRect(idx);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
  for (let i = 0; i < GRID * GRID; i += 1) {
    const r = tileRect(i);
    const tile = tiles[i];
    const pos = sel.indexOf(i);
    const selected = pos !== -1;
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = selected ? COLORS.gold : tile.gold ? COLORS.tileGold : COLORS.tile;
    ctx.fill();
    ctx.strokeStyle = selected ? COLORS.ember : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    const ink = tile.gold && !selected ? COLORS.tileGoldInk : COLORS.tileInk;
    text(ctx, tile.letter, r.x + r.w / 2, r.y + r.h / 2 - 6, 52, ink, 800, 'center');
    text(ctx, String(LETTER_VALUES[tile.letter] ?? 1), r.x + r.w - 12, r.y + r.h - 14, 15, ink, 700, 'right');
    if (tile.gold) text(ctx, '★', r.x + 14, r.y + 14, 16, '#8a5a00', 800, 'left');
    if (selected) {
      ctx.fillStyle = COLORS.ember;
      ctx.beginPath();
      ctx.arc(r.x + r.w - 16, r.y + 16, 14, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, String(pos + 1), r.x + r.w - 16, r.y + 17, 15, '#fff', 800, 'center');
    }
  }
  // Floating score popups.
  const now = performance.now();
  game.state.popups = game.state.popups.filter((p) => now - p.at < 1400);
  for (const p of game.state.popups) {
    const age = (now - p.at) / 1400;
    ctx.globalAlpha = 1 - age;
    text(ctx, p.text, p.x, p.y - age * 46, 26, COLORS.gold, 800, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawPanel(ctx, game) {
  const p = panelRect();
  const { state } = game;
  panel(ctx, p.x, p.y, p.w, p.h);
  // Chain badge: the letter the next word must start with.
  text(ctx, 'CHAIN LETTER — next word must start with', p.x + 24, p.y + 30, 15, COLORS.dim, 700);
  if (state.chainLetter) {
    rr(ctx, p.x + 24, p.y + 46, 76, 76, 14);
    ctx.fillStyle = COLORS.ember;
    ctx.fill();
    text(ctx, state.chainLetter, p.x + 62, p.y + 86, 52, '#fff', 800, 'center');
    text(ctx, `last word: ${state.lastWord}`, p.x + 116, p.y + 72, 20, COLORS.ink, 700);
    text(ctx, `chain pays more with every link — streak x${(1 + Math.min(state.streak, 6) * 0.5).toFixed(2).replace(/0$/, '')}`, p.x + 116, p.y + 100, 14, COLORS.dim, 600);
  } else {
    rr(ctx, p.x + 24, p.y + 46, 76, 76, 14);
    ctx.fillStyle = COLORS.green;
    ctx.fill();
    text(ctx, '?', p.x + 62, p.y + 86, 52, '#fff', 800, 'center');
    text(ctx, 'First word is free — any word, 3+ letters', p.x + 116, p.y + 72, 20, COLORS.ink, 700);
    text(ctx, 'After that, every word must start with the last', p.x + 116, p.y + 100, 14, COLORS.dim, 600);
    text(ctx, 'letter of the word before it. That is the twist.', p.x + 116, p.y + 122, 14, COLORS.dim, 600);
  }
  // Current word.
  text(ctx, 'YOUR WORD', p.x + 24, p.y + 158, 15, COLORS.dim, 700);
  rr(ctx, p.x + 24, p.y + 172, p.w - 48, 56, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  const word = state.typed || '—';
  text(ctx, word, p.x + 40, p.y + 201, 34, state.typed ? COLORS.ink : COLORS.dim, 800);
  if (state.typed) {
    const preview = game.previewPoints();
    text(ctx, preview ? `worth ${preview} pts` : 'not a word yet', p.x + p.w - 40, p.y + 201, 16, preview ? COLORS.green : COLORS.red, 700, 'right');
  }
  // Buttons.
  const sb = buttonRect('submit');
  rr(ctx, sb.x, sb.y, sb.w, sb.h, 12);
  ctx.fillStyle = state.selection.length >= MIN_WORD ? COLORS.green : 'rgba(255,255,255,0.14)';
  ctx.fill();
  text(ctx, 'SUBMIT  ⏎', sb.x + sb.w / 2, sb.y + sb.h / 2 + 1, 22, state.selection.length >= MIN_WORD ? '#062b16' : COLORS.dim, 800, 'center');
  for (const name of ['clear', 'shuffle']) {
    const b = buttonRect(name);
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, name === 'clear' ? 'CLEAR' : 'SHUFFLE', b.x + b.w / 2, b.y + b.h / 2 + 1, 18, COLORS.ink, 800, 'center');
  }
  text(ctx, 'Click touching tiles, or type the word and press Enter.', p.x + 24, p.y + 384, 14, COLORS.dim, 600);
  // Found words.
  text(ctx, `WORDS FOUND THIS ROUND — ${state.found.length}`, p.x + 24, p.y + 414, 15, COLORS.dim, 700);
  if (state.found.length === 0) {
    text(ctx, 'No words yet. Find one to start the chain.', p.x + 24, p.y + 444, 16, COLORS.dim, 600);
  } else {
    state.found.slice(0, 4).forEach((f, i) => {
      text(ctx, f.word, p.x + 24, p.y + 444 + i * 24, 18, COLORS.ink, 700);
      text(ctx, `+${f.points}`, p.x + p.w - 40, p.y + 444 + i * 24, 18, COLORS.gold, 800, 'right');
    });
  }
}

function drawMessage(ctx, state) {
  if (!state.message) return;
  const age = performance.now() - state.messageAt;
  if (age > 5000 && state.messageKind !== 'info') return;
  const color = state.messageKind === 'bad' ? COLORS.red : state.messageKind === 'good' ? COLORS.green : COLORS.dim;
  text(ctx, state.message, W / 2, 668, 22, color, 800, 'center');
  text(ctx, 'Click touching tiles to spell a word  •  Type a word + Enter  •  Gold tiles ★ count double  •  Each word adds +4s', W / 2, 706, 15, COLORS.dim, 600, 'center');
}

function drawTitle(ctx, state) {
  // Decorative mini board behind the title card.
  const demo = ['W', 'O', 'R', 'D', 'C', 'H', 'A', 'I', 'N', 'G', 'A', 'M', 'E', 'S', 'F', 'U', 'N', 'P', 'L', 'A', 'Y', 'E', 'R', 'S', 'K'];
  for (let i = 0; i < 25; i += 1) {
    const r = tileRect(i);
    const inChain = i < 4; // W-O-R-D lights up gold: the chain, spelled out.
    ctx.globalAlpha = inChain ? 0.95 : 0.32;
    rr(ctx, r.x, r.y + 40, r.w, r.h, 14);
    ctx.fillStyle = inChain ? COLORS.gold : COLORS.tile;
    ctx.fill();
    ctx.globalAlpha = inChain ? 1 : 0.85;
    text(ctx, demo[i], r.x + r.w / 2, r.y + 40 + r.h / 2, 40, inChain ? '#5a3a00' : COLORS.tileInk, 800, 'center');
    ctx.globalAlpha = 1;
  }
  rr(ctx, 620, 120, 612, 500, 20);
  ctx.fillStyle = 'rgba(16,11,38,0.94)';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'WORDCHAIN', 926, 190, 64, COLORS.gold, 800, 'center');
  text(ctx, 'FORGE', 926, 252, 64, COLORS.ink, 800, 'center');
  text(ctx, `${WORDS.length} WORDS  •  3 ROUNDS  •  1 CHAIN RULE  •  GOLD TILES  •  STREAKS TO x4`, 926, 300, 16, COLORS.dim, 700, 'center');
  text(ctx, 'The twist: every word must start with the last', 926, 348, 20, COLORS.ink, 700, 'center');
  text(ctx, 'letter of the word before it. CAT → TIGER →', 926, 376, 20, COLORS.ink, 700, 'center');
  text(ctx, 'RAIN → NEST. Break the chain, lose the streak.', 926, 404, 20, COLORS.ink, 700, 'center');
  const rules = [
    '1  Click touching tiles (or type a word) to spell it.',
    '2  Words need 3+ letters and must be in the word book.',
    '3  Gold tiles ★ count double. Long words pay a bonus.',
    '4  Beat the round target before the clock runs out.',
  ];
  rules.forEach((r, i) => text(ctx, r, 660, 448 + i * 30, 18, COLORS.ink, 600));
  const b = buttonRect('start');
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();
  text(ctx, '▶  START FORGING', b.x + b.w / 2, b.y + b.h / 2 + 1, 26, '#241c00', 800, 'center');
  text(ctx, 'Mouse + keyboard  •  No install, no network  •  Best score saved', 926, 730, 15, COLORS.dim, 600, 'center');
  if (state.best > 0) text(ctx, `BEST SCORE SO FAR: ${state.best}`, 926, 100, 18, COLORS.green, 800, 'center');
}

function drawStatsPanel(ctx, state, title, lines, buttonLabel, buttonName) {
  rr(ctx, 340, 130, 600, 470, 20);
  ctx.fillStyle = 'rgba(16,11,38,0.96)';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, 640, 190, 44, COLORS.gold, 800, 'center');
  lines.forEach((line, i) => {
    text(ctx, line[0], 420, 260 + i * 40, 20, COLORS.dim, 700);
    text(ctx, line[1], 860, 260 + i * 40, 20, COLORS.ink, 800, 'right');
  });
  const b = buttonRect(buttonName);
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();
  text(ctx, buttonLabel, b.x + b.w / 2, b.y + b.h / 2 + 1, 24, '#241c00', 800, 'center');
}

export function drawGame(ctx, game) {
  const { state } = game;
  drawBackground(ctx);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state);
    return;
  }
  drawHud(ctx, state);
  drawGrid(ctx, game);
  drawPanel(ctx, game);
  drawMessage(ctx, state);
  if (state.screen === SCREEN_ROUND) {
    drawStatsPanel(ctx, state, `ROUND ${state.round} CLEAR!`, [
      ['Round score', String(state.score)],
      ['Total score', String(state.totalScore)],
      ['Words this round', String(state.wordsPlayed)],
      ['Longest word', state.longestWord || '—'],
      ['Best streak', `${state.bestStreak} in a row`],
      ['Next target', `${ROUND_TARGETS[Math.min(state.round, 2)]} points`],
    ], '▶  NEXT ROUND', 'next');
  }
  if (state.screen === SCREEN_OVER) {
    drawStatsPanel(ctx, state, state.roundWon ? 'YOU FORGED THEM ALL!' : 'TIME UP — GAME OVER', [
      ['Final score', String(state.totalScore)],
      ['Best score', String(state.best)],
      ['Words found', String(state.wordsPlayed)],
      ['Longest word', state.longestWord || '—'],
      ['Best streak', `${state.bestStreak} in a row`],
      ['Accuracy', state.correct + state.wrong === 0 ? '—' : `${Math.round((100 * state.correct) / (state.correct + state.wrong))}%`],
    ], '↻  PLAY AGAIN', 'again');
  }
}

export { inRect };
