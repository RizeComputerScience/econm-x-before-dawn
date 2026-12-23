// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// game.js: the loop, the scenes (title, dusk, night, dawn, lease, end), input by mouse, touch
// and keys, sound, and the window.game hook the checks drive. The bakery itself is sim.js; this
// file only steers it, steps it on a fixed step and draws it (world.js, panels.js, lease.js).
'use strict';

// tune.<name>: the live value of a config.js entry
const tune = new Proxy({}, { get: (_, k) => { const e = window.CONFIG[k]; return e && typeof e === 'object' ? e.value : e; } });

const G = {
  scene: 'title', sceneT: 0, t: 0, paused: false, fast: false, muted: false,
  run: null, s: null, c: null, receipt: null, chalk: null, chalkAt: -1,
  camX: 0, camY: 0, zoom: 1, T: 48, view: { x: 0, y: 0, w: 0, h: 0 },
  sel: null, drag: null, pan: null, btns: [], pops: [], notes: {}, noteNew: null, book: null,
  townCode: '', lastCrew: 1, showKnacks: true, hint: 'call', events: [],
  layout() { return G.run ? G.run.layout : Bakery.defaultLayout(); },
  day() { return G.run ? Bakery.dayOf(G.run) : null; },
};
window.G = G;

// ---- The town code: a seed as four letters, so a friend can play the same weeks -----------
const CODE_ABC = 'BCDFGHJKLMNPQRSTVWXZ';
function seedToCode(n) { let s = ''; n = Math.abs(n) % 160000; for (let i = 0; i < 4; i++) { s = CODE_ABC[n % 20] + s; n = Math.floor(n / 20); } return s; }
function codeToSeed(code) { code = (code || '').toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 4) return null; let n = 0; for (const ch of code) { const k = CODE_ABC.indexOf(ch); if (k < 0) return null; n = n * 20 + k; } return n; }
function pickSeed() {
  const q = new URLSearchParams(location.search).get('town');
  const fromCode = codeToSeed(q);
  if (fromCode != null) return fromCode;
  if (q && /^\d+$/.test(q)) return +q % 160000;
  const base = (window.CONFIG.seed | 0) || 1;
  // a new town each visit unless a code is given; checks pin it through ?town=
  return q === 'fixed' ? base : Math.floor((Date.now() / 1000) % 160000);
}

// ---- Canvas and layout ---------------------------------------------------------------------
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
G.ctx = ctx;
G.shade = document.createElement('canvas');
function resize() {
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  G.W = w; G.H = h; G.dpr = dpr;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  G.shade.width = cv.width; G.shade.height = cv.height;
  G.portrait = h > w * 1.1;
  G.hud = G.portrait ? 98 : 58;
  if (G.portrait) {
    G.panelH = Math.round(Math.min(G.scene === 'lease' ? 340 : 250, h * (G.scene === 'lease' ? 0.4 : 0.3)));
    G.view = { x: 0, y: G.hud, w, h: h - G.hud - G.panelH };
    G.side = { x: 0, y: h - G.panelH, w, h: G.panelH };
  } else {
    const sideW = Math.round(Math.max(230, Math.min(320, w * 0.22)));
    G.view = { x: 0, y: G.hud, w: w - sideW, h: h - G.hud };
    G.side = { x: w - sideW, y: G.hud, w: sideW, h: h - G.hud };
  }
  // the tile: the starter shop and its yard (the whole van) fill the view's width, and the wall
  // and floor its height; a bigger shop scrolls
  const fitH = Math.floor(G.view.h / WORLD_ROWS);
  const fitW = Math.floor(G.view.w / (Bakery.PREMISES.small.cols + VAN_COLS));
  G.T = Math.max(30, G.portrait ? fitH : Math.min(fitH, fitW));
  clampCam();
}
function clampCam() {
  const maxX = Math.max(0, W.width() - G.view.w);
  G.camX = Math.max(0, Math.min(maxX, G.camX));
  // the wall sits at the top of the view; any height left over is more floor (drawn to the edge)
  G.camY = 0;
}
window.addEventListener('resize', resize);

