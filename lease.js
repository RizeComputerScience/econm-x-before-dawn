// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// lease.js: lease day. The shop is shut and the floor is a build mode: drag equipment in from
// the bar, move it, tap it to send it back. The parts card plots each kit (ovens, with or
// without a mixer) by what it rents for this week (across) and how many bakers it needs for
// your usual bread (up); the ruler's tilt is this week's wage, and rests on the cheapest kit.
'use strict';

const BAR = ['oven', 'bigoven', 'bench', 'mixer', 'prove', 'cool'];
const GROUPS = [['oven', 'bigoven'], ['bench', 'mixer'], ['prove'], ['cool']];

function startLease() {
  const run = G.run;
  G.s = null;
  const last = run.history.filter(h => h.week === run.weeks.length - 1 && !h.shut).map(h => h.loaves).sort((a, b) => a - b);
  const med = last.length ? last[Math.floor(last.length / 2)] : tune.usual_bread;
  const prevDay = run.town[Math.max(0, run.day - 1)];
  G.lease = { start: Bakery.cloneLayout(run.layout), startBakers: null, changed: false, sel: null, drag: null, target: Math.max(120, Math.min(330, Math.round(med / 10) * 10)), prevDay, card: null, dirtyAt: 0, firstHint: run.weeks.length === 1 };
  G.camX = 0;
  go('lease');
  computeCard();
}
function computeCard() {
  const L = G.lease, run = G.run;
  L.card = Bakery.partsCard(G.c, run.layout, G.day(), run.roster, L.target, Bakery.hash('card' + run.seed + ':' + run.day) & 0xffff);
  L.dirtyAt = 0;
  const mine = myDot();
  if (L.startBakers == null && mine) L.startBakers = mine.bakers;
}
// The parts card's dot for the floor as it stands: its oven count and mixer.
function myDot() {
  const L = G.lease, lay = G.run.layout; if (!L || !L.card) return null;
  const ovens = lay.items.filter(i => Bakery.isOven(i)).length, mix = lay.items.some(i => i.type === 'mixer');
  return L.card.dots.find(d => d.ovens === ovens && d.mixer === mix && d.bakers != null) || null;
}
function layoutChanged() { G.lease.changed = true; G.lease.dirtyAt = G.t + 0.35; }

function itemRect(it) {
  const T = G.T, ty = Bakery.TYPES[it.type];
  const tall = Bakery.isOven(it) ? 1.7 : it.type === 'prove' || it.type === 'cool' ? 0.6 : 0.2;
  return { x: W.wx(it.x), y: W.wy(it.y) - tall * T, w: ty.w * T, h: (ty.h + tall) * T };
}
function canReturn(idx) {
  const items = G.run.layout.items, type = items[idx].type;
  const g = GROUPS.find(gr => gr.includes(type));
  return items.filter(i => g.includes(i.type)).length > 1;
}
// Snap a dragged piece to the floor under the pointer.
function snap(type, wx, wy) {
  const T = G.T, ty = Bakery.TYPES[type];
  const x = Math.round(wx / T - ty.w / 2), y = ty.wall ? 0 : Math.round((wy / T) - WALL - ty.h / 2 - 0.2);
  return { type, x, y };
}

