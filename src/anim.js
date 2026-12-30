/* poses + keyframed moves. radians, + = forward */
export const BASE = { y: .97, x: 0, lean: -.1, twist: 0, head: .05, roll: 0, fall: 0, spin: 0, flip: 0,
  lS: .55, lE: 1.75, rS: .25, rE: 1.95, lH: .42, lK: -.45, rH: -.32, rK: -.35,
  lSx: 0, rSx: 0, lHx: .04, rHx: .04 };
export const P = o => Object.assign({}, BASE, o);
const CR = { y: .62, lean: -.38, lH: 1.35, lK: -2.0, rH: .15, rK: -1.6 };
export const POSES = {
  idle: P({}),
  crouch: P(CR),
  block: P({ lean: .06, lS: 1.05, lE: 2.2, rS: .9, rE: 2.3, head: -.15 }),
  cblock: P({ ...CR, lean: -.3, lS: 1.2, lE: 2.0, rS: 1.0, rE: 2.1 }),
  jump: P({ y: 1.04, lean: -.2, lH: 1.5, lK: -2.1, rH: .2, rK: -1.7, lS: 1.0, rS: -.5, rE: .9 }),
  fallp: P({ lean: -.1, lH: .7, lK: -.9, rH: -.2, rK: -.5, lS: .9, lSx: .7, rSx: .9, rS: .3, lE: .7, rE: .6 }),
  hit: P({ lean: .48, head: .42, twist: .35, lS: -.1, lE: .7, rS: -.5, rE: .6, lSx: .4, rSx: .5 }),
  chit: P({ y: .66, lean: .15, head: .3, lH: 1.3, lK: -1.9, rH: .2, rK: -1.6, lE: .8 }),
  air: P({ fall: 1.15, lS: 2.2, lE: .4, rS: 1.6, rE: .3, lSx: .5, rSx: .7, lH: .9, lK: -.9, rH: .1, rK: -.3, head: .3 }),
  down: P({ y: .2, fall: 1.55, lS: 2.4, lE: .3, rS: 2.0, rE: .2, lSx: .5, rSx: .6, lH: .2, lK: -.3, rH: -.05, rK: -.15 }),
  win: P({ lean: .08, lS: 2.95, lE: .25, rS: -.2, rE: 1.6, rSx: .5, head: .2, lH: .15, lK: -.1, rH: -.15, rK: -.1, twist: -.3 }),
  dash: P({ y: .82, lean: -.75, head: .45, lS: -1.0, lE: .5, rS: -1.2, rE: .4, lH: 1.2, lK: -1.3, rH: -.8, rK: -.5 }),
  backdash: P({ y: .92, lean: .25, lS: 1.1, lE: 1.2, rS: .9, rE: 1.3, lH: .9, lK: -1.2, rH: .1, rK: -1.1 }),
  step: P({ y: .84, lean: -.3, roll: .25, lH: .7, lK: -1.1, rH: -.1, rK: -.9, lHx: .4, rHx: .2 }),
  charge: P({ y: .8, lean: -.08, head: .25, lS: -.25, lE: 1.5, rS: -.25, rE: 1.5, lSx: .65, rSx: .65, lH: .65, lK: -1.0, rH: -.05, rK: -.75, lHx: .42, rHx: .42 }),
  throwA: P({ lean: -.35, lS: 1.6, lE: .5, rS: 1.45, rE: .6 }),
  throwB: P({ lean: .4, twist: 1.1, lS: 2.8, lE: .3, rS: 2.6, rE: .4, lH: .9, lK: -.7 }),
};

