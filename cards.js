// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// cards.js: the dawn till receipt and the big corkboard, the title, the end card and the
// baker's notebook (each economics idea named once, after the player has used it).
'use strict';

// ---- Dawn ---------------------------------------------------------------------------------------------
function drawDawnCards(c, t) {
  const r = G.receipt; if (!r) return;
  const v = G.view, P = G.portrait;
  const k = Math.min(1, G.sceneT * 1.6), ease = 1 - (1 - k) ** 3;
  // as the reference lays it out: the receipt and the corkboard along the bottom of the room, so
  // the crew at the oven and the van pulling away stay in view above them
  const rw = P ? Math.min(220, v.w * 0.58) : Math.min(240, v.w * 0.25), rh = P ? Math.min(v.h * 0.62, 310) : Math.min(v.h * 0.6, 360);
  const rx = v.x + (P ? 12 : Math.max(16, v.w * 0.03)), ry = v.y + v.h - rh - 10 + (1 - ease) * rh;
  // the big corkboard (on a phone it sits in the bottom panel instead)
  if (!P) {
    const yardX = v.x + W.cols() * G.T - G.camX;
    const bx = rx + rw + 22, bw = Math.min(540, yardX - bx - 16), bh = Math.min(v.h * 0.5, 330);
    const by = v.y + v.h - bh - 12;
    c.save(); c.globalAlpha = Math.min(1, G.sceneT * 2);
    drawCorkboard(c, bx, by + (1 - ease) * 40, bw, bh, true);
    c.restore();
  }
  G.costAnchor = null;
  receipt(c, rx, ry, rw, rh, r, t);
  // a red string from the receipt's cost to the new pin
  if (G.lastPin && G.costAnchor && r.perLoaf != null && G.sceneT > 1.1 && !P) {
    c.save(); c.strokeStyle = '#c0392b'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(G.costAnchor[0], G.costAnchor[1]); c.quadraticCurveTo((rx + rw + G.lastPin[0]) / 2, Math.max(ry + rh, G.lastPin[1]) + 30, G.lastPin[0], G.lastPin[1]); c.stroke();
    c.restore();
  }
}

function receipt(c, x, y, w, h, r, t) {
  c.save();
  c.translate(x + w / 2, y); c.rotate(-0.025); c.translate(-x - w / 2, -y);
  // torn paper
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y);
  for (let i = 0; i <= 14; i++) c.lineTo(x + w - i * w / 14, y + h + (i % 2 ? 7 : 0));
  c.closePath(); c.fillStyle = '#fbf8ef'; c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 14; c.shadowOffsetY = 6; c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 2; c.strokeStyle = 'rgba(42,28,44,0.4)'; c.stroke();
  const mono = '"Courier New", Courier, monospace';
  const line = (label, val, yy, col, size = 15) => {
    c.font = `bold ${size}px ${mono}`; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, x + 18, yy);
    c.fillStyle = col || INK; c.textAlign = 'right'; c.fillText(val, x + w - 18, yy);
  };
  sunIcon(c, x + w / 2, y + 26, 30);
  c.font = `bold 13px ${mono}`; c.fillStyle = INK; c.textAlign = 'center'; c.fillText(DAYS[(G.run.town[r.day] || {}).dow || 0].toUpperCase(), x + w / 2, y + 50);
  const dash = yy => { c.save(); c.setLineDash([4, 4]); c.strokeStyle = 'rgba(42,28,44,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 14, yy); c.lineTo(x + w - 14, yy); c.stroke(); c.restore(); };
  dash(y + 62);
  const rows = r.shut ? [['rent', -r.rent]] : [['loaves', r.loaves], ['takings', r.takings], ['wages', -r.wages], ['flour', -r.flour], ['rent', -r.rent]];
  // the body: the lines, then what is left after costs, big; cost per loaf small at the foot
  const foot = 30, costH = r.perLoaf != null ? 24 : 0, leftH = 74;
  const step = Math.max(17, Math.min(26, (h - 74 - leftH - costH - foot) / rows.length));
  const fs = step < 20 ? 13 : 15;
  // lines print one at a time
  const shown = Math.floor(G.sceneT * 6);
  rows.forEach(([label, v], i) => {
    if (i > shown) return;
    line(label, label === 'loaves' ? String(v) : money(v), y + 76 + i * step, v < 0 ? '#a8382e' : INK, fs);
  });
  const ly = y + 76 + rows.length * step;
  if (shown >= rows.length) {
    dash(ly - 6);
    const good = r.left >= 0, col = good ? '#2f8f5a' : '#a8382e';
    c.font = `bold 13px ${mono}`; c.fillStyle = INK; c.textAlign = 'center'; c.fillText('left after costs', x + w / 2, ly + 10);
    const big = Math.min(34, w * 0.15);
    c.font = `bold ${big}px ${mono}`; c.fillStyle = col; c.fillText(money(r.left, true), x + w / 2, ly + 46);
    c.strokeStyle = col; c.lineWidth = 2.5; ell(c, x + w / 2, ly + 46, w * 0.4, big * 0.66); c.stroke();
    if (r.shut) { c.save(); c.translate(x + w / 2, y + 120); c.rotate(-0.2); c.strokeStyle = '#c0392b'; c.lineWidth = 3; rr(c, -60, -20, 120, 40, 6); c.stroke(); txt(c, 'CLOSED', 0, 0, 22, '#c0392b'); c.restore(); }
  }
  if (shown >= rows.length + 1 && r.perLoaf != null) {
    const cy = ly + leftH + 6;
    c.font = `bold 12px ${mono}`; c.fillStyle = INK; c.textAlign = 'left'; c.fillText('cost per loaf', x + 18, cy);
    c.textAlign = 'right'; c.fillText('$' + r.perLoaf.toFixed(2), x + w - 30, cy);
    ell(c, x + w - 18, cy, 4, 4); c.fillStyle = '#c0392b'; c.fill();
    const p = c.getTransform().transformPoint(new DOMPoint(x + w - 18, cy)); G.costAnchor = [p.x / G.dpr, p.y / G.dpr];
  }
  // a barcode foot
  c.fillStyle = INK; for (let i = 0; i < 34; i++) if ((i * 7) % 3) c.fillRect(x + 24 + i * (w - 48) / 34, y + h - 18, 2, 12);
  c.restore();
  if (shown < rows.length + 2 && Math.floor(G.sceneT * 6) !== G._tick) { G._tick = Math.floor(G.sceneT * 6); SFX.click(); }
}