function leaseDown(wx, wy, sx, sy) {
  const items = G.run.layout.items;
  for (let i = items.length - 1; i >= 0; i--) {
    const r = itemRect(items[i]);
    if (wx >= r.x && wx < r.x + r.w && wy >= r.y && wy < r.y + r.h) {
      G.lease.drag = { idx: i, type: items[i].type, sx, sy, wx, wy, moved: false };
      return true;
    }
  }
  G.lease.sel = null;
  return false;
}
function leaseMove(x, y) {
  const d = G.lease.drag; if (!d) return;
  if (Math.hypot(x - d.sx, y - d.sy) > 8) d.moved = true;
  const [wx, wy] = toWorld(x, y); d.wx = wx; d.wy = wy;
  if (inView(x, y) && !(G.lease.barTop && y > G.lease.barTop)) {
    const it = snap(d.type, wx, wy);
    d.at = it; d.ok = !Bakery.canPlace(G.run.layout, it, d.idx == null ? undefined : d.idx);
  } else { d.at = null; d.ok = false; }
  if (x < G.view.x + 30) G.camX -= 6; else if (x > G.view.x + G.view.w - 30) G.camX += 6;
  clampCam();
}
function leaseUp() {
  const d = G.lease.drag; G.lease.drag = null; if (!d) return;
  const items = G.run.layout.items;
  if (!d.moved && d.idx != null) { G.lease.sel = G.lease.sel === d.idx ? null : d.idx; SFX.click(); return; }
  if (d.at && d.ok) {
    if (d.idx == null) items.push({ type: d.type, x: d.at.x, y: d.at.y });
    else { items[d.idx].x = d.at.x; items[d.idx].y = d.at.y; }
    SFX.place(); layoutChanged(); G.lease.sel = null; G.lease.firstHint = false;
  } else if (d.moved) SFX.bad();
}
function returnItem(idx) {
  if (!canReturn(idx)) { SFX.bad(); return; }
  G.run.layout.items.splice(idx, 1); G.lease.sel = null; SFX.home(); layoutChanged();
}
function togglePremises() {
  const L = G.run.layout;
  if (L.premises === 'small') { L.premises = 'big'; SFX.till(); layoutChanged(); clampCam(); return; }
  const test = { premises: 'small', items: [] };
  for (const it of L.items) { if (Bakery.canPlace(test, it)) { SFX.bad(); return; } test.items.push(it); }
  L.premises = 'small'; SFX.home(); layoutChanged(); clampCam();
}
// Tap a dot: the floor takes that kit.
function takeKit(dot) {
  if (!dot.layout) return;
  G.run.layout = Bakery.cloneLayout(dot.layout); SFX.place(); layoutChanged();
}