const T = Math.PI * 2;
/* h: high | mid | low. keys: [frame, pose] ; the strike frame is s */
export const MOVES = {
  lp: { s: 8, a: 3, r: 13, dmg: 8, h: 'high', reach: 1.28, stun: 18, push: .09, step: .12, limb: 'lS',
    keys: [[4, { lS: .1, lE: 2.35, twist: -.45, lean: -.02, y: .93 }], [8, { lS: 1.62, lE: 0, twist: .5, lean: -.28, rS: -.3, x: .06, lH: .65, lK: -.6 }], [13, { lS: 1.55, lE: .2, twist: .4, lean: -.22 }]] },
  rp: { s: 11, a: 3, r: 17, dmg: 12, h: 'high', reach: 1.38, stun: 21, push: .14, step: .2, limb: 'rS',
    keys: [[5, { rS: -.55, rE: 2.4, twist: .65, lean: .04, y: .9 }], [11, { rS: 1.66, rE: 0, twist: -1.05, lean: -.38, lS: -.1, lE: 2.3, x: .09, rH: -.55, rK: -.15 }], [17, { rS: 1.75, rE: .25, twist: -1.2, lean: -.34, lS: -.2 }]] },
  lk: { s: 13, a: 4, r: 18, dmg: 13, h: 'mid', reach: 1.5, stun: 22, push: .16, step: .16, limb: 'lK',
    keys: [[7, { lH: 1.55, lK: -2.3, lean: .12, y: 1.0, lSx: .4, rSx: .6 }], [13, { lH: 1.62, lK: 0, lean: .42, lS: .2, lE: 1.2, rS: -.6, rE: .8, rH: -.05, rK: -.05, y: 1.03, head: -.1 }], [18, { lH: 1.7, lK: -.15, lean: .46, rS: -.7, rE: .7 }], [25, { lH: 1.2, lK: -1.8, lean: .15 }]] },
  rk: { s: 17, a: 5, r: 23, dmg: 18, h: 'high', reach: 1.65, stun: 25, push: .28, step: .22, limb: 'rK',
    keys: [[6, { y: .86, twist: .9, lean: -.2, rS: -.8, lS: 1.1, lSx: .4 }], [12, { rH: 1.2, rK: -2.3, rHx: .9, twist: .2, lean: .25, y: 1.02, spin: -.3 }], [17, { rH: 2.05, rK: 0, rHx: .35, twist: 1.3, lean: .62, roll: -.25, lH: -.02, lK: -.05, y: 1.05, lS: 1.3, lSx: .7, rS: -1.0, rE: .5, spin: .25 }], [23, { rH: 1.6, rK: -.4, rHx: -.2, twist: 1.6, lean: .4, spin: .7, lSx: .5 }], [31, { rH: .5, rK: -1.4, twist: .8, spin: .3 }]] },
  body: { s: 12, a: 3, r: 16, dmg: 12, h: 'mid', reach: 1.35, stun: 22, push: .12, step: .26, limb: 'rS',
    keys: [[6, { y: .76, lean: -.3, rS: -.7, rE: 2.1, twist: .6 }], [12, { y: .74, lean: -.62, rS: 1.45, rE: .05, twist: -.9, lS: -.4, lH: 1.15, lK: -1.35, rH: -.7, rK: -.2, x: .08 }], [19, { y: .76, lean: -.55, rS: 1.5, rE: .2, twist: -.95 }]] },
  upper: { s: 14, a: 4, r: 26, dmg: 17, h: 'mid', reach: 1.32, stun: 30, push: .1, step: .24, launch: .14, limb: 'rS',
    keys: [[8, { y: .62, lean: -.55, rS: -.8, rE: 1.6, twist: .8, lH: 1.25, lK: -1.9, rH: .2, rK: -1.5 }], [14, { y: 1.06, lean: .05, rS: 1.9, rE: 1.2, twist: -.4 }], [19, { y: 1.14, lean: .3, rS: 3.0, rE: .5, twist: -.9, head: .25, lS: -.4, lH: 1.2, lK: -1.6 }], [30, { y: 1.02, rS: 2.4, rE: .9, twist: -.4 }]] },
  sweep: { s: 17, a: 5, r: 28, dmg: 13, h: 'low', reach: 1.65, stun: 30, push: .12, step: .12, knock: true, limb: 'rK',
    keys: [[8, { y: .55, lean: -.5, twist: -.4, lH: 1.5, lK: -2.3, rH: .3, rK: -1.9, spin: -1.0 }], [17, { y: .46, lean: -.55, lH: 1.55, lK: -2.25, rH: 1.35, rK: 0, rHx: .25, lS: 1.0, lE: .2, spin: .4 }], [23, { y: .46, lean: -.5, lH: 1.55, lK: -2.25, rH: 1.3, rK: -.05, spin: 2.2 }], [34, { y: .6, lH: 1.35, lK: -2, rH: .4, rK: -1.4, spin: 4.9 }], [42, { spin: T }]] },
  jab_low: { s: 9, a: 3, r: 14, dmg: 7, h: 'low', reach: 1.18, stun: 15, push: .08, step: .08, limb: 'lS',
    keys: [[4, { ...CR, lS: .2, lE: 2.3 }], [9, { ...CR, y: .58, lean: -.65, lS: .95, lE: 0, twist: .4 }], [13, { ...CR, lean: -.55, lS: .9, lE: .4 }]] },
  /* --- anime specials on back + button --- */
  flurry: { s: 9, a: 3, r: 22, dmg: 5, h: 'mid', reach: 1.4, stun: 17, push: .07, step: .4, limb: 'rS', hits: [9, 15, 21, 27, 33, 41],
    keys: [[5, { twist: .6, rS: -.4, rE: 2.3, y: .9 }], [9, { lS: 1.6, lE: 0, rS: -.3, rE: 2.3, twist: .6, lean: -.3 }], [15, { rS: 1.55, rE: 0, lS: .1, lE: 2.3, twist: -.7, lean: -.35 }], [21, { lS: 1.35, lE: 0, rS: -.3, rE: 2.3, twist: .7, lean: -.42, y: .86 }], [27, { rS: 1.8, rE: 0, lS: .1, lE: 2.3, twist: -.75, lean: -.3 }], [33, { lS: 1.5, lE: 0, rS: -.8, rE: 2.2, twist: .9, y: .84 }], [37, { rS: -.9, rE: 2.3, twist: 1.1, y: .8 }], [41, { rS: 1.65, rE: 0, twist: -1.2, lean: -.55, x: .14, lH: 1.1, lK: -1.1, rH: -.8, rK: -.1 }], [50, { rS: 1.7, rE: .2, twist: -1.2, lean: -.45 }]] },
  backfist: { s: 16, a: 4, r: 21, dmg: 16, h: 'high', reach: 1.45, stun: 27, push: .24, step: .45, limb: 'rS',
    keys: [[6, { y: .88, twist: .8, rS: 1.2, rE: 2.2, spin: .4 }], [11, { spin: -2.4, rS: 1.4, rE: 1.4, rSx: .4, y: .94 }], [16, { spin: -T + .2, rS: 1.6, rE: 0, rSx: .15, twist: -.7, lean: -.15, lS: -.5 }], [22, { spin: -T - .35, rS: 1.55, rE: .1, rSx: .8, twist: -1.0 }], [34, { spin: -T }]] },
  hurricane: { s: 14, a: 4, r: 24, dmg: 9, h: 'high', reach: 1.6, stun: 22, push: .1, step: .9, limb: 'rK', hits: [14, 26, 38], launchLast: .09, air: [6, 46, .55],
    keys: [[7, { y: .82, lean: -.2, twist: .7, rS: -.6, lS: 1.0 }], [14, { rH: 1.6, rK: 0, rHx: .55, lH: .7, lK: -1.9, spin: -.8, lSx: 1.1, rSx: 1.1, lS: .6, rS: .4, lE: .3, rE: .3, lean: .25 }], [20, { rH: 1.55, rK: -.2, rHx: .6, spin: -3.9 }], [26, { rH: 1.65, rK: 0, spin: -T - .8 }], [32, { rH: 1.5, rK: -.2, spin: -T - 3.9 }], [38, { rH: 1.8, rK: 0, rHx: .4, spin: -2 * T - .5, lean: .45 }], [48, { rH: .7, rK: -1.2, lH: .5, lK: -.9, spin: -2 * T, lSx: .4, rSx: .4 }]] },
  flip: { s: 13, a: 6, r: 27, dmg: 19, h: 'mid', reach: 1.45, stun: 34, push: .08, step: .15, launch: .145, limb: 'rK', air: [8, 40, .75],
    keys: [[7, { y: .66, lean: -.35, lH: 1.2, lK: -1.9, rH: .4, rK: -1.6, lS: -.9, rS: -.9, lE: .4, rE: .4 }], [13, { flip: .7, rH: 1.9, rK: 0, lH: .2, lK: -.6, lS: 1.8, rS: 1.8, lE: .2, rE: .2, lSx: .6, rSx: .6 }], [20, { flip: 2.3, rH: 2.3, rK: -.1, lH: 1.4, lK: -1.4 }], [29, { flip: 4.6, rH: 1.4, rK: -1.9, lH: 1.6, lK: -2.0, lS: 1.0, rS: 1.0 }], [39, { flip: T, y: .7, lH: 1.1, lK: -1.6, rH: .2, rK: -1.3 }]] },
  axe: { s: 20, a: 5, r: 24, dmg: 21, h: 'mid', reach: 1.55, stun: 32, push: .2, step: .5, knock: true, limb: 'rK', air: [8, 26, .3],
    keys: [[7, { y: .86, lean: -.25, rS: -.6 }], [13, { rH: 2.85, rK: -.05, lean: .5, lS: 1.0, lSx: .9, rSx: .9, head: -.2 }], [17, { rH: 2.95, rK: 0, lean: .55 }], [21, { rH: .85, rK: -.05, lean: -.45, y: .84, lH: .9, lK: -1.2, lS: -.5, rS: -.7, head: .2 }], [30, { rH: .7, rK: -.2, lean: -.4, y: .82 }]] },
  flykick: { s: 16, a: 16, r: 18, dmg: 20, h: 'mid', reach: 1.5, stun: 32, push: .34, step: 2.3, knock: true, limb: 'rK', air: [8, 40, .65],
    keys: [[8, { y: .66, lean: -.45, lH: 1.2, lK: -1.8, rH: .1, rK: -1.6, lS: -1.0, rS: -1.0 }], [16, { rH: 1.6, rK: 0, lH: .9, lK: -2.3, lean: .5, roll: -.2, twist: .7, lS: 1.3, lE: .5, rS: -1.2, rE: .3, rSx: .5 }], [32, { rH: 1.62, rK: 0, lH: 1.0, lK: -2.35, lean: .55, twist: .8, rS: -1.3, lS: 1.4 }], [42, { y: .7, lH: 1.0, lK: -1.5, rH: .3, rK: -1.2, lean: -.2 }]] },
  knee: { s: 14, a: 5, r: 22, dmg: 20, h: 'mid', reach: 1.5, stun: 32, push: .3, step: .8, launch: .11, limb: 'rH', air: [6, 30, .35],
    keys: [[7, { y: .8, lean: -.35, lS: 1.5, rS: 1.4, lE: .4, rE: .4 }], [14, { rH: 2.0, rK: -2.4, lH: -.35, lK: -.1, lean: .25, lS: .5, lE: 1.9, rS: -.6, head: .1 }], [21, { rH: 2.1, rK: -2.3, lean: .32 }], [30, { rH: .7, rK: -1.4 }]] },
  rage: { s: 22, a: 6, r: 32, dmg: 42, h: 'mid', reach: 1.65, stun: 40, push: .5, step: 1.3, knock: true, limb: 'rS',
    keys: [[9, { y: .66, lean: -.15, twist: 1.3, rS: -1.3, rE: 2.0, lS: 1.3, lH: 1.1, lK: -1.6, head: -.1 }], [18, { y: .62, lean: -.25, twist: 1.5, rS: -1.5, rE: 1.9 }], [22, { y: .86, lean: -.62, twist: -1.3, rS: 1.62, rE: 0, lS: -.8, lE: .8, lH: 1.15, lK: -1.1, rH: -.95, rK: -.1, x: .18 }], [34, { y: .84, lean: -.55, twist: -1.35, rS: 1.7, rE: .1 }]] },
  /* --- air --- */
  jkick: { s: 8, a: 14, r: 8, dmg: 16, h: 'mid', reach: 1.5, stun: 25, push: .26, step: 0, limb: 'lK',
    keys: [[4, { lH: 1.7, lK: -2.3, rH: .4, rK: -2.0 }], [9, { lH: 1.55, lK: 0, rH: .5, rK: -2.3, lean: .4, lS: -.4, rS: -1.1, rE: .4, rSx: .6, lSx: .4 }], [30, { lH: 1.5, lK: 0, rH: .5, rK: -2.3, lean: .45 }]] },
  jpunch: { s: 7, a: 10, r: 8, dmg: 12, h: 'mid', reach: 1.3, stun: 22, push: .16, step: 0, limb: 'rS',
    keys: [[3, { rS: -.6, rE: 2.2, twist: .7, lH: 1.3, lK: -2, rH: .2, rK: -1.6 }], [8, { rS: 1.3, rE: 0, twist: -1.0, lean: -.55, lH: 1.3, lK: -2, rH: -.3, rK: -1.4 }], [24, { rS: 1.25, rE: .1, twist: -1.0, lean: -.5, lH: 1.3, lK: -2, rH: -.3, rK: -1.4 }]] },
  dive: { s: 9, a: 30, r: 6, dmg: 17, h: 'mid', reach: 1.4, stun: 28, push: .24, step: 0, limb: 'rK',
    keys: [[4, { flip: .8, lH: 1.6, lK: -2.2, rH: 1.4, rK: -2.2 }], [9, { rH: .95, rK: 0, lH: 1.5, lK: -2.4, lean: .15, lS: 2.2, rS: -1.0, lSx: .6, rSx: .6 }], [60, { rH: .95, rK: 0, lH: 1.5, lK: -2.4, lS: 2.2, rS: -1.0 }]] },
  cast: { s: 20, a: 2, r: 22, special: true, step: 0,
    keys: [[8, { y: .86, lean: .12, twist: 1.0, lS: -.5, lE: 1.7, rS: -.9, rE: 1.5, lH: .7, lK: -.8 }], [15, { y: .82, lean: .18, twist: 1.2, rS: -1.1, lS: -.6 }], [20, { y: .86, lean: -.45, twist: -.45, lS: 1.55, lE: 0, rS: 1.5, rE: 0, lH: 1.0, lK: -1.0, rH: -.7, rK: -.15, x: .08 }], [32, { y: .88, lean: -.35, twist: -.35, lS: 1.5, lE: .2, rS: 1.45, rE: .25, lH: .9, lK: -.9, rH: -.6, rK: -.2 }]] },
  erupt: { s: 24, a: 2, r: 26, special: true, step: 0,
    keys: [[14, { y: 1.04, lean: .25, lS: 2.9, lE: .4, rS: 3.0, rE: .3, head: .3, lSx: .35, rSx: .35 }], [20, { y: 1.08, lean: .32, lS: 3.1, rS: 3.2 }], [24, { y: .55, lean: -.75, lS: .9, lE: 0, rS: .8, rE: 0, lH: 1.45, lK: -2.1, rH: -.25, rK: -1.5 }], [40, { y: .58, lean: -.65, lS: .9, lE: .1, rS: .8, rE: .1, lH: 1.4, lK: -2, rH: -.2, rK: -1.5 }]] },
  beam: { s: 46, a: 34, r: 24, special: true, step: 0,
    keys: [[14, { y: .7, lean: .1, twist: 1.3, lS: -.2, lE: 1.9, rS: -.9, rE: 1.2, lH: 1.15, lK: -1.35, rH: -.5, rK: -.8, head: -.1 }], [28, { y: .66, twist: 1.45, lean: .15, rS: -1.05 }], [40, { y: .64, twist: 1.55, lean: .2, rS: -1.15 }], [46, { y: .8, lean: -.35, twist: -.25, lS: 1.6, lE: 0, rS: 1.55, rE: 0, lH: 1.05, lK: -1.05, rH: -.85, rK: -.1 }], [80, { y: .78, lean: -.25, twist: -.25, lS: 1.58, lE: 0, rS: 1.55, rE: 0, lH: 1.05, lK: -1.05, rH: -.85, rK: -.1 }]] },
};
export const CANCEL = { lp: ['lp', 'rp', 'rk', 'flurry'], rp: ['lk', 'upper', 'backfist'], lk: ['rk', 'sweep', 'hurricane'], rk: ['axe'], body: ['upper', 'flip'], jab_low: ['lk'], knee: ['axe'], backfist: ['flip'] };

