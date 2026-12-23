// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// panels.js: the HUD, the calendar, the head baker's chalkboard, the corkboard, the baker tag
// and the buttons. Few words: icons, bars and numbers carry it.
'use strict';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// A button: drawn now, hit-tested on the next pointer down.
function button(c, id, x, y, w, h, fn, o = {}) {
  const press = G.pressed === id, hov = G.hover && G.hover[0] >= x && G.hover[0] < x + w && G.hover[1] >= y && G.hover[1] < y + h;
  const fill = o.fill || PAL.gold, dis = o.disabled;
  c.save();
  if (o.glow) { c.globalAlpha = 0.35 + 0.25 * Math.sin(G.t * 6); rr(c, x - 5, y - 5, w + 10, h + 10, 14); c.fillStyle = PAL.gold; c.fill(); c.globalAlpha = 1; }
  rr(c, x, y + (press ? 2 : 0), w, h, o.r || 10);
  c.fillStyle = dis ? '#5a5f7a' : fill; c.fill();
  if (!dis && !o.flat) { c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x, y, w, h * 0.45); c.restore(); }
  c.lineWidth = 3; c.strokeStyle = o.stroke || INK; c.stroke();
  if (hov && !dis) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill(); }
  if (o.draw) o.draw(x, y + (press ? 2 : 0), w, h);
  c.restore();
  if (!dis) G.btns.push({ id, x, y, w, h, fn });
}
function chip(c, x, y, w, h) { rr(c, x, y, w, h, 9); c.fillStyle = PAL.navy2; c.fill(); c.lineWidth = 2; c.strokeStyle = PAL.navy3; c.stroke(); }

function clockText(s) {
  const m = 22 * 60 + (s ? s.t : 0), h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  const h12 = h % 12 || 12;
  return h12 + ':' + String(mm).padStart(2, '0') + (h >= 12 && h < 24 ? 'pm' : 'am');
}
function logo(c, x, y, s) {
  c.save(); c.translate(x, y);
  ell(c, 0, s * 0.1, s * 0.5, s * 0.5); fillStroke(c, '#f0a02a', 2.5);
  c.save(); ell(c, 0, s * 0.1, s * 0.5, s * 0.5); c.clip(); c.fillStyle = '#1a2150'; c.fillRect(-s, s * 0.15, s * 2, s); c.restore();
  loaf(c, 0, s * 0.18, s * 0.62);
  c.restore();
}

