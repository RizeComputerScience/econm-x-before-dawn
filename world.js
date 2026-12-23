// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// world.js: the bakery seen from a raised front-on camera. The back wall (windows, clock, the
// corkboard) stands WALL tiles tall above floor row 0; ovens stand against it. Everything that
// stands on the floor is drawn in order of where its feet are. Uses draw.js for the figures.
'use strict';

const WALL = 2.7;        // back wall height, tiles
const WORLD_ROWS = 11;   // wall + 8 floor rows + a margin, tiles: sets the tile size
const VAN_COLS = 3.4;    // the yard outside the dock, tiles: room for the whole van

const W = {
  wx(x) { return x * G.T; },
  wy(y) { return (WALL + y) * G.T; },
  cols() { return Bakery.PREMISES[G.layout().premises].cols; },
  rows() { return Bakery.PREMISES[G.layout().premises].rows; },
  width() { return (W.cols() + VAN_COLS) * G.T; },
  height() { return (WALL + W.rows() + 0.3) * G.T; },
  // where a baker's feet are, in world px
  feet(b, a) {
    const x = b.px + (b.x - b.px) * a, y = b.py + (b.y - b.py) * a;
    return [W.wx(x) + G.T / 2, W.wy(y) + G.T * 0.78];
  },
  // a world point to a tile
  tileAt(px, py) { return [Math.floor(px / G.T), Math.floor(py / G.T - WALL)]; },
};

// Lease day: the roof lifted off. Daylight from above, the cut ends of the rafters along the top
// of the wall, the sky showing through.
function roofOff(c, t) {
  const T = G.T, wW = (W.cols() + VAN_COLS) * T, h = T * 0.34;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd0f0'); g.addColorStop(1, '#d6ecf6');
  c.fillStyle = g; c.fillRect(0, 0, wW, h);
  c.fillStyle = '#fff'; [[0.15, 0.12], [0.5, 0.2], [0.8, 0.1]].forEach(([fx, fy], k) => { const cx = ((fx * wW + t * 8 * (k + 1)) % (wW + 80)) - 40; ell(c, cx, fy * T + 6, T * 0.5, T * 0.09); c.fill(); ell(c, cx + T * 0.25, fy * T + 3, T * 0.3, T * 0.08); c.fill(); });
  c.fillStyle = '#7a4a2a'; c.fillRect(0, h - 6, wW, 8); c.strokeStyle = INK; c.lineWidth = 2.5; c.strokeRect(-2, h - 6, wW + 4, 8);
  for (let x = T * 0.5; x < wW; x += T * 1.2) { rr(c, x, h - 12, T * 0.22, 18, 2); fillStroke(c, '#9a6a44', 2); c.fillStyle = '#c99a68'; c.fillRect(x + 3, h - 9, T * 0.22 - 6, 4); }
  // sunlight falling in
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let x = T * 1.5; x < W.cols() * T; x += T * 4) { const sg = c.createLinearGradient(0, h, 0, W.wy(W.rows())); sg.addColorStop(0, 'rgba(255,250,220,0.16)'); sg.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = sg; c.beginPath(); c.moveTo(x, h); c.lineTo(x + T * 1.4, h); c.lineTo(x + T * 2.6, W.wy(W.rows())); c.lineTo(x + T * 0.6, W.wy(W.rows())); c.closePath(); c.fill(); }
  c.restore();
}

// light: 0 night, 1 day; dawn: 0..1 how far the sky has turned
function skyColors(light, dawn) {
  if (light >= 1) return ['#8fc4ea', '#cfe6f2'];
  const top = dawn < 0.5 ? '#0b1033' : dawn < 0.8 ? '#3a2d6a' : '#6a4a8a';
  const bot = dawn < 0.5 ? '#1c2458' : dawn < 0.8 ? '#c0607a' : '#f0a070';
  return [top, bot];
}

