// Wordchain Forge — screen geometry. One job: every rectangle the renderer
// draws and the input handler clicks, from one 1280x800 logical board, so
// mouse and paint can never disagree about where a tile is.
export const W = 1280;
export const H = 800;

export function gridRect() {
  return { x: 48, y: 108, tile: 96, gap: 10 };
}

export function tileRect(index) {
  const g = gridRect();
  const row = Math.floor(index / 5);
  const col = index % 5;
  return {
    x: g.x + col * (g.tile + g.gap),
    y: g.y + row * (g.tile + g.gap),
    w: g.tile,
    h: g.tile,
  };
}

export function tileAt(px, py) {
  const g = gridRect();
  for (let i = 0; i < 25; i += 1) {
    const r = tileRect(i);
    if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return i;
  }
  return -1;
}

export function panelRect() {
  return { x: 600, y: 108, w: 632, h: 520 };
}

export function buttonRect(name) {
  const p = panelRect();
  if (name === 'submit') return { x: p.x + 16, y: p.y + 300, w: 300, h: 56 };
  if (name === 'clear') return { x: p.x + 332, y: p.y + 300, w: 132, h: 56 };
  if (name === 'shuffle') return { x: p.x + 480, y: p.y + 300, w: 136, h: 56 };
  if (name === 'start') return { x: 440, y: 636, w: 400, h: 64 };
  if (name === 'next') return { x: 440, y: 620, w: 400, h: 64 };
  if (name === 'again') return { x: 440, y: 620, w: 400, h: 64 };
  return null;
}

export function inRect(px, py, r) {
  return r && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}