// ---- Sound: a few synthesised blips, no files --------------------------------------------------
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
  if (G.muted) return; const a = audio(); if (!a) return;
  const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * tune.volume, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}
const SFX = {
  click() { tone(660, 0.06, 'triangle', 0.15); },
  call() { tone(520, 0.08, 'triangle', 0.2); tone(780, 0.1, 'triangle', 0.2, 0, 0.08); },
  home() { tone(500, 0.12, 'triangle', 0.18, -200); },
  ding() { tone(1320, 0.35, 'sine', 0.12); tone(1980, 0.25, 'sine', 0.06, 0, 0.02); },
  van() { tone(880, 0.07, 'square', 0.06); tone(1175, 0.12, 'square', 0.06, 0, 0.06); },
  drop() { tone(180, 0.12, 'sine', 0.3, -80); },
  burn() { tone(140, 0.4, 'sawtooth', 0.08, -60); },
  meow() { tone(700, 0.25, 'triangle', 0.12, 300); tone(900, 0.2, 'triangle', 0.1, -400, 0.18); },
  dawn() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, 0, i * 0.09)); },
  till() { tone(1500, 0.08, 'square', 0.07); tone(2000, 0.25, 'sine', 0.12, 0, 0.08); },
  bad() { tone(300, 0.3, 'sawtooth', 0.1, -150); },
  place() { tone(260, 0.1, 'triangle', 0.25, 120); },
  page() { tone(1200, 0.05, 'triangle', 0.08, -600); tone(900, 0.05, 'triangle', 0.06, -400, 0.06); },
};

// ---- Scenes -------------------------------------------------------------------------------------
function go(scene) { const was = G.scene; G.scene = scene; G.sceneT = 0; G.sel = null; G.drag = null; if ((was === 'lease') !== (scene === 'lease')) resize(); }

// Rize's usage counter (index.html loads it deferred): a mark is a no-op if it failed to load
function usageMark(name) { try { if (window.rizeUsage && typeof window.rizeUsage.mark === 'function') window.rizeUsage.mark(name); } catch (e) { /* never let the counter touch play */ } }

function newGame(seed) {
  usageMark('start');
  G.c = Bakery.cfgFrom(window.CONFIG);
  G.seed = seed; G.townCode = seedToCode(seed);
  G.run = Bakery.newRun(G.c, seed);
  G.notes = {}; G.noteNew = null; G.lastCrew = 1; G.hint = 'call';
  G.history = [];
  try { history.replaceState(null, '', '?town=' + G.townCode); } catch (e) { /* a file: page may refuse */ }
  startDusk();
  go('night'); // the first night opens at once: one baker in, the hand on the call button
}

// Dusk: the shop before opening. Tonight's price and the calendar; call bakers, open or stay shut.
function startDusk() {
  G.c = Bakery.cfgFrom(window.CONFIG);
  G.s = Bakery.startNight(G.c, G.run);
  const crew = Math.min(G.lastCrew, G.s.roster.length);
  for (let i = 0; i < crew; i++) Bakery.command(G.s, { c: 'call' });
  G.s.fx.forEach(f => (f._seen = true));
  G.receipt = null; G.chalk = null; G.chalkAt = -1; G.paused = false; G.dawnBoard = null;
  G.nightPeak = 0;
  go('dusk');
  refreshChalk();
}
function openShop() { if (G.scene !== 'dusk') return; SFX.call(); go('night'); if (G.hint === 'open') G.hint = 'call'; }
function stayShut() {
  if (G.scene !== 'dusk') return;
  SFX.home();
  G.s = null;
  G.whatIf = Bakery.crewCurve(G.c, G.run, 5);
  G.receipt = Bakery.shutNight(G.c, G.run); G.dawnBoard = null;
  G.receipt.shutNight = true;
  unlock('shut');
  afterNight();
}
function callBaker() {
  if (!G.s || (G.scene !== 'night' && G.scene !== 'dusk')) return;
  if (Bakery.command(G.s, { c: 'call' })) { SFX.call(); if (G.hint === 'call') G.hint = 'drag'; refreshChalk(true); }
  else SFX.bad();
}
function sendHome(id) {
  if (!G.s) return;
  if (Bakery.command(G.s, { c: 'home', id })) { SFX.home(); G.sel = null; refreshChalk(true); G.sentHome = true; }
}

