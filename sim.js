// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
//
// sim.js: the bakery, with no drawing. Runs in the browser (window.Bakery) and in node
// (module.exports), seeded and deterministic, so scripts can sweep it. Every economic curve the
// game shows comes out of bakers physically sharing benches, racks, ovens and floor here: there
// is no production table anywhere. State is plain data (clonable), so a forecast is a copy run
// to dawn.
(function (root) {
  'use strict';

  // ---- Config: plain numbers from window.CONFIG's {value} entries -------------------------
  function cfgFrom(CONFIG) {
    var c = {};
    for (var k in CONFIG) c[k] = (CONFIG[k] && typeof CONFIG[k] === 'object') ? CONFIG[k].value : CONFIG[k];
    return c;
  }

  // ---- Seeded random: mulberry32 on a number kept in the state ---------------------------
  function rnd(o) { // o has .rs (the generator's state)
    o.rs = (o.rs + 0x6D2B79F5) | 0;
    var t = Math.imul(o.rs ^ (o.rs >>> 15), o.rs | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function gauss(o) { var u = 1 - rnd(o), v = rnd(o); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }

  // ---- Equipment --------------------------------------------------------------------------
  // w,h: tiles it covers. spots: where a baker stands to use it (relative tiles). wall: must sit
  // in row 0 against the back wall (it needs the chimney).
  var TYPES = {
    oven:    { w: 2, h: 1, wall: true, spots: [[0, 1]], rent: 'rent_oven' },
    bigoven: { w: 3, h: 1, wall: true, spots: [[1, 1]], rent: 'rent_big_oven' },
    bench:   { w: 2, h: 1, spots: [[0, 1], [1, 1]], rent: 'rent_bench' },
    mixer:   { w: 2, h: 1, spots: [[0, 1], [1, 1]], rent: 'rent_mixer' },
    prove:   { w: 1, h: 1, spots: [[0, 1]], rent: 'rent_rack' },
    cool:    { w: 1, h: 1, spots: [[0, 1]], rent: 'rent_rack' },
  };
  var PREMISES = {
    small: { cols: 14, rows: 8, rent: 'rent_shop' },
    big:   { cols: 20, rows: 8, rent: 'rent_big_shop' },
  };
  function slotsOf(type, c) {
    if (type === 'oven') return c.oven_slots;
    if (type === 'bigoven') return c.big_oven_slots;
    if (type === 'prove' || type === 'cool') return c.rack_slots;
    return 0;
  }

  // A layout is { premises, items: [{type,x,y}] }.
  function defaultLayout() {
    return { premises: 'small', items: [
      { type: 'oven', x: 6, y: 0 },
      { type: 'bench', x: 1, y: 3 },
      { type: 'prove', x: 4, y: 2 },
      { type: 'cool', x: 9, y: 2 },
    ] };
  }
  function cloneLayout(L) { return { premises: L.premises, items: L.items.map(function (i) { return { type: i.type, x: i.x, y: i.y }; }) }; }

  // Fixed floor features: the van dock on the right wall, the staff door bottom-left.
  function dockTiles(P) { return [[P.cols - 1, 2], [P.cols - 1, 3]]; }
  function doorTile(P) { return [0, P.rows - 1]; }

  // Can this item go here? Returns '' if yes, else why not.
  function canPlace(layout, item, ignoreIndex) {
    var P = PREMISES[layout.premises], T = TYPES[item.type];
    if (item.x < 0 || item.y < 0 || item.x + T.w > P.cols || item.y + T.h > P.rows - 1) return 'out';
    if (T.wall && item.y !== 0) return 'wall';
    if (!T.wall && item.y < 1) return 'wall';
    var blocked = {};
    var reserved = {};
    dockTiles(P).forEach(function (d) { reserved[d[0] + ',' + d[1]] = 1; });
    var dt = doorTile(P); reserved[dt[0] + ',' + dt[1]] = 1;
    layout.items.forEach(function (o, i) {
      if (i === ignoreIndex) return;
      var OT = TYPES[o.type];
      for (var x = 0; x < OT.w; x++) for (var y = 0; y < OT.h; y++) blocked[(o.x + x) + ',' + (o.y + y)] = 1;
      OT.spots.forEach(function (s) { reserved[(o.x + s[0]) + ',' + (o.y + s[1])] = 1; });
    });
    for (var x = 0; x < T.w; x++) for (var y = 0; y < T.h; y++) {
      var k = (item.x + x) + ',' + (item.y + y);
      if (blocked[k] || reserved[k]) return 'taken';
    }
    for (var s = 0; s < T.spots.length; s++) {
      var sx = item.x + T.spots[s][0], sy = item.y + T.spots[s][1];
      if (sy >= P.rows || blocked[sx + ',' + sy]) return 'spot';
    }
    return '';
  }

  // ---- The floor: walkable grid and distance fields ---------------------------------------
  function buildFloor(layout) {
    var P = PREMISES[layout.premises];
    var cols = P.cols, rows = P.rows, walk = new Uint8Array(cols * rows);
    for (var i = 0; i < walk.length; i++) walk[i] = 1;
    layout.items.forEach(function (o) {
      var T = TYPES[o.type];
      for (var x = 0; x < T.w; x++) for (var y = 0; y < T.h; y++) walk[(o.y + y) * cols + o.x + x] = 0;
    });
    return { cols: cols, rows: rows, walk: Array.prototype.slice.call(walk), fields: {} };
  }
  // Dijkstra over 8 neighbours (no corner cutting) from a target tile; cached per floor.
  function field(floor, tx, ty) {
    var key = tx + ',' + ty;
    if (floor.fields[key]) return floor.fields[key];
    var n = floor.cols * floor.rows, d = new Array(n);
    for (var i = 0; i < n; i++) d[i] = 1e9;
    var start = ty * floor.cols + tx; d[start] = 0;
    var open = [start];
    while (open.length) {
      var bi = 0;
      for (var j = 1; j < open.length; j++) if (d[open[j]] < d[open[bi]]) bi = j;
      var cur = open[bi]; open.splice(bi, 1);
      var cx = cur % floor.cols, cy = (cur / floor.cols) | 0;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        var nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= floor.cols || ny >= floor.rows) continue;
        var ni = ny * floor.cols + nx;
        if (!floor.walk[ni]) continue;
        if (dx && dy && (!floor.walk[cy * floor.cols + nx] || !floor.walk[ny * floor.cols + cx])) continue;
        var nd = d[cur] + (dx && dy ? 1.414 : 1);
        if (nd < d[ni]) { if (d[ni] === 1e9) open.push(ni); d[ni] = nd; }
      }
    }
    floor.fields[key] = d;
    return d;
  }
  function distTo(floor, x, y, tx, ty) {
    var f = field(floor, tx, ty);
    var i = Math.round(y) * floor.cols + Math.round(x);
    return f[i] === undefined ? 1e9 : f[i];
  }

  // ---- A night ------------------------------------------------------------------------------
  // cond: { price, wage, flour, rents: {...}, ovenOut: bool, festival..., sick: [ids] }
  // roster: [{ id, name, mix, legs, hands }] in call order.
  function newNight(c, layout, cond, roster, seed) {
    var floor = buildFloor(layout);
    var items = layout.items.map(function (o, i) {
      var T = TYPES[o.type], n = slotsOf(o.type, c);
      var slots = []; for (var k = 0; k < n; k++) slots.push(null);
      return {
        i: i, type: o.type, x: o.x, y: o.y, w: T.w, h: T.h,
        spots: T.spots.map(function (s) { return [o.x + s[0], o.y + s[1]]; }),
        slots: slots, res: slots.map(function () { return 0; }), // res: reserved for a tray on its way
        spotBusy: T.spots.map(function () { return 0; }),           // bench spots: who works there
        queue: [], door: 0, out: false,
      };
    });
    if (cond.ovenOut) { var ov = items.filter(function (it) { return it.type === 'oven' || it.type === 'bigoven'; }); if (ov.length) ov[0].out = true; }
    var P = PREMISES[layout.premises];
    var s = {
      c: c, t: 0, end: c.night_minutes, dt: c.sim_dt, rs: (seed | 0) || 1,
      layout: cloneLayout(layout), floor: floor, items: items, cond: cond,
      roster: roster, bakers: [], nextCall: 0, trayId: 1,
      van: 0, traysMixed: 0, flat: 0, burnt: 0, wageMin: 0,
      dock: dockTiles(P), door: doorTile(P),
      cat: { x: 3, y: P.rows - 2, tx: 3, ty: P.rows - 2, nap: null, napT: 0, shooed: 0 },
      fx: [], // things the drawing may show: {k:'van'|'burn'|'flat'|'load'|'pull', x, y, t, n}
      over: false,
      seed0: (seed | 0) || 1, steps: 0, log: [], // the night's commands by step, so dawn can replay it
    };
    // queue tiles per oven door: nearest walkable tiles to the door, not a spot
    var spotSet = {};
    items.forEach(function (it) { it.spots.forEach(function (p) { spotSet[p[0] + ',' + p[1]] = 1; }); });
    s.dock.forEach(function (p) { spotSet[p[0] + ',' + p[1]] = 1; });
    items.forEach(function (it) {
      if (it.type !== 'oven' && it.type !== 'bigoven') return;
      var dsp = it.spots[0], f = field(floor, dsp[0], dsp[1]), cand = [];
      for (var y = 0; y < floor.rows; y++) for (var x = 0; x < floor.cols; x++) {
        var d = f[y * floor.cols + x];
        if (d > 0 && d < 1e9 && !spotSet[x + ',' + y]) cand.push([x, y, d + (y < dsp[1] ? 5 : 0) + Math.abs(x - dsp[0]) * 0.3]);
      }
      cand.sort(function (a, b) { return a[2] - b[2]; });
      it.qTiles = cand.slice(0, 10).map(function (q) { return [q[0], q[1]]; });
    });
    return s;
  }

  function isOven(it) { return it.type === 'oven' || it.type === 'bigoven'; }

  function callBaker(s, who) {
    var r = who || s.roster[s.nextCall];
    if (!r) return null;
    if (!who) s.nextCall++;
    var b = {
      id: r.id, name: r.name, mix: r.mix || 1, legs: r.legs || 1, hands: r.hands || 1, knack: r.knack || null, look: r.look || null,
      x: s.door[0], y: s.door[1], px: s.door[0], py: s.door[1],
      task: null, suspended: null, carry: null, post: null, leaving: false, gone: false,
      inT: s.t, outT: null, idleT: 0, waitT: 0, workT: 0, made: 0, mood: 0, face: 1,
    };
    s.bakers.push(b);
    s.fx.push({ k: 'in', x: b.x, y: b.y, t: s.t, id: b.id });
    return b;
  }
  function sendHome(s, id) {
    var b = s.bakers.filter(function (b) { return b.id === id && !b.leaving && !b.gone; })[0];
    if (!b) return false;
    b.leaving = true; b.outT = s.t; // wages stop now
    if (!b.task || b.task.type === 'mix' && b.task.phase === 'goBench') { releaseTask(s, b); }
    return true;
  }
  function onFloor(s) { return s.bakers.filter(function (b) { return !b.leaving && !b.gone; }); }

  function releaseTask(s, b) {
    var k = b.task; if (!k) return;
    if (k.type === 'mix') {
      if (k.bench != null && k.phase !== 'goProve' && k.phase !== 'place') s.items[k.bench].spotBusy[k.spot] = 0;
      if (k.prove != null) s.items[k.prove].res[k.pslot] = 0;
    } else if (k.type === 'load') {
      if (k.oven != null) { var o = s.items[k.oven]; o.queue = o.queue.filter(function (q) { return q !== b.id; }); if (o.door === b.id) o.door = 0; }
      if (k.phase === 'goProve' || k.phase === 'pick') { var pr = s.items[k.prove].slots[k.pslot]; if (pr) pr.claim = 0; }
    } else if (k.type === 'pull') {
      var ov = s.items[k.oven]; ov.queue = ov.queue.filter(function (q) { return q !== b.id; }); if (ov.door === b.id) ov.door = 0;
      var tr = ov.slots[k.oslot]; if (tr) tr.claim = 0;
      if (k.cool != null) s.items[k.cool].res[k.cslot] = 0;
    } else if (k.type === 'van') {
      var cr = s.items[k.cool].slots[k.cslot]; if (cr && k.phase !== 'goVan' && k.phase !== 'place') cr.claim = 0;
    }
    b.carry = null; b.task = null;
    if (b.suspended && b.leaving) { b.task = b.suspended; b.suspended = null; releaseTask(s, b); }
  }

  // Commands: everything a player, bot or replay can do to a running night.
  function command(s, cmd) {
    var ok = command0(s, cmd);
    if (ok && s.log) s.log.push({ at: s.steps, cmd: JSON.parse(JSON.stringify(cmd)) });
    return ok;
  }
  function command0(s, cmd) {
    if (s.over) return false;
    if (cmd.c === 'call') return !!callBaker(s);
    if (cmd.c === 'home') return sendHome(s, cmd.id);
    if (cmd.c === 'pin') {
      var b = s.bakers.filter(function (b) { return b.id === cmd.id && !b.gone; })[0];
      if (!b) return false;
      b.post = cmd.post || null;
      // picked up and put down somewhere: a baker with empty hands drops what they were
      // walking to and starts again from the new spot; one carrying a tray finishes the carry
      if (cmd.x != null && !b.carry && !b.leaving) {
        var X = Math.round(cmd.x), Y = Math.round(cmd.y);
        if (X >= 0 && Y >= 0 && X < s.floor.cols && Y < s.floor.rows && s.floor.walk[Y * s.floor.cols + X]) {
          if (b.task) releaseTask(s, b);
          if (b.suspended) { b.task = b.suspended; b.suspended = null; releaseTask(s, b); }
          b.x = b.px = X; b.y = b.py = Y;
          s.fx.push({ k: 'drop', x: X, y: Y, t: s.t, id: b.id });
        }
      } else if (b.task && (b.task.phase === 'goBench' || b.task.phase === 'goProve' && b.task.type === 'load')) releaseTask(s, b);
      return true;
    }
    if (cmd.c === 'shoo') {
      if (s.cat.nap) { var it = s.items[s.cat.nap.item]; if (it.slots[s.cat.nap.slot] && it.slots[s.cat.nap.slot].cat) it.slots[s.cat.nap.slot] = null; s.cat.nap = null; s.cat.shooed++; s.fx.push({ k: 'shoo', x: s.cat.x, y: s.cat.y, t: s.t }); return true; }
      return false;
    }
    return false;
  }

  // ---- Tasks: tasks pick the nearest idle baker, most urgent first ------------------------
  var POST_OF = { mix: 'bench', load: 'oven', pull: 'oven', van: 'van' };
  var PRIO = { pull: 5, van: 4, load: 3, mix: 2 };

  function freeSlot(it) { for (var k = 0; k < it.slots.length; k++) if (!it.slots[k] && !it.res[k]) return k; return -1; }
  function emptySlots(it) { var n = 0; for (var k = 0; k < it.slots.length; k++) if (!it.slots[k]) n++; return n; }

  function candidates(s) {
    var out = [], c = s.c;
    var coolFree = [];
    s.items.forEach(function (it) {
      if (it.type === 'cool') for (var k = 0; k < it.slots.length; k++) if (!it.slots[k] && !it.res[k]) coolFree.push([it.i, k]);
    });
    var proveFree = [];
    s.items.forEach(function (it) {
      if (it.type === 'prove') for (var k = 0; k < it.slots.length; k++) if (!it.slots[k] && !it.res[k]) proveFree.push([it.i, k]);
    });
    var ci = 0;
    s.items.forEach(function (it) {
      if (!isOven(it)) return;
      for (var k = 0; k < it.slots.length; k++) {
        var tr = it.slots[k];
        var soon = tr && tr.st === 'baking' && tr.t >= c.bake_time - c.pull_ahead;
        if (tr && !tr.claim && (tr.st === 'baked' || tr.st === 'burnt' || soon)) {
          if (tr.st === 'burnt') out.push({ type: 'pull', oven: it.i, oslot: k, cool: null, at: it.spots[0], age: tr.t });
          else if (ci < coolFree.length) { out.push({ type: 'pull', oven: it.i, oslot: k, cool: coolFree[ci][0], cslot: coolFree[ci][1], at: it.spots[0], age: tr.t }); ci++; }
        }
      }
    });
    s.items.forEach(function (it) {
      if (it.type !== 'cool') return;
      for (var k = 0; k < it.slots.length; k++) { var tr = it.slots[k]; if (tr && !tr.claim && tr.st === 'cooled') out.push({ type: 'van', cool: it.i, cslot: k, at: it.spots[0], age: tr.t }); }
    });
    // loads: how many more trays each oven may have on their way
    var room = {};
    s.items.forEach(function (it) {
      if (!isOven(it) || it.out) return;
      var claims = 0;
      s.bakers.forEach(function (b) { if (b.task && b.task.type === 'load' && b.task.oven === it.i) claims++; });
      // a baker fetches dough for an oven with a free slot, or one whose bread is nearly done
      var soon = 0;
      for (var k = 0; k < it.slots.length; k++) { var tr = it.slots[k]; if (tr && (tr.st !== 'baking' || tr.t >= c.bake_time - c.queue_ahead)) soon++; }
      room[it.i] = emptySlots(it) + soon + c.queue_allow - claims;
    });
    s.items.forEach(function (it) {
      if (it.type !== 'prove') return;
      for (var k = 0; k < it.slots.length; k++) {
        var tr = it.slots[k];
        if (!tr || tr.claim || tr.st !== 'proved') continue;
        var best = -1, bestRoom = 0;
        for (var oi in room) if (room[oi] > bestRoom) { bestRoom = room[oi]; best = +oi; }
        if (best < 0) continue;
        room[best]--;
        out.push({ type: 'load', prove: it.i, pslot: k, oven: best, at: it.spots[0], age: tr.t });
      }
    });
    var pi = ci = 0;
    // work in progress: dough being mixed, on the proving racks, or carried to an oven
    var wip = 0, ovenSlots = 0;
    s.items.forEach(function (it) {
      if (isOven(it) && !it.out) ovenSlots += it.slots.length;
      if (it.type === 'prove') for (var k = 0; k < it.slots.length; k++) if (it.slots[k] && !it.slots[k].cat) wip++;
    });
    s.bakers.forEach(function (b) { if (b.task && (b.task.type === 'mix' || b.task.type === 'load' && b.task.phase !== 'goProve' && b.task.phase !== 'pick')) wip++; });
    var wipRoom = Math.max(1, Math.round(ovenSlots * c.wip_per_slot)) - wip;
    // the head baker's rule: no new dough that cannot reach the van by dawn
    if (s.t + c.mix_time + c.prove_time + c.bake_time + c.cool_time + c.last_call_margin > s.end) wipRoom = 0;

    s.items.forEach(function (it) {
      if (it.type !== 'bench' && it.type !== 'mixer') return;
      for (var k = 0; k < it.spots.length; k++) {
        if (it.spotBusy[k] || pi >= proveFree.length || wipRoom <= 0) continue;
        wipRoom--;
        out.push({ type: 'mix', bench: it.i, spot: k, prove: proveFree[pi][0], pslot: proveFree[pi][1], at: it.spots[k], age: 0 });
        pi++;
      }
    });
    out.sort(function (a, b) { return (PRIO[b.type] - PRIO[a.type]) || (a.age - b.age); });
    return out;
  }

  function assign(s) {
    var idle = s.bakers.filter(function (b) { return !b.task && !b.suspended && !b.leaving && !b.gone; });
    if (!idle.length) return;
    var cands = candidates(s);
    for (var i = 0; i < cands.length && idle.length; i++) {
      var k = cands[i], best = null, bd = 1e9;
      for (var j = 0; j < idle.length; j++) {
        var b = idle[j];
        // the floor sends whoever is nearest; it does not know who is good at what. A baker the
        // player put at a station takes that station's jobs first and others only when nearer
        var d = distTo(s.floor, b.x, b.y, k.at[0], k.at[1]) / b.legs;
        if (b.post) d += b.post === POST_OF[k.type] ? -s.c.pin_pull : s.c.pin_reluctance;
        if (d < bd) { bd = d; best = j; }
      }
      if (best === null) continue;
      var bk = idle.splice(best, 1)[0];
      startTask(s, bk, k);
      k.taken = true;
    }
    // urgent oven work with nobody free: the nearest baker at a bench leaves the dough for a
    // moment (it waits on the bench) and comes back to it after
    for (var u = 0; u < cands.length; u++) {
      var t = cands[u];
      if (t.taken) continue;
      var urgent = (t.type === 'pull' && s.items[t.oven].slots[t.oslot].st !== 'baking') ||
                   (t.type === 'load' && emptySlots(s.items[t.oven]) > 0 && !s.bakers.some(function (x) { return x.task && x.task.type === 'load' && x.task.oven === t.oven; }));
      if (!urgent) continue;
      var pick = null, pd = 1e9;
      s.bakers.forEach(function (b) {
        if (b.leaving || b.gone || b.suspended || !b.task || b.task.type !== 'mix' || b.task.phase !== 'mixing') return;
        var d = distTo(s.floor, b.x, b.y, t.at[0], t.at[1]);
        if (d < pd) { pd = d; pick = b; }
      });
      if (!pick) continue;
      pick.suspended = pick.task; pick.suspended.phase = 'goBench'; pick.task = null;
      startTask(s, pick, t);
      t.taken = true;
    }
  }

  function startTask(s, b, k) {
    // hands are not machines: each job takes a little more or less than the book says
    var t = { type: k.type, phase: '', timer: 0, jit: 1 + s.c.jitter * (2 * rnd(s) - 1) };
    if (k.type === 'mix') {
      t.bench = k.bench; t.spot = k.spot; t.prove = k.prove; t.pslot = k.pslot; t.phase = 'goBench';
      s.items[k.bench].spotBusy[k.spot] = b.id; s.items[k.prove].res[k.pslot] = 1;
    } else if (k.type === 'load') {
      t.prove = k.prove; t.pslot = k.pslot; t.oven = k.oven; t.phase = 'goProve';
      s.items[k.prove].slots[k.pslot].claim = b.id;
    } else if (k.type === 'pull') {
      t.oven = k.oven; t.oslot = k.oslot; t.cool = k.cool; t.cslot = k.cslot; t.phase = 'goOven';
      s.items[k.oven].slots[k.oslot].claim = b.id;
      if (k.cool != null) s.items[k.cool].res[k.cslot] = 1;
      s.items[k.oven].queue.push(b.id);
    } else if (k.type === 'van') {
      t.cool = k.cool; t.cslot = k.cslot; t.phase = 'goCool';
      s.items[k.cool].slots[k.cslot].claim = b.id;
      var d0 = distTo(s.floor, s.items[k.cool].spots[0][0], s.items[k.cool].spots[0][1], s.dock[0][0], s.dock[0][1]);
      var d1 = distTo(s.floor, s.items[k.cool].spots[0][0], s.items[k.cool].spots[0][1], s.dock[1][0], s.dock[1][1]);
      t.dock = d0 <= d1 ? 0 : 1;
    }
    b.task = t; b.waitT = 0;
  }

  // Walk toward a tile. Returns true when there.
  function walk(s, b, tx, ty) {
    var c = s.c;
    var dx = tx - b.x, dy = ty - b.y;
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) { b.x = tx; b.y = ty; return true; }
    // crowding: everyone within crowd_r slows you
    var near = 0;
    for (var i = 0; i < s.bakers.length; i++) {
      var o = s.bakers[i]; if (o === b || o.gone) continue;
      var ex = o.x - b.x, ey = o.y - b.y;
      if (ex * ex + ey * ey < c.crowd_r * c.crowd_r) near++;
    }
    if (s.cat && !s.cat.nap) { var cx = s.cat.x - b.x, cy = s.cat.y - b.y; if (cx * cx + cy * cy < 0.5) near += 0.5; }
    var sp = c.walk_speed * b.legs * s.dt / (1 + c.crowd_k * near) / (b.post === 'van' && b.task && b.task.type === 'van' ? c.settled : 1);
    if (near) b.mood = Math.min(1, b.mood + 0.02 * near); else b.mood = Math.max(0, b.mood - 0.01);
    // next tile from the distance field
    var f = field(s.floor, tx, ty);
    var budget = sp;
    while (budget > 0) {
      var cxT = Math.round(b.x), cyT = Math.round(b.y);
      var nx = tx, ny = ty;
      var here = f[cyT * s.floor.cols + cxT];
      if (here === undefined || here >= 1e9) { nx = tx; ny = ty; }
      else if (here > 0) {
        var bestD = here;
        for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
          if (!ox && !oy) continue;
          var X = cxT + ox, Y = cyT + oy;
          if (X < 0 || Y < 0 || X >= s.floor.cols || Y >= s.floor.rows) continue;
          var v = f[Y * s.floor.cols + X];
          if (ox && oy && (!s.floor.walk[cyT * s.floor.cols + X] || !s.floor.walk[Y * s.floor.cols + cxT])) continue;
          if (v < bestD - 0.01) { bestD = v; nx = X; ny = Y; }
        }
      }
      var ddx = nx - b.x, ddy = ny - b.y, dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist < 1e-6) { if (nx === tx && ny === ty) { b.x = tx; b.y = ty; return true; } break; }
      if (Math.abs(ddx) > 0.05) b.face = ddx > 0 ? 1 : -1;
      if (dist <= budget) { b.x = nx; b.y = ny; budget -= dist; if (nx === tx && ny === ty) return true; }
      else { b.x += ddx / dist * budget; b.y += ddy / dist * budget; budget = 0; }
    }
    return false;
  }

  function newTray(s, st) { return { id: s.trayId++, st: st, t: 0, claim: 0 }; }

  function ovenStep(s, b) {
    var k = b.task, o = s.items[k.oven], c = s.c;
    // whose turn at the door: pulls first, then loads when there is a free slot
    if (!o.door) {
      for (var i = 0; i < o.queue.length; i++) {
        var q = s.bakers.filter(function (x) { return x.id === o.queue[i]; })[0];
        if (!q || !q.task) continue;
        if (q.task.type === 'pull' && o.slots[q.task.oslot] && o.slots[q.task.oslot].st !== 'baking') { o.door = q.id; break; }
      }
      if (!o.door && emptySlots(o) > 0 && !o.out) {
        for (var j = 0; j < o.queue.length; j++) {
          var q2 = s.bakers.filter(function (x) { return x.id === o.queue[j]; })[0];
          if (q2 && q2.task && q2.task.type === 'load' && q2.task.phase === 'queue') { o.door = q2.id; break; }
        }
      }
      // a full oven with bread done and nobody coming for it: a baker waiting with dough swaps,
      // pulling the done tray and sliding theirs in
      if (!o.door && !o.out) {
        for (var z0 = 0; z0 < o.slots.length && !o.door; z0++) {
          var dn = o.slots[z0];
          if (!dn || dn.claim || (dn.st !== 'baked' && dn.st !== 'burnt')) continue;
          var cool = null;
          if (dn.st === 'baked') {
            s.items.forEach(function (it) { if (!cool && it.type === 'cool') { var f = freeSlot(it); if (f >= 0) cool = [it.i, f]; } });
            if (!cool) continue;
          }
          for (var j2 = 0; j2 < o.queue.length; j2++) {
            var q3 = s.bakers.filter(function (x) { return x.id === o.queue[j2]; })[0];
            if (q3 && q3.task && q3.task.type === 'load' && q3.task.phase === 'queue') {
              o.door = q3.id; q3.task.swap = z0; dn.claim = q3.id;
              if (cool) { q3.task.cool = cool[0]; q3.task.cslot = cool[1]; s.items[cool[0]].res[cool[1]] = 1; }
              break;
            }
          }
        }
      }
    }
    if (o.door === b.id) {
      if (walk(s, b, o.spots[0][0], o.spots[0][1])) {
        b.waitT = 0;
        k.timer += s.dt * b.hands / (b.post === 'oven' ? c.settled : 1);
        if (k.timer >= c.door_time * k.jit) {
          o.door = 0; o.queue = o.queue.filter(function (q) { return q !== b.id; }); k.timer = 0;
          if (k.type === 'load' && k.swap != null) {
            var old = o.slots[k.swap], dough = b.carry;
            dough.st = 'baking'; dough.t = 0; dough.claim = 0; o.slots[k.swap] = dough; b.made++;
            s.fx.push({ k: 'load', x: o.spots[0][0], y: o.spots[0][1], t: s.t, oven: o.i });
            if (old.st === 'burnt') { s.burnt++; s.fx.push({ k: 'burn', x: o.spots[0][0], y: o.spots[0][1], t: s.t }); b.carry = null; b.task = null; }
            else { old.claim = 0; old.st = 'hot'; b.carry = old; k.type = 'pull'; k.oslot = k.swap; k.swap = null; k.phase = 'goCool'; }
          } else if (k.type === 'load') {
            var slot = -1; for (var z = 0; z < o.slots.length; z++) if (!o.slots[z]) { slot = z; break; }
            var tr = b.carry; b.carry = null; tr.st = 'baking'; tr.t = 0; tr.claim = 0; o.slots[slot] = tr;
            s.fx.push({ k: 'load', x: o.spots[0][0], y: o.spots[0][1], t: s.t, oven: o.i });
            b.task = null; b.made++;
          } else {
            var tr2 = o.slots[k.oslot]; o.slots[k.oslot] = null;
            if (tr2.st === 'burnt' || k.cool == null) {
              s.burnt++; s.fx.push({ k: 'burn', x: o.spots[0][0], y: o.spots[0][1], t: s.t });
              b.task = null;
            } else { tr2.claim = 0; b.carry = tr2; tr2.st = 'hot'; k.phase = 'goCool'; }
          }
        }
      }
    } else {
      var idx = 0;
      for (var m = 0; m < o.queue.length; m++) { if (o.queue[m] === b.id) break; if (o.queue[m] !== o.door) idx++; }
      var qt = o.qTiles[Math.min(idx, o.qTiles.length - 1)];
      walk(s, b, qt[0], qt[1]);
      b.waitT += s.dt;
      // dough held too long at a jammed oven falls flat and is thrown out
      if (k.type === 'load' && k.phase === 'queue' && b.waitT > c.give_up) {
        o.queue = o.queue.filter(function (q) { return q !== b.id; });
        s.flat++; s.fx.push({ k: 'flat', x: b.x, y: b.y, t: s.t }); b.carry = null; b.task = null; b.waitT = 0;
      }
    }
  }

  function bakerStep(s, b) {
    var c = s.c, k = b.task;
    if (b.gone) return;
    if (!k && b.suspended) { b.task = k = b.suspended; b.suspended = null; }
    if (!k) {
      if (b.leaving) { if (walk(s, b, s.door[0], s.door[1])) { b.gone = true; s.fx.push({ k: 'out', x: b.x, y: b.y, t: s.t, id: b.id }); } return; }
      b.idleT += s.dt;
      // nothing to do: a posted baker waits at the post; the rest drift to the oven, where work
      // turns up first, and stand about in the way
      var pt = b.post ? postTile(s, b.post, b.id, b) : idleTile(s, b);
      if (pt) walk(s, b, pt[0], pt[1]);
      return;
    }
    if (k.type === 'mix') {
      var bench = s.items[k.bench];
      if (k.phase === 'goBench') { if (walk(s, b, bench.spots[k.spot][0], bench.spots[k.spot][1])) k.phase = 'mixing'; return; }
      if (k.phase === 'mixing') {
        b.workT += s.dt;
        k.timer += s.dt / (b.mix * (bench.type === 'mixer' ? c.mixer_factor : 1) * (b.post === 'bench' ? c.settled : 1));
        if (k.timer >= c.mix_time * k.jit) { s.traysMixed++; bench.spotBusy[k.spot] = 0; b.carry = newTray(s, 'dough'); k.phase = 'goProve'; k.timer = 0; }
        return;
      }
      var pr = s.items[k.prove];
      if (k.phase === 'goProve') { if (walk(s, b, pr.spots[0][0], pr.spots[0][1])) k.phase = 'place'; return; }
      if (k.phase === 'place') {
        k.timer += s.dt;
        if (k.timer >= c.rack_time) { var tr = b.carry; b.carry = null; tr.st = 'proving'; tr.t = 0; pr.slots[k.pslot] = tr; pr.res[k.pslot] = 0; b.task = null; if (b.leaving) {} }
        return;
      }
    } else if (k.type === 'load') {
      var p = s.items[k.prove];
      if (k.phase === 'goProve') { if (walk(s, b, p.spots[0][0], p.spots[0][1])) k.phase = 'pick'; return; }
      if (k.phase === 'pick') {
        k.timer += s.dt;
        if (k.timer >= c.rack_time) {
          var tr2 = p.slots[k.pslot];
          if (!tr2 || tr2.st !== 'proved' && tr2.st !== 'flat' || tr2.st === 'flat') { b.task = null; return; }
          p.slots[k.pslot] = null; tr2.claim = 0; b.carry = tr2; k.phase = 'queue'; k.timer = 0;
          s.items[k.oven].queue.push(b.id);
        }
        return;
      }
      ovenStep(s, b); return;
    } else if (k.type === 'pull') {
      if (k.phase === 'goOven') { ovenStep(s, b); return; }
      var cl = s.items[k.cool];
      if (k.phase === 'goCool') { if (walk(s, b, cl.spots[0][0], cl.spots[0][1])) k.phase = 'place'; return; }
      if (k.phase === 'place') {
        k.timer += s.dt;
        if (k.timer >= c.rack_time) { var t3 = b.carry; b.carry = null; t3.st = 'cooling'; t3.t = 0; cl.slots[k.cslot] = t3; cl.res[k.cslot] = 0; b.task = null; }
        return;
      }
    } else if (k.type === 'van') {
      var cr = s.items[k.cool];
      if (k.phase === 'goCool') { if (walk(s, b, cr.spots[0][0], cr.spots[0][1])) k.phase = 'pick'; return; }
      if (k.phase === 'pick') {
        k.timer += s.dt;
        if (k.timer >= c.rack_time) { var t4 = cr.slots[k.cslot]; cr.slots[k.cslot] = null; t4.claim = 0; b.carry = t4; k.phase = 'goVan'; k.timer = 0; }
        return;
      }
      var dk = s.dock[k.dock];
      if (k.phase === 'goVan') { if (walk(s, b, dk[0], dk[1])) k.phase = 'place'; return; }
      if (k.phase === 'place') {
        k.timer += s.dt;
        if (k.timer >= c.rack_time) { b.carry = null; s.van += c.tray_loaves; s.fx.push({ k: 'van', x: dk[0], y: dk[1], t: s.t, n: c.tray_loaves }); b.task = null; }
        return;
      }
    }
  }

  function idleTile(s, b) {
    var ovens = s.items.filter(function (i) { return isOven(i) && !i.out; });
    if (!ovens.length) return null;
    var o = ovens[b.id % ovens.length];
    var idle = 0;
    for (var i = 0; i < s.bakers.length; i++) { var x = s.bakers[i]; if (x === b) break; if (!x.task && !x.post && !x.leaving && !x.gone) idle++; }
    return o.qTiles[Math.min(o.qTiles.length - 1, 2 + idle)];
  }
  function postTile(s, post, id, b) {
    var it = null, pool = [];
    if (post === 'bench') pool = s.items.filter(function (i) { return i.type === 'bench' || i.type === 'mixer'; });
    if (post === 'oven') pool = s.items.filter(function (i) { return isOven(i) && !i.out; });
    var bd = 1e9;
    pool.forEach(function (i) { var d = Math.abs(i.x - b.x) + Math.abs(i.y - b.y); if (d < bd) { bd = d; it = i; } });
    if (post === 'van') { var d = s.dock[0]; return [d[0] - 1, d[1] + 1]; }
    if (!it) return null;
    if (post === 'oven') return it.qTiles[(id % 3) + 1] || it.spots[0];
    var sp = it.spots[id % it.spots.length];
    return [sp[0], Math.min(s.floor.rows - 1, sp[1] + 1)];
  }

  function traysStep(s) {
    var c = s.c, dt = s.dt;
    s.items.forEach(function (it) {
      for (var k = 0; k < it.slots.length; k++) {
        var tr = it.slots[k]; if (!tr || tr.cat) continue;
        tr.t += dt;
        if (it.type === 'prove') {
          if (tr.st === 'proving' && tr.t >= c.prove_time) { tr.st = 'proved'; tr.t = 0; }
          else if (tr.st === 'proved' && !tr.claim && tr.t >= c.overproof_time) { it.slots[k] = null; s.flat++; s.fx.push({ k: 'flat', x: it.x, y: it.y, t: s.t }); }
        } else if (isOven(it)) {
          if (it.out) continue;
          if (tr.st === 'baking' && tr.t >= c.bake_time) { tr.st = 'baked'; tr.t = 0; s.fx.push({ k: 'ding', x: it.x, y: it.y, t: s.t, oven: it.i }); }
          else if (tr.st === 'baked' && tr.t >= c.burn_time) { tr.st = 'burnt'; tr.t = 0; s.fx.push({ k: 'smoke', x: it.x, y: it.y, t: s.t }); }
        } else if (it.type === 'cool') {
          if (tr.st === 'cooling' && tr.t >= c.cool_time) { tr.st = 'cooled'; tr.t = 0; }
        }
      }
    });
  }

  function catStep(s) {
    var c = s.c, cat = s.cat;
    if (cat.nap) {
      cat.napT -= s.dt;
      if (cat.napT <= 0) { var it = s.items[cat.nap.item]; if (it.slots[cat.nap.slot] && it.slots[cat.nap.slot].cat) it.slots[cat.nap.slot] = null; cat.nap = null; }
      return;
    }
    if (rnd(s) < c.cat_nap_rate * s.dt) {
      var racks = s.items.filter(function (i) { return (i.type === 'prove' || i.type === 'cool') && freeSlot(i) >= 0; });
      if (racks.length) {
        var r = racks[Math.floor(rnd(s) * racks.length)], k = freeSlot(r);
        r.slots[k] = { id: 0, st: 'cat', t: 0, claim: 0, cat: true };
        cat.nap = { item: r.i, slot: k }; cat.napT = c.cat_nap_time; cat.x = r.x; cat.y = r.y;
        s.fx.push({ k: 'catnap', x: r.x, y: r.y, t: s.t });
        return;
      }
    }
    // wander
    var dx = cat.tx - cat.x, dy = cat.ty - cat.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.05) {
      if (rnd(s) < 0.04) {
        for (var tries = 0; tries < 6; tries++) {
          var X = Math.floor(rnd(s) * s.floor.cols), Y = 1 + Math.floor(rnd(s) * (s.floor.rows - 1));
          if (s.floor.walk[Y * s.floor.cols + X]) { cat.tx = X; cat.ty = Y; break; }
        }
      }
    } else { var sp = Math.min(d, 0.25 * s.dt); cat.x += dx / d * sp; cat.y += dy / d * sp; }
  }

  function step(s) {
    if (s.over) return;
    s.bakers.forEach(function (b) { b.px = b.x; b.py = b.y; });
    traysStep(s);
    catStep(s);
    assign(s);
    for (var i = 0; i < s.bakers.length; i++) bakerStep(s, s.bakers[i]);
    // wages: every baker called and not yet sent home
    for (var j = 0; j < s.bakers.length; j++) { var b = s.bakers[j]; if (!b.leaving && !b.gone) s.wageMin += s.dt; }
    s.t += s.dt; s.steps++;
    if (s.fx.length > 200) s.fx.splice(0, s.fx.length - 200);
    if (s.t >= s.end - 1e-9) { s.over = true; }
  }

  function runToEnd(s) { while (!s.over) step(s); return s; }

  // The dawn receipt: what the night earned and cost.
  function settle(s) {
    var cond = s.cond, c = s.c;
    var takings = s.van * cond.price;
    var wages = s.wageMin / 60 * cond.wage;
    var flour = s.traysMixed * c.tray_loaves * cond.flour;
    var rent = cond.rentTotal;
    var left = takings - wages - flour - rent;
    return {
      loaves: s.van, takings: takings, wages: wages, flour: flour, rent: rent, left: left,
      perLoaf: s.van > 0 ? (wages + flour + rent) / s.van : null,
      shutLeft: -rent, flat: s.flat, burnt: s.burnt, bakers: s.bakers.length,
    };
  }

  // Clone without sharing (fields are rebuilt lazily from the walk grid).
  function clone(s) {
    var fl = s.floor; s.floor = null;
    var copy = JSON.parse(JSON.stringify(s));
    s.floor = fl;
    copy.floor = { cols: fl.cols, rows: fl.rows, walk: fl.walk, fields: fl.fields }; // fields are read-only caches
    copy.fx = [];
    return copy;
  }

  // From this moment to dawn, with the first k bakers of the call order on the floor
  // (the ones after k are sent home now, or the missing ones are called now).
  function forecastRest(s, k) {
    var f = clone(s);
    var on = f.bakers.filter(function (b) { return !b.leaving && !b.gone; });
    for (var i = on.length - 1; i >= k; i--) sendHome(f, on[i].id);
    for (var j = on.length; j < k; j++) if (!callBaker(f)) break;
    runToEnd(f);
    return f;
  }
  // The chalkboard: for each baker 1..n+1 (n on the floor now), loaves that baker adds from now
  // to dawn, and the wage line in loaves.
  function chalkboard(s, extra) {
    var n = onFloor(s).length, upto = n + (extra == null ? 1 : extra);
    var q = [], prev = null;
    var base = s.van;
    var bars = [];
    for (var k = 0; k <= upto; k++) {
      if (k > n && !s.roster[s.nextCall + (k - n - 1)]) break;
      var f = forecastRest(s, k);
      q.push(f.van);
      if (k > 0) bars.push(f.van - q[k - 1]);
    }
    var left = s.end - s.t;
    var margin = s.cond.price - s.cond.flour;
    var wageLine = margin > 0 ? (s.cond.wage * left / 60) / margin : Infinity;
    return { bars: bars, q: q, wageLine: wageLine, n: n, base: base };
  }

  // Dawn's chalkboard: what each baker called tonight actually added. The night is replayed from
  // its own seed and its own commands with only the first k bakers of the call order (k = 0..n);
  // baker k added q[k] - q[k-1]. The last q is the real van, so the bars sum to the receipt.
  function replayWith(s, k) {
    var f = newNight(s.c, s.layout, s.cond, s.roster, s.seed0);
    f.log = null;
    var keep = {}, calls = 0;
    s.roster.slice(0, k).forEach(function (r) { keep[r.id] = 1; });
    var log = s.log || [], li = 0;
    while (!f.over) {
      while (li < log.length && log[li].at <= f.steps) {
        var cmd = log[li++].cmd;
        if (cmd.c === 'call') { if (calls < k) { calls++; command0(f, cmd); } }
        else if (cmd.id == null || keep[cmd.id]) command0(f, cmd);
      }
      step(f);
    }
    return f;
  }
  function nightAdded(s) {
    var called = s.bakers.slice(), n = called.length, q = [0];
    for (var k = 1; k < n; k++) q.push(replayWith(s, k).van);
    if (n > 0) q.push(s.van);
    var margin = s.cond.price - s.cond.flour;
    var rows = called.map(function (b, i) {
      var mins = ((b.outT == null ? s.end : b.outT) - b.inT);
      return { id: b.id, look: b.look, name: b.name, added: q[i + 1] - q[i], mins: mins,
        wageLoaves: margin > 0 ? (s.cond.wage * mins / 60) / margin : Infinity };
    });
    return { rows: rows, q: q, loaves: s.van };
  }

  // Tonight's what-if, for the corkboard at dawn: the same night (its seed, price, wage, floor and
  // crew) run unsteered with k = 1..maxK bakers called at dusk. Loaves, cost per loaf, what is left.
  function crewCurve(c, run, maxK) {
    var day = dayOf(run), cond = condFor(c, run.layout, day), roster = rosterFor(run.roster, day, run.seed);
    var seed = hash('night' + run.seed + ':' + run.day), out = [];
    for (var k = 1; k <= Math.min(maxK, roster.length); k++) {
      var r = settle(plainNight(c, run.layout, cond, roster, k, seed));
      out.push({ k: k, loaves: r.loaves, perLoaf: r.perLoaf, left: r.left, shut: -r.rent });
    }
    return out;
  }

  // A whole night with no steering: call L bakers at dusk, run to dawn.
  function plainNight(c, layout, cond, roster, L, seed) {
    var s = newNight(c, layout, cond, roster, seed);
    for (var i = 0; i < L; i++) callBaker(s);
    runToEnd(s);
    return s;
  }

  // ---- The town: bakers, prices, wages, rents, events ---------------------------------------
  var NAMES = ['Abby', 'Tomas', 'Rosa', 'Kofi', 'Ines', 'Yuki', 'Bram', 'Lena', 'Omar', 'Pip', 'Dita', 'Sol', 'Hugo', 'Mei'];
  // Each baker: a look and one knack. mix < 1 mixes faster; legs > 1 walks faster; hands < 1 is
  // slower at the oven door, > 1 faster.
  var KNACKS = [
    { mix: 0.6, legs: 0.9, hands: 1, knack: 'bench' }, { mix: 1.15, legs: 1.4, hands: 1, knack: 'van' },
    { mix: 1.15, legs: 1, hands: 2, knack: 'oven' }, { mix: 0.65, legs: 1, hands: 0.8, knack: 'bench' },
    { mix: 1.1, legs: 1.35, hands: 1, knack: 'van' }, { mix: 1, legs: 0.9, hands: 1.8, knack: 'oven' },
  ];
  function makeRoster(seed) {
    var o = { rs: hash('roster' + seed) };
    var names = NAMES.slice();
    for (var i = names.length - 1; i > 0; i--) { var j = Math.floor(rnd(o) * (i + 1)); var t = names[i]; names[i] = names[j]; names[j] = t; }
    return names.slice(0, 14).map(function (n, i) {
      var k = KNACKS[Math.floor(rnd(o) * KNACKS.length)];
      return { id: i + 1, name: n, mix: k.mix, legs: k.legs, hands: k.hands, knack: k.knack,
        look: { skin: Math.floor(rnd(o) * 5), hair: Math.floor(rnd(o) * 6), hat: Math.floor(rnd(o) * 4), apron: Math.floor(rnd(o) * 6), tall: rnd(o) } };
    });
  }

  // Events: each moves a price, a wage, a quantity. icon names are drawn by the game.
  var EVENTS = {
    market:   { icon: 'market',   price: 1.3 },
    festival: { icon: 'festival', price: 1.6 },
    rain:     { icon: 'rain',     price: 0.8 },
    glut:     { icon: 'glut',     price: 0.55 },
    shortage: { icon: 'shortage', flour: 3.2 },
    sick:     { icon: 'sick',     sick: 2 },
    holiday:  { icon: 'holiday',  wage: 1.8 },
    ovenout:  { icon: 'ovenout',  ovenOut: true },
    rival:    { icon: 'rival',    priceStay: 1.12 }, // a neighbouring bakery closes: price up from here on
  };
  var WEEK1_EVENTS = ['glut', 'market', 'rain', 'sick'];
  var EVENT_BAG = ['market', 'market', 'festival', 'rain', 'rain', 'glut', 'glut', 'shortage', 'shortage', 'sick', 'holiday', 'ovenout', 'rival'];

  // The whole town's calendar for a seed: day by day, deterministic.
  function makeTown(c, seed, days) {
    var o = { rs: hash('town' + seed) };
    var out = [];
    var gap = 0, level = 1, wage = c.wage_hour, ovenR = c.rent_oven;
    var npw = c.nights_per_week;
    // one week in the middle carries a big swing each way so the cheapest mix flips
    var swingWeek = 1 + Math.floor(rnd(o) * 2);
    // The starter floor caps out at about three bakers, so week 1's variety has to come from the
    // calendar: after two plain nights, each later night carries one of these, in a seeded order,
    // so the right crew moves (a glut asks for a small night or none, a market day for a full one).
    var firstWeek = WEEK1_EVENTS.slice();
    for (var fi = firstWeek.length - 1; fi > 0; fi--) { var fj = Math.floor(rnd(o) * (fi + 1)); var ft = firstWeek[fi]; firstWeek[fi] = firstWeek[fj]; firstWeek[fj] = ft; }
    for (var d = 0; d < days; d++) {
      var week = Math.floor(d / npw);
      if (d % npw === 0 && d > 0) {
        wage *= Math.exp(c.wage_drift * gauss(o));
        ovenR *= Math.exp(c.oven_rent_drift * gauss(o));
        if (week === swingWeek) { wage *= 1.45; ovenR *= 0.65; }
        if (week === swingWeek + 1) { wage /= 1.35; ovenR *= 1.5; }
        wage = Math.max(8, Math.min(30, wage)); ovenR = Math.max(15, Math.min(120, ovenR));
      }
      gap = c.price_keep * gap + c.price_sd * gauss(o);
      var ev = null;
      if (d > 1 && rnd(o) < c.event_rate) ev = EVENT_BAG[Math.floor(rnd(o) * EVENT_BAG.length)];
      if (week === 0 && d >= 2 && firstWeek[d - 2]) ev = firstWeek[d - 2];
      if (ev === 'ovenout' && d < npw) ev = 'rain';
      var E = ev ? EVENTS[ev] : {};
      if (E.priceStay) level *= E.priceStay;
      var price = Math.max(0.8, (c.price_mean + gap) * level * (E.price || 1));
      out.push({
        day: d, week: week, dow: d % npw, event: ev,
        price: Math.round(price * 20) / 20,
        flour: Math.round(c.flour_per_loaf * (E.flour || 1) * 100) / 100,
        wage: Math.round(wage * (E.wage || 1) * 2) / 2,
        baseWage: Math.round(wage * 2) / 2,
        ovenRent: Math.round(ovenR / 5) * 5,
        sick: E.sick || 0, ovenOut: !!E.ovenOut,
      });
    }
    return out;
  }

  function rentOf(c, layout, day) {
    var r = c[PREMISES[layout.premises].rent];
    var scale = day ? day.ovenRent / c.rent_oven : 1;
    layout.items.forEach(function (i) {
      var R = c[TYPES[i.type].rent];
      if (i.type === 'oven' || i.type === 'bigoven') R = Math.round(R * scale / 5) * 5;
      r += R;
    });
    return r;
  }
  function itemRent(c, type, day) {
    var R = c[TYPES[type].rent];
    if ((type === 'oven' || type === 'bigoven') && day) R = Math.round(R * day.ovenRent / c.rent_oven / 5) * 5;
    return R;
  }
  function condFor(c, layout, day) {
    return { price: day.price, wage: day.wage, flour: day.flour, rentTotal: rentOf(c, layout, day), ovenOut: day.ovenOut, event: day.event, sick: day.sick };
  }
  // The bakers who can come tonight: the sick are out.
  function rosterFor(roster, day, seed) {
    if (!day.sick) return roster.slice();
    var o = { rs: hash('sick' + seed + ':' + day.day) }, out = roster.slice();
    for (var i = 0; i < day.sick && out.length > 2; i++) out.splice(Math.floor(rnd(o) * Math.min(4, out.length)), 1);
    return out;
  }

  // ---- A run: cash, loan, weeks, history ------------------------------------------------------
  function newRun(c, seed) {
    var weeks = c.weeks, npw = c.nights_per_week;
    return {
      seed: seed, day: 0, cash: c.start_cash, debt: c.loan, paid: 0,
      layout: defaultLayout(), roster: makeRoster(seed), town: makeTown(c, seed, (weeks + 8) * npw),
      history: [], weeks: [], tried: [], over: false, won: false, lost: false, stars: [],
    };
  }
  function dayOf(run) { return run.town[run.day]; }
  // After a night (or a shut night): book it.
  function bookNight(c, run, receipt, shut) {
    var day = dayOf(run);
    var r = shut ? { loaves: 0, takings: 0, wages: 0, flour: 0, rent: rentOf(c, run.layout, day), left: -rentOf(c, run.layout, day), perLoaf: null, shut: true } : receipt;
    r.day = run.day; r.price = day.price; r.event = day.event; r.week = day.week;
    run.cash += r.left;
    run.history.push(r);
    run.day++;
    if (run.cash < -c.overdraft) { run.over = true; run.lost = 'cash'; }
    return r;
  }
  function isLeaseDay(c, run) { return run.day > 0 && run.day % c.nights_per_week === 0 && run.weeks.length < run.day / c.nights_per_week; }
  // Lease day: the loan payment, the week's stars.
  function leaseDay(c, run) {
    var wk = run.weeks.length;
    var nights = run.history.filter(function (h) { return h.week === wk; });
    var profit = nights.reduce(function (a, h) { return a + h.left; }, 0);
    var pay = Math.min(run.debt, c.loan_payment);
    if (wk === c.weeks - 1) pay = run.debt; // the last payment clears it
    run.cash -= pay; run.debt -= pay; run.paid += pay;
    var stars = profit >= 900 ? 3 : profit >= 500 ? 2 : profit >= 150 ? 1 : 0;
    run.weeks.push({ week: wk, profit: profit, pay: pay, stars: stars, cash: run.cash });
    run.stars.push(stars);
    if (run.cash < -c.overdraft) { run.over = true; run.lost = 'loan'; }
    else if (run.debt <= 0 && !run.won) { run.won = true; run.over = true; }
    return run.weeks[wk];
  }
  function score(run) { return Math.round(run.cash - run.debt); }

  // The parts card: for each oven count, the fewest bakers that bake the usual bread on this
  // floor (ovens put into the back-wall bays), and what that costs a night.
  function wallBays(layout) {
    var P = PREMISES[layout.premises], bays = [];
    for (var x = 2; x + 2 <= P.cols - 1; x += 3) bays.push(x);
    return bays;
  }
  function withOvens(layout, n) {
    var L = cloneLayout(layout);
    var ovens = L.items.filter(function (i) { return i.type === 'oven' || i.type === 'bigoven'; });
    L.items = L.items.filter(function (i) { return !(i.type === 'oven' || i.type === 'bigoven'); });
    var keep = ovens.slice(0, n);
    keep.forEach(function (o) { L.items.push(o); });
    var bays = wallBays(L);
    for (var i = keep.length; i < n; i++) {
      for (var b = 0; b < bays.length; b++) {
        var it = { type: 'oven', x: bays[b], y: 0 };
        if (!canPlace(L, it)) { L.items.push(it); break; }
      }
    }
    return L;
  }
  // The same floor with or without a mixer on its first bench.
  function withMixer(layout, on) {
    var L = cloneLayout(layout), done = false;
    L.items.forEach(function (i) {
      if (on && !done && i.type === 'bench') { i.type = 'mixer'; done = true; }
      if (!on && i.type === 'mixer') i.type = 'bench';
    });
    if (on && !done && !L.items.some(function (i) { return i.type === 'mixer'; })) return null;
    return L;
  }
  // Each kit (1 to 3 ovens, with or without a mixer) on this floor: the bakers it needs for the
  // target bread a night, what the kit rents for this week, and the night's cost of the two.
  // Bakers needed come from running the floor (several seeded nights), never from a table.
  function partsCard(c, layout, day, roster, target, seed) {
    var dots = [], wageNight = day.baseWage * c.night_minutes / 60;
    var cond = { price: day.price, wage: day.baseWage, flour: c.flour_per_loaf, rentTotal: 0 };
    var reps = 3;
    for (var n = 1; n <= 3; n++) {
      for (var m = 0; m <= 1; m++) {
        var L0 = withOvens(layout, n);
        var ovens = L0.items.filter(function (i) { return i.type === 'oven' || i.type === 'bigoven'; }).length;
        if (ovens < n) continue;
        var L = withMixer(L0, !!m); if (!L) continue;
        var found = null, prevQ = 0;
        for (var Lb = 1; Lb <= 10; Lb++) {
          var q = 0;
          for (var r = 0; r < reps; r++) q += plainNight(c, L, cond, roster, Lb, seed + r * 101).van;
          q /= reps;
          if (q >= target) { found = Lb - 1 + (target - prevQ) / Math.max(1, q - prevQ); break; }
          prevQ = Math.max(prevQ, q);
        }
        var kit = rentOf(c, L, day) - c[PREMISES[L.premises].rent];
        dots.push({ ovens: n, mixer: !!m, bakers: found, rent: kit, cost: found == null ? null : kit + found * wageNight, best: prevQ, layout: L });
      }
    }
    return { dots: dots, ovenRent: itemRent(c, 'oven', day), wageNight: wageNight, target: target };
  }

  // ---- Driving a run night by night (the game and the bots both use these) ---------------
  function startNight(c, run) {
    var day = dayOf(run);
    var cond = condFor(c, run.layout, day);
    var roster = rosterFor(run.roster, day, run.seed);
    return newNight(c, run.layout, cond, roster, hash('night' + run.seed + ':' + run.day));
  }
  function finishNight(c, run, s) { return bookNight(c, run, settle(s), false); }
  function shutNight(c, run) { return bookNight(c, run, null, true); }
  // What opening tonight with the first k bakers would leave, against staying shut.
  function openOrShut(c, s, k) {
    var f = forecastRest(s, k), r = settle(f);
    return { open: r.left, shut: r.shutLeft, loaves: r.loaves };
  }

  var Bakery = {
    cfgFrom: cfgFrom, TYPES: TYPES, PREMISES: PREMISES, EVENTS: EVENTS, NAMES: NAMES,
    defaultLayout: defaultLayout, cloneLayout: cloneLayout, canPlace: canPlace, dockTiles: dockTiles, doorTile: doorTile,
    newNight: newNight, step: step, command: command, runToEnd: runToEnd, settle: settle, clone: clone,
    callBaker: callBaker, onFloor: onFloor, chalkboard: chalkboard, nightAdded: nightAdded, crewCurve: crewCurve, replayWith: replayWith, forecastRest: forecastRest, plainNight: plainNight,
    makeRoster: makeRoster, makeTown: makeTown, rentOf: rentOf, itemRent: itemRent, condFor: condFor, rosterFor: rosterFor,
    newRun: newRun, dayOf: dayOf, bookNight: bookNight, isLeaseDay: isLeaseDay, leaseDay: leaseDay, score: score,
    partsCard: partsCard, startNight: startNight, finishNight: finishNight, shutNight: shutNight, openOrShut: openOrShut, withOvens: withOvens, withMixer: withMixer, wallBays: wallBays, slotsOf: slotsOf, isOven: isOven, hash: hash, rnd: rnd,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Bakery;
  else root.Bakery = Bakery;
})(typeof window !== 'undefined' ? window : globalThis);
