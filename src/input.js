/* keyboard, touch and Xbox / standard gamepads, all turned into one bit mask per player */
export const B = { l: 1, r: 2, u: 4, d: 8, lp: 16, rp: 32, lk: 64, rk: 128, throw: 256, power: 512, guard: 1024 };

/* one player: arrows or WASD + the old keys. two players on one keyboard: WASD vs arrows */
const SOLO = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd',
  KeyU: 'lp', KeyI: 'rp', KeyJ: 'lk', KeyK: 'rk', KeyL: 'throw', KeyO: 'power', Space: 'guard' };
const DUO = [
  { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyF: 'lp', KeyG: 'rp', KeyC: 'lk', KeyV: 'rk', KeyR: 'power', KeyT: 'throw', KeyE: 'guard', ShiftLeft: 'guard' },
  { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyK: 'lp', KeyL: 'rp', Comma: 'lk', Period: 'rk', KeyO: 'power', KeyP: 'throw', Semicolon: 'guard', ShiftRight: 'guard' },
];
const keys = new Set(), keyTap = new Set();
export const touch = { held: 0, tap: 0 };
export function touchSet(bit, on) { if (on) { touch.held |= bit; touch.tap |= bit; } else touch.held &= ~bit; }
export function onKeys(anyKey) {
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    anyKey(e);
    if (SOLO[e.code] || DUO[0][e.code] || DUO[1][e.code]) e.preventDefault();
    if (!e.repeat) { keys.add(e.code); keyTap.add(e.code); }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
}
function keyMask(map) {
  let m = 0;
  for (const code in map) if (keys.has(code) || keyTap.has(code)) m |= B[map[code]];
  return m;
}

/* Xbox layout: X=LP Y=RP A=LK B=RK, RB=element, RT=throw, LB=block, LT=charge */
const PAD = [[2, B.lp], [3, B.rp], [0, B.lk], [1, B.rk], [5, B.power], [7, B.throw], [4, B.guard], [6, B.guard | B.d],
  [12, B.u], [13, B.d], [14, B.l], [15, B.r]];
export const pads = () => [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected);
const down = (p, i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .4);
export function padMask(p) {
  let m = 0;
  if (!p) return 0;
  for (const [i, bit] of PAD) if (down(p, i)) m |= bit;
  const [x = 0, y = 0] = p.axes;
  if (x < -.4) m |= B.l; if (x > .4) m |= B.r; if (y < -.55) m |= B.u; if (y > .55) m |= B.d;
  return m;
}
export function rumble(p, strong) {
  p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: strong ? 160 : 70, strongMagnitude: strong ? .9 : .25, weakMagnitude: .5 }).catch(() => {});
}
/* who controls whom: solo = everything drives P1. duo: two pads = one each; one pad = P2, keyboard = P1 */
export function padFor(player, duo) {
  const list = pads();
  if (!duo) return list;
  if (list.length >= 2) return [list[player]];
  return player === 1 ? list.slice(0, 1) : [];
}
export function sample(player, duo) {
  let m = keyMask(duo ? DUO[player] : SOLO);
  if (player === 0) m |= touch.held | touch.tap;
  for (const p of padFor(player, duo)) m |= padMask(p);
  return m;
}
/* call once every sampled frame so that very short taps are seen exactly once */
export function endSample() { keyTap.clear(); touch.tap = 0; }

/* menu navigation with a controller: returns the buttons newly pressed this frame */
let prevNav = 0;
export function padNav() {
  let m = 0;
  for (const p of pads()) {
    const [x = 0, y = 0] = p.axes;
    if (down(p, 12) || y < -.6) m |= 1; if (down(p, 13) || y > .6) m |= 2;
    if (down(p, 14) || x < -.6) m |= 4; if (down(p, 15) || x > .6) m |= 8;
    if (down(p, 0)) m |= 16; if (down(p, 1)) m |= 32; if (down(p, 9)) m |= 64;
  }
  const fresh = m & ~prevNav; prevNav = m;
  return { up: fresh & 1, down: fresh & 2, left: fresh & 4, right: fresh & 8, a: fresh & 16, b: fresh & 32, start: fresh & 64 };
}
