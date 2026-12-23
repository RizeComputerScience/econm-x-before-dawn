// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// draw.js: every figure, prop and icon, drawn in code in the look of references/before-dawn/
// screen1.png (thick dark outlines, warm lamp light on navy). No images, no emoji.
'use strict';

const INK = '#2a1c2c';
const PAL = {
  navy: '#10153a', navy2: '#1a2150', navy3: '#243070', gold: '#ffd76a', gold2: '#f0a02a', cream: '#f9f3e3',
  wall: '#e3cfae', wall2: '#d9c2a0', tile: '#dfe6df', tileLine: '#aab7b0', trim: '#2f6b5d',
  wood: '#a97a55', wood2: '#b58761', wood3: '#8a5c3c', woodDark: '#5a3a26', brick: '#b65e3b', brick2: '#9a4a2e',
  slate: '#26332d', slate2: '#1f2a25', chalk: '#f4efe0', red: '#e8584a', green: '#5fd08a', teal: '#5fe0d0',
  crust: '#c9772e', crust2: '#e39a45', dough: '#f3e4c4', burnt: '#3a2a22', steel: '#b9c3cc', steel2: '#7d8a96',
};
const SKIN = ['#f6d3b3', '#e8b48f', '#c98d63', '#9a6440', '#6b4129'];
const HAIR = ['#2a1c2c', '#6b3f22', '#c9772e', '#e8c27a', '#9a9a9a', '#b4442f'];
const APRON = ['#e8584a', '#4b8fd8', '#5fb06a', '#e0a63a', '#9b6ad0', '#3aa7a0'];
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function fillStroke(c, fill, lw = 2.5, stroke = INK) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); } }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); }
function txt(c, s, x, y, size, color, align = 'center', weight = 'bold', base = 'middle') {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = base; c.fillText(s, x, y);
}
function txtOut(c, s, x, y, size, color, align = 'center', lw = 4) {
  c.font = `bold ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
}
function money(v, sign) {
  const n = Math.round(Math.abs(v)).toLocaleString('en-US');
  return (v < -0.5 ? '-$' : sign && v > 0.5 ? '+$' : '$') + n;
}

// ---- Bread --------------------------------------------------------------------------------
function loaf(c, x, y, s, state = 'baked', glow = 0) {
  // a bloomer with three slashes; state picks the colour
  const col = state === 'dough' || state === 'proving' ? PAL.dough : state === 'proved' ? '#f7e2b0' :
    state === 'burnt' ? PAL.burnt : state === 'flat' ? '#cdbf9f' : state === 'baking' ? '#e8b878' : PAL.crust;
  c.save(); c.translate(x, y);
  const h = state === 'flat' ? s * 0.3 : state === 'proving' ? s * 0.42 : s * 0.5;
  ell(c, 0, 0, s * 0.55, h); fillStroke(c, col, Math.max(1, s * 0.09));
  if (state === 'baked' || state === 'baking' || state === 'cooling' || state === 'cooled' || state === 'hot') {
    c.strokeStyle = '#f6c27a'; c.lineWidth = Math.max(1, s * 0.07);
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.22 - s * 0.06, -h * 0.5); c.lineTo(i * s * 0.22 + s * 0.06, h * 0.45); c.stroke(); }
  }
  if (glow) { c.globalAlpha = glow; ell(c, 0, 0, s * 0.7, h * 1.3); c.fillStyle = '#fff3c0'; c.fill(); c.globalAlpha = 1; }
  c.restore();
}
function tray(c, x, y, w, state, t) {
  c.save(); c.translate(x, y);
  rr(c, -w / 2, -w * 0.12, w, w * 0.24, 3); fillStroke(c, PAL.steel2, 2);
  const s = w / 3.6;
  if (state === 'cat') { c.restore(); return; }
  for (let i = 0; i < 3; i++) loaf(c, -w / 3 + i * w / 3, -w * 0.12, s, state);
  if ((state === 'hot' || state === 'cooling') && t != null) steam(c, 0, -w * 0.3, w * 0.4, t);
  if (state === 'burnt' && t != null) smoke(c, 0, -w * 0.3, w * 0.5, t);
  c.restore();
}
function steam(c, x, y, s, t) {
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const ph = (t * 1.5 + i) % 1;
    c.globalAlpha = 0.7 * (1 - ph);
    c.beginPath(); c.moveTo(x + i * s * 0.4, y - ph * s);
    c.quadraticCurveTo(x + i * s * 0.4 + s * 0.2, y - ph * s - s * 0.3, x + i * s * 0.4, y - ph * s - s * 0.6); c.stroke();
  }
  c.restore();
}
function smoke(c, x, y, s, t) {
  c.save();
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.8 + i / 3) % 1;
    c.globalAlpha = 0.6 * (1 - ph); ell(c, x + Math.sin(ph * 6 + i) * s * 0.3, y - ph * s * 1.6, s * (0.25 + ph * 0.3), s * (0.22 + ph * 0.25));
    c.fillStyle = '#4a4040'; c.fill();
  }
  c.restore();
}

// ---- Icons (HUD, calendar, receipt, cards) ----------------------------------------------------
function coin(c, x, y, r) { ell(c, x, y, r, r); fillStroke(c, PAL.gold2, Math.max(1.5, r * 0.18)); ell(c, x, y, r * 0.62, r * 0.62); c.strokeStyle = '#ffe9a8'; c.lineWidth = Math.max(1, r * 0.12); c.stroke(); txt(c, '$', x, y + r * 0.05, r * 1.05, INK); }
function sack(c, x, y, s, empty) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-s * 0.35, -s * 0.3); c.quadraticCurveTo(-s * 0.5, s * 0.45, -s * 0.3, s * 0.48); c.lineTo(s * 0.3, s * 0.48);
  c.quadraticCurveTo(s * 0.5, s * 0.45, s * 0.35, -s * 0.3); c.quadraticCurveTo(0, -s * (empty ? 0.2 : 0.42), -s * 0.35, -s * 0.3); c.closePath();
  fillStroke(c, empty ? '#cdbfa6' : '#efe6d4', Math.max(1.2, s * 0.08));
  c.beginPath(); c.moveTo(-s * 0.2, -s * 0.36); c.lineTo(-s * 0.1, -s * 0.5); c.lineTo(s * 0.1, -s * 0.5); c.lineTo(s * 0.2, -s * 0.36); c.strokeStyle = INK; c.lineWidth = Math.max(1, s * 0.07); c.stroke();
  if (!empty) { c.fillStyle = '#c9a66b'; c.font = `bold ${s * 0.22}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; ell(c, 0, s * 0.1, s * 0.13, s * 0.13); c.fill(); }
  c.restore();
}
function houseIcon(c, x, y, s, col = '#c8553d') {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-s * 0.45, -s * 0.05); c.lineTo(0, -s * 0.45); c.lineTo(s * 0.45, -s * 0.05); c.lineTo(s * 0.35, -s * 0.05); c.lineTo(s * 0.35, s * 0.42); c.lineTo(-s * 0.35, s * 0.42); c.lineTo(-s * 0.35, -s * 0.05); c.closePath();
  fillStroke(c, col, Math.max(1.2, s * 0.08));
  rr(c, -s * 0.1, s * 0.1, s * 0.2, s * 0.32, 2); fillStroke(c, '#5a3a26', Math.max(1, s * 0.05));
  c.restore();
}
function bankIcon(c, x, y, s) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-s * 0.5, -s * 0.15); c.lineTo(0, -s * 0.48); c.lineTo(s * 0.5, -s * 0.15); c.closePath(); fillStroke(c, '#c9d3dd', Math.max(1.2, s * 0.07));
  for (let i = -2; i <= 2; i++) { rr(c, i * s * 0.18 - s * 0.05, -s * 0.12, s * 0.1, s * 0.42, 1); fillStroke(c, '#e7edf2', Math.max(1, s * 0.05)); }
  rr(c, -s * 0.5, s * 0.3, s, s * 0.14, 2); fillStroke(c, '#c9d3dd', Math.max(1.2, s * 0.07));
  c.restore();
}
function ovenIcon(c, x, y, s, broken) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-s * 0.45, s * 0.4); c.lineTo(-s * 0.45, -s * 0.05); c.quadraticCurveTo(-s * 0.45, -s * 0.45, 0, -s * 0.45); c.quadraticCurveTo(s * 0.45, -s * 0.45, s * 0.45, -s * 0.05); c.lineTo(s * 0.45, s * 0.4); c.closePath();
  fillStroke(c, PAL.brick, Math.max(1.2, s * 0.08));
  c.beginPath(); c.moveTo(-s * 0.22, s * 0.25); c.lineTo(-s * 0.22, s * 0.02); c.quadraticCurveTo(0, -s * 0.24, s * 0.22, s * 0.02); c.lineTo(s * 0.22, s * 0.25); c.closePath();
  fillStroke(c, broken ? '#3a3040' : '#ffb347', Math.max(1, s * 0.06));
  if (broken) { // a wrench across it
    c.strokeStyle = '#cfd6dd'; c.lineWidth = s * 0.12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * 0.3, s * 0.35); c.lineTo(s * 0.3, -s * 0.25); c.stroke();
    c.strokeStyle = INK; c.lineWidth = s * 0.04; c.stroke();
  }
  c.restore();
}
function bakerHead(c, x, y, s, look, mood = 0) {
  look = look || { skin: 1, hair: 0, hat: 0, apron: 0 };
  c.save(); c.translate(x, y);
  ell(c, 0, s * 0.05, s * 0.42, s * 0.4); fillStroke(c, SKIN[look.skin % 5], Math.max(1.2, s * 0.07));
  c.fillStyle = HAIR[look.hair % 6];
  c.beginPath(); c.ellipse(0, -s * 0.12, s * 0.42, s * 0.22, 0, Math.PI, 0); c.fill();
  hat(c, 0, -s * 0.22, s, look.hat % 4);
  c.fillStyle = INK; ell(c, -s * 0.14, s * 0.06, s * 0.045, s * 0.06); c.fill(); ell(c, s * 0.14, s * 0.06, s * 0.045, s * 0.06); c.fill();
  c.strokeStyle = INK; c.lineWidth = Math.max(1, s * 0.05); c.beginPath();
  // mood above a half: a smile (the corners up); below: a frown
  if (mood > 0.5) { c.moveTo(-s * 0.12, s * 0.18); c.quadraticCurveTo(0, s * 0.32, s * 0.12, s * 0.18); }
  else { c.moveTo(-s * 0.1, s * 0.26); c.quadraticCurveTo(0, s * 0.17, s * 0.1, s * 0.26); }
  c.stroke();
  c.fillStyle = 'rgba(232,88,74,0.35)'; ell(c, -s * 0.26, s * 0.16, s * 0.07, s * 0.045); c.fill(); ell(c, s * 0.26, s * 0.16, s * 0.07, s * 0.045); c.fill();
  c.restore();
}
function hat(c, x, y, s, kind) {
  c.save(); c.translate(x, y);
  const lw = Math.max(1.2, s * 0.06);
  if (kind === 0) { // toque
    rr(c, -s * 0.3, -s * 0.08, s * 0.6, s * 0.16, s * 0.04); fillStroke(c, '#fff', lw);
    c.beginPath(); c.arc(-s * 0.16, -s * 0.2, s * 0.18, 0, Math.PI * 2); c.arc(s * 0.16, -s * 0.2, s * 0.18, 0, Math.PI * 2); c.arc(0, -s * 0.32, s * 0.2, 0, Math.PI * 2);
    fillStroke(c, '#fff', lw);
  } else if (kind === 1) { // cap
    c.beginPath(); c.ellipse(0, 0, s * 0.4, s * 0.2, 0, Math.PI, 0); fillStroke(c, '#3a4a8a', lw);
    rr(c, 0, -s * 0.03, s * 0.5, s * 0.08, 3); fillStroke(c, '#2c376a', lw);
  } else if (kind === 2) { // bandana
    c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.22, 0, Math.PI, 0); fillStroke(c, '#7b4fc0', lw);
    c.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { ell(c, i * s * 0.14, -s * 0.08, s * 0.03, s * 0.03); c.fill(); }
  } else { // beret
    ell(c, s * 0.04, -s * 0.06, s * 0.42, s * 0.15); fillStroke(c, '#c0392b', lw);
    c.fillStyle = INK; c.fillRect(s * 0.02, -s * 0.25, s * 0.05, s * 0.08);
  }
  c.restore();
}
function knackIcon(c, x, y, s, knack) {
  c.save(); c.translate(x, y);
  ell(c, 0, 0, s * 0.5, s * 0.5); fillStroke(c, '#fff8e6', Math.max(1.2, s * 0.08));
  const lw = Math.max(1.2, s * 0.08);
  if (knack === 'bench') { // whisk
    c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.moveTo(0, s * 0.35); c.lineTo(0, s * 0.05); c.stroke();
    c.beginPath(); c.ellipse(0, -s * 0.12, s * 0.13, s * 0.22, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.ellipse(0, -s * 0.12, s * 0.05, s * 0.22, 0, 0, Math.PI * 2); c.stroke();
  } else if (knack === 'oven') { // mitt
    c.beginPath(); c.moveTo(-s * 0.18, s * 0.32); c.lineTo(-s * 0.2, -s * 0.05); c.quadraticCurveTo(-s * 0.2, -s * 0.32, 0, -s * 0.32); c.quadraticCurveTo(s * 0.2, -s * 0.32, s * 0.2, -s * 0.05); c.lineTo(s * 0.18, s * 0.32); c.closePath();
    fillStroke(c, '#e8584a', lw);
    ell(c, s * 0.24, -s * 0.02, s * 0.09, s * 0.14); fillStroke(c, '#e8584a', lw);
  } else if (knack === 'van') { // running shoe
    c.beginPath(); c.moveTo(-s * 0.32, s * 0.18); c.lineTo(-s * 0.3, -s * 0.12); c.lineTo(-s * 0.05, -s * 0.12); c.lineTo(s * 0.08, s * 0.02); c.lineTo(s * 0.32, s * 0.06); c.lineTo(s * 0.34, s * 0.2); c.closePath();
    fillStroke(c, '#4b8fd8', lw);
    c.strokeStyle = '#fff'; c.lineWidth = lw * 0.7; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.05); c.lineTo(-s * 0.36, -s * 0.05); c.moveTo(-s * 0.48, s * 0.06); c.lineTo(-s * 0.37, s * 0.06); c.stroke();
  }
  c.restore();
}
function hourglass(c, x, y, s) {
  c.save(); c.translate(x, y);
  rr(c, -s * 0.55, -s * 0.55, s * 1.1, s * 1.1, s * 0.2); fillStroke(c, '#fff', Math.max(1.2, s * 0.08));
  c.beginPath(); c.moveTo(-s * 0.25, -s * 0.35); c.lineTo(s * 0.25, -s * 0.35); c.lineTo(-s * 0.25, s * 0.35); c.lineTo(s * 0.25, s * 0.35); c.closePath();
  c.lineWidth = Math.max(1.2, s * 0.08); c.strokeStyle = INK; c.stroke();
  c.fillStyle = PAL.gold2; c.beginPath(); c.moveTo(-s * 0.12, s * 0.3); c.lineTo(s * 0.12, s * 0.3); c.lineTo(0, s * 0.08); c.fill();
  c.restore();
}
function star(c, x, y, r, on, dark) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  c.closePath(); fillStroke(c, on ? PAL.gold : dark ? 'rgba(42,28,44,0.12)' : 'rgba(255,255,255,0.12)', Math.max(1.2, r * 0.14), on ? INK : dark ? 'rgba(42,28,44,0.4)' : 'rgba(255,255,255,0.35)');
}
function bookIcon(c, x, y, s, glow) {
  c.save(); c.translate(x, y);
  if (glow) { c.globalAlpha = 0.5 + 0.4 * Math.sin(glow * 6); ell(c, 0, 0, s * 0.8, s * 0.8); c.fillStyle = PAL.gold; c.fill(); c.globalAlpha = 1; }
  rr(c, -s * 0.4, -s * 0.45, s * 0.8, s * 0.9, s * 0.08); fillStroke(c, '#8a3b2a', Math.max(1.2, s * 0.08));
  rr(c, -s * 0.28, -s * 0.45, s * 0.6, s * 0.9, 2); fillStroke(c, '#b5523a', Math.max(1, s * 0.06));
  c.fillStyle = PAL.gold; c.fillRect(-s * 0.12, -s * 0.2, s * 0.32, s * 0.08);
  c.restore();
}
function speaker(c, x, y, s, muted) {
  c.save(); c.translate(x, y); c.fillStyle = '#fff';
  c.beginPath(); c.moveTo(-s * 0.4, -s * 0.15); c.lineTo(-s * 0.15, -s * 0.15); c.lineTo(s * 0.12, -s * 0.4); c.lineTo(s * 0.12, s * 0.4); c.lineTo(-s * 0.15, s * 0.15); c.lineTo(-s * 0.4, s * 0.15); c.closePath(); c.fill();
  c.strokeStyle = muted ? PAL.red : '#fff'; c.lineWidth = s * 0.1; c.lineCap = 'round';
  if (muted) { c.beginPath(); c.moveTo(s * 0.22, -s * 0.2); c.lineTo(s * 0.48, s * 0.2); c.moveTo(s * 0.48, -s * 0.2); c.lineTo(s * 0.22, s * 0.2); c.stroke(); }
  else { c.beginPath(); c.arc(s * 0.12, 0, s * 0.25, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(s * 0.12, 0, s * 0.42, -0.8, 0.8); c.stroke(); }
  c.restore();
}
function playIcons(c, x, y, s, kind) {
  c.save(); c.translate(x, y); c.fillStyle = kind === 'active' ? INK : '#fff';
  const tri = (dx) => { c.beginPath(); c.moveTo(dx - s * 0.2, -s * 0.3); c.lineTo(dx + s * 0.25, 0); c.lineTo(dx - s * 0.2, s * 0.3); c.closePath(); c.fill(); };
  if (kind === 'pause') { c.fillRect(-s * 0.25, -s * 0.3, s * 0.18, s * 0.6); c.fillRect(s * 0.07, -s * 0.3, s * 0.18, s * 0.6); }
  else if (kind === 'fast') { tri(-s * 0.18); tri(s * 0.22); }
  else tri(0);
  c.restore();
}
function doorIcon(c, x, y, s) {
  c.save(); c.translate(x, y);
  rr(c, -s * 0.3, -s * 0.45, s * 0.6, s * 0.9, 3); fillStroke(c, '#7a4a2a', Math.max(1.2, s * 0.08));
  c.fillStyle = PAL.gold; ell(c, s * 0.15, 0, s * 0.06, s * 0.06); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = s * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * 0.05, 0); c.lineTo(-s * 0.55, 0); c.moveTo(-s * 0.4, -s * 0.15); c.lineTo(-s * 0.55, 0); c.lineTo(-s * 0.4, s * 0.15); c.stroke();
  c.restore();
}
function handPointer(c, x, y, s, t) {
  // a white glove with its index finger up; the fingertip touches (x, y) and it bobs
  const b = Math.abs(Math.sin(t * 5)) * s * 0.14;
  c.save(); c.translate(x, y + b);
  const lw = Math.max(2, s * 0.08);
  rr(c, -s * 0.26, s * 0.92, s * 0.52, s * 0.2, s * 0.05); fillStroke(c, '#dfe8f2', lw);   // cuff
  c.beginPath(); c.moveTo(-s * 0.3, s * 0.5); c.quadraticCurveTo(-s * 0.48, s * 0.42, -s * 0.44, s * 0.62);  // thumb
  c.quadraticCurveTo(-s * 0.36, s * 0.72, -s * 0.28, s * 0.66); fillStroke(c, '#fff', lw);
  rr(c, -s * 0.3, s * 0.42, s * 0.6, s * 0.54, s * 0.16); fillStroke(c, '#fff', lw);          // fist
  c.strokeStyle = INK; c.lineWidth = lw * 0.7;
  for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(s * (0.02 + k * 0.13), s * 0.46); c.lineTo(s * (0.02 + k * 0.13), s * 0.6); c.stroke(); }
  rr(c, -s * 0.1, 0, s * 0.2, s * 0.56, s * 0.1); fillStroke(c, '#fff', lw);                  // index finger
  c.restore();
}
function eventIcon(c, x, y, s, ev) {
  c.save(); c.translate(x, y);
  const lw = Math.max(1.2, s * 0.07);
  if (ev === 'market') { // a striped stall awning
    rr(c, -s * 0.42, -s * 0.05, s * 0.84, s * 0.45, 3); fillStroke(c, '#c99b6a', lw);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-s * 0.48 + i * s * 0.24, -s * 0.38); c.lineTo(-s * 0.24 + i * s * 0.24, -s * 0.38); c.lineTo(-s * 0.26 + i * s * 0.24, -s * 0.05); c.arc(-s * 0.36 + i * s * 0.24, -s * 0.05, s * 0.1, 0, Math.PI); c.closePath(); fillStroke(c, i % 2 ? '#fff' : '#e8584a', lw); }
    loaf(c, -s * 0.15, s * 0.18, s * 0.28); loaf(c, s * 0.15, s * 0.18, s * 0.28);
  } else if (ev === 'festival') { // bunting and a balloon
    c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.moveTo(-s * 0.48, -s * 0.3); c.quadraticCurveTo(0, -s * 0.05, s * 0.48, -s * 0.3); c.stroke();
    const cols = ['#e8584a', '#ffd76a', '#5fb06a', '#4b8fd8'];
    for (let i = 0; i < 4; i++) { const px = -s * 0.36 + i * s * 0.24, py = -s * 0.25 + Math.sin((i + 0.5) / 4 * Math.PI) * s * 0.11; c.beginPath(); c.moveTo(px - s * 0.09, py); c.lineTo(px + s * 0.09, py); c.lineTo(px, py + s * 0.2); c.closePath(); fillStroke(c, cols[i], lw * 0.8); }
    ell(c, s * 0.18, s * 0.18, s * 0.15, s * 0.18); fillStroke(c, '#e8584a', lw);
    c.beginPath(); c.moveTo(s * 0.18, s * 0.36); c.lineTo(s * 0.12, s * 0.48); c.stroke();
    loaf(c, -s * 0.2, s * 0.25, s * 0.3);
  } else if (ev === 'rain') {
    c.beginPath(); c.arc(-s * 0.18, -s * 0.05, s * 0.18, Math.PI * 0.5, Math.PI * 1.5); c.arc(s * 0.02, -s * 0.2, s * 0.22, Math.PI, 0); c.arc(s * 0.24, -s * 0.03, s * 0.16, Math.PI * 1.5, Math.PI * 0.5); c.closePath(); fillStroke(c, '#c9d3dd', lw);
    c.strokeStyle = '#4b8fd8'; c.lineWidth = lw * 1.2; c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.18, s * 0.22); c.lineTo(i * s * 0.18 - s * 0.06, s * 0.42); c.stroke(); }
  } else if (ev === 'glut') { // a heap of loaves under a rival's half-price flag
    loaf(c, -s * 0.2, s * 0.25, s * 0.32); loaf(c, s * 0.2, s * 0.25, s * 0.32); loaf(c, 0, s * 0.08, s * 0.32);
    c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.moveTo(s * 0.35, s * 0.4); c.lineTo(s * 0.35, -s * 0.45); c.stroke();
    c.beginPath(); c.moveTo(s * 0.35, -s * 0.45); c.lineTo(-s * 0.15, -s * 0.32); c.lineTo(s * 0.35, -s * 0.18); c.closePath(); fillStroke(c, '#e8584a', lw);
    txt(c, '½', s * 0.15, -s * 0.31, s * 0.2, '#fff');
  } else if (ev === 'shortage') {
    sack(c, 0, s * 0.05, s * 0.8, true);
    c.strokeStyle = PAL.red; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(-s * 0.38, -s * 0.38); c.lineTo(s * 0.38, s * 0.38); c.stroke();
  } else if (ev === 'sick') {
    bakerHead(c, 0, s * 0.05, s * 0.75, { skin: 0, hair: 1, hat: 0 }, 1);
    rr(c, s * 0.08, -s * 0.18, s * 0.38, s * 0.08, 2); fillStroke(c, '#fff', lw * 0.8);
    c.fillStyle = PAL.red; c.fillRect(s * 0.34, -s * 0.18, s * 0.08, s * 0.08);
  } else if (ev === 'holiday') { // a party hat and a coin: wages up
    c.beginPath(); c.moveTo(-s * 0.35, s * 0.3); c.lineTo(-s * 0.1, -s * 0.42); c.lineTo(s * 0.12, s * 0.3); c.closePath(); fillStroke(c, '#9b6ad0', lw);
    c.fillStyle = PAL.gold; ell(c, -s * 0.1, -s * 0.42, s * 0.06, s * 0.06); c.fill();
    coin(c, s * 0.25, s * 0.1, s * 0.2);
  } else if (ev === 'ovenout') {
    ovenIcon(c, 0, 0, s * 0.9, true);
  } else if (ev === 'rival') { // a shop with boarded windows
    houseIcon(c, 0, 0, s * 0.85, '#8a7a6a');
    c.strokeStyle = '#c9a66b'; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(-s * 0.3, -s * 0.05); c.lineTo(s * 0.3, s * 0.25); c.moveTo(s * 0.3, -s * 0.05); c.lineTo(-s * 0.3, s * 0.25); c.stroke();
  }
  c.restore();
}
function eventEffect(ev) {
  // what the event moves, for the calendar's little arrows: [what, up?]
  const E = Bakery.EVENTS[ev] || {};
  if (E.price || E.priceStay) return ['price', (E.price || E.priceStay) > 1];
  if (E.flour) return ['flour', true];
  if (E.wage) return ['wage', true];
  if (E.sick) return ['bakers', false];
  if (E.ovenOut) return ['oven', false];
  return null;
}