function refreshChalk(now) {
  if (!G.s) return;
  if (!now && G.t - G.chalkAt < 0.5) return;
  G.chalkAt = G.t;
  const rs = G.s.rs, boards = [];
  for (let r = 0; r < 3; r++) { G.s.rs = (rs ^ Math.imul(r + 1, 0x9E3779B1)) | 0 || 1; boards.push(Bakery.chalkboard(G.s, 1)); }
  G.s.rs = rs;
  const cb = boards[0];
  cb.bars = cb.bars.map((_, i) => boards.reduce((a, b) => a + (b.bars[i] || 0), 0) / boards.length);
  G.chalk = cb;
  // remember the night's fullest board, so dawn can show what each baker added
  const n = G.chalk.n;
  if (G.scene === 'night' && G.s.t > 30 && G.chalk.bars.slice(0, n).some(b => b < G.chalk.wageLine)) G.sawUnder = true;
}

function finishNight() {
  G.whatIf = Bakery.crewCurve(G.c, G.run, 5); // before the night is booked: it reads today
  G.receipt = Bakery.finishNight(G.c, G.run, G.s);
  G.receipt.crew = G.s.bakers.length;
  // what each baker called tonight actually added: the night replayed with the first k of them
  G.dawnBoard = Bakery.nightAdded(G.s);
  G.lastCrew = Math.max(1, Bakery.onFloor(G.s).length || G.s.bakers.length);
  SFX.dawn();
  unlock('fixed');
  if (G.receipt.crew >= 3) unlock('mp');
  if (G.sawUnder || G.sentHome) unlock('mc');
  if (G.run.history.filter(h => h.perLoaf != null).length >= 4) unlock('ac');
  if (G.receipt.left < -G.receipt.rent) unlock('shut');
  G.sawUnder = false; G.sentHome = false;
  afterNight();
}
function afterNight() {
  go('dawn'); G.paused = false;
  // the crew gathers at the oven: bring it into view (on a phone the floor is wider than the screen)
  const oven = G.layout().items.find(i => Bakery.isOven(i));
  if (oven && G.portrait) { G.camX = W.wx(oven.x + 1) - G.view.w * 0.62; clampCam(); }
}

function nextFromDawn() {
  if (G.scene !== 'dawn') return;
  SFX.click();
  const run = G.run;
  if (run.over || run.day >= run.town.length - 1) { run.over = true; endGame(); return; }
  if (Bakery.isLeaseDay(G.c, run)) {
    G.week = Bakery.leaseDay(G.c, run);
    if (run.over && run.lost) { endGame(); return; }
    startLease();
    return;
  }
  G.s = null;
  startDusk();
}
function signLease() {
  if (G.scene !== 'lease') return;
  SFX.till();
  unlock('srlr');
  if (G.lease && G.lease.changed) unlock('mix');
  if (G.run.over && G.run.won && !G.run.endless) { endGame(); return; }
  startDusk();
}
function endGame() { G.s = null; go('end'); usageMark('finish'); }
function keepGoing() { // endless: the loan is paid, the town goes on
  const run = G.run; run.over = false; run.endless = true; startDusk();
}

// ---- The baker's notebook: each idea named once, after the player has used it ----------------
function unlock(id) {
  if (G.notes[id]) return;
  G.notes[id] = { at: G.run ? G.run.day : 0 };
  G.noteNew = id; SFX.page();
}