function wallSlots() {
  const ovens = G.layout().items.filter(i => Bakery.isOven(i)).map(i => [i.x, i.x + Bakery.TYPES[i.type].w]);
  const out = [];
  for (let wx0 = 0.6; wx0 + 2 < W.cols(); wx0 += 3.4) if (!ovens.some(([a, b]) => wx0 + 2 > a - 0.2 && wx0 < b + 0.2)) out.push(wx0);
  return out;
}
function drawWall(c, t, light, dawn) {
  const T = G.T, wW = W.cols() * T, top = 0, h = WALL * T;
  // plaster and the tiled dado
  c.fillStyle = light ? PAL.wall : '#cdb894'; c.fillRect(0, top, wW, h);
  c.fillStyle = '#f1ece0'; c.fillRect(0, h - T * 0.9, wW, T * 0.9);
  c.strokeStyle = PAL.tileLine; c.lineWidth = 1;
  for (let y = h - T * 0.9; y < h; y += T * 0.3) { c.beginPath(); c.moveTo(0, y); c.lineTo(wW, y); c.stroke(); }
  for (let x = 0; x < wW; x += T * 0.3) { c.beginPath(); c.moveTo(x, h - T * 0.9); c.lineTo(x, h); c.stroke(); }
  c.fillStyle = PAL.trim; c.fillRect(0, h - T * 0.95, wW, T * 0.08);
  // a few bare bricks
  c.fillStyle = 'rgba(160,80,50,0.35)';
  [[1.2, 0.4], [7.3, 0.25], [11.6, 0.5], [16.4, 0.35]].forEach(([bx, by]) => {
    if (bx * T > wW - T) return;
    for (let i = 0; i < 3; i++) c.fillRect(bx * T + (i % 2) * T * 0.18, by * T + i * T * 0.14, T * 0.34, T * 0.11);
  });
  // windows between the ovens
  const sky = skyColors(light, dawn);
  const slots = wallSlots();
  for (const wx0 of slots) {
    const x = wx0 * T, y = T * 0.35, w = T * 1.9, wh = T * 1.25;
    rr(c, x - 4, y - 4, w + 8, wh + 8, 4); fillStroke(c, '#5a3a26', 3);
    const g = c.createLinearGradient(0, y, 0, y + wh); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    c.fillStyle = g; c.fillRect(x, y, w, wh);
    // rooftops across the street
    c.fillStyle = light ? '#7d93a8' : dawn > 0.6 ? '#4a3a60' : '#151a3c';
    c.beginPath(); c.moveTo(x, y + wh);
    for (let k = 0; k <= 6; k++) c.lineTo(x + k * w / 6, y + wh - T * (0.25 + 0.18 * ((k * 7 + Math.round(wx0)) % 3)));
    c.lineTo(x + w, y + wh); c.closePath(); c.fill();
    if (!light) {
      c.fillStyle = '#ffe9a0';
      for (let k = 0; k < 3; k++) c.fillRect(x + w * (0.15 + k * 0.3), y + wh - T * 0.16, 3, 4);
      if (dawn < 0.6) { c.fillStyle = '#fff'; for (let k = 0; k < 5; k++) c.fillRect(x + ((k * 37 + wx0 * 13) % w), y + ((k * 23) % (wh * 0.5)), 2, 2); }
    }
    if (wx0 < 1 && !light && dawn < 0.7) { c.fillStyle = '#fff6d0'; ell(c, x + w * 0.75, y + wh * 0.3, T * 0.13, T * 0.13); c.fill(); c.fillStyle = sky[0]; ell(c, x + w * 0.79, y + wh * 0.26, T * 0.12, T * 0.12); c.fill(); }
    c.strokeStyle = '#5a3a26'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + wh); c.moveTo(x, y + wh / 2); c.lineTo(x + w, y + wh / 2); c.stroke();
    rr(c, x - 8, y + wh + 2, w + 16, 7, 2); fillStroke(c, '#8a5c3c', 2.5);
  }
  // the clock, top left, showing the night's time
  const cx = T * 0.45, cy = T * 0.5, r = T * 0.3;
  ell(c, cx, cy, r, r); fillStroke(c, '#fbf7ee', 3);
  const mins = G.s ? 22 * 60 + G.s.t : 10 * 60;
  const hA = ((mins / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2, mA = (mins % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  c.strokeStyle = INK; c.lineCap = 'round';
  c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(hA) * r * 0.5, cy + Math.sin(hA) * r * 0.5); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(mA) * r * 0.8, cy + Math.sin(mA) * r * 0.8); c.stroke();
  wallDecor(c, t, light);
}
// What hangs on the back wall between the windows and the ovens: a rail of pans, a shelf with
// jars and a radio, a pipe along the top. A bakery someone works in.
function wallSpans() {
  const T = G.T, cols = W.cols(), busy = [];
  G.layout().items.filter(i => Bakery.isOven(i)).forEach(i => busy.push([i.x - 0.15, i.x + Bakery.TYPES[i.type].w + 0.15]));
  wallSlots().forEach(x => busy.push([x - 0.3, x + 2.3]));
  busy.push([0, 0.9]); // the clock
  busy.sort((p, q) => p[0] - q[0]);
  const out = []; let at = 0;
  busy.forEach(([a, b]) => { if (a - at >= 1.6) out.push([at, a]); at = Math.max(at, b); });
  if (cols - at >= 1.6) out.push([at, cols]);
  return out;
}
function wallDecor(c, t, light) {
  const T = G.T, cols = W.cols();
  // a pipe along the top of the wall
  c.fillStyle = '#7d8a96'; c.fillRect(0, T * 0.12, cols * T, T * 0.09); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-2, T * 0.12, cols * T + 4, T * 0.09);
  for (let x = T * 1.5; x < cols * T; x += T * 3) { c.fillStyle = '#5c6874'; c.fillRect(x, T * 0.08, T * 0.1, T * 0.17); }
  const spans = wallSpans().sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
  const [pans, shelf] = [spans[0], spans[1]];
  if (pans) {
    const x0 = (pans[0] + pans[1]) / 2 * T - T * 0.85, y = T * 0.7;
    c.fillStyle = '#5a3a26'; c.fillRect(x0, y, T * 1.7, T * 0.06);
    [[0.15, 0.22, '#c87a3a'], [0.62, 0.3, '#b9c3cc'], [1.15, 0.2, '#c87a3a']].forEach(([dx, r, col], k) => {
      const px = x0 + dx * T + r * T, sw = Math.sin(t * 1.3 + k) * 0.02;
      c.save(); c.translate(px, y + T * 0.03); c.rotate(sw);
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, T * 0.14); c.stroke();
      rr(c, -T * 0.03, T * 0.1, T * 0.06, T * 0.22, 2); fillStroke(c, '#5a3a26', 1.5);
      ell(c, 0, T * 0.32 + r * T, r * T, r * T); fillStroke(c, col, 2.5);
      ell(c, -r * T * 0.3, T * 0.32 + r * T * 0.7, r * T * 0.35, r * T * 0.25); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
      c.restore();
    });
  }
  if (shelf) {
    const x = (shelf[0] + shelf[1]) / 2 * T - T * 0.85, y = T * 1.55;
    rr(c, x, y, T * 1.7, T * 0.1, 2); fillStroke(c, '#8a5c3c', 2);
    [[0.15, '#e8c27a'], [0.42, '#c9d3dd']].forEach(([dx, col]) => { rr(c, x + dx * T, y - T * 0.32, T * 0.22, T * 0.32, 4); fillStroke(c, col, 2); rr(c, x + dx * T - 2, y - T * 0.38, T * 0.22 + 4, T * 0.08, 2); fillStroke(c, '#8a5c3c', 1.5); });
    // the radio, with notes when the night is on
    rr(c, x + T * 0.78, y - T * 0.42, T * 0.7, T * 0.42, 6); fillStroke(c, '#c8553d', 2.5);
    ell(c, x + T * 0.98, y - T * 0.21, T * 0.12, T * 0.12); fillStroke(c, '#f0e0c0', 2);
    c.fillStyle = INK; c.fillRect(x + T * 1.18, y - T * 0.3, T * 0.2, T * 0.05); c.fillRect(x + T * 1.18, y - T * 0.2, T * 0.2, T * 0.05);
    if (G.s && !G.paused && !G.muted) for (let k = 0; k < 2; k++) { const ph = (t * 0.7 + k * 0.5) % 1; c.globalAlpha = 1 - ph; c.fillStyle = INK; ell(c, x + T * (1.3 + k * 0.2) + Math.sin(ph * 6) * 4, y - T * (0.55 + ph * 0.5), 3, 2.4); c.fill(); c.fillRect(x + T * (1.3 + k * 0.2) + Math.sin(ph * 6) * 4 + 2, y - T * (0.55 + ph * 0.5) - 9, 1.5, 9); c.globalAlpha = 1; }
  }
  // a plant on the first window's sill
  const w0 = wallSlots()[0];
  if (w0 != null) { const px = (w0 + 0.35) * T, py = T * 0.35 + T * 1.25 + 2; rr(c, px - T * 0.1, py - T * 0.18, T * 0.2, T * 0.18, 3); fillStroke(c, '#c8553d', 2); c.fillStyle = '#5fb06a'; c.strokeStyle = INK; c.lineWidth = 1.5; [-0.5, 0, 0.5].forEach(a => { c.save(); c.translate(px, py - T * 0.18); c.rotate(a); ell(c, 0, -T * 0.13, T * 0.05, T * 0.13); c.fill(); c.stroke(); c.restore(); }); }
}

