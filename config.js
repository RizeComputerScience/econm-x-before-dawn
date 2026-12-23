// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does steering a jammed bakery floor against tonight's price teach diminishing returns and cost curves without text, and is it fun for four weeks?
// Date: 2026-12-18
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); sim.js reads them through Bakery.cfg(). Time is in game
// minutes (a night is 22:00 to 06:00), money in dollars, distance in floor tiles.
window.CONFIG = {
  seed: 1, // every gameplay random call reads a seeded generator, never Math.random (?town= overrides)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Pace -------------------------------------------------------------------------------
  night_real_seconds: { value: 34, min: 15, max: 90, step: 1 }, // a night at normal speed, real seconds
  fast_speed: { value: 3, min: 2, max: 8, step: 1 },            // the fast-motion multiplier
  night_minutes: { value: 480, min: 240, max: 600, step: 30 },  // 22:00 to 06:00
  sim_dt: { value: 0.5, min: 0.25, max: 1, step: 0.25 },        // game minutes per sim step

  // ---- The line (game minutes) ----------------------------------------------------------
  tray_loaves: { value: 12, min: 4, max: 20, step: 1 },   // loaves on one tray
  mix_time: { value: 18, min: 6, max: 60, step: 1 },      // a baker mixing and shaping one tray at a bench
  mixer_factor: { value: 0.45, min: 0.2, max: 1, step: 0.05 }, // a bench with a mixer: share of mix_time
  prove_time: { value: 40, min: 10, max: 90, step: 5 },   // dough rising on a proving rack, no hands
  overproof_time: { value: 60, min: 10, max: 120, step: 5 }, // proved dough left this long falls flat
  bake_time: { value: 34, min: 10, max: 80, step: 2 },    // in the oven, no hands
  burn_time: { value: 60, min: 4, max: 120, step: 2 },     // baked loaves left in the oven this long burn
  cool_time: { value: 18, min: 5, max: 60, step: 1 },     // on a cooling rack
  pull_ahead: { value: 8, min: 0, max: 30, step: 1 },   // a baker heads for the oven this long before a tray is done
  jitter: { value: 0.25, min: 0, max: 0.6, step: 0.05 },  // each job takes this share more or less, at random
  door_time: { value: 3, min: 1, max: 10, step: 0.5 },    // loading or pulling one tray at the oven door
  rack_time: { value: 1, min: 0.5, max: 5, step: 0.5 },   // putting down or picking up a tray at a rack
  walk_speed: { value: 1.2, min: 0.1, max: 1.5, step: 0.02 }, // tiles per game minute
  crowd_k: { value: 0.25, min: 0, max: 2, step: 0.05 },   // slowdown per other baker within crowd_r
  crowd_r: { value: 3, min: 0.5, max: 3, step: 0.05 }, // tiles
  oven_slots: { value: 2, min: 1, max: 6, step: 1 },      // trays a standard oven holds
  big_oven_slots: { value: 4, min: 2, max: 8, step: 1 },  // trays the big oven holds
  rack_slots: { value: 4, min: 1, max: 8, step: 1 },      // trays a proving or cooling rack holds
  last_call_margin: { value: 20, min: 0, max: 90, step: 5 }, // no new dough unless it can reach the van this long before dawn
  wip_per_slot: { value: 2, min: 0.5, max: 5, step: 0.25 }, // dough the bakers start per oven slot before they stop mixing
  settled: { value: 0.8, min: 0.4, max: 1, step: 0.05 },  // a baker placed at a station does its jobs in this share of the time
  pin_reluctance: { value: 0, min: 0, max: 40, step: 1 }, // tiles: how much nearer another station's job must be before a placed baker leaves their own
  pin_pull: { value: 2, min: 0, max: 20, step: 1 },      // tiles: how much a placed baker prefers their own station's jobs
  give_up: { value: 30, min: 5, max: 120, step: 5 },     // dough held this long at a jammed oven door falls flat
  queue_ahead: { value: 10, min: 0, max: 40, step: 1 },  // bakers bring dough to a full oven this long before a tray is done
  queue_allow: { value: 0, min: 0, max: 4, step: 1 },     // bakers who may wait with a tray per oven beyond its free space

  // ---- Money ----------------------------------------------------------------------------
  price_mean: { value: 3.5, min: 1, max: 5, step: 0.05 },   // town price for a loaf, long-run mean
  price_sd: { value: 0.25, min: 0, max: 1, step: 0.01 },     // night-to-night noise
  price_keep: { value: 0.6, min: 0, max: 0.95, step: 0.05 }, // how much of yesterday's gap to the mean stays
  flour_per_loaf: { value: 0.4, min: 0, max: 2, step: 0.05 }, // flour for one loaf, charged when mixed
  wage_hour: { value: 14, min: 5, max: 40, step: 0.5 },      // starting wage, per baker hour on the floor
  wage_drift: { value: 0.09, min: 0, max: 0.3, step: 0.01 }, // weekly wage random walk, share
  rent_shop: { value: 60, min: 0, max: 300, step: 5 },       // the shop itself, a night
  rent_big_shop: { value: 120, min: 0, max: 400, step: 5 },  // the bigger premises, a night
  rent_oven: { value: 45, min: 0, max: 200, step: 5 },       // one oven, a night (drifts weekly)
  rent_big_oven: { value: 80, min: 0, max: 300, step: 5 },
  rent_bench: { value: 8, min: 0, max: 60, step: 1 },
  rent_mixer: { value: 65, min: 0, max: 100, step: 1 },
  rent_rack: { value: 4, min: 0, max: 30, step: 1 },
  oven_rent_drift: { value: 0.14, min: 0, max: 0.4, step: 0.01 }, // weekly oven rent random walk, share
  start_cash: { value: 300, min: 0, max: 5000, step: 50 },
  loan: { value: 1800, min: 0, max: 10000, step: 100 },      // owed on the shop
  loan_payment: { value: 450, min: 0, max: 5000, step: 50 }, // due each lease day
  overdraft: { value: 400, min: 0, max: 3000, step: 50 },    // cash may dip this far below zero
  weeks: { value: 4, min: 2, max: 8, step: 1 },              // the loan's length
  nights_per_week: { value: 6, min: 3, max: 7, step: 1 },
  usual_bread: { value: 190, min: 50, max: 600, step: 10 },  // the parts card's target, loaves a night

  // ---- The town -------------------------------------------------------------------------
  event_rate: { value: 0.45, min: 0, max: 1, step: 0.05 },   // chance a night carries an event
  cat_nap_rate: { value: 0.006, min: 0, max: 0.05, step: 0.001 }, // chance a step the cat goes to nap on a rack
  cat_nap_time: { value: 90, min: 10, max: 300, step: 10 },
};
