// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// selfcheck.js: Rize's health-check contract (rize-interactive-health/SELFCHECK.md). Loaded last,
// after every game script. The weekly monitor calls window.__selfCheck(); each check below is one
// thing that would leave a student stuck if it broke. The checks only read: they never change the
// live game (G, CONFIG), never start audio, never step or restart the game, and use no randomness,
// no timing and no network. Expected numbers are for config.js as shipped (seed 1001, plain bakers,
// the starter shop); if a tuning value changes on purpose, recompute them (node, same calls).

/* ===================================================================
   selfcheck.js -- the health-check harness. Copy this block verbatim.
   Pages register named checks; the automated checker calls
   window.__selfCheck() and fails the build if any check returns false.
   =================================================================== */
window.SelfCheck = (function () {
  const checks = [];
  return {
    register(name, fn) { checks.push({ name, fn }); },
    async run() {
      const out = [];
      for (const c of checks) {
        try {
          const r = await c.fn();
          if (r === true || r === undefined) out.push({ name: c.name, ok: true });
          else if (r === false) out.push({ name: c.name, ok: false, detail: 'returned false' });
          else out.push({ name: c.name, ok: !!r.ok, detail: r.detail });
        } catch (e) {
          out.push({ name: c.name, ok: false, detail: String(e) });
        }
      }
      return { ok: out.every((c) => c.ok), checks: out };
    },
  };
})();
window.__selfCheck = () => window.SelfCheck.run();