// ---- The HUD ---------------------------------------------------------------------------------------
function drawHUD(c, t) {
  const W0 = G.W, h = G.hud, P = G.portrait;
  c.fillStyle = PAL.navy; c.fillRect(0, 0, W0, h);
  c.fillStyle = PAL.gold2; c.fillRect(0, h - 3, W0, 3);
  const run = G.run; if (!run) return;
  const day = G.day() || {};
  const row1 = P ? 8 : 9, ch = P ? 36 : 40;
  let x = 8;
  if (!P) { logo(c, x + 18, row1 + 18, 30); txt(c, 'Before Dawn', x + 40, row1 + 20, 19, PAL.cream, 'left'); x += 168; }
  // the day and the night's progress
  const dw = P ? 128 : 190;
  chip(c, x, row1, dw, ch);
  const shown = G.scene === 'dawn' && G.receipt ? G.run.town[G.receipt.day] || day : day;
  const dname = G.scene === 'lease' ? 'Sun' : DAYS[shown.dow || 0];
  txt(c, dname, x + 10, row1 + ch / 2, P ? 15 : 17, PAL.gold, 'left');
  if (G.scene === 'lease') txt(c, 'lease day', x + (P ? 48 : 56), row1 + ch / 2, P ? 13 : 15, PAL.cream, 'left');
  else {
    txt(c, G.scene === 'dawn' ? '6:00am' : clockText(G.s), x + (P ? 46 : 54), row1 + ch / 2 - (P ? 0 : 0), P ? 15 : 17, PAL.cream, 'left');
    if (!P) {
      const bx = x + 128, bw = 52, prog = G.scene === 'dawn' ? 1 : G.s ? G.s.t / G.s.end : 0;
      rr(c, bx, row1 + ch / 2 - 4, bw, 8, 4); c.fillStyle = '#2c3570'; c.fill();
      rr(c, bx, row1 + ch / 2 - 4, Math.max(8, bw * prog), 8, 4); c.fillStyle = prog > 0.7 ? '#f0a070' : '#8f7ad8'; c.fill();
    }
  }
  x += dw + 8;
  // loaves in the van
  const vw = P ? 92 : 110;
  chip(c, x, row1, vw, ch);
  const bump = G.vanBump && G.t - G.vanBump < 0.25 ? 1.15 : 1;
  loaf(c, x + 18, row1 + ch / 2, 20 * bump);
  const loaves = G.scene === 'dawn' && G.receipt ? G.receipt.loaves : G.s ? G.s.van : 0;
  txt(c, String(loaves), x + 34, row1 + ch / 2, (P ? 16 : 19) * bump, PAL.cream, 'left');
  x += vw + 8;
  // cash, and what is owed the bank
  const cw = P ? 116 : 200;
  chip(c, x, row1, cw, ch);
  coin(c, x + 16, row1 + ch / 2, 10);
  txt(c, money(run.cash), x + 30, row1 + ch / 2, P ? 16 : 19, run.cash < 0 ? PAL.red : PAL.cream, 'left');
  if (!P && run.debt > 0) { bankIcon(c, x + 128, row1 + ch / 2, 20); txt(c, money(run.debt), x + 142, row1 + ch / 2, 14, '#f3a3a0', 'left'); }
  if (G.scene === 'dawn' && G.receipt && G.sceneT < 3) {
    const v = G.receipt.left, a = Math.min(1, G.sceneT * 2);
    c.globalAlpha = a; rr(c, x + 20, row1 + ch + 2, 74, 22, 11); c.fillStyle = v >= 0 ? '#2f8f5a' : '#a8382e'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    txt(c, money(v, true), x + 57, row1 + ch + 13, 14, '#fff'); c.globalAlpha = 1;
  }
  x += cw + 8;
  // the main button, and play speed
  // on a phone every button is at least 38 px a side, for a thumb
  let bx2 = P ? 8 : x, by2 = P ? row1 + ch + 6 : row1, bw2 = P ? Math.min(176, W0 - 238) : Math.min(230, W0 - x - 180), bh2 = P ? 40 : ch;
  primaryButton(c, bx2, by2, bw2, bh2, t);
  let sx = P ? bx2 + bw2 + 8 : bx2 + bw2 + 10;
  const sy = by2, sw = P ? 38 : 30, inset = P ? 0 : 2;
  if (G.scene === 'night') {
    [['pause', () => { G.paused = true; }], ['play', () => setSpeed(false)], ['fast', () => setSpeed(true)]].forEach(([k, fn], i) => {
      const on = k === 'pause' ? G.paused : k === 'fast' ? G.fast && !G.paused : !G.fast && !G.paused;
      button(c, 'sp' + k, sx + i * (sw + 3), sy + inset, sw, bh2 - inset * 2, fn, { fill: on ? PAL.gold : PAL.navy3, r: 7, flat: true, draw: (bx, by, bw, bh) => playIcons(c, bx + bw / 2, by + bh / 2, 18, k === 'pause' ? 'pause' : k === 'fast' ? 'fast' : 'play') });
    });
    sx += 3 * (sw + 3) + 6;
  }
  const iw2 = P ? 38 : 34;
  button(c, 'book', sx, sy + inset, iw2, bh2 - inset * 2, () => openBook(), { fill: PAL.navy3, r: 7, flat: true, glow: !!G.noteNew, draw: (bx, by, bw, bh) => bookIcon(c, bx + bw / 2, by + bh / 2, 22) });
  sx += iw2 + 4;
  button(c, 'mute', sx, sy + inset, iw2, bh2 - inset * 2, toggleMute, { fill: PAL.navy3, r: 7, flat: true, draw: (bx, by, bw, bh) => speaker(c, bx + bw / 2, by + bh / 2, 18, G.muted) });
}

function primaryButton(c, x, y, w, h, t) {
  const sc = G.scene, s = G.s;
  if (sc === 'night' || sc === 'dusk') {
    const left = s ? s.roster.length - s.nextCall : 0;
    // the next baker's bar would not reach the wage line: the button goes pale (still pressable)
    const cb = G.chalk, n = s ? Bakery.onFloor(s).length : 0;
    const under = cb && cb.bars[n] != null && chalkState(cb.bars[n], cb.wageLine) === 'under';
    button(c, 'call', x, y, w, h, callBaker, {
      disabled: left <= 0, glow: G.hint === 'call' && sc === 'night' && !under, fill: under ? '#c8bfae' : undefined,
      draw: (bx, by, bw, bh) => {
        bakerHead(c, bx + 20, by + bh / 2 + 1, 26, { skin: 2, hair: 0, hat: 0 }, 1);
        ell(c, bx + 31, by + bh / 2 + 8, 7, 7); fillStroke(c, PAL.green, 2); c.fillStyle = '#fff'; c.fillRect(bx + 28, by + bh / 2 + 7, 6, 2); c.fillRect(bx + 30, by + bh / 2 + 5, 2, 6);
        txt(c, 'Call baker', bx + 42, by + bh / 2, Math.min(17, bh * 0.45), INK, 'left');
        if (bw > 205) { rr(c, bx + bw - 66, by + 7, 58, bh - 14, 6); c.fillStyle = 'rgba(42,28,44,0.15)'; c.fill(); txt(c, '$' + G.day().wage + '/hr', bx + bw - 37, by + bh / 2, 13, INK); }
      },
    });
  } else if (sc === 'dawn') {
    const lease = G.run && !G.run.over && Bakery.isLeaseDay(G.c, G.run);
    button(c, 'next', x, y, w, h, nextFromDawn, { glow: G.sceneT > 2.5, draw: (bx, by, bw, bh) => {
      if (G.run.over) { star(c, bx + 22, by + bh / 2, 11, true); txt(c, 'The end', bx + 40, by + bh / 2, 17, INK, 'left'); }
      else if (lease) { keyIcon(c, bx + 22, by + bh / 2, 22); txt(c, 'Lease day', bx + 40, by + bh / 2, 17, INK, 'left'); }
      else { moonIcon(c, bx + 22, by + bh / 2, 20); txt(c, 'Next night', bx + 40, by + bh / 2, 17, INK, 'left'); }
    } });
  } else if (sc === 'lease') {
    button(c, 'sign', x, y, w, h, signLease, { glow: G.sceneT > 6, draw: (bx, by, bw, bh) => { keyIcon(c, bx + 22, by + bh / 2, 22); txt(c, 'Sign lease', bx + 40, by + bh / 2, 17, INK, 'left'); } });
  }
}
function keyIcon(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.5);
  ell(c, -s * 0.22, 0, s * 0.2, s * 0.2); fillStroke(c, PAL.gold2, 2);
  rr(c, -s * 0.05, -s * 0.06, s * 0.5, s * 0.12, 2); fillStroke(c, PAL.gold2, 2);
  c.fillStyle = INK; c.fillRect(s * 0.3, s * 0.05, s * 0.07, s * 0.12); c.fillRect(s * 0.18, s * 0.05, s * 0.07, s * 0.09);
  c.restore();
}
function moonIcon(c, x, y, s) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0, s * 0.42, 0.6, Math.PI * 2 - 0.6 + Math.PI * 0.0, false); c.arc(s * 0.2, -s * 0.12, s * 0.33, Math.PI * 2 - 0.9, 0.9 + Math.PI * 0, true); c.closePath();
  fillStroke(c, '#fff3c0', 2);
  c.restore();
}