// ---- Drawing in the world ---------------------------------------------------------------------------
function drawPiece(c, type, x, y, T, t) {
  if (Bakery.isOven({ type })) drawOven(c, x, y, T, null, type === 'bigoven', t, false);
  else if (type === 'bench' || type === 'mixer') drawBench(c, x, y, T, null, type === 'mixer', 0);
  else drawRack(c, x, y, T, null, type, t);
}
function leaseItemOverlay(it, idx, x, y, t) {
  const c = G.ctx, T = G.T, ty = Bakery.TYPES[it.type];
  if (G.lease && G.lease.sel === idx) {
    c.save(); c.setLineDash([6, 5]); c.strokeStyle = PAL.teal; c.lineWidth = 3;
    rr(c, x - 3, y - 3, ty.w * T + 6, ty.h * T + 6, 6); c.stroke(); c.restore();
  }
}
function leaseWorldOverlay(c, t) {
  const L = G.lease, T = G.T; if (!L) return;
  // the grid, faint, so placing reads as building
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 1;
  for (let x = 0; x <= W.cols(); x++) { c.beginPath(); c.moveTo(W.wx(x), W.wy(0)); c.lineTo(W.wx(x), W.wy(W.rows())); c.stroke(); }
  for (let y = 0; y <= W.rows(); y++) { c.beginPath(); c.moveTo(0, W.wy(y)); c.lineTo(W.wx(W.cols()), W.wy(y)); c.stroke(); }
  c.restore();
  const d = L.drag;
  if (d && d.moved && d.at) {
    const ty = Bakery.TYPES[d.type];
    c.save(); c.globalAlpha = 0.75; drawPiece(c, d.type, W.wx(d.at.x), W.wy(d.at.y), T, t); c.restore();
    rr(c, W.wx(d.at.x), W.wy(d.at.y), ty.w * T, ty.h * T, 6);
    c.fillStyle = d.ok ? 'rgba(95,208,138,0.3)' : 'rgba(232,88,74,0.35)'; c.fill(); c.lineWidth = 3; c.strokeStyle = d.ok ? PAL.green : PAL.red; c.stroke();
  }
  // against the floor you started the day with: bakers you no longer need, as ghosts, and the wages
  // that saves; the rent the new kit adds
  const mine = myDot(), npw = G.c.nights_per_week;
  if (mine && L.startBakers != null) {
    const fewer = Math.round(L.startBakers - mine.bakers);
    const oven = G.run.layout.items.find(i => Bakery.isOven(i));
    const ox = oven ? oven.x + 1 : W.cols() / 2;
    for (let k = 0; k < Math.max(0, fewer); k++) {
      const gx = W.wx(ox + 1.4 + k * 1.1), gy = W.wy(2.6 + (k % 2) * 0.6);
      c.save(); c.globalAlpha = 0.35 + 0.1 * Math.sin(t * 3 + k);
      bakerFig(c, gx, gy, T * BAKER_SCALE, { skin: 0, hair: 4, hat: 0, apron: 5, tall: 0.5 }, { t: 0 });
      c.restore();
      c.save(); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; ell(c, gx, gy, T * 0.4, T * 0.14); c.stroke(); c.restore();
    }
    const rentAdd = (Bakery.rentOf(G.c, G.run.layout, G.day()) - Bakery.rentOf(G.c, L.start, G.day())) * npw;
    let cy = W.wy(4.3);
    const chipAt = (label, val, col) => { const cx = W.wx(ox + 1.2); rr(c, cx, cy, T * 2.4, T * 0.82, 9); fillStroke(c, PAL.navy, 3, PAL.teal); txt(c, label, cx + 10, cy + T * 0.24, 12, PAL.cream, 'left', 'normal'); txt(c, val, cx + 10, cy + T * 0.56, 18, col, 'left'); cy += T * 0.95; };
    if (fewer > 0) chipAt('wages saved', money(fewer * weekWage()) + '/wk', PAL.green);
    if (Math.abs(rentAdd) >= 1) chipAt('rent', money(rentAdd, true) + '/wk', rentAdd > 0 ? '#ff9a8a' : PAL.green);
  }
  // the picked piece: its rent, and a button to send it back
  if (L.sel != null && G.run.layout.items[L.sel]) {
    const it = G.run.layout.items[L.sel], r = itemRect(it);
    const w = 128, h = 40, x = r.x + r.w / 2 - w / 2, y = r.y - h - 6;
    rr(c, x, y, w, h, 9); fillStroke(c, PAL.navy2, 3, PAL.teal);
    txt(c, '$' + Bakery.itemRent(G.c, it.type, G.day()), x + 12, y + h / 2 - 5, 16, PAL.gold, 'left');
    txt(c, 'a night', x + 12, y + h / 2 + 10, 10, PAL.cream, 'left', 'normal');
    const ok = canReturn(L.sel);
    const bx = x + w - 46, by = y + 6, bw = 40, bh = h - 12;
    rr(c, bx, by, bw, bh, 7); c.fillStyle = ok ? '#c0392b' : '#5a5f7a'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx + 14, by + 8); c.lineTo(bx + bw - 14, by + bh - 8); c.moveTo(bx + bw - 14, by + 8); c.lineTo(bx + 14, by + bh - 8); c.stroke();
    if (ok) { const [sx, sy] = worldToScreen(bx, by); G.btns.push({ id: 'return', x: sx, y: sy, w: bw, h: bh, fn: () => returnItem(L.sel) }); }
  }
}

function weekWage() { return G.lease.card.wageNight * G.c.nights_per_week; }