// ---- The baker ------------------------------------------------------------------------------
// x, y: feet on the floor. s: a tile. look from the roster. pose: {walk, carry, face, mood, idle, wait, lift}
function bakerFig(c, x, y, s, look, pose) {
  look = look || { skin: 1, hair: 0, hat: 0, apron: 0, tall: 0.5 };
  const t = pose.t || 0, face = pose.face || 1;
  const h = s * (0.78 + 0.12 * (look.tall || 0.5));
  const walkPh = pose.walk ? Math.sin(t * 16) : 0;
  const bob = pose.walk ? Math.abs(Math.sin(t * 16)) * s * 0.04 : pose.idle ? Math.sin(t * 2.2) * s * 0.015 : 0;
  c.save(); c.translate(x, y);
  // shadow
  c.globalAlpha = pose.lift ? 0.25 : 0.35; ell(c, 0, 0, s * 0.3, s * 0.1); c.fillStyle = '#000'; c.fill(); c.globalAlpha = 1;
  if (pose.lift) c.translate(0, -s * 0.35);
  c.translate(0, -bob);
  c.scale(face, 1);
  const lw = Math.max(1.4, s * 0.04);
  // legs
  c.fillStyle = '#3a3550';
  rr(c, -s * 0.13, -h * 0.28 + walkPh * s * 0.03, s * 0.1, h * 0.28, 3); fillStroke(c, '#3a3550', lw);
  rr(c, s * 0.03, -h * 0.28 - walkPh * s * 0.03, s * 0.1, h * 0.28, 3); fillStroke(c, '#3a3550', lw);
  // body: white coat, apron
  rr(c, -s * 0.22, -h * 0.68, s * 0.44, h * 0.44, s * 0.1); fillStroke(c, '#fbf7ee', lw);
  rr(c, -s * 0.16, -h * 0.56, s * 0.32, h * 0.34, s * 0.05); fillStroke(c, APRON[look.apron % 6], lw * 0.8);
  // arms
  const armUp = pose.carry ? 1 : 0;
  c.strokeStyle = INK; c.lineWidth = lw; c.lineCap = 'round';
  c.fillStyle = '#fbf7ee';
  if (pose.cheer) { // both arms up, waving
    const wv = Math.sin(t * 9) * 0.25;
    [[-1, wv], [1, -wv]].forEach(([sd, a]) => { c.save(); c.translate(sd * s * 0.2, -h * 0.62); c.rotate(-sd * (2.5 + a)); rr(c, -s * 0.05, 0, s * 0.1, h * 0.36, 4); fillStroke(c, '#fbf7ee', lw); ell(c, 0, h * 0.38, s * 0.06, s * 0.06); fillStroke(c, SKIN[look.skin % 5], lw * 0.8); c.restore(); });
  } else if (armUp) {
    rr(c, -s * 0.3, -h * 0.62, s * 0.12, h * 0.22, 4); fillStroke(c, '#fbf7ee', lw);
    rr(c, s * 0.18, -h * 0.62, s * 0.12, h * 0.22, 4); fillStroke(c, '#fbf7ee', lw);
  } else {
    const sw = pose.walk ? walkPh * s * 0.05 : pose.mix ? Math.sin(t * 14) * s * 0.06 : 0;
    rr(c, -s * 0.3, -h * 0.64 + sw, s * 0.1, h * 0.3, 4); fillStroke(c, '#fbf7ee', lw);
    rr(c, s * 0.2, -h * 0.64 - sw, s * 0.1, h * 0.3, 4); fillStroke(c, '#fbf7ee', lw);
  }
  // head
  bakerHead(c, 0, -h * 0.86, s * 0.5, look, pose.mood);
  if (pose.yawn) { c.fillStyle = INK; ell(c, 0, -h * 0.79, s * 0.04, s * 0.05); c.fill(); }
  c.restore();
  // carried tray (not mirrored)
  if (pose.carry) {
    c.save(); c.translate(x + face * s * 0.05, y - (pose.lift ? s * 0.35 : 0) - bob - h * 0.5);
    tray(c, 0, 0, s * 0.62, pose.carry, t);
    c.restore();
  }
}