// ---- The calendar: tonight and the next few days, with what each moves --------------------------------
function arrow(c, x, y, s, up, col) {
  c.beginPath(); if (up) { c.moveTo(x - s, y + s * 0.6); c.lineTo(x + s, y + s * 0.6); c.lineTo(x, y - s * 0.8); }
  else { c.moveTo(x - s, y - s * 0.6); c.lineTo(x + s, y - s * 0.6); c.lineTo(x, y + s * 0.8); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
}
function drawCalendar(c, x, y, w, h) {
  const run = G.run, npw = G.c.nights_per_week;
  const n = Math.max(4, Math.min(6, Math.floor(w / 52)));
  const cw = w / n;
  let d = run.day, leaseDrawn = false;
  for (let i = 0; i < n; i++) {
    const cx = x + i * cw;
    const isLeaseCell = i > 0 && d % npw === 0 && !leaseDrawn;
    if (isLeaseCell) leaseDrawn = true;
    rr(c, cx + 2, y, cw - 4, h, 7);
    c.fillStyle = i === 0 ? '#fbf7ee' : '#e9e0cc'; c.fill(); c.lineWidth = i === 0 ? 3 : 2; c.strokeStyle = i === 0 ? PAL.gold2 : INK; c.stroke();
    if (isLeaseCell && i > 0) {
      txt(c, 'Sun', cx + cw / 2, y + 11, 11, INK);
      keyIcon(c, cx + cw / 2, y + h * 0.48, Math.min(24, h * 0.4));
      if (run.debt > 0) { bankIcon(c, cx + cw / 2 - 9, y + h - 11, 13); txt(c, '-$' + Math.min(run.debt, G.c.loan_payment), cx + cw / 2 + 2, y + h - 10, 10, '#a8382e', 'left'); }
      continue;
    }
    const day = run.town[d]; if (!day) break;
    txt(c, i === 0 && (G.scene === 'night' || G.scene === 'dusk') && cw > 60 ? 'Tonight' : DAYS[day.dow], cx + cw / 2, y + 11, 11, INK);
    if (day.event) {
      eventIcon(c, cx + cw / 2, y + h * 0.48, Math.min(30, h * 0.42), day.event);
      const ef = eventEffect(day.event);
      if (ef) arrow(c, cx + cw - 10, y + h * 0.33, 5, ef[1], ef[1] === (ef[0] === 'price') ? PAL.green : PAL.red);
    } else loaf(c, cx + cw / 2, y + h * 0.5, Math.min(22, h * 0.32), 'baked');
    txt(c, '$' + day.price.toFixed(2), cx + cw / 2, y + h - 10, 12, day.price < 2.6 ? '#a8382e' : day.price > 4.2 ? '#2f8f5a' : INK);
    d++;
  }
}

// ---- The head baker's chalkboard: one bar a baker, what that one adds, the wage across --------------
function drawChalkboard(c, x, y, w, h) {
  // frame and slate
  rr(c, x, y, w, h, 10); fillStroke(c, '#7a4a2a', 3);
  rr(c, x + 8, y + 8, w - 16, h - 16, 6); fillStroke(c, PAL.slate, 2);
  c.fillStyle = 'rgba(255,255,255,0.04)'; ell(c, x + w * 0.4, y + h * 0.35, w * 0.3, h * 0.12); c.fill();
  // at dawn, and on the end card, the last night's board: what each baker actually added
  if (G.scene === 'dawn' || G.scene === 'end') { if (G.dawnBoard) dawnBoard(c, x, y, w, h, G.dawnBoard); return; }
  const cb = G.chalk; if (!cb || !G.s) return;
  const n = cb.n, onFloor = Bakery.onFloor(G.s);
  const rows = cb.bars.slice(0, n + 1).map((v, i) => ({ v, ghost: i >= n, look: onFloor[i] && onFloor[i].look, id: onFloor[i] && onFloor[i].id, mark: cb.wageLine, close: chalkState(v, cb.wageLine) === 'close' }));
  chalkBars(c, x, y, w, h, rows, 'what each baker adds', cb.wageLine);
}
// A forecast bar against its wage mark. The bars are averaged over a few futures and move in
// whole trays, so within one tray of the line the forecast cannot tell: 'close', not a verdict.
function chalkState(v, mark) {
  if (!isFinite(mark)) return 'over';
  // late in the night the wage line itself is small (few hours left), so the band shrinks with it;
  // a baker adding nothing is never a close call
  if (v > 0 && Math.abs(v - mark) < Math.min(tune.tray_loaves, mark * 0.25)) return 'close';
  return v < mark ? 'under' : 'over';
}
// At dawn: what each baker called tonight actually added, in call order. Sums to the receipt.
function dawnBoard(c, x, y, w, h, db) {
  const rows = db.rows.map(r => ({ v: r.added, look: r.look, mark: r.wageLoaves, part: r.mins < G.c.night_minutes - 1 }));
  const marks = rows.map(r => r.mark).filter(isFinite);
  const same = marks.length && Math.max(...marks) - Math.min(...marks) < 1 ? marks[0] : null;
  chalkBars(c, x, y, w, h, rows, 'what each baker added', same, db.loaves);
}
function chalkBars(c, x, y, w, h, rows, title, line, total) {
  const ix = x + 20, iy = y + 50, iw = w - 40, ih = h - 86;
  loaf(c, x + 24, y + 22, 18, 'baked');
  txt(c, title, x + 38, y + 22, 13, PAL.chalk, 'left', 'normal');
  if (total != null) txt(c, '= ' + total, x + w - 18, y + 22, 13, PAL.gold, 'right');
  const marks = rows.map(r => r.mark).filter(isFinite);
  const top = Math.max(10, ...rows.map(r => Math.abs(r.v)), ...marks.map(m => m * 1.3));
  const base = iy + ih;
  const slots = Math.max(5, rows.length), bw = Math.min(40, iw / slots * 0.7), gap = iw / slots;
  rows.forEach((r, i) => {
    const v = r.v, bx = ix + gap * i + (gap - bw) / 2, bh = Math.max(0, v) / top * ih;
    const under = v < r.mark && !r.close;
    c.save();
    if (r.ghost) { c.setLineDash([5, 4]); rr(c, bx, base - bh, bw, Math.max(3, bh), 5); c.lineWidth = 2.5; c.strokeStyle = 'rgba(244,239,224,0.6)'; c.stroke(); c.setLineDash([]); }
    else {
      rr(c, bx, base - bh, bw, Math.max(3, bh), 5);
      c.fillStyle = under ? '#8f8a80' : r.close ? '#d9b25a' : PAL.crust2; c.fill(); c.lineWidth = 2.5; c.strokeStyle = PAL.chalk; c.stroke();
      // too close to call: a forecast within a tray of the wage line is striped, neither verdict
      if (r.close) { c.save(); rr(c, bx, base - bh, bw, Math.max(3, bh), 5); c.clip(); c.strokeStyle = 'rgba(244,239,224,0.45)'; c.lineWidth = 3; for (let k = -bh; k < bw + bh; k += 9) { c.beginPath(); c.moveTo(bx + k, base); c.lineTo(bx + k + bh, base - bh); c.stroke(); } c.restore(); }
      if (bh > 20) { c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(bx + bw * 0.3 + k * bw * 0.3, base - bh + 6); c.lineTo(bx + bw * 0.4 + k * bw * 0.3, base - bh + 14); c.stroke(); } }
      if (r.id != null && G.sel === r.id) { c.lineWidth = 3; c.strokeStyle = PAL.teal; rr(c, bx - 3, base - bh - 3, bw + 6, bh + 6, 7); c.stroke(); }
    }
    if (v < 0) { c.fillStyle = PAL.red; c.fillRect(bx, base, bw, Math.min(14, -v / top * ih)); }
    // a baker in for part of the night has their own wage mark across their bar
    if (line == null && isFinite(r.mark)) { const my = base - r.mark / top * ih; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(bx - 7, my); c.lineTo(bx + bw + 7, my); c.stroke(); c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - 6, my); c.lineTo(bx + bw + 6, my); c.stroke(); }
    c.restore();
    if (r.ghost) { ell(c, bx + bw / 2, base + 16, 10, 10); c.strokeStyle = 'rgba(244,239,224,0.7)'; c.lineWidth = 2; c.stroke(); txt(c, '+', bx + bw / 2, base + 16, 15, PAL.chalk); }
    else if (r.look) { bakerHead(c, bx + bw / 2, base + 17, 22, r.look, under ? 0 : 1); if (under) { ell(c, bx + bw / 2 + 12, base + 9, 6, 6); fillStroke(c, PAL.red, 1.5); c.fillStyle = '#fff'; c.fillRect(bx + bw / 2 + 9, base + 8, 6, 2); } }
    txt(c, (r.close ? '~' : '') + Math.round(v), bx + bw / 2, base - Math.max(3, bh) - 9, 12, r.ghost ? 'rgba(244,239,224,0.7)' : r.close ? PAL.gold : PAL.chalk);
  });
  // the wage line, in loaves: a baker whose bar is under it costs more than their loaves sell for
  const anyMark = line != null ? line : marks.length ? marks[marks.length - 1] : null;
  if (line != null && isFinite(line)) {
    const wy = base - line / top * ih;
    c.save(); c.setLineDash([8, 6]); c.strokeStyle = '#ff7a6a'; c.lineWidth = 3; c.beginPath(); c.moveTo(ix - 6, wy); c.lineTo(ix + iw + 6, wy); c.stroke(); c.restore();
  }
  if (anyMark != null && isFinite(anyMark)) {
    const wy = base - (line != null ? line : Math.max(...marks)) / top * ih;
    coin(c, ix + iw - 2, wy - 13, 9);
    txt(c, 'wage', ix + iw - 16, wy - 13, 12, '#ff9a8a', 'right');
  }
  c.strokeStyle = PAL.chalk; c.lineWidth = 2; c.beginPath(); c.moveTo(ix - 6, base); c.lineTo(ix + iw + 6, base); c.stroke();
}