// ---- The title --------------------------------------------------------------------------------------------
function drawTitle(c, t) {
  const v = { x: 0, y: 0, w: G.W, h: G.H };
  c.fillStyle = 'rgba(8,10,36,0.45)'; c.fillRect(0, 0, G.W, G.H);
  const w = Math.min(460, G.W - 30), h = Math.min(420, G.H - 40), x = (G.W - w) / 2, y = (G.H - h) / 2;
  rr(c, x, y, w, h, 18); fillStroke(c, PAL.navy, 4);
  c.save(); rr(c, x, y, w, h, 18); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h * 0.5); g.addColorStop(0, '#0b1033'); g.addColorStop(1, '#3a2d6a'); c.fillStyle = g; c.fillRect(x, y, w, h * 0.5);
  for (let i = 0; i < 18; i++) { c.fillStyle = '#fff'; c.fillRect(x + (i * 97) % w, y + (i * 53) % (h * 0.35), 2, 2); }
  c.restore();
  logo(c, G.W / 2, y + 62, 74);
  txtOut(c, 'Before Dawn', G.W / 2, y + 134, Math.min(46, w / 8), PAL.gold, 'center', 6);
  txt(c, 'Bake by night. Sell by dawn.', G.W / 2, y + 170, 16, PAL.cream, 'center', 'normal');
  // the controls, as three small pictures
  const cy = y + 222, cw = w / 3;
  const items = [
    ['Call bakers', (px, py) => { bakerHead(c, px, py, 30, { skin: 1, hair: 2, hat: 0 }, 1); ell(c, px + 13, py + 10, 8, 8); fillStroke(c, PAL.green, 2); c.fillStyle = '#fff'; c.fillRect(px + 9, py + 9, 8, 2); c.fillRect(px + 12, py + 6, 2, 8); }],
    ['Drag them to work', (px, py) => { bakerFig(c, px - 6, py + 16, 34, { skin: 3, hair: 0, hat: 1, apron: 1, tall: 0.5 }, { t, lift: true }); handPointer(c, px + 4, py + 2, 22, t); }],
    ['Tap one to send home', (px, py) => { doorIcon(c, px, py, 30); }],
  ];
  items.forEach(([label, draw], i) => { draw(x + cw * (i + 0.5), cy); twoLines(c, label, x + cw * (i + 0.5), cy + 40, cw - 12, 12, PAL.cream); });
  button(c, 'start', G.W / 2 - 100, y + h - 120, 200, 52, () => startGame(false), { glow: true, draw: (bx, by, bw, bh) => { playIcons(c, bx + 34, by + bh / 2, 26, 'active'); txt(c, 'Start', bx + bw / 2 + 12, by + bh / 2, 22, INK); } });
  // the town: a code for the weeks and the weather; type or paste a friend's to play theirs
  if (!townBox.dataset.filled) { townBox.value = seedToCode(pickSeedPeek()); townBox.dataset.filled = '1'; }
  const bw = 120, bh = 38, bx = G.W / 2 + 4, by = y + h - 56;
  txt(c, 'Town code', bx - 10, by + bh / 2 - 7, 14, PAL.cream, 'right');
  txt(c, 'same weeks, same weather', bx - 10, by + bh / 2 + 10, 11, 'rgba(244,239,224,0.7)', 'right', 'normal');
  placeBox(bx, by, bw, bh);
}
// Put the HTML code box over the canvas where the title card draws it; hide it everywhere else.
function placeBox(x, y, w, h) {
  const st = townBox.style;
  st.display = 'block'; st.left = x + 'px'; st.top = y + 'px'; st.width = w + 'px'; st.height = h + 'px';
  G.boxShownAt = G.t;
}
// A short label centred at (x, y); if it is wider than maxW it breaks onto a second line.
function twoLines(c, s, x, y, maxW, size, col) {
  c.font = `normal ${size}px ${FONT}`;
  if (c.measureText(s).width <= maxW) { txt(c, s, x, y, size, col, 'center', 'normal'); return; }
  const words = s.split(' '); let best = 1, bestW = 1e9;
  for (let k = 1; k < words.length; k++) { const w = Math.max(c.measureText(words.slice(0, k).join(' ')).width, c.measureText(words.slice(k).join(' ')).width); if (w < bestW) { bestW = w; best = k; } }
  txt(c, words.slice(0, best).join(' '), x, y - size * 0.55, size, col, 'center', 'normal');
  txt(c, words.slice(best).join(' '), x, y + size * 0.6, size, col, 'center', 'normal');
}
let _peek = null;
function pickSeedPeek() { if (_peek == null) _peek = pickSeed(); return _peek; }