// Things on the floor that are not equipment: sacks, a mop and bucket, bread crates, a stack of
// trays. Each sits on a tile no equipment uses, so lease day never buries one.
const DECOR = [['sacks', 0.15, 0.25], ['crates', 12.4, 6.3], ['bucket', 2.7, 7.2], ['sacks2', 13.2, 7.4], ['break', 6.6, 6.4]];
function decorDrawables(out) {
  const T = G.T, L = G.layout(), P = Bakery.PREMISES[L.premises];
  DECOR.forEach(([kind, dx, dy]) => {
    const x = kind === 'sacks2' || kind === 'crates' || kind === 'trays' ? dx - 14 + P.cols : dx;
    const tx = Math.floor(x), ty = Math.floor(dy);
    if (L.items.some(it => { const ty2 = Bakery.TYPES[it.type]; return tx >= it.x - 0.2 && tx < it.x + ty2.w && ty >= it.y - 1 && ty <= it.y + ty2.h; })) return;
    const px = W.wx(x), py = W.wy(dy) + T * 0.7;
    out.push({ y: py, draw: () => decor(G.ctx, kind, px, py, T) });
  });
}
function decor(c, kind, x, y, T) {
  if (kind === 'sacks' || kind === 'sacks2') { sack(c, x + T * 0.35, y - T * 0.25, T * 0.6); sack(c, x + T * 0.85, y - T * 0.2, T * 0.55); sack(c, x + T * 0.6, y - T * 0.6, T * 0.55); }
  else if (kind === 'bucket') {
    c.strokeStyle = '#8a5c3c'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + T * 0.5, y - T * 0.3); c.lineTo(x + T * 0.95, y - T * 1.3); c.stroke();
    c.beginPath(); c.moveTo(x + T * 0.18, y - T * 0.42); c.lineTo(x + T * 0.26, y); c.lineTo(x + T * 0.66, y); c.lineTo(x + T * 0.74, y - T * 0.42); c.closePath(); fillStroke(c, '#3f7fb0', 2.5);
    ell(c, x + T * 0.46, y - T * 0.42, T * 0.28, T * 0.07); fillStroke(c, '#cfe4f2', 2);
  } else if (kind === 'crates') breadCrates(c, x, y, T);
  else if (kind === 'break') { // the crew's break table: two mugs, a plate of rolls, a stool
    rr(c, x + T * 1.05, y - T * 0.34, T * 0.34, T * 0.12, 3); fillStroke(c, '#8a5c3c', 2); c.fillStyle = PAL.woodDark; c.fillRect(x + T * 1.12, y - T * 0.22, 4, T * 0.22); c.fillRect(x + T * 1.32 - 4, y - T * 0.22, 4, T * 0.22);
    ell(c, x + T * 0.4, y - T * 0.55, T * 0.5, T * 0.2); fillStroke(c, '#b5845a', 2.5);
    c.fillStyle = PAL.woodDark; c.fillRect(x + T * 0.37, y - T * 0.45, 6, T * 0.45);
    ell(c, x + T * 0.4, y, T * 0.22, T * 0.06); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fill();
    [[0.12, '#e8584a'], [0.62, '#4b8fd8']].forEach(([dx, col]) => { rr(c, x + dx * T, y - T * 0.78, T * 0.16, T * 0.2, 3); fillStroke(c, col, 1.8); });
    ell(c, x + T * 0.4, y - T * 0.6, T * 0.18, T * 0.06); fillStroke(c, '#fbf7ee', 1.5); loaf(c, x + T * 0.34, y - T * 0.66, T * 0.14); loaf(c, x + T * 0.47, y - T * 0.65, T * 0.14);
  }
  else if (kind === 'trays') { for (let k = 0; k < 4; k++) { rr(c, x, y - T * 0.1 - k * T * 0.08, T * 0.8, T * 0.08, 2); fillStroke(c, PAL.steel, 1.8); } }
}