// ---- The corkboard: each night a pin, loaves across, cost per loaf up; the price as a string ---------
function drawCorkboard(c, x, y, w, h, big) {
  rr(c, x, y, w, h, 10); fillStroke(c, '#7a4a2a', 3);
  rr(c, x + 8, y + 8, w - 16, h - 16, 6); fillStroke(c, '#c89a62', 2);
  c.fillStyle = 'rgba(120,80,40,0.25)'; for (let k = 0; k < 40; k++) { ell(c, x + 12 + ((k * 73) % (w - 24)), y + 12 + ((k * 41) % (h - 24)), 1.5, 1.5); c.fill(); }
  const pins = G.run.history.filter(r => r.perLoaf != null);
  const ix = x + (big ? 52 : 34), iy = y + 18, iw = w - (big ? 74 : 50), ih = h - (big ? 64 : 48);
  // paper with axes
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix, iy + ih); c.lineTo(ix + iw, iy + ih); c.stroke();
  c.save(); c.translate(x + (big ? 26 : 18), iy + ih / 2); c.rotate(-Math.PI / 2); txt(c, 'cost per loaf', 0, 0, big ? 15 : 11, INK, 'center', 'normal'); c.restore();
  txt(c, 'loaves', ix + iw / 2, iy + ih + (big ? 20 : 14), big ? 15 : 11, INK, 'center', 'normal');
  const maxQ = Math.max(220, ...pins.map(p => p.loaves), ...(G.scene === 'dawn' && G.whatIf ? G.whatIf.map(q => q.loaves) : [])) * 1.1;
  const price = G.scene === 'dawn' && G.receipt ? G.receipt.price : G.day() ? G.day().price : 3.5;
  const maxC = Math.max(6, price * 1.8);
  const px = q => ix + q / maxQ * iw, py = v => iy + ih - Math.min(v, maxC) / maxC * ih;
  // tick marks on cost
  for (let v = 1; v < maxC; v++) { c.strokeStyle = 'rgba(42,28,44,0.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ix - 4, py(v)); c.lineTo(ix, py(v)); c.stroke(); if (big) txt(c, '$' + v, ix - 8, py(v), 11, 'rgba(42,28,44,0.7)', 'right', 'normal'); }
  // the price string: pins under it made money
  const sy = py(price);
  c.save(); c.strokeStyle = '#c0392b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ix, sy); c.quadraticCurveTo(ix + iw / 2, sy + 4, ix + iw, sy); c.stroke(); c.restore();
  ell(c, ix, sy, 4, 4); c.fillStyle = '#c0392b'; c.fill(); ell(c, ix + iw, sy, 4, 4); c.fill();
  priceTagSmall(c, ix + iw - (big ? 40 : 30), sy - (big ? 14 : 11), price, big);
  // at dawn, tonight's what-if in chalk: the same night with 1, 2, 3... bakers. It traces the U
  // even on a night you kept small or shut; the coin marks the crew that would have left the most,
  // which sits right of the curve's bottom on an ordinary night
  if (G.scene === 'dawn' && G.whatIf && G.whatIf.length > 1) {
    const pts = G.whatIf.filter(q => q.perLoaf != null).map(q => [px(q.loaves), py(q.perLoaf), q]);
    const k = Math.min(1, Math.max(0, (G.sceneT - 1.4) * 1.5));
    c.save(); c.globalAlpha = 0.85 * k;
    c.setLineDash([5, 5]); c.strokeStyle = '#fbf7ee'; c.lineWidth = big ? 2.5 : 1.8;
    c.beginPath(); pts.forEach(([X, Y], i) => (i ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.stroke(); c.setLineDash([]);
    const said = [];
    pts.forEach(([X, Y, q]) => {
      ell(c, X, Y, big ? 5 : 3.5, big ? 5 : 3.5); fillStroke(c, '#c89a62', 2, '#fbf7ee');
      // the crew size under each dot, unless it would sit on another's
      const lx = X + (said.some(([a, b]) => Math.hypot(a - X, b - Y - 14) < 14) ? 12 : 0);
      if (big && !said.some(([a, b]) => Math.hypot(a - lx, b - Y - 14) < 12)) { txt(c, String(q.k), lx, Y + 14, 10, 'rgba(42,28,44,0.75)'); said.push([lx, Y + 14]); }
    });
    let best = null; G.whatIf.forEach(q => { if (q.perLoaf != null && q.left > q.shut && (!best || q.left > best.left)) best = q; });
    if (best) coin(c, px(best.loaves), py(best.perLoaf) - (big ? 16 : 11), big ? 8 : 6);
    c.restore();
  }
  const cols = ['#f2c94c', '#4b8fd8', '#5fb06a', '#e8eef2', '#e8584a', '#9b6ad0', '#3aa7a0', '#f0a02a'];
  pins.forEach((p, i) => {
    const last = i === pins.length - 1 && G.scene === 'dawn' && G.receipt && G.receipt.perLoaf != null;
    let X = px(p.loaves), Y = py(p.perLoaf);
    let drop = 0;
    if (last) { const k = Math.min(1, Math.max(0, (G.sceneT - 0.6) * 2)); drop = (1 - k) * 40; c.globalAlpha = k; }
    const r = big ? 7 : 5;
    ell(c, X + 2, Y + 3, r, r * 0.6); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
    ell(c, X, Y - drop, r, r); fillStroke(c, cols[p.week % cols.length], 2);
    c.fillStyle = 'rgba(255,255,255,0.7)'; ell(c, X - r * 0.3, Y - drop - r * 0.3, r * 0.3, r * 0.3); c.fill();
    if (p.perLoaf > maxC) arrow(c, X, Y - r - 6, 4, true, '#fff');
    if (last) { c.globalAlpha = 1; if (G.sceneT > 1.1) { c.strokeStyle = PAL.red; c.lineWidth = 2.5; ell(c, X, Y, r + 6 + Math.sin(G.t * 6) * 2, r + 6 + Math.sin(G.t * 6) * 2); c.stroke(); } G.lastPin = [X, Y]; }
  });
}
function priceTagSmall(c, x, y, price, big) {
  const s = big ? 1 : 0.8;
  rr(c, x - 26 * s, y - 10 * s, 52 * s, 20 * s, 4); fillStroke(c, '#fbf7ee', 2);
  loaf(c, x - 15 * s, y, 12 * s);
  txt(c, '$' + price.toFixed(2), x + 6 * s, y, 11 * s, '#c0392b');
}

// ---- The side panel (or the bottom panel on a phone) -------------------------------------------------
function drawSide(c, t) {
  const S = G.side; if (!S) return;
  if (!G.run) { demoSide(c, S, t); return; }
  c.fillStyle = '#0d1236'; c.fillRect(S.x, S.y, S.w, S.h);
  c.fillStyle = PAL.navy3; c.fillRect(S.x, S.y, G.portrait ? S.w : 3, G.portrait ? 3 : S.h);
  const pad = 10, P = G.portrait;
  if (G.scene === 'lease') { drawLeaseSide(c, S, t); return; }
  if (P) {
    const calH = 56;
    drawCalendar(c, S.x + pad, S.y + 8, S.w - pad * 2, calH);
    if (G.scene === 'dawn') drawCorkboard(c, S.x + pad, S.y + calH + 14, S.w - pad * 2, S.h - calH - 22, false);
    else drawChalkboard(c, S.x + pad, S.y + calH + 14, S.w - pad * 2, S.h - calH - 22);
  } else {
    const calH = 70;
    drawCalendar(c, S.x + pad, S.y + 10, S.w - pad * 2, calH);
    // at dawn the big corkboard is in the room, so the chalkboard takes the whole side; on the end
    // card the corkboard does: every night of the run, the U they drew
    if (G.scene === 'end') { drawCorkboard(c, S.x + pad, S.y + calH + 20, S.w - pad * 2, S.h - calH - 30, false); return; }
    const chH = G.scene === 'dawn' ? S.h - calH - 30 : Math.min(310, (S.h - calH - 30) * 0.56);
    drawChalkboard(c, S.x + pad, S.y + calH + 20, S.w - pad * 2, chH);
    if (G.scene !== 'dawn') drawCorkboard(c, S.x + pad, S.y + calH + chH + 30, S.w - pad * 2, S.h - calH - chH - 40, false);
  }
}

// Before the first night (behind the title): the two boards the game is played on, chalked up as
// a taste of what is coming. Pictures only, no numbers or words.
function demoSide(c, S, t) {
  c.fillStyle = '#0d1236'; c.fillRect(S.x, S.y, S.w, S.h);
  c.fillStyle = PAL.navy3; c.fillRect(S.x, S.y, 3, S.h);
  const pad = 10, x = S.x + pad, w = S.w - pad * 2;
  const chH = Math.min(310, S.h * 0.52), y = S.y + 12;
  rr(c, x, y, w, chH, 10); fillStroke(c, '#7a4a2a', 3);
  rr(c, x + 8, y + 8, w - 16, chH - 16, 6); fillStroke(c, PAL.slate, 2);
  const base = y + chH - 46, bw = Math.min(36, w / 7), looks = [{ skin: 1, hair: 0, hat: 0 }, { skin: 3, hair: 1, hat: 1 }, { skin: 0, hair: 3, hat: 2 }, { skin: 4, hair: 0, hat: 3 }];
  [0.9, 0.62, 0.36, 0.14].forEach((v, i) => {
    const bx = x + 24 + i * (w - 48) / 4, grow = Math.min(1, Math.max(0, (t - i * 0.4) * 1.2)), bh = v * (chH - 90) * grow;
    rr(c, bx, base - bh, bw, Math.max(3, bh), 5); c.fillStyle = v < 0.3 ? '#8f8a80' : PAL.crust2; c.fill(); c.lineWidth = 2.5; c.strokeStyle = PAL.chalk; c.stroke();
    bakerHead(c, bx + bw / 2, base + 18, 22, looks[i], v < 0.3 ? 0 : 1);
  });
  const wy = base - 0.3 * (chH - 90);
  c.save(); c.setLineDash([8, 6]); c.strokeStyle = '#ff7a6a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 16, wy); c.lineTo(x + w - 16, wy); c.stroke(); c.restore();
  coin(c, x + w - 22, wy - 13, 9);
  c.strokeStyle = PAL.chalk; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 16, base); c.lineTo(x + w - 16, base); c.stroke();
  const cy = y + chH + 12, cH = S.y + S.h - cy - 10;
  rr(c, x, cy, w, cH, 10); fillStroke(c, '#7a4a2a', 3);
  rr(c, x + 8, cy + 8, w - 16, cH - 16, 6); fillStroke(c, '#c89a62', 2);
  const ix = x + 28, iy = cy + 20, iw = w - 52, ih = cH - 46;
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix, iy + ih); c.lineTo(ix + iw, iy + ih); c.stroke();
  const cols = ['#f2c94c', '#4b8fd8', '#5fb06a', '#e8eef2', '#e8584a', '#9b6ad0'];
  [[0.1, 0.25], [0.22, 0.5], [0.36, 0.66], [0.5, 0.72], [0.64, 0.68], [0.78, 0.5], [0.9, 0.22]].forEach(([fx, fy], i) => {
    const px = ix + fx * iw, py = iy + fy * ih;
    ell(c, px + 2, py + 3, 6, 3.6); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
    ell(c, px, py, 6, 6); fillStroke(c, cols[i % cols.length], 2);
  });
}