// ---- The end card -------------------------------------------------------------------------------------------
function drawEnd(c, t) {
  const run = G.run;
  c.fillStyle = 'rgba(8,10,36,0.55)'; c.fillRect(0, 0, G.W, G.H);
  const w = Math.min(480, G.W - 24), h = Math.min(430, G.H - 30), x = (G.W - w) / 2, y = (G.H - h) / 2;
  rr(c, x, y, w, h, 18); fillStroke(c, '#fbf7ee', 4);
  const won = run.won, endless = run.endless;
  // the headline picture: a burning-paid loan letter, or the bank's letter
  if (won) { bankIcon(c, x + w / 2 - 70, y + 56, 54); star(c, x + w / 2, y + 50, 26, true); loaf(c, x + w / 2 + 70, y + 58, 52); }
  else { bankIcon(c, x + w / 2, y + 56, 64); c.strokeStyle = PAL.red; c.lineWidth = 6; c.beginPath(); c.moveTo(x + w / 2 - 40, y + 20); c.lineTo(x + w / 2 + 40, y + 92); c.stroke(); }
  txt(c, won ? 'Loan paid off!' : 'The bank calls in the loan', x + w / 2, y + 118, won ? 30 : 22, won ? '#2f8f5a' : '#a8382e');
  // stars, a week each
  const n = run.weeks.length, sw = Math.min(100, (w - 40) / Math.max(1, n));
  run.weeks.forEach((wk, i) => {
    const cx = x + w / 2 + (i - (n - 1) / 2) * sw;
    for (let s = 0; s < 3; s++) star(c, cx + (s - 1) * 18, y + 160, 9, s < wk.stars, true);
    txt(c, 'wk ' + (i + 1), cx, y + 180, 11, INK, 'center', 'normal');
  });
  const stars = run.stars.reduce((a, b) => a + b, 0);
  const score = Bakery.score(run);
  // the share line: a town code and a compact score a friend can beat
  rr(c, x + 30, y + 200, w - 60, 74, 12); c.fillStyle = PAL.navy; c.fill();
  txt(c, 'Town', x + 50, y + 222, 13, PAL.cream, 'left', 'normal');
  txt(c, G.townCode, x + 50, y + 250, 30, PAL.gold, 'left');
  star(c, x + w - 150, y + 224, 12, true); txt(c, String(stars), x + w - 132, y + 225, 20, PAL.cream, 'left');
  coin(c, x + w - 150, y + 252, 10); txt(c, money(score), x + w - 134, y + 253, 18, score >= 0 ? PAL.cream : '#ff9a8a', 'left');
  // share: a link that opens this town for a friend (copied, or the phone's share sheet)
  const sh = G.shared && G.t - G.shared.at < 4;
  button(c, 'share', x + w / 2 - 110, y + 284, 220, 40, shareTown, { fill: sh ? '#9bd3a8' : PAL.gold, draw: (X, Y, W2, H2) => txt(c, sh && G.shared.copied ? 'Link copied' : 'Share this town', X + W2 / 2, Y + H2 / 2, 15, INK) });
  txt(c, 'A friend gets your weeks and weather', x + w / 2, y + 336, 12, INK, 'center', 'normal');
  // (room here for the course's graded receipt, later)
  const by = y + h - 70, bw = won && !endless ? (w - 60) / 3 - 6 : (w - 60) / 2 - 6;
  let bx = x + 30;
  button(c, 'same', bx, by, bw, 48, () => { newGame(G.seed); }, { fill: '#e9e0cc', draw: (X, Y, W2, H2) => { txt(c, 'Same town', X + W2 / 2, Y + H2 / 2, 15, INK); } });
  bx += bw + 9;
  button(c, 'again', bx, by, bw, 48, () => startGame(true), { glow: true, draw: (X, Y, W2, H2) => { txt(c, 'New town', X + W2 / 2, Y + H2 / 2, 15, INK); } });
  bx += bw + 9;
  if (won && !endless) button(c, 'keep', bx, by, bw, 48, keepGoing, { fill: '#9bd3a8', draw: (X, Y, W2, H2) => { txt(c, 'Keep baking', X + W2 / 2, Y + H2 / 2, 15, INK); } });
}