// ---- The bar of equipment, over the bottom of the floor ------------------------------------------------
function drawLeaseUI(c, t) {
  const L = G.lease; if (!L) return;
  if (L.dirtyAt && G.t > L.dirtyAt && !L.drag) computeCard();
  const v = G.view, n = BAR.length + 1;
  const tw = Math.min(78, (v.w - 24) / n), th = Math.min(84, tw * 1.08);
  const bw = tw * n + 16, bx = v.x + (v.w - bw) / 2, by = v.y + v.h - th - 14;
  L.barTop = by;
  rr(c, bx, by, bw, th + 8, 12); fillStroke(c, PAL.navy, 3);
  BAR.forEach((type, i) => {
    const x = bx + 8 + i * tw, y = by + 4;
    rr(c, x + 3, y, tw - 6, th, 8); c.fillStyle = PAL.navy2; c.fill(); c.lineWidth = 2; c.strokeStyle = PAL.navy3; c.stroke();
    const T = Math.min(tw / 2.2, 30);
    c.save();
    const ty = Bakery.TYPES[type];
    const s = Math.min((tw - 12) / (ty.w * T), 1);
    c.translate(x + tw / 2 - ty.w * T * s / 2, y + th * 0.62 - T * s); c.scale(s, s);
    drawPiece(c, type, 0, 0, T, t);
    c.restore();
    txt(c, '$' + Bakery.itemRent(G.c, type, G.day()), x + tw / 2, y + th - 10, 13, PAL.gold);
    G.btns.push({ id: 'bar-' + type, x: x + 3, y, w: tw - 6, h: th, fn: () => {
      const p = G.hover || [x + tw / 2, y + th / 2];
      G.lease.drag = { idx: null, type, sx: p[0], sy: p[1], wx: 0, wy: 0, moved: true, at: null, ok: false }; G.lease.sel = null; SFX.click();
    } });
  });
  // the bigger shop
  const x = bx + 8 + BAR.length * tw, y = by + 4, big = G.run.layout.premises === 'big';
  rr(c, x + 3, y, tw - 6, th, 8); c.fillStyle = big ? '#2f6b5d' : PAL.navy2; c.fill(); c.lineWidth = 2; c.strokeStyle = PAL.navy3; c.stroke();
  houseIcon(c, x + tw / 2 - (big ? 0 : 6), y + th * 0.4, tw * 0.42, '#c8553d'); if (!big) houseIcon(c, x + tw / 2 + 10, y + th * 0.44, tw * 0.3, '#e0a63a');
  txt(c, '$' + G.c[big ? 'rent_shop' : 'rent_big_shop'], x + tw / 2, y + th - 10, 13, PAL.gold);
  G.btns.push({ id: 'premises', x: x + 3, y, w: tw - 6, h: th, fn: togglePremises });
  // the first lease day: a hand drags an oven toward the wall
  if (L.firstHint && !L.drag && G.sceneT > 1) {
    const k = (t * 0.5) % 1, sx = bx + 8 + tw / 2, sy = by + th / 2;
    const free = Bakery.wallBays(G.run.layout).find(bxx => !Bakery.canPlace(G.run.layout, { type: 'oven', x: bxx, y: 0 }));
    if (free != null) {
      const [ex, ey] = worldToScreen(W.wx(free + 1), W.wy(0.5));
      c.save(); c.globalAlpha = k < 0.85 ? 0.9 : (1 - k) * 6;
      c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
      handPointer(c, sx + (ex - sx) * Math.min(1, k / 0.7), sy + (ey - sy) * Math.min(1, k / 0.7), 28, 0);
      c.restore();
    }
  }
  // the piece being dragged in from the bar, under the pointer while it is off the floor
  if (L.drag && L.drag.idx == null && !L.drag.at && G.hover) { c.save(); c.globalAlpha = 0.7; drawPiece(c, L.drag.type, G.hover[0] - 30, G.hover[1] - 20, 30, t); c.restore(); }
}