// ---- In the world: the tag on a picked baker, the first-time hand, the dusk sign ------------------------
function worldToScreen(wx, wy) { return [wx - G.camX + G.view.x, wy - G.camY + G.view.y]; }
function worldUI(c, t) {
  const T = G.T;
  if (G.s && G.sel != null && (G.scene === 'night' || G.scene === 'dusk')) {
    const b = G.s.bakers.find(q => q.id === G.sel && !q.gone && !q.leaving);
    if (!b) { G.sel = null; return; }
    const big = G.portrait, f = W.feet(b, 1), tw = big ? 170 : 150, th = big ? 76 : 58, bh = big ? 40 : 22;
    let x = f[0] + T * 0.4, y = f[1] - T * 1.9 - (big ? 18 : 0);
    if (x + tw > G.camX + G.view.w - 4) x = f[0] - T * 0.4 - tw;
    x = Math.max(G.camX + 4, x); y = Math.max(G.camY + 4, y);
    rr(c, x, y, tw, th, 9); fillStroke(c, PAL.navy2, 3, PAL.teal);
    txt(c, b.name, x + 10, y + 15, 15, PAL.cream, 'left');
    if (b.knack) knackIcon(c, x + tw - 18, y + 15, 22, b.knack);
    const on = Bakery.onFloor(G.s), i = on.indexOf(b), add = G.chalk && i >= 0 ? G.chalk.bars[i] : null;
    if (add != null) { loaf(c, x + 70, y + 15, 14); txt(c, (add >= 0 ? '+' : '') + Math.round(add), x + 80, y + 15, 14, chalkState(add, G.chalk.wageLine) === 'under' ? '#ff9a8a' : PAL.gold, 'left'); }
    const [sx, sy] = worldToScreen(x + 8, y + 30);
    rr(c, x + 8, y + 30, tw - 16, bh, 6); c.fillStyle = PAL.navy3; c.fill(); c.lineWidth = 2; c.strokeStyle = PAL.teal; c.stroke();
    doorIcon(c, x + 26, y + 30 + bh / 2, big ? 20 : 16); txt(c, 'Send home', x + (big ? 46 : 42), y + 30 + bh / 2, big ? 15 : 13, PAL.cream, 'left');
    G.btns.push({ id: 'home', x: sx, y: sy, w: tw - 16, h: bh, fn: () => sendHome(b.id) });
  }
  if (G.scene === 'dusk') duskSign(c, t);
}