// ---- The fixed step -----------------------------------------------------------------------------
function stepsPerSecond() { return (tune.night_minutes / tune.sim_dt) / tune.night_real_seconds; }
function update(dt) {
  G.t += dt; G.sceneT += dt;
  if (G.scene === 'night' && G.s && !G.paused && !G.book) {
    G.acc = (G.acc || 0) + dt * stepsPerSecond() * (G.fast ? tune.fast_speed : 1);
    let n = 0;
    while (G.acc >= 1 && n < 60) { Bakery.step(G.s); G.acc -= 1; n++; readFx(); if (G.s.over) break; }
    if (n >= 60) G.acc = 0;
    G.alpha = G.acc;
    refreshChalk();
    if (G.s.over) finishNight();
  } else G.alpha = 1;
  if (G.drag && G.drag.moved && G.s) { // keep the carried baker on the pointer
  }
}
function readFx() {
  const s = G.s, T = G.T;
  for (const f of s.fx) {
    if (f._seen) continue; f._seen = true;
    const x = W.wx(f.x) + T / 2, y = W.wy(f.y);
    if (f.k === 'van') {
      // trays reaching the van close together add up on one counter (+12, then +24) instead of stacking
      const live = G.pops.find(p => p.kind === 'loaves' && G.t - p.t0 < 0.8);
      if (live) { live.n += f.n; live.t0 = G.t - 0.1; live.bump = G.t; }
      else G.pops.push({ kind: 'loaves', n: f.n, x: W.wx(W.cols() + 1.3), y: W.wy(1.2), t0: G.t, life: 1.2, bump: G.t });
      SFX.van(); G.vanBump = G.t;
    }
    else if (f.k === 'ding') SFX.ding();
    else if (f.k === 'burn' || f.k === 'smoke') { G.pops.push({ kind: 'burn', x, y: y - T, t0: G.t, life: 1.6 }); SFX.burn(); }
    else if (f.k === 'flat') { G.pops.push({ kind: 'flat', n: tune.tray_loaves, x, y: y - T * 0.3, t0: G.t, life: 1.4 }); SFX.bad(); }
    else if (f.k === 'catnap') SFX.meow();
  }
}

// ---- Drawing ----------------------------------------------------------------------------------------
function render() {
  const c = ctx, t = G.t;
  G.btns = [];
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  c.fillStyle = PAL.navy; c.fillRect(0, 0, G.W, G.H);
  // the world, clipped to its view, scrolled by the camera
  c.save();
  c.beginPath(); c.rect(G.view.x, G.view.y, G.view.w, G.view.h); c.clip();
  c.fillStyle = '#0c1030'; c.fillRect(G.view.x, G.view.y, G.view.w, G.view.h);
  c.translate(G.view.x - G.camX, G.view.y - G.camY);
  drawWorld(c, t, G.alpha == null ? 1 : Math.min(1, G.alpha));
  worldUI(c, t);
  c.restore();
  drawPanels(c, t);
}