// ---- The side: the week's letter, this week's prices, the parts card ----------------------------------
function drawLeaseSide(c, S, t) {
  const L = G.lease, run = G.run, wk = run.weeks[run.weeks.length - 1], P = G.portrait, pad = 10;
  const day = G.day(), prev = L.prevDay;
  let y = S.y + 8;
  // the week: stars, profit, the bank's payment
  const lh = P ? 44 : 64;
  rr(c, S.x + pad, y, S.w - pad * 2, lh, 8); fillStroke(c, '#fbf7ee', 2);
  if (wk) {
    for (let s = 0; s < 3; s++) star(c, S.x + pad + 20 + s * 22, y + (P ? 16 : 18), 9, s < wk.stars, true);
    txt(c, money(wk.profit, true), S.x + pad + 14, y + (P ? 34 : 44), P ? 13 : 16, wk.profit >= 0 ? '#2f8f5a' : '#a8382e', 'left');
    bankIcon(c, S.x + S.w / 2 + 14, y + (P ? 16 : 20), P ? 18 : 22);
    txt(c, '-$' + wk.pay, S.x + S.w / 2 + 30, y + (P ? 16 : 20), P ? 12 : 14, '#a8382e', 'left');
    txt(c, run.debt > 0 ? money(run.debt) + ' left' : 'paid off', S.x + S.w / 2 + 4, y + (P ? 34 : 44), P ? 11 : 13, INK, 'left', 'normal');
  }
  y += lh + 8;
  // this week's prices (not choices), with which way each moved since last week
  txt(c, 'this week', S.x + pad + 2, y + 6, 11, 'rgba(244,239,224,0.75)', 'left', 'normal');
  y += 13;
  const ph = 34, half = (S.w - pad * 2 - 6) / 2;
  const chipP = (x, icon, val, was, unit) => {
    rr(c, x, y, half, ph, 8); c.fillStyle = PAL.navy2; c.fill();
    icon(x + 18, y + ph / 2);
    txt(c, '$' + val + unit, x + 34, y + ph / 2, 14, PAL.cream, 'left');
    if (was != null && was !== val) arrow(c, x + half - 12, y + ph / 2, 5, val > was, val > was ? PAL.red : PAL.green);
  };
  chipP(S.x + pad, (x, yy) => ovenIcon(c, x, yy, 22), Bakery.itemRent(G.c, 'oven', day), prev ? Bakery.itemRent(G.c, 'oven', prev) : null, '');
  chipP(S.x + pad + half + 6, (x, yy) => bakerHead(c, x, yy, 22, { skin: 2, hair: 0, hat: 0 }, 1), day.baseWage, prev ? prev.baseWage : null, '/hr');
  y += ph + 8;
  drawPartsCard(c, S.x + pad, y, S.w - pad * 2, S.y + S.h - y - 8, t);
}