// The cat: orange tabby. pose: 'walk' | 'sit' | 'nap' | 'leap'
function catFig(c, x, y, s, pose, t, face = 1) {
  c.save(); c.translate(x, y); c.scale(face, 1);
  const lw = Math.max(1.2, s * 0.04);
  if (pose === 'nap') {
    ell(c, 0, -s * 0.12, s * 0.32, s * 0.16); fillStroke(c, '#e8913a', lw);
    c.strokeStyle = '#b8642a'; c.lineWidth = lw; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.1, -s * 0.26); c.lineTo(i * s * 0.1 + s * 0.03, -s * 0.12); c.stroke(); }
    ell(c, s * 0.22, -s * 0.16, s * 0.13, s * 0.11); fillStroke(c, '#e8913a', lw);
    c.beginPath(); c.moveTo(s * 0.14, -s * 0.24); c.lineTo(s * 0.17, -s * 0.33); c.lineTo(s * 0.22, -s * 0.26); c.closePath(); fillStroke(c, '#e8913a', lw * 0.8);
    c.beginPath(); c.moveTo(s * 0.24, -s * 0.26); c.lineTo(s * 0.3, -s * 0.34); c.lineTo(s * 0.32, -s * 0.24); c.closePath(); fillStroke(c, '#e8913a', lw * 0.8);
    c.strokeStyle = INK; c.lineWidth = lw * 0.8; c.beginPath(); c.moveTo(s * 0.17, -s * 0.16); c.lineTo(s * 0.21, -s * 0.15); c.moveTo(s * 0.25, -s * 0.15); c.lineTo(s * 0.29, -s * 0.16); c.stroke();
    c.beginPath(); c.moveTo(-s * 0.3, -s * 0.08); c.quadraticCurveTo(-s * 0.1, s * 0.05, s * 0.15, -s * 0.03); c.lineWidth = s * 0.07; c.strokeStyle = '#e8913a'; c.stroke();
    // z z
    const zz = (t * 0.7) % 1;
    c.globalAlpha = 1 - zz; txt(c, 'z', s * 0.3 + zz * s * 0.2, -s * 0.45 - zz * s * 0.3, s * 0.22, '#fff'); c.globalAlpha = 1;
  } else {
    const step = pose === 'walk' ? Math.sin(t * 14) * s * 0.03 : 0;
    const up = pose === 'leap' ? s * 0.3 : 0;
    c.translate(0, -up);
    c.strokeStyle = '#e8913a'; c.lineWidth = s * 0.06; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s * 0.22, -s * 0.2); c.quadraticCurveTo(-s * 0.4, -s * 0.35, -s * 0.33, -s * 0.5 + Math.sin(t * 3) * s * 0.04); c.stroke();
    rr(c, -s * 0.2, -s * 0.12 + step, s * 0.06, s * 0.12, 2); fillStroke(c, '#e8913a', lw * 0.8);
    rr(c, s * 0.1, -s * 0.12 - step, s * 0.06, s * 0.12, 2); fillStroke(c, '#e8913a', lw * 0.8);
    ell(c, -s * 0.02, -s * 0.2, s * 0.24, s * 0.12); fillStroke(c, '#e8913a', lw);
    ell(c, s * 0.2, -s * 0.32, s * 0.12, s * 0.11); fillStroke(c, '#e8913a', lw);
    c.beginPath(); c.moveTo(s * 0.12, -s * 0.4); c.lineTo(s * 0.14, -s * 0.5); c.lineTo(s * 0.19, -s * 0.42); c.closePath(); fillStroke(c, '#e8913a', lw * 0.8);
    c.beginPath(); c.moveTo(s * 0.22, -s * 0.42); c.lineTo(s * 0.28, -s * 0.5); c.lineTo(s * 0.3, -s * 0.38); c.closePath(); fillStroke(c, '#e8913a', lw * 0.8);
    c.fillStyle = INK; ell(c, s * 0.24, -s * 0.33, s * 0.02, s * 0.03); c.fill();
  }
  c.restore();
}