function worldBottom() { return Math.max(W.height(), G.view.h + 2); }
function drawFloor(c, light) {
  const T = G.T, cols = W.cols(), rows = W.rows(), y0 = W.wy(0), yEnd = worldBottom();
  // wooden boards, staggered, with grain and the odd knot; past the last row the floor runs on
  const nRows = Math.ceil((yEnd - y0) / T);
  for (let y = 0; y < nRows; y++) {
    for (let x = 0; x < cols; x++) {
      const h = (x * 7 + y * 13) % 5;
      c.fillStyle = ['#a87b55', '#b0835c', '#a57752', '#ad8059', '#a97c56'][h];
      c.fillRect(x * T, y0 + y * T, T, T);
      c.strokeStyle = 'rgba(90,55,30,0.18)'; c.lineWidth = 1;
      for (let g = 1; g < 3; g++) { const gy = y0 + y * T + g * T / 3 + ((x + g) % 2) * 3; c.beginPath(); c.moveTo(x * T + 4, gy); c.quadraticCurveTo(x * T + T / 2, gy + 2, x * T + T - 4, gy); c.stroke(); }
      if ((x * 11 + y * 5) % 9 === 0) { ell(c, x * T + T * 0.7, y0 + y * T + T * 0.4, 3, 2); c.fillStyle = 'rgba(90,55,30,0.35)'; c.fill(); }
    }
    c.strokeStyle = 'rgba(70,40,20,0.4)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, y0 + y * T); c.lineTo(cols * T, y0 + y * T); c.stroke();
    for (let x = (y % 2) * 0.5; x < cols; x += 1) { c.beginPath(); c.moveTo(x * T, y0 + y * T); c.lineTo(x * T, y0 + (y + 1) * T); c.stroke(); }
  }
  // a shadow where the wall meets the floor
  const sg = c.createLinearGradient(0, y0, 0, y0 + T * 0.5); sg.addColorStop(0, 'rgba(40,20,10,0.35)'); sg.addColorStop(1, 'rgba(40,20,10,0)');
  c.fillStyle = sg; c.fillRect(0, y0, cols * T, T * 0.5);
  // flagstones in front of each oven: the hearth
  G.layout().items.forEach(it => { if (Bakery.isOven(it)) hearth(c, W.wx(it.x), y0, Bakery.TYPES[it.type].w * T, T); });
  // flour scuffs and footprints
  c.fillStyle = 'rgba(255,255,255,0.09)';
  for (let k = 0; k < 9; k++) { ell(c, ((k * 53) % cols + 0.5) * T, y0 + ((k * 31) % rows + 0.5) * T, T * 0.5, T * 0.18); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.16)';
  for (let k = 0; k < 14; k++) { const fx = (2 + k * 0.55) * T, fy = y0 + (rows - 1.6 - Math.sin(k * 0.7) * 1.2) * T; ell(c, fx, fy + (k % 2) * 6, 4, 2.4); c.fill(); }
  // the staff door, bottom left: a mat and a frame on the side wall
  const d = Bakery.doorTile(Bakery.PREMISES[G.layout().premises]);
  rr(c, d[0] * T + 4, y0 + d[1] * T + T * 0.15, T * 0.8, T * 0.7, 6); fillStroke(c, '#6a8a5a', 2.5);
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(d[0] * T + 10, y0 + d[1] * T + T * (0.15 + k * 0.17)); c.lineTo(d[0] * T + T * 0.75, y0 + d[1] * T + T * (0.15 + k * 0.17)); c.stroke(); }
  // the dock: hazard stripes on the right wall's opening
  const dk = Bakery.dockTiles(Bakery.PREMISES[G.layout().premises]);
  const dx = cols * T, dy0 = W.wy(dk[0][1] - 0.6), dy1 = W.wy(dk[1][1] + 1.2);
  c.save(); c.beginPath(); c.rect(dx - T * 0.2, dy0, T * 0.4, dy1 - dy0); c.clip();
  c.fillStyle = INK; c.fillRect(dx - T * 0.2, dy0, T * 0.4, dy1 - dy0);
  for (let y = dy0 - T; y < dy1; y += T * 0.4) { c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(dx - T, y); c.lineTo(dx + T, y + T * 0.8); c.lineTo(dx + T, y + T); c.lineTo(dx - T, y + T * 0.2); c.fill(); }
  c.restore();
}
function hearth(c, x, y0, w, T) {
  const d = T * 1.25;
  c.save();
  c.beginPath(); c.moveTo(x - T * 0.25, y0); c.lineTo(x + w + T * 0.25, y0); c.lineTo(x + w + T * 0.45, y0 + d); c.lineTo(x - T * 0.45, y0 + d); c.closePath();
  c.fillStyle = '#8c857f'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(42,28,44,0.6)'; c.stroke(); c.clip();
  for (let r = 0; r < 3; r++) for (let k = -1; k < w / (T * 0.55) + 2; k++) {
    const sx = x - T * 0.4 + k * T * 0.55 + (r % 2) * T * 0.27, sy = y0 + r * d / 3;
    rr(c, sx + 2, sy + 2, T * 0.5, d / 3 - 4, 5); c.fillStyle = ((k + r) % 3) ? '#9a938c' : '#a8a099'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(42,28,44,0.35)'; c.stroke();
  }
  c.restore();
}

// Things that stand on the floor, sorted by their feet.
function worldDrawables(t, a) {
  const T = G.T, out = [];
  const L = G.layout(), s = G.s;
  const items = s ? s.items : L.items.map((o, i) => ({ i, type: o.type, x: o.x, y: o.y }));
  items.forEach((it, idx) => {
    const ty = Bakery.TYPES[it.type];
    const foot = W.wy(it.y + ty.h);
    out.push({ y: foot - 1, draw: () => drawItem(it, idx, t) });
  });
  if (s) {
    // at dawn everyone called tonight comes back for the photo, as the dawn board lists them all
    s.bakers.forEach(b => { if (!b.gone || G.scene === 'dawn') { const f = W.feet(b, a); out.push({ y: f[1], draw: () => drawBakerAt(b, f, t) }); } });
    const cat = s.cat;
    if (!cat.nap) out.push({ y: W.wy(cat.y) + T * 0.8, draw: () => catFig(G.ctx, W.wx(cat.x) + T / 2, W.wy(cat.y) + T * 0.8, T, Math.abs(cat.tx - cat.x) + Math.abs(cat.ty - cat.y) > 0.05 ? 'walk' : 'sit', t, cat.tx >= cat.x ? 1 : -1) });
  } else if (G.scene === 'lease' || G.scene === 'title' || G.scene === 'end') {
    const P = Bakery.PREMISES[L.premises];
    out.push({ y: W.wy(P.rows - 2) + T * 0.8, draw: () => catFig(G.ctx, W.wx(3.5), W.wy(P.rows - 2) + T * 0.8, T, 'sit', t, 1) });
  }
  decorDrawables(out);
  out.sort((p, q) => p.y - q.y);
  return out;
}