// ---- Input ------------------------------------------------------------------------------------------
function pt(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function inView(x, y) { const v = G.view; return x >= v.x && y >= v.y && x < v.x + v.w && y < v.y + v.h; }
function toWorld(x, y) { return [x - G.view.x + G.camX, y - G.view.y + G.camY]; }
function hitButton(x, y) {
  for (let i = G.btns.length - 1; i >= 0; i--) { const b = G.btns[i]; if (x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) return b; }
  return null;
}
function bakerAt(wx, wy) {
  if (!G.s) return null;
  let best = null, bd = G.T * (G.portrait ? 1 : 0.75); // a thumb covers more than a cursor
  for (const b of G.s.bakers) {
    if (b.gone || b.leaving) continue;
    const f = W.feet(b, 1), d = Math.hypot(f[0] - wx, (f[1] - G.T * 0.6) - wy);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function catAt(wx, wy) {
  const s = G.s; if (!s || !s.cat.nap) return false;
  const it = s.items[s.cat.nap.item];
  return Math.abs(W.wx(it.x) + G.T / 2 - wx) < G.T * 0.7 && wy > W.wy(it.y) - G.T * 1.2 && wy < W.wy(it.y) + G.T;
}
// Where a dropped baker should work: the station nearest the drop, if one is close.
function stationNear(tx, ty) {
  const s = G.s; let best = null, bd = 2.3;
  s.items.forEach(it => {
    const post = Bakery.isOven(it) ? 'oven' : (it.type === 'bench' || it.type === 'mixer') ? 'bench' : null;
    if (!post) return;
    const cx = it.x + it.w / 2 - 0.5, cy = it.y + it.h;
    const d = Math.hypot(cx - tx, cy - ty);
    if (d < bd) { bd = d; best = post; }
  });
  s.dock.forEach(dk => { const d = Math.hypot(dk[0] - tx, dk[1] - ty); if (d < bd) { bd = d; best = 'van'; } });
  return best;
}
function nearestWalk(tx, ty) {
  const f = G.s.floor; let best = null, bd = 1e9;
  for (let y = 0; y < f.rows; y++) for (let x = 0; x < f.cols; x++) {
    if (!f.walk[y * f.cols + x]) continue;
    const d = Math.hypot(x - tx, y - ty); if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
}

let downAt = null;
function onDown(e) {
  e.preventDefault();
  audio(); if (AC && AC.state === 'suspended') AC.resume();
  const [x, y] = pt(e);
  downAt = [x, y];
  const b = hitButton(x, y);
  if (b) { G.pressed = b.id; b.fn(); return; }
  if (G.book) { G.book = null; return; }
  if (!inView(x, y)) return;
  const [wx, wy] = toWorld(x, y);
  if (G.scene === 'lease') { if (leaseDown(wx, wy, x, y)) return; }
  else if (G.s && (G.scene === 'night' || G.scene === 'dusk')) {
    if (catAt(wx, wy)) { Bakery.command(G.s, { c: 'shoo' }); SFX.meow(); G.pops.push({ kind: 'puff', x: wx, y: wy, t0: G.t, life: 0.6 }); return; }
    const bk = bakerAt(wx, wy);
    if (bk) { G.drag = { id: bk.id, sx: x, sy: y, wx, wy, moved: false }; return; }
  }
  G.pan = { sx: x, cam0: G.camX };
}
function onMove(e) {
  const [x, y] = pt(e);
  G.hover = [x, y];
  if (G.drag) {
    if (Math.hypot(x - G.drag.sx, y - G.drag.sy) > 8) G.drag.moved = true;
    const [wx, wy] = toWorld(x, y); G.drag.wx = wx; G.drag.wy = wy;
    // nudge the camera when carrying near an edge
    if (x < G.view.x + 30) G.camX -= 6; else if (x > G.view.x + G.view.w - 30) G.camX += 6;
    clampCam();
  } else if (G.scene === 'lease' && G.lease && G.lease.drag) leaseMove(x, y);
  else if (G.pan) { G.camX = G.pan.cam0 - (x - G.pan.sx); clampCam(); }
}
function onUp(e) {
  const [x, y] = pt(e);
  G.pressed = null;
  if (G.drag) {
    const d = G.drag; G.drag = null;
    const b = G.s && G.s.bakers.find(q => q.id === d.id);
    if (!b) return;
    if (d.moved) {
      const tx = d.wx / G.T - 0.5, ty = (d.wy + G.T * 0.35) / G.T - WALL - 0.78;
      const post = stationNear(tx, ty);
      const at = nearestWalk(tx, ty);
      if (b.carry) Bakery.command(G.s, { c: 'pin', id: b.id, post });
      else Bakery.command(G.s, { c: 'pin', id: b.id, post, x: at[0], y: at[1] });
      SFX.drop(); G.pops.push({ kind: 'puff', x: W.wx(at[0]) + G.T / 2, y: W.wy(at[1]) + G.T * 0.7, t0: G.t, life: 0.5 });
      if (G.hint === 'drag') G.hint = null;
      G.sel = null;
    } else { G.sel = G.sel === b.id ? null : b.id; SFX.click(); }
    refreshChalk(true);
    return;
  }
  if (G.scene === 'lease' && G.lease && G.lease.drag) { leaseUp(x, y); return; }
  if (G.pan) { const moved = Math.abs(x - G.pan.sx) > 6; G.pan = null; if (!moved) G.sel = null; }
}
cv.addEventListener('pointerdown', onDown);
window.addEventListener('pointermove', onMove);
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', onUp);
cv.addEventListener('wheel', e => { G.camX += e.deltaX + e.deltaY; clampCam(); e.preventDefault(); }, { passive: false });

function primary() {
  if (G.book) { G.book = null; return; }
  if (G.scene === 'title') startGame();
  else if (G.scene === 'dusk') openShop();
  else if (G.scene === 'dawn') nextFromDawn();
  else if (G.scene === 'lease') signLease();
  else if (G.scene === 'end') startGame(true);
}
function startGame(fresh) {
  SFX.call();
  const typed = !fresh && codeToSeed(townBox.value);
  const seed = fresh ? Math.floor(Math.random() * 160000) : typed != null && typed !== false ? typed : pickSeed();
  townBox.blur();
  newGame(seed);
}
// The town code box on the title: the letters a friend sent. Only the code's letters are kept.
const townBox = document.getElementById('town');
townBox.addEventListener('input', () => {
  const v = townBox.value.toUpperCase().replace(/^.*TOWN=/, '').split('').filter(ch => CODE_ABC.includes(ch)).join('').slice(0, 4);
  if (v !== townBox.value) townBox.value = v;
  townBox.classList.toggle('bad', v.length > 0 && v.length < 4);
});
// The end card's share: a link that opens this town (and the score to beat, in the message)
function shareLink() { return location.href.split(/[?#]/)[0] + '?town=' + G.townCode; }
function shareTown() {
  const url = shareLink(), stars = G.run.stars.reduce((a, b) => a + b, 0);
  const text = 'Before Dawn, town ' + G.townCode + ': ' + stars + ' stars, ' + money(Bakery.score(G.run)) + '. Same weeks, same weather. Beat it:';
  G.shared = { at: G.t, url };
  try { if (navigator.share && G.portrait) { navigator.share({ title: 'Before Dawn', text, url }).catch(() => {}); return; } } catch (e) { /* fall through to copy */ }
  const done = () => { G.shared.copied = true; };
  try { navigator.clipboard.writeText(text + ' ' + url).then(done, () => copyOld(text + ' ' + url) && done()); }
  catch (e) { if (copyOld(text + ' ' + url)) done(); }
}
function copyOld(s) {
  const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove(); return ok;
}
function togglePause() { if (G.scene === 'night') { G.paused = !G.paused; SFX.click(); } }
function setSpeed(fast) { G.paused = false; G.fast = fast; SFX.click(); }
function toggleMute() { G.muted = !G.muted; }
const KEYS = {
  Enter: primary, Space: () => (G.scene === 'night' ? togglePause() : primary()), KeyP: togglePause,
  KeyF: () => setSpeed(!G.fast), KeyM: toggleMute, KeyC: callBaker, KeyN: () => openBook(),
  Escape: () => { G.book = null; G.sel = null; },
  ArrowLeft: () => { G.camX -= G.T * 2; clampCam(); }, ArrowRight: () => { G.camX += G.T * 2; clampCam(); },
};
window.addEventListener('keydown', e => {
  if (e.target && e.target.id === 'town') { if (e.code === 'Enter') { e.preventDefault(); primary(); } return; } // typing a code
  const f = KEYS[e.code]; if (f) { e.preventDefault(); f(); }
});
function openBook(id) { G.book = { page: id || Object.keys(G.notes).slice(-1)[0] || null }; G.noteNew = null; SFX.page(); }

// ---- The loop, and the hook the checks drive -------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  update(dt); render();
  requestAnimationFrame(frame);
}
window.game = {
  get scene() { return G.scene === 'night' ? 'play' : G.scene; },
  get state() {
    const r = G.run;
    return r ? { day: r.day, week: r.weeks.length, cash: Math.round(r.cash), debt: r.debt, scene: G.scene, bakers: G.s ? Bakery.onFloor(G.s).length : 0, loaves: G.s ? G.s.van : 0, over: r.over, won: r.won, town: G.townCode } : { scene: G.scene };
  },
  press(code) { const f = KEYS[code]; if (f) f(); },
  hold() {},
  step(n = 1) { for (let i = 0; i < n; i++) update(1 / 60); render(); },
  events: [],
};
resize();
requestAnimationFrame(frame);