// ---- Equipment (world px; x, y: top-left of its tiles; T: a tile) ---------------------------
function drawBench(c, x, y, T, it, mixer, t) {
  const w = T * 2, top = y + T * 0.15;
  c.save();
  rr(c, x + 6, top, w - 12, T * 0.62, 6); fillStroke(c, '#c99a68', 3);
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 10, top + 4, w - 20, 6);
  c.fillStyle = PAL.woodDark; c.fillRect(x + 12, top + T * 0.62, 7, T * 0.28); c.fillRect(x + w - 19, top + T * 0.62, 7, T * 0.28);
  // flour dusting, a rolling pin, a bowl and the scales; a dough ball per spot in use
  c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, x + w * 0.32, top + T * 0.3, T * 0.42, T * 0.17); c.fill();
  c.save(); c.translate(x + w * 0.2, top + T * 0.48); c.rotate(-0.25); rr(c, -T * 0.3, -T * 0.035, T * 0.6, T * 0.07, 3); fillStroke(c, '#d9a86c', 1.8); rr(c, -T * 0.4, -T * 0.02, T * 0.1, T * 0.04, 2); fillStroke(c, '#8a5c3c', 1.2); rr(c, T * 0.3, -T * 0.02, T * 0.1, T * 0.04, 2); fillStroke(c, '#8a5c3c', 1.2); c.restore();
  if (!mixer) {
    ell(c, x + w * 0.78, top + T * 0.2, T * 0.22, T * 0.12); fillStroke(c, '#b9c3cc', 2); ell(c, x + w * 0.78, top + T * 0.17, T * 0.15, T * 0.06); c.fillStyle = PAL.dough; c.fill();
    rr(c, x + w * 0.6, top + T * 0.38, T * 0.26, T * 0.16, 3); fillStroke(c, '#5fb06a', 1.8); c.fillStyle = '#e8f5e0'; c.fillRect(x + w * 0.6 + 4, top + T * 0.38 + 4, T * 0.26 - 8, T * 0.07);
  }
  if (mixer) {
    rr(c, x + w * 0.58, top - T * 0.55, T * 0.55, T * 0.75, 8); fillStroke(c, '#d94f3d', 3);
    ell(c, x + w * 0.72, top + T * 0.05, T * 0.25, T * 0.12); fillStroke(c, PAL.steel, 2.5);
    c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + w * 0.72, top - T * 0.25); c.lineTo(x + w * 0.72 + Math.sin(t * 20) * 3, top + T * 0.02); c.stroke();
  }
  if (it) for (let k = 0; k < it.spots.length; k++) if (it.spotBusy[k]) { ell(c, x + T * (k + 0.5), top + T * 0.3, T * 0.2, T * 0.12); fillStroke(c, PAL.dough, 2); }
  c.restore();
}
function drawRack(c, x, y, T, it, kind, t) {
  const w = T * 0.92, h = T * 1.75, x0 = x + (T - w) / 2, y0 = y + T * 0.85 - h;
  c.save();
  c.strokeStyle = INK; c.lineWidth = 3;
  rr(c, x0, y0, w, h, 4); c.fillStyle = kind === 'prove' ? 'rgba(230,240,250,0.35)' : 'rgba(255,240,220,0.25)'; c.fill(); c.stroke();
  const n = it ? it.slots.length : 4;
  for (let i = 0; i < n; i++) {
    const sy = y0 + h - 8 - i * (h - 12) / n;
    c.strokeStyle = PAL.steel2; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0 + 3, sy); c.lineTo(x0 + w - 3, sy); c.stroke();
    const tr = it && it.slots[i];
    if (tr) {
      if (tr.cat) continue;
      let st = tr.st;
      if (kind === 'prove') st = tr.st === 'proved' ? 'proved' : 'proving';
      const rise = kind === 'prove' && tr.st === 'proving' ? Math.min(1, tr.t / 40) : 1;
      c.save(); c.translate(x0 + w / 2, sy - 3);
      for (let j = 0; j < 3; j++) loaf(c, -w * 0.3 + j * w * 0.3, -2, w * 0.24 * (0.75 + 0.25 * rise), st, st === 'proved' ? 0.25 + 0.2 * Math.sin(t * 5) : 0);
      c.restore();
      if (kind === 'cool' && tr.st === 'cooling') steam(c, x0 + w / 2, sy - 12, 14, t + i * 0.3);
    }
  }
  if (kind === 'prove') { // a cloth over the top
    c.beginPath(); c.moveTo(x0 - 3, y0 + 2); c.lineTo(x0 + w + 3, y0 + 2); c.lineTo(x0 + w, y0 + T * 0.35); c.quadraticCurveTo(x0 + w / 2, y0 + T * 0.25, x0, y0 + T * 0.35); c.closePath();
    fillStroke(c, '#eef1f4', 2.5);
  }
  c.fillStyle = INK; ell(c, x0 + 6, y0 + h + 3, 4, 4); c.fill(); ell(c, x0 + w - 6, y0 + h + 3, 4, 4); c.fill();
  c.restore();
}
function drawOven(c, x, y, T, it, big, t, night) {
  // drawn a little wider and taller than its tiles, as the reference's oven dominates its wall
  const w = T * (big ? 3 : 2), x0 = x - T * 0.18, w0 = w + T * 0.36, base = y + T * 0.92, top = base - T * 2.75;
  c.save();
  // chimney
  c.fillStyle = PAL.brick2; c.fillRect(x0 + w0 / 2 - T * 0.25, top - T * 0.7, T * 0.5, T * 0.8);
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x0 + w0 / 2 - T * 0.25, top - T * 0.7, T * 0.5, T * 0.8);
  // dome
  c.beginPath(); c.moveTo(x0, base); c.lineTo(x0, top + T * 0.8); c.quadraticCurveTo(x0, top, x0 + w0 / 2, top); c.quadraticCurveTo(x0 + w0, top, x0 + w0, top + T * 0.8); c.lineTo(x0 + w0, base); c.closePath();
  fillStroke(c, PAL.brick, 3);
  c.save(); c.clip();
  c.strokeStyle = 'rgba(80,30,15,0.35)'; c.lineWidth = 1.5;
  for (let r = 0; r < 12; r++) { const yy = top + r * 14; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w0, yy); c.stroke(); for (let k = 0; k < w0 / 26 + 1; k++) { const xx = x0 + k * 26 + (r % 2) * 13; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 14); c.stroke(); } }
  c.restore();
  // mouth
  const mw = w0 * 0.62, mx = x0 + (w0 - mw) / 2, my = base - T * 1.05, mh = T * 0.95;
  const busy = it ? it.slots.filter(s => s && s.st === 'baking').length : 0;
  const out = it && it.out;
  c.beginPath(); c.moveTo(mx, my + mh); c.lineTo(mx, my + mh * 0.45); c.quadraticCurveTo(mx + mw / 2, my - mh * 0.25, mx + mw, my + mh * 0.45); c.lineTo(mx + mw, my + mh); c.closePath();
  const g = c.createRadialGradient(mx + mw / 2, my + mh, 4, mx + mw / 2, my + mh * 0.6, mw * 0.7);
  if (out) { g.addColorStop(0, '#2a2430'); g.addColorStop(1, '#151018'); }
  else { const f = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 5.3); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.35 * f, '#ffc247'); g.addColorStop(0.75, '#f06a1c'); g.addColorStop(1, '#7a1d08'); }
  c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  // flames
  if (!out) {
    c.fillStyle = 'rgba(255,240,180,0.85)';
    for (let i = 0; i < 4; i++) { const fx = mx + mw * (0.2 + i * 0.2), fh = mh * (0.25 + 0.12 * Math.sin(t * 11 + i * 2)); c.beginPath(); c.moveTo(fx - 7, my + mh); c.quadraticCurveTo(fx, my + mh - fh * 1.6, fx + 7, my + mh); c.fill(); }
  }
  // trays inside
  if (it) {
    const n = it.slots.length;
    for (let i = 0; i < n; i++) {
      const tr = it.slots[i]; if (!tr) continue;
      const tx = mx + mw * (i + 0.5) / n, ty = my + mh * (0.55 + 0.3 * (i % 2));
      const prog = tr.st === 'baking' ? Math.min(1, tr.t / 34) : 1;
      const st = tr.st === 'baking' ? (prog > 0.6 ? 'baking' : 'proved') : tr.st;
      tray(c, tx, ty, Math.min(mw / n * 0.9, T * 0.55), st, t);
      if (tr.st === 'baking') { // a timer ring
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(tx, ty - T * 0.35, 7, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); c.stroke();
      }
      if (tr.st === 'baked') { c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); ell(c, tx, ty - T * 0.38, 7, 7); c.fillStyle = PAL.gold; c.fill(); c.globalAlpha = 1; }
    }
  }
  // the gauge
  ell(c, x0 + w0 - T * 0.4, top + T * 0.75, T * 0.18, T * 0.18); fillStroke(c, PAL.cream, 2.5);
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + w0 - T * 0.4, top + T * 0.75);
  const ang = out ? Math.PI * 0.8 : -Math.PI / 4 + busy * 0.4; c.lineTo(x0 + w0 - T * 0.4 + Math.cos(ang - Math.PI) * T * 0.13, top + T * 0.75 + Math.sin(ang - Math.PI) * T * 0.13); c.stroke();
  // hearth step
  rr(c, x0 - 4, base - 6, w0 + 8, 12, 3); fillStroke(c, '#7a6a60', 2.5);
  // a brass number plate over the mouth: which oven this is
  if (it) { const pw = T * 0.5, py = my - T * 0.55; rr(c, x0 + w0 / 2 - pw / 2, py, pw, T * 0.3, 4); fillStroke(c, '#d9a43a', 2.5); txt(c, String(ovenNumber(it)), x0 + w0 / 2, py + T * 0.15 + 1, T * 0.22, INK); }
  if (out) { // a wrench sign hung on it
    c.save(); c.translate(x0 + w0 / 2, my - T * 0.15); c.rotate(-0.08); rr(c, -T * 0.4, -T * 0.2, T * 0.8, T * 0.4, 5); fillStroke(c, '#ffd76a', 2.5);
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-T * 0.22, T * 0.1); c.lineTo(T * 0.22, -T * 0.1); c.stroke(); c.restore();
  }
  c.restore();
}
function ovenNumber(it) { return G.s ? G.s.items.filter(i => Bakery.isOven(i)).indexOf(it) + 1 : 1; }
function drawVan(c, x, y, T, loaves, t, leaving) {
  // the van, side view, back doors open toward the shop (the left)
  c.save(); c.translate(x + leaving * 600, y);
  const w = T * 2.6, h = T * 1.9;
  ell(c, w * 0.5, h + 6, w * 0.55, 10); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
  rr(c, 0, 0, w * 0.78, h, 10); fillStroke(c, '#e9e1cf', 3.5);
  c.beginPath(); c.moveTo(w * 0.78, h * 0.3); c.lineTo(w * 0.93, h * 0.36); c.quadraticCurveTo(w, h * 0.45, w, h * 0.6); c.lineTo(w, h); c.lineTo(w * 0.78, h); c.closePath(); fillStroke(c, '#e9e1cf', 3.5);
  rr(c, w * 0.81, h * 0.38, w * 0.12, h * 0.22, 4); fillStroke(c, '#8fb8d8', 2.5);
  // inside: shelves filling with loaves
  rr(c, w * 0.06, h * 0.1, w * 0.64, h * 0.7, 6); fillStroke(c, '#5a4030', 3);
  const per = 12, cap = 6 * 4 * per;
  const trays = Math.min(24, Math.ceil(loaves / per));
  for (let i = 0; i < trays; i++) {
    const r = Math.floor(i / 6), k = i % 6;
    loaf(c, w * 0.12 + k * w * 0.1, h * 0.72 - r * h * 0.16, T * 0.2);
  }
  // stripe and wheels
  c.fillStyle = '#2f6b5d'; c.fillRect(2, h * 0.84, w - 4, h * 0.08);
  for (const wx of [w * 0.22, w * 0.82]) { ell(c, wx, h, T * 0.28, T * 0.28); fillStroke(c, '#2a2a30', 3); ell(c, wx, h, T * 0.11, T * 0.11); fillStroke(c, '#9aa0a8', 2); }
  // the plate: a made-up town plate
  rr(c, w * 0.08, h * 0.88, w * 0.2, h * 0.1, 3); fillStroke(c, '#fff', 2);
  c.restore();
}
function drawLamp(c, x, y, T) {
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - T * 0.25); c.stroke();
  c.beginPath(); c.moveTo(x - T * 0.4, y); c.quadraticCurveTo(x, y - T * 0.45, x + T * 0.4, y); c.closePath(); fillStroke(c, '#2f6b5d', 2.5);
  ell(c, x, y + 2, T * 0.12, T * 0.07); c.fillStyle = '#fff4cf'; c.fill();
}

// A mini board: the night's chalk curve, drawn in the corkboard and the notebook.
function chalkLine(c, pts, color, dash) {
  c.save(); c.strokeStyle = color; c.lineWidth = 2.5; c.lineCap = 'round'; c.lineJoin = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
  c.restore();
}