function duskSign(c, t) {
  // a sign hung in the middle of the view: open, or stay shut and pay only the rent
  const cx = G.camX + G.view.w / 2, cy = G.camY + G.view.h * 0.6, T = G.T;
  const w = Math.min(300, G.view.w * 0.8), h = 128;
  const x = cx - w / 2, y = cy - h / 2, sw = Math.sin(t * 1.6) * 0.015;
  c.save(); c.translate(cx, y - 30); c.rotate(sw); c.translate(-cx, -(y - 30));
  c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx - w * 0.3, y); c.lineTo(cx, y - 30); c.lineTo(cx + w * 0.3, y); c.stroke();
  rr(c, x, y, w, h, 14); fillStroke(c, PAL.navy, 3.5);
  // tonight's price, big
  priceTag(c, x + 62, y + 36, T * 0.95, G.day().price);
  const ev = G.day().event;
  if (ev) eventIcon(c, x + w - 46, y + 34, 44, ev);
  else txt(c, DAYS[G.day().dow], x + w - 46, y + 34, 18, PAL.gold);
  c.restore();
  const [ox, oy] = worldToScreen(x + 12, y + 72);
  const ow = w * 0.56 - 18, oh = 44;
  // open
  c.save(); rr(c, x + 12, y + 72, ow, oh, 10); c.fillStyle = PAL.gold; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  sunIcon(c, x + 36, y + 94, 24); txt(c, 'Open', x + 56, y + 94, 19, INK, 'left'); c.restore();
  G.btns.push({ id: 'open', x: ox, y: oy, w: ow, h: oh, fn: openShop });
  // stay shut: the rent is owed anyway
  const kx = x + 12 + ow + 8, kw = w - ow - 32;
  rr(c, kx, y + 72, kw, oh, 10); c.fillStyle = '#3a4270'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  closedSign(c, kx + 20, y + 88, 22);
  txt(c, '-$' + Math.round(G.s.cond.rentTotal), kx + 36, y + 88, 14, '#ff9a8a', 'left');
  txt(c, 'shut', kx + 36, y + 104, 11, PAL.cream, 'left', 'normal');
  const [kxs, kys] = worldToScreen(kx, y + 72);
  G.btns.push({ id: 'shut', x: kxs, y: kys, w: kw, h: oh, fn: stayShut });
}
function sunIcon(c, x, y, s) {
  c.save(); c.translate(x, y);
  c.strokeStyle = INK; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32); c.lineTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48); c.stroke(); }
  ell(c, 0, 0, s * 0.24, s * 0.24); fillStroke(c, '#fff3a0', 2);
  c.restore();
}
function closedSign(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.08);
  rr(c, -s * 0.5, -s * 0.3, s, s * 0.6, 3); fillStroke(c, '#e8584a', 2);
  c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-s * 0.3, 0); c.lineTo(s * 0.3, 0); c.stroke();
  c.restore();
}