/* smooth curve through the keys (cubic Hermite), starting from the pose the move began in */
export function sample(mv, t, from, total, out) {
  const keys = [[0, from], ...mv.full.filter(k => k[0] < total), [total, POSES.idle]];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t1, p1] = keys[i], [t2, p2] = keys[i + 1], p0 = keys[Math.max(0, i - 1)], p3 = keys[Math.min(keys.length - 1, i + 2)];
  const d = t2 - t1, u = Math.max(0, Math.min(1, (t - t1) / d)), u2 = u * u, u3 = u2 * u;
  for (const k in BASE) {
    let a = p1[k], b = p2[k], z = p3[1][k], y = p0[1][k];
    if (i === keys.length - 2 && (k === 'spin' || k === 'flip')) b = Math.round(a / T) * T;
    if (i === keys.length - 3 && (k === 'spin' || k === 'flip')) z = Math.round(b / T) * T;
    const turning = k === 'spin' || k === 'flip';
    let m1 = (b - y) / (t2 - p0[0] || 1) * d, m2 = (z - a) / (p3[0] - t1 || 1) * d;
    if (!turning) { // limit overshoot at turning points
      if ((a - y) * (b - a) <= 0) m1 *= .25;
      if ((b - a) * (z - b) <= 0) m2 *= .25;
    }
    out[k] = (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * b + (u3 - u2) * m2;
  }
}
for (const mv of Object.values(MOVES)) mv.full = mv.keys.map(([t, o]) => [t, P(o)]);