// ---- The baker's notebook ----------------------------------------------------------------------------------
const NOTES = [
  { id: 'mp', title: 'Diminishing returns', text: 'Each baker added fewer loaves than the last: they share one oven and one floor. What one more adds is their marginal product.', pic: 'bars' },
  { id: 'fixed', title: 'Fixed and variable cost', text: 'Rent is owed whether you bake or not: a fixed cost. Wages and flour grow with the night: variable costs.', pic: 'receipt' },
  { id: 'mc', title: 'Marginal cost', text: 'A bar under the wage line: those loaves cost more to make than they sell for. The cost of the next loaves is marginal cost. Stop where it passes the price.', pic: 'wage' },
  { id: 'ac', title: 'Average cost', text: 'Cost per loaf falls as rent spreads over more loaves, then climbs as the floor jams: a U. The best night sits right of its bottom.', pic: 'u' },
  { id: 'shut', title: 'Shutting down', text: 'Shut, you still pay the rent. Open only when the takings cover the wages and flour.', pic: 'shut' },
  { id: 'srlr', title: 'Short run, long run', text: 'In the week only bakers change: the short run. On lease day everything can: the long run.', pic: 'key' },
  { id: 'mix', title: 'The cheapest mix', text: 'The same bread can come from more kit and fewer hands, or the reverse. The ruler tilts with the wage; it rests on the cheapest kit.', pic: 'ruler' },
];
function drawBook(c, t) {
  c.fillStyle = 'rgba(8,10,36,0.6)'; c.fillRect(0, 0, G.W, G.H);
  const w = Math.min(560, G.W - 20), h = Math.min(380, G.H - 40), x = (G.W - w) / 2, y = (G.H - h) / 2;
  rr(c, x - 8, y - 8, w + 16, h + 16, 14); fillStroke(c, '#8a3b2a', 3);
  rr(c, x, y, w, h, 8); fillStroke(c, '#fbf3e0', 2);
  const open = NOTES.filter(n => G.notes[n.id]);
  // tabs, one for each idea: the ones not yet earned are blank
  const tw = w / NOTES.length;
  NOTES.forEach((n, i) => {
    const got = !!G.notes[n.id], cur = G.book.page === n.id;
    rr(c, x + i * tw + 3, y + 6, tw - 6, 28, 6); c.fillStyle = cur ? PAL.gold : got ? '#e9dcc0' : '#d8d0c0'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    if (got) { notePic(c, x + i * tw + tw / 2, y + 20, 20, n.pic); G.btns.push({ id: 'tab' + i, x: x + i * tw, y: y + 6, w: tw, h: 28, fn: () => { G.book.page = n.id; SFX.page(); } }); }
    else txt(c, '?', x + i * tw + tw / 2, y + 20, 14, 'rgba(42,28,44,0.4)');
  });
  const page = NOTES.find(n => n.id === G.book.page) || open[open.length - 1];
  if (!page) {
    bakerHead(c, x + w / 2, y + h / 2 - 20, 70, { skin: 2, hair: 0, hat: 0 }, 1);
    txt(c, 'Bake a night first.', x + w / 2, y + h / 2 + 40, 18, INK, 'center', 'normal');
  } else {
    txt(c, page.title, x + 24, y + 62, 24, '#8a3b2a', 'left');
    notePic(c, x + w - 90, y + 140, 120, page.pic);
    wrapText(c, page.text, x + 24, y + 96, w - 200, 17, 24);
  }
  button(c, 'closebook', x + w - 110, y + h - 52, 96, 40, () => { G.book = null; SFX.page(); }, { fill: '#e9dcc0', draw: (X, Y, W2, H2) => txt(c, 'Close', X + W2 / 2, Y + H2 / 2, 15, INK) });
}
function wrapText(c, s, x, y, maxW, size, lh) {
  c.font = `${size}px ${FONT}`; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top';
  const words = s.split(' '); let line = '', yy = y;
  for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (c.measureText(tst).width > maxW && line) { c.fillText(line, x, yy); line = wd; yy += lh; } else line = tst; }
  if (line) c.fillText(line, x, yy);
}
function notePic(c, x, y, s, pic) {
  c.save(); c.translate(x, y);
  const lw = Math.max(1.5, s * 0.03);
  c.lineWidth = lw; c.strokeStyle = INK;
  if (pic === 'bars') { [0.9, 0.7, 0.45, 0.25, 0.1].forEach((v, i) => { rr(c, -s * 0.45 + i * s * 0.19, s * 0.4 - v * s * 0.8, s * 0.14, v * s * 0.8, 2); fillStroke(c, PAL.crust2, lw); }); }
  else if (pic === 'receipt') { rr(c, -s * 0.3, -s * 0.42, s * 0.6, s * 0.84, 3); fillStroke(c, '#fff', lw); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-s * 0.2, -s * 0.25 + i * s * 0.16); c.lineTo(s * 0.2, -s * 0.25 + i * s * 0.16); c.stroke(); } }
  else if (pic === 'wage') { [0.8, 0.55, 0.3].forEach((v, i) => { rr(c, -s * 0.36 + i * s * 0.26, s * 0.4 - v * s * 0.8, s * 0.18, v * s * 0.8, 2); fillStroke(c, i === 2 ? '#8f8a80' : PAL.crust2, lw); }); c.setLineDash([s * 0.06, s * 0.05]); c.strokeStyle = PAL.red; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.05); c.lineTo(s * 0.45, -s * 0.05); c.stroke(); c.setLineDash([]); }
  else if (pic === 'u') { c.beginPath(); c.moveTo(-s * 0.42, -s * 0.35); c.quadraticCurveTo(-s * 0.1, s * 0.6, s * 0.42, -s * 0.3); c.stroke(); [[-0.35, -0.2], [-0.15, 0.08], [0.05, 0.12], [0.25, 0.0], [0.38, -0.22]].forEach(([a, b]) => { ell(c, a * s, b * s, s * 0.05, s * 0.05); fillStroke(c, PAL.gold, lw * 0.6); }); }
  else if (pic === 'shut') closedSign(c, 0, 0, s * 0.8);
  else if (pic === 'key') keyIcon(c, 0, 0, s * 0.9);
  else if (pic === 'ruler') { c.rotate(0.6); rr(c, -s * 0.48, -s * 0.07, s * 0.96, s * 0.14, 2); fillStroke(c, '#e8c060', lw); for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-s * 0.42 + i * s * 0.1, -s * 0.07); c.lineTo(-s * 0.42 + i * s * 0.1, -s * 0.01); c.stroke(); } }
  c.restore();
}