function drawItem(it, idx, t) {
  const c = G.ctx, T = G.T, x = W.wx(it.x), y = W.wy(it.y);
  const lease = G.scene === 'lease';
  if (lease && G.lease && G.lease.drag && G.lease.drag.idx === idx) return; // being moved
  if (it.type === 'oven' || it.type === 'bigoven') drawOven(c, x, y, T, G.s ? it : null, it.type === 'bigoven', t, !lease);
  else if (it.type === 'bench' || it.type === 'mixer') drawBench(c, x, y, T, G.s ? it : null, it.type === 'mixer', G.s && !G.paused ? t : 0);
  else drawRack(c, x, y, T, G.s ? it : null, it.type, t);
  if (G.s && it.type === 'cool' || G.s && it.type === 'prove') {
    // the cat asleep on a rack
    const cat = G.s.cat;
    if (cat.nap && cat.nap.item === it.i) {
      catFig(c, x + T / 2, y + T * 0.85 - T * 1.75 + (T * 1.67) * (1 - (cat.nap.slot + 0.5) / it.slots.length), T * 0.85, 'nap', t);
    }
  }
  if (G.s && Bakery.isOven(it) && it.queue && it.queue.length > 1) {
    // a crowd at the door shows on the oven's number plate
  }
  if (lease) leaseItemOverlay(it, idx, x, y, t);
}

function bakerPose(b, t) {
  const k = b.task, moving = Math.abs(b.x - b.px) + Math.abs(b.y - b.py) > 0.001;
  const carry = b.carry ? (b.carry.st === 'baked' || b.carry.st === 'cooling' ? 'hot' : b.carry.st === 'cooled' ? 'baked' : b.carry.st) : null;
  return {
    t: t + b.id * 0.37, walk: moving && !G.paused, carry, face: b.face || 1,
    mood: G.s.over ? 1 : b.mood > 0.6 ? 0 : 1, mix: k && k.type === 'mix' && k.phase === 'mixing' && !G.paused,
    idle: !k, yawn: !k && Math.sin(t * 0.8 + b.id) > 0.85,
    lift: G.drag && G.drag.id === b.id,
  };
}

const BAKER_SCALE = 1.4; // bakers drawn a size up from a tile, so faces read
// At dawn the crew gathers in front of the oven: cheering on a good night, glum on a loss.
function dawnSpot(b) {
  const on = G.s.bakers, i = on.indexOf(b);
  if (i < 0) return null;
  const oven = G.s.items.find(it => Bakery.isOven(it));
  const cx = oven ? oven.x + Bakery.TYPES[oven.type].w / 2 - 0.5 : W.cols() / 2;
  const n = on.length, gap = Math.min(1.15, 6 / Math.max(1, n));
  return [cx + (i - (n - 1) / 2) * gap, 1.35 + (i % 2) * 0.35];
}
function drawBakerAt(b, f, t) {
  const c = G.ctx, T = G.T, S = T * BAKER_SCALE;
  let [x, y] = f;
  const pose = bakerPose(b, t);
  if (G.scene === 'dawn') {
    const sp = dawnSpot(b); if (!sp) return;
    const k = Math.min(1, G.sceneT / 0.9), e = k * k * (3 - 2 * k);
    x += (W.wx(sp[0]) + T / 2 - x) * e; y += (W.wy(sp[1]) + T * 0.78 - y) * e;
    const good = G.receipt && G.receipt.left > 0;
    pose.walk = k < 1; pose.carry = null; pose.idle = false; pose.yawn = false;
    pose.cheer = good && k >= 1; pose.mood = good ? 1 : 0; pose.face = 1;
    if (pose.cheer) y -= Math.abs(Math.sin(t * 6 + b.id)) * T * 0.12;
  }
  if (G.drag && G.drag.id === b.id && G.drag.moved) { x = G.drag.wx; y = G.drag.wy + T * 0.35; }
  if (G.sel === b.id) { c.save(); c.globalAlpha = 0.85; ell(c, x, y, T * 0.5, T * 0.18); c.strokeStyle = PAL.teal; c.lineWidth = 3; c.stroke(); c.restore(); }
  c.save(); if (b.leaving && G.scene !== 'dawn') c.globalAlpha = 0.75;
  bakerFig(c, x, y, S, b.look, pose);
  c.restore();
  if (G.scene === 'dawn') return;
  // bubbles: waiting at the oven door with a tray, or standing about with nothing to do
  const k = b.task, by = y - S * 1.22;
  if (b.leaving) { bubble(c, x + T * 0.25, by, T * 0.34, () => doorIcon(c, 0, 0, T * 0.34)); return; }
  if (k && k.phase === 'queue' && b.waitT > 2) bubble(c, x + T * 0.25, by, T * 0.34, () => hourglass(c, 0, 0, T * 0.28), b.waitT > 12 ? PAL.red : null);
  else if (!k && b.idleT > 0 && G.s.t - b.inT > 3) bubble(c, x + T * 0.25, by, T * 0.34, () => { txt(c, 'Zz', 0, 1, T * 0.26, '#4b5a8a'); });
  // a baker whose loaves tonight will not pay their wage: a red coin, falling
  if (G.chalk && (G.scene === 'night' || G.scene === 'dusk')) {
    const on = Bakery.onFloor(G.s), i = on.indexOf(b);
    if (i >= 0 && chalkState(G.chalk.bars[i], G.chalk.wageLine) === 'under') {
      const ph = (t * 0.9 + b.id * 0.3) % 1;
      c.save(); c.globalAlpha = 0.95 - ph * 0.5;
      const cx = x - T * 0.38, cy = y - S * 1.12 + ph * T * 0.25;
      ell(c, cx, cy, T * 0.15, T * 0.15); fillStroke(c, PAL.red, 2);
      c.fillStyle = '#fff'; c.fillRect(cx - T * 0.08, cy - T * 0.02, T * 0.16, T * 0.045);
      c.restore();
    }
  }
  if (b.knack && G.showKnacks) knackIcon(c, x - T * 0.4, y - T * 0.22, T * 0.3, b.knack);
}