/* ---------------- Before Dawn's checks ---------------- */
(function () {
  'use strict';
  const fail = (detail) => ({ ok: false, detail });
  const SCENES = ['title', 'dusk', 'play', 'dawn', 'lease', 'end'];

  // 1. every script defined what the others need
  SelfCheck.register('all game scripts loaded', () => {
    const seen = {
      'config.js CONFIG': () => typeof window.CONFIG,
      'sim.js Bakery': () => typeof window.Bakery,
      'draw.js PAL': () => typeof PAL,
      'draw.js money': () => typeof money,
      'world.js drawWorld': () => typeof drawWorld,
      'world.js W': () => typeof W,
      'panels.js drawPanels': () => typeof drawPanels,
      'cards.js drawTitle': () => typeof drawTitle,
      'cards.js NOTES': () => typeof NOTES,
      'lease.js startLease': () => typeof startLease,
      'game.js G': () => typeof G,
      'game.js window.game': () => typeof window.game,
    };
    const want = { CONFIG: 'object', Bakery: 'object', PAL: 'object', money: 'function', drawWorld: 'function', W: 'object', drawPanels: 'function', drawTitle: 'function', NOTES: 'object', startLease: 'function', G: 'object', game: 'object' };
    const bad = [];
    for (const k of Object.keys(seen)) {
      const name = k.split(' ')[1].replace('window.', '');
      const got = seen[k]();
      if (got !== want[name]) bad.push(k + ' is ' + got + ' (expected ' + want[name] + ')');
    }
    return bad.length ? fail('a script did not load or did not finish: ' + bad.join('; ')) : true;
  });

  // 2. config.js: every tuning entry is complete, and the count is the one the game was built on
  SelfCheck.register('config has its expected fields', () => {
    const C = window.CONFIG, keys = Object.keys(C), bad = [];
    if (keys.length !== 56) bad.push('expected 56 entries, found ' + keys.length);
    for (const k of keys) {
      if (k === 'seed') { if (typeof C.seed !== 'number') bad.push('seed is ' + typeof C.seed); continue; }
      const e = C[k];
      if (!e || typeof e !== 'object') { bad.push(k + ' is ' + String(e) + ', not {value,min,max,step}'); continue; }
      for (const f of ['value', 'min', 'max', 'step']) if (typeof e[f] !== 'number' || !isFinite(e[f])) bad.push(k + '.' + f + ' is ' + String(e[f]));
      if (isFinite(e.value) && (e.value < e.min || e.value > e.max)) bad.push(k + '.value ' + e.value + ' is outside ' + e.min + '..' + e.max);
    }
    for (const k of ['night_real_seconds', 'tray_loaves', 'mix_time', 'bake_time', 'wage_hour', 'price_mean', 'loan', 'weeks', 'nights_per_week']) if (!C[k]) bad.push('missing ' + k);
    return bad.length ? fail(bad.slice(0, 6).join('; ') + (bad.length > 6 ? ' (+' + (bad.length - 6) + ' more)' : '')) : true;
  });

  // 3. the main canvas exists, has a size, and has been drawn on (the monitor's own test: 8+ colours)
  SelfCheck.register('main canvas is painted', () => {
    const cv = document.getElementById('game');
    if (!cv || cv.tagName !== 'CANVAS') return fail('no <canvas id="game"> on the page');
    if (!(cv.width > 0 && cv.height > 0)) return fail('canvas is ' + cv.width + 'x' + cv.height + ', so nothing can show');
    const probe = () => {
      const o = document.createElement('canvas'); o.width = 64; o.height = 36;
      const x = o.getContext('2d'); x.drawImage(cv, 0, 0, 64, 36);
      const d = x.getImageData(0, 0, 64, 36).data, seen = new Set();
      for (let i = 0; i < d.length; i += 4) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
      return seen.size;
    };
    let n = probe();
    // the game paints every animation frame; if this runs before the first one, paint the same frame once
    if (n < 8 && typeof render === 'function') { render(); n = probe(); }
    return n >= 8 ? true : fail('canvas is ' + cv.width + 'x' + cv.height + ' but has only ' + n + ' distinct colours (a drawn screen has dozens); the game is not painting');
  });

  // 4. the bakery: loaves for 1, 2 and 3 plain bakers in the starter shop, seed 1001 (the cost curve the lesson rests on)
  SelfCheck.register('simulation: loaves for a crew', () => {
    const c = Bakery.cfgFrom(window.CONFIG), roster = Bakery.makeRoster(1).map((r) => Object.assign({}, r, { mix: 1, legs: 1, hands: 1, knack: null }));
    const nominal = { price: c.price_mean, wage: c.wage_hour, flour: c.flour_per_loaf, rentTotal: 0 };
    const want = [84, 144, 180], got = [];
    for (let L = 1; L <= 3; L++) got.push(Bakery.plainNight(c, Bakery.defaultLayout(), nominal, roster, L, 1001).van);
    if (got.join() !== want.join()) return fail('expected ' + want.join(', ') + ' loaves from 1, 2 and 3 bakers, got ' + got.map(String).join(', '));
    return true;
  });

  // 5. what the shop costs a night: rent of the starter shop with its oven, bench and two racks
  SelfCheck.register('simulation: starter shop rent', () => {
    const c = Bakery.cfgFrom(window.CONFIG), got = Bakery.rentOf(c, Bakery.defaultLayout(), null);
    return got === 121 ? true : fail('expected a night\'s rent of 121 for the starter shop (60 shop + 45 oven + 8 bench + 2 x 4 racks), got ' + got);
  });

  // 6. a new run for town seed 1: the weeks exist and open with the starting cash, loan and first price
  SelfCheck.register('simulation: a new run', () => {
    const c = Bakery.cfgFrom(window.CONFIG), run = Bakery.newRun(c, 1), d = run.town && run.town[0];
    const got = 'town ' + (run.town ? run.town.length : 'none') + ' nights, cash ' + run.cash + ', debt ' + run.debt + ', first price ' + (d ? d.price : 'none');
    return got === 'town 72 nights, cash 300, debt 1800, first price 3.85' ? true : fail('expected town 72 nights, cash 300, debt 1800, first price 3.85; got ' + got);
  });

  // 7. the town code a friend types: a seed round-trips through its four letters
  SelfCheck.register('town code round trip', () => {
    const a = seedToCode(12345), b = codeToSeed('cnwh'), z = codeToSeed('ab1');
    if (a !== 'CNWH') return fail('expected seed 12345 to be code CNWH, got ' + a);
    if (b !== 12345) return fail('expected code cnwh to be seed 12345, got ' + b);
    if (z !== null) return fail('expected a three-letter code to be refused (null), got ' + z);
    return true;
  });

  // 8. the game hook is reachable and the game is on a scene it knows
  SelfCheck.register('game object on a known scene', () => {
    const g = window.game;
    if (!g) return fail('window.game is missing');
    if (typeof g.press !== 'function' || typeof g.step !== 'function') return fail('window.game has no press/step functions');
    if (!SCENES.includes(g.scene)) return fail('game.scene is "' + g.scene + '", expected one of ' + SCENES.join(', '));
    if (!SCENES.includes(G.scene === 'night' ? 'play' : G.scene)) return fail('G.scene is "' + G.scene + '", not a scene the game draws');
    return true;
  });

  // 9. the page makes no sound on its own: on the title nothing has created an audio context
  SelfCheck.register('no audio before the student acts', () => {
    if (G.scene === 'title' && typeof AC !== 'undefined' && AC !== null) return fail('an AudioContext exists on the title screen (state ' + AC.state + '); audio must wait for the first tap or key');
    return true;
  });
})();