function drawPartsCard(c, x, y, w, h, t) {
  const L = G.lease, card = L.card;
  // graph paper
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(0.012); c.translate(-x - w / 2, -y - h / 2);
  rr(c, x, y, w, h, 6); c.fillStyle = '#f7f4ea'; c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 10; c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(80,130,200,0.18)'; c.lineWidth = 1; for (let gy = y + 10; gy < y + h; gy += 14) { c.beginPath(); c.moveTo(x + 4, gy); c.lineTo(x + w - 4, gy); c.stroke(); }
  c.restore();
  // what it is for: your usual bread a night
  txt(c, 'To bake', x + 12, y + 18, 12, INK, 'left', 'normal'); loaf(c, x + 70, y + 18, 16); txt(c, L.target + ' a night', x + 82, y + 18, 13, INK, 'left');
  if (!card) return;
  const dots = card.dots.filter(d => d.bakers != null);
  if (!dots.length) { txt(c, 'too much bread for this floor', x + w / 2, y + h / 2, 12, INK, 'center', 'normal'); return; }
  const ix = x + 40, iy = y + 46, iw = w - 56, ih = h - 86;
  const minR = Math.min(...dots.map(d => d.rent)) - 15, maxR = Math.max(...dots.map(d => d.rent)) + 15;
  const maxB = Math.ceil(Math.max(...dots.map(d => d.bakers)) + 0.6);
  const px = r => ix + (r - minR) / (maxR - minR) * iw, py = b => iy + ih - b / maxB * ih;
  // axes: bakers up, kit rent across
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix, iy + ih); c.lineTo(ix + iw, iy + ih); c.stroke();
  c.save(); c.translate(x + 11, iy + ih / 2); c.rotate(-Math.PI / 2); txt(c, 'bakers needed', 0, 0, 12, INK, 'center', 'normal'); c.restore();
  for (let b = 1; b < maxB; b++) { txt(c, String(b), ix - 8, py(b), 12, INK, 'right', 'normal'); c.beginPath(); c.moveTo(ix - 3, py(b)); c.lineTo(ix, py(b)); c.stroke(); }
  txt(c, 'rent for the kit, a night', ix + iw / 2, iy + ih + 27, 12, INK, 'center', 'normal');
  const stepR = (maxR - minR) > 160 ? 50 : 25;
  for (let r = Math.ceil(minR / stepR) * stepR; r <= maxR; r += stepR) { c.beginPath(); c.moveTo(px(r), iy + ih); c.lineTo(px(r), iy + ih + 4); c.stroke(); txt(c, '$' + r, px(r), iy + ih + 12, 12, INK, 'center', 'normal'); }
  // the cheapest kit, and the ruler resting on it: its tilt is the wage
  let best = null; dots.forEach(d => { if (!best || d.cost < best.cost) best = d; });
  const slopePx = (1 / card.wageNight) * (ih / maxB) / (iw / (maxR - minR)); // bakers per $ in px
  const ang = Math.atan(slopePx);
  const bxp = px(best.rent), byp = py(best.bakers);
  // kept inside the plot, so it never covers the axis labels
  c.save(); c.beginPath(); c.rect(ix + 2, y + 30, x + w - ix - 4, iy + ih - y - 32); c.clip();
  c.translate(bxp, byp + 9); c.rotate(ang);
  rr(c, -w, 0, w * 2, 16, 3); fillStroke(c, '#e8c060', 2);
  c.strokeStyle = INK; c.lineWidth = 1.2; for (let k = -40; k <= 40; k++) { c.beginPath(); c.moveTo(k * 10, 0); c.lineTo(k * 10, k % 5 ? 4 : 7); c.stroke(); }
  // its label, written along it: the ruler's tilt is this week's wage
  const lx = bxp - ix > iw * 0.45 ? -84 : 46;
  rr(c, lx - 4, 3, 74, 12, 3); c.fillStyle = '#fff6d8'; c.fill();
  coin(c, lx + 4, 9, 5); txt(c, 'wage $' + G.day().baseWage + '/hr', lx + 12, 9.5, 9.5, INK, 'left');
  c.restore();
  // the dots: each kit; yours carries a red pin; tap one to set the floor to it
  const run = G.run, ovensNow = run.layout.items.filter(i => Bakery.isOven(i)).length, mixNow = run.layout.items.some(i => i.type === 'mixer');
  dots.forEach((d, i) => {
    const X = px(d.rent), Y = py(d.bakers), mine = d.ovens === ovensNow && d.mixer === mixNow;
    if (d === best) { c.save(); c.globalAlpha = 0.45 + 0.25 * Math.sin(t * 5); ell(c, X, Y, 13, 13); c.fillStyle = PAL.green; c.fill(); c.restore(); }
    ell(c, X, Y, 6, 6); fillStroke(c, INK, 1.5);
    // which kit: an oven glyph per oven, a whisk for the mixer
    for (let k = 0; k < d.ovens; k++) ovenIcon(c, X - 12 + k * 9 - (d.ovens - 1) * 4.5 + 12, Y - 16, 9);
    if (d.mixer) mixerGlyph(c, X + 11 + d.ovens * 4.5, Y - 17, 13);
    if (mine) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 12, Y + 18); c.stroke(); ell(c, X + 13, Y + 20, 6, 6); fillStroke(c, PAL.red, 2); txt(c, 'you', X + 22, Y + 21, 11, '#a8382e', 'left'); }
    G.btns.push({ id: 'dot' + i, x: X - 19, y: Y - 22, w: 38, h: 38, fn: () => takeKit(d) }); // a thumb's width
  });
}

// A stand mixer, small: the kit that saves hands at the bench.
function mixerGlyph(c, x, y, s) {
  // a stand mixer from the side: foot, column, the head reaching over a steel bowl, the whisk
  c.save(); c.translate(x, y);
  const lw = Math.max(1.2, s * 0.09);
  rr(c, -s * 0.5, s * 0.36, s, s * 0.16, s * 0.06); fillStroke(c, '#d94f3d', lw);           // foot
  rr(c, s * 0.18, -s * 0.3, s * 0.24, s * 0.7, s * 0.08); fillStroke(c, '#d94f3d', lw);      // column
  rr(c, -s * 0.42, -s * 0.52, s * 0.86, s * 0.3, s * 0.14); fillStroke(c, '#d94f3d', lw);    // head
  c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.moveTo(-s * 0.22, -s * 0.22); c.lineTo(-s * 0.22, s * 0.02); c.stroke(); // whisk
  c.beginPath(); c.moveTo(-s * 0.48, s * 0.0); c.lineTo(s * 0.06, s * 0.0); c.lineTo(-s * 0.04, s * 0.36); c.lineTo(-s * 0.4, s * 0.36); c.closePath(); fillStroke(c, PAL.steel, lw); // bowl
  c.restore();
}