// The first-time hand: points once at what to do next.
function drawHints(c, t) {
  if (G.scene === 'night' && G.hint === 'call') {
    const b = G.btns.find(q => q.id === 'call');
    if (b) handPointer(c, b.x + b.w * 0.22, b.y + b.h + 2, 30, t);
  }
  if (G.scene === 'night' && G.hint === 'drag' && G.s && G.s.t > 40 && G.sel == null) {
    // a ghost hand drags the newest baker toward the oven door
    const on = Bakery.onFloor(G.s), b = on[on.length - 1];
    const oven = G.s.items.find(i => Bakery.isOven(i));
    if (b && oven) {
      const f = W.feet(b, 1), [sx, sy] = worldToScreen(f[0], f[1] - G.T * 0.5);
      const [ex, ey] = worldToScreen(W.wx(oven.x + 1), W.wy(1.5));
      const k = (t * 0.6) % 1, e = k < 0.7 ? k / 0.7 : 1;
      c.save(); c.globalAlpha = k < 0.85 ? 0.9 : (1 - k) * 6;
      c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
      handPointer(c, sx + (ex - sx) * e, sy + (ey - sy) * e, 28, 0);
      c.restore();
    }
  }
}

function drawPanels(c, t) {
  if (G.scene !== 'title' && townBox.style.display !== 'none') townBox.style.display = 'none';
  drawHUD(c, t);
  drawSide(c, t);
  if (G.scene === 'dawn') drawDawnCards(c, t);
  if (G.scene === 'lease') drawLeaseUI(c, t);
  if (G.scene === 'title') drawTitle(c, t);
  if (G.scene === 'end') drawEnd(c, t);
  if (G.paused && G.scene === 'night') { c.fillStyle = 'rgba(10,14,40,0.35)'; c.fillRect(G.view.x, G.view.y, G.view.w, G.view.h); playIcons(c, G.view.x + G.view.w / 2, G.view.y + G.view.h / 2, 80, 'pause'); }
  drawHints(c, t);
  if (G.book) drawBook(c, t);
}