function bubble(c, x, y, s, inner, ring) {
  c.save(); c.translate(x, y);
  rr(c, -s * 0.7, -s * 0.6, s * 1.4, s * 1.2, s * 0.3); fillStroke(c, '#fff', 2.5, ring || INK);
  c.beginPath(); c.moveTo(-s * 0.25, s * 0.55); c.lineTo(-s * 0.45, s * 0.95); c.lineTo(0, s * 0.58); c.closePath(); fillStroke(c, '#fff', 2.5, ring || INK);
  c.fillStyle = '#fff'; c.fillRect(-s * 0.3, s * 0.45, s * 0.35, s * 0.15);
  inner();
  c.restore();
}

// Outside the dock: the street at night (sky, the shop's brick front, a lamp post, crates),
// the van backed up to the dock filling with trays; at dawn it drives off.
function drawYard(c, t) {
  const T = G.T, cols = W.cols(), dx = cols * T, yw = VAN_COLS * T, yEnd = worldBottom();
  const light = G.scene === 'lease' ? 1 : 0;
  const dawn = G.scene === 'dawn' ? 1 : G.s ? Math.max(0, (G.s.t / G.s.end - 0.55) / 0.45) : 0;
  const dk = Bakery.dockTiles(Bakery.PREMISES[G.layout().premises]);
  const dy0 = W.wy(dk[0][1] - 0.6), dy1 = W.wy(dk[1][1] + 1.2);
  c.save(); c.beginPath(); c.rect(dx, 0, yw + T * 2, yEnd); c.clip();
  // the sky over the rooftops
  const sky = skyColors(light, dawn), skyH = WALL * T * 0.62;
  const g = c.createLinearGradient(0, 0, 0, skyH); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
  c.fillStyle = g; c.fillRect(dx, 0, yw + T * 2, skyH);
  if (!light && dawn < 0.6) { c.fillStyle = '#fff'; for (let k = 0; k < 7; k++) c.fillRect(dx + ((k * 47) % yw), (k * 29) % (skyH * 0.6), 2, 2); }
  c.fillStyle = light ? '#7d93a8' : dawn > 0.6 ? '#4a3a60' : '#151a3c';
  c.beginPath(); c.moveTo(dx, skyH);
  [[0, 0.55], [0.18, 0.55], [0.18, 0.3], [0.45, 0.3], [0.45, 0.45], [0.7, 0.45], [0.7, 0.2], [0.78, 0.2], [0.78, 0.12], [0.86, 0.12], [0.86, 0.2], [1.1, 0.2], [1.1, 0.6]].forEach(([fx, fy]) => c.lineTo(dx + fx * yw, fy * skyH + skyH * 0.25));
  c.lineTo(dx + yw * 1.2, skyH); c.closePath(); c.fill();
  if (!light) { c.fillStyle = dawn > 0.6 ? '#ffd08a' : '#ffe9a0'; [[0.28, 0.45], [0.55, 0.58], [0.9, 0.35]].forEach(([fx, fy]) => c.fillRect(dx + fx * yw, fy * skyH + skyH * 0.25, 5, 6)); }
  // the shop's brick front, above and below the dock opening
  const brick = light ? '#b5694a' : '#5a3446', mortar = light ? '#d7b49a' : '#3e2433';
  c.fillStyle = mortar; c.fillRect(dx, skyH, yw + T * 2, dy0 - skyH);
  const pave0 = dy1 + T * 0.2;
  for (let y = skyH, r = 0; y < dy0; y += T * 0.22, r++) for (let x = dx - (r % 2) * T * 0.22; x < dx + yw; x += T * 0.44) { c.fillStyle = (r * 3 + Math.round(x / T * 7)) % 5 ? brick : light ? '#a65e42' : '#4e2c3c'; c.fillRect(x + 1, y + 1, T * 0.42, T * 0.2); }
  // the dock opening: the van's bay, lit by a bulb, the shutter rolled up above it
  c.fillStyle = light ? '#6b7380' : '#2a2f45'; c.fillRect(dx, dy0, yw + T * 2, dy1 - dy0);
  if (!light) { const bg = c.createRadialGradient(dx + yw * 0.45, dy0, 4, dx + yw * 0.45, dy0 + T, T * 2.4); bg.addColorStop(0, 'rgba(255,220,150,0.45)'); bg.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = bg; c.fillRect(dx, dy0, yw, dy1 - dy0); }
  rr(c, dx - 2, dy0 - T * 0.28, yw + 4, T * 0.3, 5); fillStroke(c, '#8a929e', 2.5);
  c.strokeStyle = '#5c6470'; c.lineWidth = 1.5; for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(dx, dy0 - T * 0.28 + k * T * 0.1); c.lineTo(dx + yw, dy0 - T * 0.28 + k * T * 0.1); c.stroke(); }
  ell(c, dx + yw * 0.45, dy0 + 6, 5, 5); c.fillStyle = light ? '#ddd' : '#fff4c0'; c.fill();
  // the pavement below: slabs, a kerb, crates and a lamp post
  c.fillStyle = light ? '#a9adb3' : '#3a3f55'; c.fillRect(dx, dy1, yw + T * 2, yEnd - dy1);
  c.strokeStyle = light ? 'rgba(60,60,70,0.3)' : 'rgba(10,10,30,0.45)'; c.lineWidth = 1.5;
  for (let y = dy1; y < yEnd; y += T * 0.7) { c.beginPath(); c.moveTo(dx, y); c.lineTo(dx + yw, y); c.stroke(); for (let x = dx + ((y / (T * 0.7)) % 2) * T * 0.35; x < dx + yw; x += T * 0.7) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + T * 0.7); c.stroke(); } }
  c.fillStyle = light ? '#7d838c' : '#262a3e'; c.fillRect(dx + yw * 0.78, dy1, yw * 0.22 + T * 2, yEnd - dy1);
  c.fillStyle = '#ffd23a'; c.fillRect(dx + yw * 0.76, dy1, 5, yEnd - dy1);
  breadCrates(c, dx + T * 0.5, pave0 + T * 3.1, T);
  lampPost(c, dx + yw * 0.62, pave0 + T * 2.5, T, !light);
  c.restore();
  c.fillStyle = INK; c.fillRect(dx - 3, 0, 6, dy0); c.fillRect(dx - 3, dy1, 6, yEnd - dy1);
  // the van
  const loaves = G.s ? G.s.van : 0;
  const leaving = G.scene === 'dawn' ? Math.min(1.5, Math.max(0, (G.sceneT - 0.5) * 0.7)) ** 2 : 0;
  if (G.scene !== 'lease') drawVan(c, dx + T * 0.22, W.wy(dk[0][1] - 0.45), T, G.scene === 'dawn' && G.receipt ? G.receipt.loaves : loaves, t, leaving);
  else { // the shutter down: closed for the day
    rr(c, dx + 2, dy0, yw - 4, dy1 - dy0, 3); fillStroke(c, '#9aa4b0', 3);
    c.strokeStyle = '#6a7480'; c.lineWidth = 2; for (let y = dy0 + 8; y < dy1 - 4; y += 9) { c.beginPath(); c.moveTo(dx + 6, y); c.lineTo(dx + yw - 6, y); c.stroke(); }
    rr(c, dx + yw / 2 - 10, dy1 - 22, 20, 16, 3); fillStroke(c, PAL.gold2, 2);
  }
  // tonight's price, chalked on a board by the dock
  const price = G.scene === 'dawn' && G.receipt ? G.receipt.price : G.day() ? G.day().price : null;
  if (price != null && (G.s || G.scene === 'dusk' || G.scene === 'dawn')) priceTag(c, dx + yw * 0.5, dy1 + T * 0.62, T, price);
}
function breadCrates(c, x, y, T) {
  for (let k = 0; k < 3; k++) {
    const cx = x + (k === 2 ? T * 0.35 : k * T * 0.7), cy = y - (k === 2 ? T * 0.42 : 0);
    rr(c, cx - T * 0.32, cy - T * 0.42, T * 0.64, T * 0.42, 4); fillStroke(c, '#3f7fb0', 2.5);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(cx - T * 0.25, cy - T * 0.3, T * 0.5, T * 0.06);
    for (let j = 0; j < 3; j++) loaf(c, cx - T * 0.18 + j * T * 0.18, cy - T * 0.44, T * 0.17);
  }
}
function lampPost(c, x, y, T, on) {
  c.strokeStyle = INK; c.lineWidth = 3;
  rr(c, x - 3, y - T * 3.1, 6, T * 3.1, 2); fillStroke(c, '#2b3048', 2);
  c.beginPath(); c.moveTo(x, y - T * 3.05); c.quadraticCurveTo(x - T * 0.1, y - T * 3.4, x - T * 0.45, y - T * 3.3); c.stroke();
  rr(c, x - T * 0.62, y - T * 3.32, T * 0.32, T * 0.14, 3); fillStroke(c, '#2b3048', 2);
  if (on) { ell(c, x - T * 0.46, y - T * 3.16, T * 0.12, T * 0.05); c.fillStyle = '#fff2b8'; c.fill(); }
  G.streetLamp = [x - T * 0.46, y - T * 3.1];
}
function priceTag(c, x, y, T, price) {
  c.save(); c.translate(x, y); c.rotate(-0.06);
  rr(c, -T * 0.75, -T * 0.42, T * 1.5, T * 0.84, 6); fillStroke(c, '#fbf7ee', 3);
  loaf(c, -T * 0.5, -T * 0.02, T * 0.36);
  txt(c, '$' + price.toFixed(2), T * 0.16, 0, T * 0.28, '#c0392b');
  c.restore();
}

// Lamps hang from the ceiling; the night darkens everything their light misses.
function lampSpots() {
  const cols = W.cols(), out = [];
  const ovens = G.layout().items.filter(i => Bakery.isOven(i)).map(i => [i.x - 0.6, i.x + Bakery.TYPES[i.type].w + 0.6]);
  for (let x = 2.5; x < cols - 0.5; x += 4.5) {
    let lx = x;
    const o = ovens.find(([a, b]) => lx > a && lx < b);
    if (o) lx = lx - o[0] < o[1] - lx && o[0] > 1 ? o[0] : o[1];
    if (lx < cols - 0.5 && !out.some(p => Math.abs(p[0] - lx) < 2)) out.push([lx, 3.2]);
  }
  return out;
}
function drawLamps(c) {
  const T = G.T;
  lampSpots().forEach(([x, y]) => drawLamp(c, W.wx(x), W.wy(y) - T * 2.6, T));
}
function drawShade(c, light, dawn, t) {
  const T = G.T;
  if (light >= 1) { vignette(c, 0.18); return; }
  const sh = G.shade, sc = sh.getContext('2d');
  const vw = sh.width, vh = sh.height;
  sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-over'; sc.clearRect(0, 0, vw, vh);
  const dark = 0.55 * (1 - dawn * 0.55);
  sc.fillStyle = `rgba(8,10,36,${dark})`; sc.fillRect(0, 0, vw, vh);
  sc.setTransform(G.dpr * G.zoom, 0, 0, G.dpr * G.zoom, (G.view.x - G.camX * G.zoom) * G.dpr, (G.view.y - G.camY * G.zoom) * G.dpr);
  sc.globalCompositeOperation = 'destination-out';
  const holes = lampSpots().map(([x, y]) => [W.wx(x), W.wy(y), T * 3.2]);
  (G.s ? G.s.items : G.layout().items).forEach(it => { if (Bakery.isOven(it) && !it.out) holes.push([W.wx(it.x + Bakery.TYPES[it.type].w / 2), W.wy(0.6), T * (2.8 + 0.15 * Math.sin(t * 7))]); });
  if (G.streetLamp) holes.push([G.streetLamp[0], G.streetLamp[1] + T * 1.6, T * 2]);
  holes.forEach(([x, y, r]) => { const g = sc.createRadialGradient(x, y, r * 0.15, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sc.fillStyle = g; sc.fillRect(x - r, y - r, r * 2, r * 2); });
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sh, 0, 0); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter';
  // light falling from each lamp: a soft cone to a pool on the floor, flour dust drifting in it
  lampSpots().forEach(([lx, ly], i) => {
    const x = W.wx(lx), top = W.wy(ly) - T * 2.55, fy = W.wy(ly);
    const g = c.createLinearGradient(0, top, 0, fy + T * 0.5); g.addColorStop(0, 'rgba(255,214,140,0.20)'); g.addColorStop(1, 'rgba(255,214,140,0.03)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - T * 0.32, top); c.lineTo(x + T * 0.32, top); c.lineTo(x + T * 1.7, fy + T * 0.4); c.lineTo(x - T * 1.7, fy + T * 0.4); c.closePath(); c.fill();
    const pg = c.createRadialGradient(x, fy + T * 0.2, 4, x, fy + T * 0.2, T * 1.8); pg.addColorStop(0, 'rgba(255,214,140,0.16)'); pg.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = pg; c.save(); c.translate(x, fy + T * 0.2); c.scale(1, 0.45); c.beginPath(); c.arc(0, 0, T * 1.8, 0, Math.PI * 2); c.restore(); c.fill();
    c.fillStyle = 'rgba(255,245,220,0.55)';
    for (let k = 0; k < 10; k++) {
      const ph = (t * (0.05 + (k % 3) * 0.02) + k * 0.137 + i * 0.31) % 1;
      const dy = top + T * 0.3 + ph * (fy - top);
      const spread = T * (0.3 + 1.2 * ph);
      c.fillRect(x + Math.sin(k * 2.3 + t * 0.7) * spread, dy, 2, 2);
    }
  });
  // warm oven glow
  (G.s ? G.s.items : G.layout().items).forEach(it => { if (Bakery.isOven(it) && !it.out) { const x = W.wx(it.x + Bakery.TYPES[it.type].w / 2), y = W.wy(0.9); const g = c.createRadialGradient(x, y, 4, x, y, T * 2.6); g.addColorStop(0, 'rgba(255,140,40,0.28)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(x - T * 2.6, y - T * 2.6, T * 5.2, T * 5.2); } });
  c.restore();
  vignette(c, 0.45 * (1 - dawn * 0.5));
}
// darker toward the view's edges, so the eye rests on the lit middle
function vignette(c, k) {
  const v = G.view, cx = G.camX + v.w / 2, cy = G.camY + v.h * 0.45;
  const g = c.createRadialGradient(cx, cy, Math.min(v.w, v.h) * 0.35, cx, cy, Math.hypot(v.w, v.h) * 0.62);
  g.addColorStop(0, 'rgba(6,8,30,0)'); g.addColorStop(1, `rgba(6,8,30,${k})`);
  c.fillStyle = g; c.fillRect(G.camX, G.camY, v.w, v.h);
}

// Short-lived things the night throws up: +12 over the van, smoke, a dropped baker's puff.
function drawFx(c, t) {
  const T = G.T;
  G.pops = G.pops.filter(p => t - p.t0 < p.life);
  G.pops.forEach(p => {
    const k = (t - p.t0) / p.life, x = p.x, y = p.y - k * T * 0.9;
    c.save(); c.globalAlpha = 1 - k * k;
    if (p.kind === 'loaves') { const b = 1 + 0.25 * Math.max(0, 1 - (t - p.bump) * 5); loaf(c, x - T * 0.28, y, T * 0.36 * b); txtOut(c, '+' + p.n, x + T * 0.12, y, T * 0.34 * b, PAL.gold, 'left'); }
    else if (p.kind === 'flat') { loaf(c, x, y, T * 0.4, 'flat'); txtOut(c, '-' + p.n, x + T * 0.3, y, T * 0.3, PAL.red, 'left'); }
    else if (p.kind === 'burn') smoke(c, x, y, T * 0.7, t);
    else if (p.kind === 'puff') { c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.moveTo(x + Math.cos(a) * T * 0.2 * (1 + k), y + T * 0.9 * k + Math.sin(a) * T * 0.1); c.lineTo(x + Math.cos(a) * T * 0.4 * (1 + k), y + T * 0.9 * k + Math.sin(a) * T * 0.2); c.stroke(); } }
    c.restore();
  });
}

function drawWorld(c, t, a) {
  const light = G.scene === 'lease' ? 1 : 0;
  const dawn = G.s ? Math.max(0, (G.s.t / G.s.end - 0.55) / 0.45) : G.scene === 'dawn' ? 1 : 0;
  drawWall(c, t, light, G.scene === 'dawn' ? 1 : dawn);
  if (G.scene === 'lease') roofOff(c, t);
  drawFloor(c, light);
  drawYard(c, t);
  worldDrawables(t, a).forEach(d => d.draw());
  drawLamps(c);
  if (G.scene === 'lease') leaseWorldOverlay(c, t);
  drawShade(c, light, G.scene === 'dawn' ? 1 : dawn, t);
  drawFx(c, t);
}
