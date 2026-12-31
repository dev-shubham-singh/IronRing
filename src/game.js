import * as THREE from 'three';
import { buildModel, applyPose, toon, outline } from './model.js';
import { BASE, P, POSES, MOVES, CANCEL, sample } from './anim.js';
import { STAGES, ARENA, buildStage } from './stages.js';
import { B, sample as sampleInput, endSample, touchSet, onKeys, pads, padFor, padNav, rumble } from './input.js';
import { createLink } from './net.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- roster (all original) ---------- */
const ROSTER = [
  { name: 'ARJUN', style: 'Fire', el: 'fire', hairStyle: 'flame', skin: 0xf0b98c, top: 0xd8382e, pants: 0x23222e, hair: 0x23121a, trim: 0xffc23c, eye: 0xc4301f, hp: 180, speed: 1, power: 1, scale: 1 },
  { name: 'MEERA', style: 'Water', el: 'water', hairStyle: 'ponytail', fem: true, skin: 0xe8ac84, top: 0x12a594, pants: 0x17414b, hair: 0x2c2350, trim: 0xf4f4f4, eye: 0x0f8d9c, hp: 160, speed: 1.22, power: .9, scale: .96 },
  { name: 'BRAKK', style: 'Rock', el: 'rock', hairStyle: 'mohawk', skin: 0xeab892, top: 0x555a6a, pants: 0x6a452a, hair: 0xe6ddd0, trim: 0xff7a1a, eye: 0x7a5420, hp: 210, speed: .86, power: 1.2, scale: 1.1 },
  { name: 'ZEN', style: 'Lightning', el: 'volt', hairStyle: 'topknot', skin: 0xb87a54, top: 0x5b3fd6, pants: 0xeeeaf8, hair: 0x14101e, trim: 0x35e0ff, eye: 0x7a48f0, hp: 170, speed: 1.08, power: 1, scale: 1.02 },
  { name: 'KAITO', style: 'Wind', el: 'wind', hairStyle: 'windswept', skin: 0xf2c49c, top: 0x1f6b4a, pants: 0x1c2a30, hair: 0x7ee0b8, trim: 0xe8412c, eye: 0x1a9a50, hp: 165, speed: 1.18, power: .95, scale: 1 },
  { name: 'YUKI', style: 'Ice', el: 'ice', hairStyle: 'twintails', fem: true, skin: 0xfbd8c4, top: 0x6db8f0, pants: 0x27356a, hair: 0xe8f6ff, trim: 0x2a62d8, eye: 0x2f7ae0, hp: 165, speed: 1.1, power: .95, scale: .95 },
  { name: 'RAGA', style: 'Shadow', el: 'dark', hairStyle: 'long', skin: 0xd9b0a0, top: 0x24182e, pants: 0x3a2448, hair: 0x8a2a5a, trim: 0x9b4dff, eye: 0xff2a5a, hp: 175, speed: 1.05, power: 1.08, scale: 1.03 },
  { name: 'SOL', style: 'Light', el: 'light', hairStyle: 'braid', fem: true, skin: 0xc98a62, top: 0xf6f1e4, pants: 0xb8862e, hair: 0xffb05a, trim: 0xf0c040, eye: 0xd08a10, hp: 170, speed: 1.05, power: 1.02, scale: .98 },
];

/* ---------- audio ---------- */
let ac, muted = false;
function unlock() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); }
function tone(f, to, d, type, vol) {
  if (!ac || muted) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
function noise(d, vol, freq) {
  if (!ac || muted) return;
  const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}
const sfx = {
  swing: () => noise(.09, .12, 2500),
  hit: big => { noise(.14, big ? .9 : .55, big ? 900 : 1500); tone(big ? 140 : 220, 45, .16, 'sine', .5); },
  block: () => { noise(.06, .25, 3500); tone(420, 300, .07, 'square', .08); },
  bell: () => { tone(660, 640, .5, 'triangle', .3); tone(990, 970, .4, 'sine', .15); },
};

/* ---------- scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 2, .1, 120);
const lights = { hemi: new THREE.HemisphereLight(0xffffff, 0x444444, 1.7), sun: new THREE.DirectionalLight(0xffffff, 2.0), a: new THREE.PointLight(0xff3d7f, 45, 25), b: new THREE.PointLight(0x2fd3ff, 45, 25) };
lights.sun.position.set(4, 9, 6); lights.sun.castShadow = true;
lights.sun.shadow.mapSize.set(1024, 1024);
Object.assign(lights.sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
lights.a.position.set(-7, 4, -5); lights.b.position.set(7, 4, -5);
scene.add(lights.hemi, lights.sun, lights.a, lights.b);
let stage = null, stageId = null, stagePick = 0;
function setStage(id) { if (id === stageId) return; stage?.dispose(); stage = buildStage(id, scene, lights); stageId = id; }

/* ---------- fighter logic ---------- */
function blend(f, target, t) {
  const stiff = t * .55, damp = t > .4 ? .42 : .62;
  for (const k of ['spin', 'flip']) f.pose[k] -= Math.round((f.pose[k] - target[k]) / (Math.PI * 2)) * Math.PI * 2;
  for (const k in BASE) { f.vel[k] = (f.vel[k] || 0) * damp + (target[k] - f.pose[k]) * stiff; f.pose[k] += f.vel[k]; }
}
function makeFighter(c, side, alt) {
  const m = buildModel(c, alt);
  scene.add(m.root);
  return { c, m, side, from: P({}), tr: null, chain: 0, taken: 0, takenDmg: 0, calm: 0, safe: 0, protect: false, prev: 0, clk: 0, tapF: {}, downF: {}, x: side ? 1.4 : -1.4, z: 0, y: 0, vy: 0, vx: 0, vz: 0, ang: side ? Math.PI : 0,
    hp: c.hp, state: 'idle', t: 0, move: null, landed: false, queued: null, stun: 0, combo: 0, comboDmg: 0,
    pose: P({}), vel: {}, meter: 30, flash: 0, rageUsed: false, walk: 0,
    in: { dir: 0, crouch: false, jump: false, block: false } };
}
let F = [], game = { mode: 'menu', p1: 0, p2: 1, diff: 1, practice: false, duo: false };
const fx = [];
let shake = 0, hitstop = 0, slow = 0, focus = null, ticks = 0;

const free = f => f.state === 'idle' || f.state === 'crouch' || f.state === 'block';
const raging = f => f.hp > 0 && f.hp < f.c.hp * .28;
function setState(f, s) { f.state = s; f.t = 0; }

const MAX_CHAIN = 3, MAX_HITS = 6; // longest attack string, and most hits one player can take in a row
function startMove(f, name, chained) {
  f.chain = chained ? f.chain + 1 : 1;
  f.safe = Math.min(f.safe, 8); // attacking gives up wake-up protection
  for (const k of ['spin', 'flip']) f.pose[k] -= Math.round(f.pose[k] / (Math.PI * 2)) * Math.PI * 2;
  f.from = Object.assign({}, f.pose);
  f.move = name; f.landed = false; f.queued = null; setState(f, 'attack'); sfx.swing();
  if (MOVES[name].air) { noise(.2, .18, 900); dust(f.x, f.z, 5); }
}
const timing = f => {
  const mv = MOVES[f.move], k = f.c.speed > 1 ? .93 : f.c.speed < 1 ? 1.07 : 1;
  const extra = mv.hits ? mv.hits[mv.hits.length - 1] - mv.s : 0;
  return { k, s: mv.s, end: mv.s + extra + mv.a + Math.round(mv.r * k) };
};
/* btn: lp rp lk rk throw */
function press(f, btn) {
  if (game.mode !== 'fight') return;
  const o = F[1 - f.side], fwd = f.in.dir > 0;
  if (f.state === 'jump') {
    if (!f.move && btn !== 'throw' && btn !== 'power') { f.from = Object.assign({}, f.pose); f.move = btn === 'lp' || btn === 'rp' ? 'jpunch' : f.in.crouch ? 'dive' : 'jkick'; f.landed = false; f.t = 0; sfx.swing(); }
    return;
  }
  if (btn === 'power') { if (free(f)) special(f); return; }
  const back = f.in.dir < 0;
  let name = btn;
  if (btn === 'throw') name = null;
  else if (f.in.crouch) name = { lp: 'jab_low', rp: 'upper', lk: 'sweep', rk: 'sweep' }[btn];
  else if (fwd) name = { lp: 'body', rp: 'body', lk: 'knee', rk: 'flykick' }[btn];
  else if (back) name = { lp: 'flurry', rp: 'backfist', lk: 'flip', rk: 'hurricane' }[btn];
  if (btn === 'rp' && fwd && raging(f) && !f.rageUsed) name = 'rage';

  if (free(f) || f.state === 'dash') {
    if (btn === 'throw') { tryThrow(f, o); return; }
    if (name === 'rage') { f.rageUsed = true; tone(90, 500, .45, 'sawtooth', .25); banner('RAGE!', 600); }
    startMove(f, name);
  } else if (f.state === 'attack' && btn !== 'throw') {
    f.queued = name;
    if (!f.in.crouch && !back) {
      if (f.move === 'lp' && btn === 'rk') f.queued = 'rk';
      if (f.move === 'rp' && btn === 'rp') f.queued = 'upper';
      if (f.move === 'rp' && btn === 'lk') f.queued = 'lk';
      if (f.move === 'lk' && btn === 'lk') f.queued = 'hurricane';
      if (f.move === 'rk' && btn === 'rk') f.queued = 'axe';
    }
  }
}
/* BLOCK while being hit = vanish behind the opponent */
function vanish(f) {
  const o = F[1 - f.side];
  if (game.mode !== 'fight' || !['hit', 'air', 'blockstun'].includes(f.state) || f.hp <= 0) return;
  if (f.meter < 30) return;
  f.meter -= 30; ghost(f);
  f.x = o.x - Math.cos(o.ang) * 1.0; f.z = o.z - Math.sin(o.ang) * 1.0; f.y = 0; f.vx = f.vz = f.vy = 0;
  f.ang = Math.atan2(o.z - f.z, o.x - f.x); setState(f, 'idle'); o.combo = 0; o.comboDmg = 0;
  Object.assign(f.pose, POSES.dash); f.vel = {};
  tone(1200, 200, .18, 'sine', .25); ghost(f); if (f.side === 0) banner('VANISH!', 450);
}
function sidestep(f, d) {
  if (!free(f) || game.mode !== 'fight') return;
  f.stepDir = d; setState(f, 'step'); noise(.08, .08, 1200);
}
function dash(f, d) {
  if (!(free(f) || (f.state === 'dash' && f.t > 8)) || game.mode !== 'fight') return;
  f.dashDir = d; setState(f, 'dash');
}
const dist = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
function tryThrow(f, o) {
  if (dist(f, o) < 1.25 && !o.safe && (free(o) || o.state === 'dash') && !o.in.crouch && o.y === 0) {
    setState(f, 'throwing'); setState(o, 'thrown');
  } else { f.move = 'lp'; setState(f, 'whiff'); }
}

function damage(att, def, dmg) {
  if (game.practice && def.side === 1) { def.hp = Math.max(1, def.hp - dmg); def.regen = 90; }
  else def.hp = Math.max(0, def.hp - dmg);
  att.combo++; att.comboDmg += dmg; att.comboShow = 70;
}

function resolveHit(a, d) {
  let mv = MOVES[a.move];
  if (mv.hits) {
    const last = a.t >= mv.hits[mv.hits.length - 1];
    mv = Object.assign({}, mv, last ? { dmg: mv.dmg * 1.6, push: .3, knock: !mv.launchLast, launch: mv.launchLast } : {});
  }
  const dx = d.x - a.x, dz = d.z - a.z, c = Math.cos(a.ang), s = Math.sin(a.ang);
  const ahead = dx * c + dz * s, side = Math.abs(-dx * s + dz * c);
  if (ahead < 0 || ahead > mv.reach * a.c.scale + .15 || side > .52) return;
  if (d.state === 'down' || d.state === 'getup' || d.state === 'thrown') return;
  const ducking = d.state === 'crouch' || (d.state === 'block' && d.in.crouch) || (d.state === 'attack' && ['sweep', 'jab_low'].includes(d.move));
  if (mv.h === 'high' && ducking) return;
  if (d.y > .55 && mv.h === 'low') return;
  if (d.y > 1.6) return;
  a.landed = true;
  const hx = a.x + c * Math.min(ahead, mv.reach) * .85, hz = a.z + s * Math.min(ahead, mv.reach) * .85;
  const hy = mv.h === 'high' ? 1.5 : mv.h === 'mid' ? 1.1 : .35;
  applyHit(a, d, mv, c, s, hx, hy, hz, a.move === 'rage');
}

/* one place for every hit: fists, kicks and elemental attacks */
function applyHit(a, d, mv, c, s, hx, hy, hz, unblockable) {
  if (d.safe > 0 || d.protect) return;
  const canBlock = free(d) && d.y === 0 && d.in.block;
  const blocked = canBlock && !unblockable && (mv.h === 'any' || (mv.h === 'low' ? d.in.crouch : !d.in.crouch));
  if (blocked) {
    setState(d, 'blockstun'); d.stun = Math.round(mv.stun * .55);
    d.vx = c * mv.push * .8; d.vz = s * mv.push * .8;
    spark(hx, hy, hz, 0x6fd8ff, 6); sfx.block(); hitstop = 4;
    if (mv.el) damage(a, d, Math.min(d.hp - 1, 2));
    return;
  }
  const airborne = d.state === 'air';
  if (!airborne && d.state !== 'hit') { a.combo = 0; a.comboDmg = 0; }
  const counter = d.state === 'attack';
  let dmg = mv.dmg * a.c.power * (raging(a) ? 1.15 : 1) * (counter ? 1.2 : 1);
  if (airborne) { dmg *= Math.max(.35, 1 - a.combo * .15); }
  damage(a, d, Math.round(dmg));
  if (!mv.el) a.meter = Math.min(100, a.meter + dmg * .9);
  d.meter = Math.min(100, d.meter + dmg * .6);
  if (counter && !airborne) banner('COUNTER', 450);
  const big = mv.dmg >= 16;
  spark(hx, hy, hz, big ? 0xff7a1a : 0xffe066, big ? 18 : 10); sfx.hit(big);
  burst(hx, hy, hz, mv.el ? EL[mv.el].a : 0xffffff, big ? 1.5 : 1);
  hitstop = big ? 9 : 5; shake = big ? .14 : .05;
  if (navigator.vibrate) navigator.vibrate(big ? 40 : 15);
  for (const i of [0, 1]) if (!online.on || i === online.me) for (const p of padFor(online.on ? 0 : i, game.duo)) rumble(p, big);
  d.flash = 6; d.move = null; d.queued = null;
  for (const k of ['lean', 'head', 'twist']) d.vel[k] = (d.vel[k] || 0) + (k === 'twist' ? (Math.random() - .5) * .5 : .17);

  d.taken++; d.takenDmg += dmg; d.calm = 0;
  if (d.hp > 0 && (d.taken >= MAX_HITS || d.takenDmg >= d.c.hp * .3)) {
    // combo break: knocked clear, untouchable until back on their feet
    setState(d, 'air'); d.protect = true; d.vy = .1; d.vx = c * .09; d.vz = s * .09;
    burst(d.x, 1.1, d.z, 0x6fd8ff, 2.2); banner('COMBO BREAK!', 600);
  } else if (mv.launch || mv.knock || airborne || d.hp <= 0 || d.y > 0) {
    setState(d, 'air');
    d.vy = mv.launch && !airborne ? mv.launch : mv.knock ? .1 : d.hp <= 0 ? .11 : .075 - Math.min(a.combo, 6) * .006;
    const k = mv.launch && !airborne ? .025 : airborne ? .045 : mv.push * .35;
    d.vx = c * k; d.vz = s * k;
  } else {
    setState(d, 'hit'); d.stun = Math.max(10, mv.stun - (d.taken - 1) * 3); d.vx = c * mv.push; d.vz = s * mv.push;
  }
  if (d.hp <= 0) { slow = 90; endRound(a.side); }
}

/* ---------- elements ---------- */
const EL = {
  fire:  { label: 'FIRE',  super: 'PHOENIX BLAST', a: 0xff6a00, b: 0xffd23f, speed: .14, dmg: 16, stun: 26, push: .2 },
  water: { label: 'WATER', super: 'TIDAL CANNON',  a: 0x1e9bff, b: 0xbdefff, speed: .12, dmg: 14, stun: 24, push: .42 },
  rock:  { label: 'ROCK',  super: 'MOUNTAIN ROAR', a: 0x9a6b3f, b: 0xffa94d, speed: .1,  dmg: 20, stun: 30, push: .25 },
  volt:  { label: 'BOLT',  super: 'STORM LANCE',   a: 0xffe600, b: 0xb58cff, speed: .22, dmg: 12, stun: 34, push: .12 },
  wind:  { label: 'WIND',  super: 'SKY TEMPEST',   a: 0x3fe08a, b: 0xd8fff0, speed: .18, dmg: 13, stun: 22, push: .35 },
  ice:   { label: 'ICE',   super: 'GLACIER FANG',  a: 0x8fd8ff, b: 0xffffff, speed: .13, dmg: 13, stun: 46, push: .06 },
  dark:  { label: 'DARK',  super: 'VOID ECLIPSE',  a: 0x8a2be2, b: 0xff3d7f, speed: .11, dmg: 19, stun: 28, push: .2 },
  light: { label: 'LIGHT', super: 'DAWN SPEAR',    a: 0xffd35a, b: 0xfffbe0, speed: .2,  dmg: 14, stun: 24, push: .2 },
};
const bit = new THREE.IcosahedronGeometry(.1, 0), orbGeo = new THREE.IcosahedronGeometry(1, 1);
const glowCache = {};
const glow = (color, op = .9, add = true) => glowCache[color + '_' + op + add] || (glowCache[color + '_' + op + add] =
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
function puff(x, y, z, color, size, vx = 0, vy = 0, vz = 0, life = 16, g = 0, add = true) {
  const m = new THREE.Mesh(bit, glow(color, .85, add));
  m.position.set(x, y, z); m.scale.setScalar(size); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(m);
  fx.push({ m, vx, vy, vz, life, max: life, size, g });
  return m;
}
const jit = v => (Math.random() - .5) * v;
function trail(el, x, y, z, k = 1) {
  const e = EL[el], col = Math.random() < .5 ? e.a : e.b;
  if (el === 'fire') puff(x + jit(.2 * k), y + jit(.2 * k), z + jit(.2 * k), col, (.8 + Math.random()) * k, jit(.02), .025, jit(.02), 18);
  else if (el === 'water') puff(x + jit(.3 * k), y + jit(.3 * k), z + jit(.3 * k), col, (.4 + Math.random() * .6) * k, jit(.04), .03, jit(.04), 22, -.006, false);
  else if (el === 'rock') puff(x + jit(.3 * k), y + jit(.25 * k), z + jit(.3 * k), col, (.5 + Math.random() * .7) * k, jit(.03), .02, jit(.03), 22, -.007, false);
  else if (el === 'wind') puff(x + jit(.6 * k), y + jit(.4 * k), z + jit(.6 * k), col, (.25 + Math.random() * .5) * k, jit(.07), .01, jit(.07), 14);
  else if (el === 'ice') puff(x + jit(.25 * k), y + jit(.25 * k), z + jit(.25 * k), col, (.4 + Math.random() * .7) * k, jit(.02), -.006, jit(.02), 24);
  else if (el === 'dark') puff(x + jit(.3 * k), y + jit(.3 * k), z + jit(.3 * k), col, (.8 + Math.random()) * k, jit(.02), .012, jit(.02), 22, 0, false);
  else if (el === 'light') puff(x + jit(.45 * k), y + jit(.45 * k), z + jit(.45 * k), col, (.2 + Math.random() * .6) * k, 0, .02, 0, 16);
  else puff(x + jit(.5 * k), y + jit(.5 * k), z + jit(.5 * k), col, (.25 + Math.random() * .5) * k, jit(.12), jit(.12), jit(.12), 8);
}
function burst(x, y, z, color, k) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 6, 24), glow(color, .9));
  ring.position.set(x, y, z); ring.lookAt(camera.position); scene.add(ring);
  fx.push({ m: ring, vx: 0, vy: 0, vz: 0, life: 12, max: 12, size: k, g: 0, ring: true });
}

let shots = [];
function clearShots() { shots.forEach(p => p.mesh && scene.remove(p.mesh)); shots = []; }
function special(f) {
  let name = 'cast', cost = 25;
  if (f.in.crouch) { name = 'erupt'; cost = 40; }
  else if (f.in.dir > 0 && f.meter >= 100) { name = 'beam'; cost = 100; }
  if (f.meter < cost) { if (f.side === 0) banner('NOT ENOUGH ENERGY', 500); return; }
  f.meter -= cost;
  if (name === 'beam') { banner(EL[f.c.el].super + '!', 900); cutIn(f); tone(80, 700, .7, 'sawtooth', .22); }
  startMove(f, name);
}
function release(f) {
  const el = f.c.el, e = EL[el], c = Math.cos(f.ang), s = Math.sin(f.ang), o = F[1 - f.side];
  const mesh = new THREE.Group();
  const orb = (r, color, op, add) => { const m = new THREE.Mesh(orbGeo, glow(color, op, add)); m.scale.setScalar(r); mesh.add(m); return m; };
  noise(.35, .4, el === 'water' ? 900 : el === 'volt' || el === 'light' || el === 'ice' ? 5000 : 1600);
  if (f.move === 'cast') {
    if (el === 'rock') { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.27, 0), toon(e.a)); mesh.add(m); outline(mesh); }
    else if (el === 'wind') { for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.22 + i * .06, .025, 6, 28), glow(i % 2 ? e.b : e.a, .8)); t.rotation.set(i * 1.1, i * .7, 0); mesh.add(t); } }
    else if (el === 'ice') { for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.OctahedronGeometry(.16), glow(i % 2 ? e.b : e.a, .85)); t.scale.set(2.2, .55, .55); t.rotation.set(i * .8, i, i * .5); mesh.add(t); } }
    else { orb(.14, el === 'dark' ? 0x14001f : 0xffffff, .95, el !== 'dark'); orb(.26, e.a, .7, el !== 'water'); orb(.36, e.b, .25); }
    scene.add(mesh);
    shots.push({ type: 'ball', el, f, mesh, x: f.x + c * .75, y: 1.15, z: f.z + s * .75, vx: c * e.speed, vz: s * e.speed, life: 90 });
  } else if (f.move === 'erupt') {
    const m = new THREE.Mesh(new THREE.RingGeometry(.55, .68, 32), glow(e.a, .9)); m.rotation.x = -Math.PI / 2; mesh.add(m); scene.add(mesh);
    shots.push({ type: 'pillar', el, f, mesh, x: o.x, y: .03, z: o.z, t: 0, life: 62 });
  } else {
    const rod = (r, color, op, add) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16, 1, true), glow(color, op, add)); m.rotation.z = -Math.PI / 2; m.position.x = .5; mesh.add(m); };
    rod(.13, 0xffffff, .95); rod(.28, e.a, .65, el !== 'water' && el !== 'rock'); rod(.42, e.b, .25);
    mesh.rotation.y = -f.ang; scene.add(mesh);
    shots.push({ type: 'beam', el, f, mesh, x: f.x + c * .7, y: 1.15, z: f.z + s * .7, c, s, len: .2, t: 0, hits: 0, life: MOVES.beam.a });
  }
}
function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const p = shots[i], f = p.f, d = F[1 - f.side], e = EL[p.el];
    let dead = --p.life <= 0;
    const open = d.state !== 'down' && d.state !== 'getup' && d.state !== 'thrown' && game.mode === 'fight';
    if (p.type === 'ball') {
      p.x += p.vx; p.z += p.vz;
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.z -= .25; p.mesh.rotation.x += .1;
      trail(p.el, p.x, p.y, p.z); trail(p.el, p.x - p.vx, p.y, p.z - p.vz);
      if (open && Math.hypot(d.x - p.x, d.z - p.z) < .5 && d.y < .75) {
        const k = 1 / e.speed;
        applyHit(f, d, { dmg: e.dmg, h: 'any', push: e.push, stun: e.stun, knock: p.el === 'rock', el: p.el }, p.vx * k, p.vz * k, p.x, p.y, p.z);
        dead = true;
      }
      if (Math.hypot(p.x, p.z) > ARENA + 1.5) dead = true;
    } else if (p.type === 'pillar') {
      p.t++; p.mesh.position.set(p.x, p.y, p.z); p.mesh.scale.setScalar(p.t < 34 ? 1 + Math.sin(p.t * .6) * .12 : 1);
      if (p.t < 34) { if (p.t % 3 === 0) trail(p.el, p.x + jit(.7), .1, p.z + jit(.7), .6); }
      else for (let n = 0; n < 4; n++) puff(p.x + jit(.55), Math.random() * .5, p.z + jit(.55), n % 2 ? e.a : e.b, 1 + Math.random() * 2, 0, .09 + Math.random() * .06, 0, 16, 0, p.el !== 'rock');
      if (p.t === 34) { noise(.5, .7, 700); shake = .2; }
      if (p.t >= 34 && p.t < 48 && !p.done && open && Math.hypot(d.x - p.x, d.z - p.z) < .75 && d.y < 1) {
        p.done = true;
        applyHit(f, d, { dmg: 20, h: 'any', push: .1, stun: 30, launch: .13, el: p.el }, Math.cos(f.ang), Math.sin(f.ang), p.x, .8, p.z);
      }
    } else {
      p.t++; p.len = Math.min(9, p.len + .55);
      const wob = 1 + Math.sin(p.t * 1.7) * .13;
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.scale.set(p.len, wob * Math.min(1, p.life / 8), wob * Math.min(1, p.life / 8));
      for (let n = 0; n < 4; n++) { const u = Math.random() * p.len; trail(p.el, p.x + p.c * u, p.y, p.z + p.s * u, 1.1); }
      shake = Math.max(shake, .06);
      const ahead = (d.x - p.x) * p.c + (d.z - p.z) * p.s, side = Math.abs(-(d.x - p.x) * p.s + (d.z - p.z) * p.c);
      if (open && p.t % 6 === 1 && p.hits < 5 && ahead > -.5 && ahead < p.len && side < .55 && d.y < 2) {
        p.hits++;
        const last = p.hits === 5;
        applyHit(f, d, { dmg: 11, h: 'any', push: last ? .5 : .09, stun: 22, knock: last, el: p.el }, p.c, p.s, d.x, 1.15, d.z);
      }
      if (f.state !== 'attack' || f.move !== 'beam') dead = true;
    }
    if (dead) { scene.remove(p.mesh); shots.splice(i, 1); }
  }
}

function update(f) {
  const o = F[1 - f.side];
  f.t++;
  if (f.flash) f.flash--;
  if (f.comboShow) f.comboShow--;
  if (f.safe > 0) f.safe--;
  if (free(f) || f.state === 'dash' || f.state === 'step' || f.state === 'jump') { if (++f.calm > 30) f.taken = f.takenDmg = 0; }
  else f.calm = 0;
  if (game.mode === 'fight') f.meter = Math.min(100, f.meter + (game.practice && f.side === 0 ? 1 : .07));
  if (game.practice && f.side === 1 && f.regen !== undefined && --f.regen <= 0) f.hp = f.c.hp;

  /* face the opponent only while free: this makes sidesteps evade attacks */
  const want = Math.atan2(o.z - f.z, o.x - f.x);
  if (free(f) || f.state === 'dash' || f.state === 'step' || f.state === 'hit' || (f.state === 'attack' && f.t < 3)) {
    let diff = Math.atan2(Math.sin(want - f.ang), Math.cos(want - f.ang));
    f.ang += diff * (f.state === 'step' ? .12 : .35);
  }
  const c = Math.cos(f.ang), s = Math.sin(f.ang);
  const move = v => { f.x += c * v; f.z += s * v; };
  const inp = f.in, live = game.mode === 'fight';
  let target = POSES.idle, rate = .3;

  if (free(f)) {
    f.move = null;
    if (live && inp.jump) { setState(f, 'jump'); dust(f.x, f.z, 4); f.vy = .14; f.vx = c * inp.dir * .04; f.vz = s * inp.dir * .04; }
    else if (live && inp.crouch && inp.guard) {
      f.state = 'block'; target = POSES.charge; rate = .3;
      f.meter = Math.min(100, f.meter + .5);
      const e = EL[f.c.el];
      for (let i = 0; i < 2; i++) puff(f.x + jit(.8), Math.random() * .4, f.z + jit(.8), i ? e.a : e.b, .5 + Math.random(), 0, .07 + Math.random() * .05, 0, 22);
      if (f.t % 14 === 0) tone(120 + f.meter * 3, 200 + f.meter * 4, .2, 'sawtooth', .05);
    }
    else if (live && inp.crouch) { f.state = 'crouch'; target = inp.block ? POSES.cblock : POSES.crouch; }
    else {
      f.state = inp.block && live ? 'block' : 'idle';
      const sp = live ? (inp.dir > 0 ? .034 : inp.dir < 0 ? -.027 : 0) * f.c.speed : 0;
      move(sp);
      const threat = o.state === 'attack' && dist(f, o) < 2.1;
      if (inp.block && live && (threat || inp.dir === 0)) target = POSES.block;
      else if (sp) {
        f.walk += sp * 7.5;
        const w = Math.sin(f.walk * 1.6);
        target = P({ lH: .3 + w * .55, rH: -.2 - w * .55, lK: -.3 - Math.max(0, -w) * 1.0, rK: -.3 - Math.max(0, w) * 1.0, y: .95 + Math.abs(w) * .07,
          lean: inp.dir > 0 ? -.24 : .04, twist: w * .2, lS: .6 - w * .25, rS: .3 + w * .3, head: .08 + Math.abs(w) * .05 });
      } else {
        const q = Math.sin(f.t * .13), q2 = Math.sin(f.t * .13 - .9);
        target = P({ y: .955 + q * .035, lean: -.13 + q2 * .035, twist: q2 * .09, lS: .6 + q2 * .14, lE: 1.75 - q * .12, rS: .3 - q2 * .1, rE: 1.95 + q * .1,
          lH: .46 - q * .07, lK: -.55 - Math.max(0, -q) * .18, rH: -.36 + q * .06, rK: -.45 - Math.max(0, -q) * .18, head: .06 - q2 * .04 });
      }
    }
  }
  let keyed = false;
  if (f.state === 'attack') {
    keyed = true;
    const mv = MOVES[f.move], { s: s1, end } = timing(f);
    const lastHit = mv.hits ? mv.hits[mv.hits.length - 1] : s1;
    sample(mv, f.t, f.from, end, tmpPose);
    for (const k in BASE) { f.vel[k] = (tmpPose[k] - f.pose[k]) * .5; f.pose[k] = tmpPose[k]; }
    if (f.t > 3 && f.t <= lastHit + mv.a && dist(f, o) > .85) move(mv.step / (lastHit + mv.a - 3));
    if (mv.air) {
      const [from, to, h] = mv.air, u = (f.t - from) / (to - from);
      const was = f.y; f.y = u > 0 && u < 1 ? Math.sin(Math.PI * u) * h : 0;
      if (was > 0 && f.y === 0) dust(f.x, f.z, 6);
    }
    if (mv.special) {
      if (f.t === s1) release(f);
      if (f.t < s1) {
        const n = f.move === 'beam' ? 3 : 1;
        for (let i = 0; i < n; i++) trail(f.c.el, f.x + c * .2, f.move === 'erupt' ? 1.95 : 1.05, f.z + s * .2, .7);
      }
    } else {
      for (const w of mv.hits || [s1]) {
        if (f.t === w) { f.landed = false; if (w !== s1) sfx.swing(); }
        if (f.t >= w && f.t < w + mv.a && !f.landed && f.state === 'attack') resolveHit(f, o);
      }
    }
    if (f.state === 'attack') {
      if (f.queued && f.chain < MAX_CHAIN && f.t >= lastHit + mv.a && (CANCEL[f.move] || []).includes(f.queued)) { f.y = 0; startMove(f, f.queued, true); }
      else if (f.t >= end) { f.y = 0; setState(f, 'idle'); }
    }
  } else if (f.state === 'jump') {
    target = f.vy > 0 ? POSES.jump : POSES.fallp;
    if (f.move) {
      const mv = MOVES[f.move];
      keyed = true;
      sample(mv, f.t, f.from, 70, tmpPose);
      for (const k in BASE) f.pose[k] = tmpPose[k];
      if (f.move === 'dive' && f.t > 8) { f.vy = -.13; f.vx = c * .11; f.vz = s * .11; }
      if (f.t >= mv.s && f.t < mv.s + mv.a && !f.landed) resolveHit(f, o);
    }
    if (f.state === 'jump') {
      f.vy -= .0072; f.y += f.vy; f.x += f.vx; f.z += f.vz;
      if (f.y <= 0) { f.y = 0; f.move = null; f.vx = f.vz = 0; setState(f, 'land'); dust(f.x, f.z, 6); }
    }
  } else if (f.state === 'land') { target = POSES.crouch; if (f.t > 7) setState(f, 'idle'); }
  else if (f.state === 'dash') {
    move(f.dashDir * (f.dashDir > 0 ? .11 : .095) * f.c.speed * Math.max(0, 1 - f.t / 17));
    target = f.dashDir > 0 ? POSES.dash : POSES.backdash; rate = .5;
    if (f.t === 2) dust(f.x, f.z, 5);
    if (f.t === 3 || f.t === 7) ghost(f);
    if (f.t >= 16) setState(f, 'idle');
  } else if (f.state === 'step') {
    const r = Math.max(.8, dist(f, o)), v = .085 * Math.sin(Math.PI * f.t / 18) * f.c.speed * f.stepDir;
    const a = Math.atan2(f.z - o.z, f.x - o.x) + v / r;
    f.x = o.x + Math.cos(a) * r; f.z = o.z + Math.sin(a) * r;
    target = POSES.step; rate = .42; if (f.t === 4) ghost(f);
    if (f.t >= 18) setState(f, 'idle');
  } else if (f.state === 'hit' || f.state === 'blockstun') {
    target = f.state === 'hit' ? (f.pose.y < .8 ? POSES.chit : POSES.hit) : (inp.crouch ? POSES.cblock : POSES.block); rate = .5;
    f.x += f.vx * .3; f.z += f.vz * .3; f.vx *= .78; f.vz *= .78;
    if (f.t >= f.stun) { setState(f, 'idle'); o.combo = 0; o.comboDmg = 0; }
  } else if (f.state === 'air') {
    target = POSES.air; rate = .22;
    f.vy -= .0062; f.y += f.vy; f.x += f.vx; f.z += f.vz;
    if (f.y <= 0 && f.vy < 0) { f.y = 0; setState(f, 'down'); sfx.hit(false); shake = .08; dust(f.x, f.z, 12); }
  } else if (f.state === 'down') {
    target = POSES.down; rate = .35; f.x += f.vx; f.z += f.vz; f.vx *= .85; f.vz *= .85;
    if (f.t > 38 && f.hp > 0) { setState(f, 'getup'); o.combo = 0; o.comboDmg = 0; }
  } else if (f.state === 'getup') { target = POSES.crouch; rate = .14; if (f.t > 24) { setState(f, 'idle'); f.safe = 45; f.protect = false; f.taken = f.takenDmg = 0; } }
  else if (f.state === 'throwing') {
    target = f.t < 16 ? POSES.throwA : POSES.throwB; rate = .25;
    if (f.t === 34) {
      o.state = 'air'; o.t = 0; o.vy = .12; o.vx = c * .09; o.vz = s * .09; o.y = .25;
      f.combo = 0; f.comboDmg = 0; damage(f, o, Math.round(28 * f.c.power));
      sfx.hit(true); shake = .14; hitstop = 8; spark(o.x, 1.1, o.z, 0xff7a1a, 16);
      if (o.hp <= 0) { slow = 70; endRound(f.side); }
    }
    if (f.t > 50) setState(f, 'idle');
  } else if (f.state === 'whiff') { target = POSES.throwA; if (f.t > 26) setState(f, 'idle'); }
  else if (f.state === 'thrown') {
    target = POSES.hit;
    f.x = lerp(f.x, o.x + Math.cos(o.ang) * .7, .3); f.z = lerp(f.z, o.z + Math.sin(o.ang) * .7, .3);
    f.y = f.t > 16 ? Math.min(.5, (f.t - 16) * .03) : 0;
  } else if (f.state === 'win') target = POSES.win;

  if (!keyed) blend(f, target, rate);

  const r = Math.hypot(f.x, f.z);
  if (r > ARENA) { f.x *= ARENA / r; f.z *= ARENA / r; }
}

const tmp = new THREE.Vector3(), tmpPose = {};
const TRAIL = 9;
/* anime slash arc behind the striking hand or foot */
function ribbon(color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3));
  const idx = []; for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  return { m, pts: [], col: new THREE.Color(color) };
}
function syncModel(f) { f.m.root.position.set(f.x, f.y, f.z); f.m.root.rotation.y = -f.ang + f.pose.spin; applyPose(f); }
function limbFx(f) {
  const m = f.m, t = performance.now() * .006 + f.side * 2;
  const flow = Math.min(1.1, Math.abs(f.vx + f.vz) * 6 + (f.state === 'dash' || f.state === 'air' || f.state === 'jump' ? .8 : 0) + Math.abs(f.vel.spin || 0) + (f.state === 'attack' ? .4 : 0));
  m.flap.forEach((p, i) => { p.g.rotation.z = p.base - flow * .55 * p.k - Math.sin(t + i * 1.7) * .12 * p.k; });
  if (!f.tr) f.tr = ribbon(EL[f.c.el].b);
  const tr = f.tr, mv = f.move && MOVES[f.move];
  const active = mv && mv.limb && (f.state === 'attack' || f.state === 'jump') && f.t > mv.s - 7 && f.t < (mv.hits ? mv.hits[mv.hits.length - 1] : mv.s) + mv.a + 5;
  if (active) {
    syncModel(f); m.root.updateMatrixWorld(true);
    const side = mv.limb[0], kick = mv.limb[1] === 'K' || mv.limb[1] === 'H';
    const part = kick ? m.legs[side].sh : m.arms[side].fore;
    const a = part.localToWorld(new THREE.Vector3(0, kick ? -.18 : -.14, 0)), b = part.localToWorld(new THREE.Vector3(kick ? .08 : 0, kick ? -.54 : -.4, 0));
    tr.pts.unshift([a, b]); if (tr.pts.length > TRAIL) tr.pts.pop();
  } else tr.pts.pop();
  const pos = tr.m.geometry.attributes.position, col = tr.m.geometry.attributes.color;
  for (let i = 0; i < TRAIL; i++) {
    const p = tr.pts[Math.min(i, tr.pts.length - 1)];
    const k = p && i < tr.pts.length ? (1 - i / TRAIL) ** 1.6 : 0;
    if (p) { pos.setXYZ(i * 2, p[0].x, p[0].y, p[0].z); pos.setXYZ(i * 2 + 1, p[1].x, p[1].y, p[1].z); }
    col.setXYZ(i * 2, tr.col.r * k * .25, tr.col.g * k * .25, tr.col.b * k * .25);
    col.setXYZ(i * 2 + 1, tr.col.r * k, tr.col.g * k, tr.col.b * k);
  }
  pos.needsUpdate = col.needsUpdate = true;
  tr.m.visible = tr.pts.length > 1;
  const charged = f.meter >= 100 || (raging(f) && !f.rageUsed) || f.move === 'beam' && f.state === 'attack';
  if (charged && f.hp > 0 && f.t % 3 === 0) puff(f.x + jit(.55), f.y + Math.random() * .7, f.z + jit(.55), Math.random() < .5 ? EL[f.c.el].a : EL[f.c.el].b, .3 + Math.random() * .5, 0, .05, 0, 20);
}
function dust(x, z, n) { for (let i = 0; i < n; i++) puff(x + jit(.4), .06, z + jit(.4), 0xd8cfc4, .6 + Math.random(), jit(.07), .008 + Math.random() * .012, jit(.07), 18, 0, false); }
/* after-image streak */
const ghostGeo = new THREE.CapsuleGeometry(.22, 1.1, 4, 10);
function ghost(f) {
  const m = new THREE.Mesh(ghostGeo, glow(EL[f.c.el].a, .35));
  m.position.set(f.x, f.y + .85, f.z); scene.add(m);
  fx.push({ m, vx: 0, vy: 0, vz: 0, life: 12, max: 12, size: 1, g: 0, thin: true });
}
function cutIn(f) {
  const el = $('cutin'); el.style.setProperty('--c', '#' + EL[f.c.el].a.toString(16).padStart(6, '0'));
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  hitstop = 36; focus = { f, n: 36 };
}

function separate() {
  const [a, b] = F, d = dist(a, b);
  if (d < .72 && a.y < .6 && b.y < .6 && a.state !== 'thrown' && b.state !== 'thrown') {
    const nx = d ? (b.x - a.x) / d : 1, nz = d ? (b.z - a.z) / d : 0, p = (.72 - d) / 2;
    a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p;
  }
}

/* ---------- CPU ---------- */
const AI = [
  { think: 26, block: .2, punish: .2, aggro: .45 },
  { think: 16, block: .48, punish: .55, aggro: .65 },
  { think: 9, block: .75, punish: .85, aggro: .8 },
];
let brain = { wait: 0, seen: null, guard: 0 };
function cpu() {
  const f = F[1], o = F[0], lv = AI[game.diff], d = dist(f, o), inp = f.in;
  if (game.practice) { inp.dir = 0; inp.block = false; inp.crouch = false; return; }
  const shot = shots.find(p => p.f === o && p.type === 'ball' && Math.hypot(p.x - f.x, p.z - f.z) < 1.8);
  if (shot && !shot.seen) { shot.seen = true; if (Math.random() < lv.block) { if (Math.random() < .35) sidestep(f, 1); else { brain.guard = 24; brain.low = false; } } }
  const threat = o.state === 'attack' && d < 2 ? o.move + ':' + (o.t < 3) : null;
  if (o.state !== 'attack') brain.seen = null;
  else if (threat && brain.seen !== o.move) {
    brain.seen = o.move;
    if (Math.random() < lv.block) {
      if (Math.random() < .14) sidestep(f, Math.random() < .5 ? 1 : -1);
      else { brain.guard = 30; brain.low = MOVES[o.move].h === 'low'; }
    }
  }
  if ((f.state === 'hit' || f.state === 'air') && f.meter >= 60 && Math.random() < lv.punish * .012) vanish(f);
  if (brain.guard > 0) { brain.guard--; inp.block = true; inp.crouch = brain.low; inp.dir = 0; return; }
  inp.block = false; inp.crouch = false;
  if (o.state === 'attack' && o.t > MOVES[o.move].s + 8 && d < 1.6 && free(f) && Math.random() < lv.punish * .2) { inp.dir = 0; press(f, Math.random() < .5 ? 'rp' : 'lk'); return; }
  if (f.state === 'attack' && f.landed && Math.random() < lv.aggro * .09) press(f, ['lp', 'rp', 'rk', 'lk'][Math.random() * 4 | 0]);
  if (o.state === 'air' && d < 1.7 && free(f) && Math.random() < lv.punish * .18) { press(f, Math.random() < .5 ? 'lp' : 'rp'); return; }
  if (--brain.wait > 0) return;
  if (free(f) && o.state !== 'down' && d > 1.8 && Math.random() < lv.aggro * .3) {
    inp.dir = f.meter >= 100 ? 1 : 0; inp.crouch = f.meter >= 40 && Math.random() < .3; special(f); brain.wait = lv.think + 20; return;
  }
  brain.wait = lv.think + Math.random() * 14 | 0;
  inp.dir = 0;
  if (o.state === 'down') { inp.dir = d < 1.6 ? -1 : 0; return; }
  if (d > 2.6) { inp.dir = 1; if (Math.random() < .3) dash(f, 1); }
  else if (d > 1.55) {
    const r = Math.random();
    if (r < lv.aggro * .7) inp.dir = 1;
    else if (r < lv.aggro) { inp.dir = Math.random() < .5 ? 1 : 0; press(f, 'rk'); }
    else inp.dir = -1;
  } else if (Math.random() < lv.aggro) {
    const r = Math.random();
    if (raging(f) && !f.rageUsed && r < .25) { inp.dir = 1; press(f, 'rp'); }
    else if (r < .28) press(f, 'lp');
    else if (r < .45) press(f, 'rp');
    else if (r < .58) press(f, 'lk');
    else if (r < .66) press(f, 'rk');
    else if (r < .78) { inp.crouch = true; press(f, Math.random() < .5 ? 'rp' : 'lk'); }
    else if (r < .83) press(f, 'throw');
    else if (r < .9) { inp.dir = 1; press(f, 'lp'); }
    else { inp.dir = -1; press(f, ['lp', 'rp', 'lk', 'rk'][Math.random() * 4 | 0]); }
  } else { inp.dir = Math.random() < .5 ? -1 : 0; inp.block = Math.random() < .4; if (Math.random() < .15) dash(f, -1); }
}

/* ---------- effects ---------- */
const sparkGeo = new THREE.BoxGeometry(.06, .06, .06);
function spark(x, y, z, color, n) {
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(sparkGeo, mat);
    m.position.set(x, y, z); scene.add(m);
    fx.push({ m, vx: (Math.random() - .5) * .16, vy: (Math.random() - .3) * .15, vz: (Math.random() - .5) * .16, life: 14 + Math.random() * 10 });
  }
}
function updateFx() {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i];
    p.m.position.x += p.vx; p.m.position.y += p.vy; p.m.position.z += p.vz;
    if (p.max) {
      const k = p.life / p.max;
      p.vy += p.g;
      if (p.thin) p.m.scale.set(k, 1, k); else p.m.scale.setScalar(p.ring ? p.size * (1 + (1 - k) * 3.5) * Math.min(1, k * 2) : p.size * k);
    } else { p.vy -= .006; p.m.scale.setScalar(Math.min(2.2, p.life / 8)); }
    if (--p.life <= 0) { scene.remove(p.m); if (p.ring) p.m.geometry.dispose(); fx.splice(i, 1); }
  }
}

/* ---------- match flow ---------- */
let round = 1, wins = [0, 0], clock = 0, timers = [];
const later = (ms, fn) => timers.push({ n: Math.round(ms / 16.7), fn });
function banner(text, ms) {
  const b = $('banner'); b.textContent = text; b.classList.add('show');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), ms);
}
function spawn() {
  F.forEach(f => { scene.remove(f.m.root); if (f.tr) { scene.remove(f.tr.m); f.tr.m.geometry.dispose(); } });
  F = [makeFighter(ROSTER[game.p1], 0), makeFighter(ROSTER[game.p2], 1, game.p1 === game.p2)];
  fx.forEach(p => scene.remove(p.m)); fx.length = 0; clearShots();
  const tag = i => online.on ? (i === online.me ? ' · YOU' : ' · FRIEND') : game.duo ? ' · P' + (i + 1) : i && !game.practice ? ' · CPU' : '';
  $('n1').textContent = ROSTER[game.p1].name + tag(0); $('n2').textContent = ROSTER[game.p2].name + tag(1);
  document.querySelector('[data-b=power]').textContent = EL[ROSTER[online.on && online.me ? game.p2 : game.p1].el].label;
}
function startRound() {
  focus = null; spawn(); clock = 60 * 60; game.mode = 'intro'; hitstop = slow = 0;
  banner(game.practice ? 'PRACTICE' : 'ROUND ' + round, 900);
  later(1100, () => { banner('FIGHT!', 600); sfx.bell(); game.mode = 'fight'; });
  drawPips();
}
const pickStage = () => stagePick === 0 ? STAGES[Math.random() * STAGES.length | 0].id : STAGES[stagePick - 1].id;
function startMatch(id) { setStage(id || pickStage()); paused = false; timers = []; round = 1; wins = [0, 0]; show(null); startRound(); }
function endRound(w) {
  if (game.mode !== 'fight') return;
  game.mode = 'ko';
  const perfect = w >= 0 && F[w].hp === F[w].c.hp;
  banner(clock <= 0 ? (w < 0 ? 'DRAW' : 'TIME UP') : perfect ? 'PERFECT!' : 'K.O.', 1600);
  sfx.bell();
  if (w >= 0) wins[w]++;
  drawPips();
  later(1900, () => { if (w >= 0 && free(F[w])) setState(F[w], 'win'); });
  later(3200, () => {
    if (wins[0] >= 2 || wins[1] >= 2) {
      game.mode = 'over';
      const w = wins[0] >= 2 ? 0 : 1;
      $('result').textContent = game.duo && !online.on ? 'PLAYER ' + (w + 1) + ' WINS!' : w === (online.on ? online.me : 0) ? 'YOU WIN!' : 'YOU LOSE';
      show('over');
    } else { round++; startRound(); }
  });
}
function drawPips() {
  for (const i of [0, 1]) $('w' + (i + 1)).textContent = '●'.repeat(wins[i]) + '○'.repeat(Math.max(0, 2 - wins[i]));
}
function hud() {
  if (!F.length) return;
  F.forEach((f, i) => {
    const n = i + 1, pct = f.hp / f.c.hp * 100;
    $('h' + n).style.width = pct + '%';
    const lag = $('l' + n); f.lag = f.lag === undefined ? pct : f.lag < pct ? pct : lerp(f.lag, pct, .06); lag.style.width = f.lag + '%';
    $('h' + n).parentNode.classList.toggle('rage', raging(f) && !f.rageUsed);
    const en = $('e' + n);
    en.style.width = f.meter + '%'; en.style.background = '#' + EL[f.c.el].a.toString(16).padStart(6, '0');
    en.parentNode.classList.toggle('full', f.meter >= 100);
    if (i === (online.on ? online.me : 0)) document.querySelector('[data-b=power]').classList.toggle('full', f.meter >= 100);
    const cb = $('cb' + n);
    cb.textContent = f.combo > 1 && f.comboShow ? f.combo + ' HITS · ' + f.comboDmg : '';
  });
  $('time').textContent = game.practice ? '∞' : Math.ceil(clock / 60);
}

/* ---------- camera ---------- */
let camN = new THREE.Vector3(0, 0, 1);
const camPos = new THREE.Vector3(0, 1.7, 6), camLook = new THREE.Vector3(0, 1, 0);
function updateCamera() {
  let mx = 0, mz = 0, d = 3, h = 0;
  if (F.length) {
    const [a, b] = F;
    mx = (a.x + b.x) / 2; mz = (a.z + b.z) / 2; d = dist(a, b); h = Math.max(a.y, b.y);
    if (d > .3) camN.lerp(new THREE.Vector3(-(b.z - a.z) / d, 0, (b.x - a.x) / d), .08).normalize();
  }
  const fit = Math.max(1, 1.9 / camera.aspect);
  let r = (3.45 + d * .72) * fit + h * .9, look = 1.0 + h * .55, up = 1.65 + h * .3;
  if (focus) { // close-up while a super is charging
    mx = focus.f.x; mz = focus.f.z; r = 2.6 * fit; up = 1.3; look = 1.15;
    if (--focus.n <= 0) focus = null;
  }
  const want = new THREE.Vector3(mx + camN.x * r, up, mz + camN.z * r);
  camPos.lerp(want, focus ? .3 : .2); camLook.lerp(tmp.set(mx, look, mz), focus ? .3 : .22);
  camera.position.copy(camPos).add(tmp.set(0, (Math.random() - .5) * shake, (Math.random() - .5) * shake));
  camera.lookAt(camLook);
  shake *= .85;
}

/* ---------- loop ---------- */
/* turn one frame of button bits into fighter actions. identical on both computers in online play */
function applyInput(f, m) {
  const pressed = m & ~f.prev, released = f.prev & ~m, fwdBit = f.side ? B.l : B.r, backBit = f.side ? B.r : B.l;
  f.prev = m; f.clk++;
  const dir = (m & fwdBit ? 1 : 0) - (m & backBit ? 1 : 0);
  for (const k of ['l', 'r', 'u', 'd']) if (pressed & B[k]) f.downF[k] = f.clk;
  f.in.dir = dir;
  f.in.jump = !!(m & B.u) && f.clk - f.downF.u >= 10;
  f.in.crouch = !!(m & B.d) && (f.clk - f.downF.d >= 5 || !!(m & B.guard));
  f.in.guard = !!(m & B.guard);
  f.in.block = f.in.guard || dir < 0;
  if (game.mode !== 'fight') return;
  for (const k of ['l', 'r']) if (pressed & B[k]) {
    if (f.clk - (f.tapF[k] ?? -99) < 16) dash(f, B[k] === fwdBit ? 1 : -1);
    f.tapF[k] = f.clk;
  }
  for (const k of ['u', 'd']) if (released & B[k] && f.clk - f.downF[k] < 10) sidestep(f, (k === 'u' ? -1 : 1) * (f.side ? -1 : 1));
  if (pressed & B.guard) vanish(f);
  for (const b of ['lp', 'rp', 'lk', 'rk', 'throw', 'power']) if (pressed & B[b]) press(f, b);
}
/* masks = [p1, p2]; p2 is null when the CPU plays */
function step(masks) {
  for (let i = timers.length - 1; i >= 0; i--) if (--timers[i].n <= 0) timers.splice(i, 1)[0].fn();
  if (!F.length) return;
  stage.update(++ticks);
  updateFx();
  if (masks) { applyInput(F[0], masks[0]); if (masks[1] !== null) applyInput(F[1], masks[1]); }
  if (hitstop > 0) { hitstop--; return; }
  if (slow > 0) { slow--; if (slow % 3) return; }
  if (game.mode === 'fight') {
    if (!game.duo) cpu();
    if (!game.practice && --clock <= 0) {
      const a = F[0].hp / F[0].c.hp, b = F[1].hp / F[1].c.hp;
      endRound(a === b ? -1 : a > b ? 0 : 1);
    }
  } else for (const f of F) Object.assign(f.in, { dir: 0, block: false, crouch: false, jump: false, guard: false });
  update(F[0]); update(F[1]); separate(); updateShots();
  F.forEach(limbFx);
}
const playing = () => game.mode === 'fight' || game.mode === 'intro' || game.mode === 'ko';

/* ---------- online lockstep ---------- */
const online = { on: false, me: 0, match: 0, frame: 0, sent: 0, delay: 4, inbox: [new Map(), new Map()], stall: 0, host: false, ready: false };
let friend = 0;
const link = createLink({
  status: t => $('netmsg').textContent = t,
  code: c => { $('roomcode').textContent = c; $('share').hidden = false; },
  open: () => { $('netmsg').textContent = 'Connected! Starting…'; if (!online.host) link.send({ t: 'hello', p: game.p1 }); },
  data: m => {
    if (m.t === 'hello' && online.host) { friend = m.p | 0; setTimeout(hostStart, 700); }
    else if (m.t === 'start' && !online.host) beginOnline(m);
    else if (m.t === 'in' && m.match >= online.match) { if (m.match === online.match) online.inbox[1 - online.me].set(m.n, m.m); }
    else if (m.t === 'again' && online.host && game.mode === 'over') hostStart();
    else if (m.t === 'sync' && !online.host && m.match === online.match) { online.theirs.set(m.n, m.s); correct(); }
    else if (m.t === 'bye') leaveOnline('Your friend left the match.');
  },
  lost: () => leaveOnline('Connection to your friend was lost.'),
});
function hostStart() {
  if (!link.open) return;
  const delay = Math.max(3, Math.min(14, Math.ceil((link.rtt || 100) / 2 / 16.67) + 2));
  const msg = { t: 'start', match: online.match + 1, p1: game.p1, p2: friend, stage: pickStage(), delay };
  link.send(msg); beginOnline(msg);
}
function beginOnline(m) {
  Object.assign(online, { on: true, me: online.host ? 0 : 1, match: m.match, frame: 0, sent: m.delay, delay: m.delay, stall: 0 });
  online.inbox = [new Map(), new Map()]; online.mine = new Map(); online.theirs = new Map();
  for (let n = 0; n < m.delay; n++) { online.inbox[0].set(n, 0); online.inbox[1].set(n, 0); }
  game.duo = true; game.practice = false; game.p1 = m.p1; game.p2 = m.p2; acc = 0;
  startMatch(m.stage);
}
function netTick() {
  if (online.sent <= online.frame + online.delay) {
    const n = online.sent++, mask = sampleInput(0, false); endSample();
    online.inbox[online.me].set(n, mask); link.send({ t: 'in', match: online.match, n, m: mask });
  }
  const a = online.inbox[0].get(online.frame), b = online.inbox[1].get(online.frame);
  if (a === undefined || b === undefined) { if (++online.stall === 45) banner('WAITING FOR FRIEND…', 1500); return false; }
  online.stall = 0;
  online.inbox[0].delete(online.frame); online.inbox[1].delete(online.frame); online.frame++;
  step([a, b]);
  settle();
  return true;
}
/* keep the two games identical even across different browsers: round off tiny maths differences,
   and every half second let the guest take the host's numbers */
function settle() {
  for (const f of F) for (const k of ['x', 'y', 'z', 'ang', 'vx', 'vy', 'vz', 'hp', 'meter']) f[k] = Math.round(f[k] * 1e4) / 1e4;
  if (online.frame % 30) return;
  const now = F.map(f => [f.x, f.z, f.hp, f.meter]);
  if (online.me === 0) link.send({ t: 'sync', match: online.match, n: online.frame, s: now });
  else { online.mine.set(online.frame, now); correct(); }
}
function correct() {
  for (const [n, theirs] of online.theirs) {
    const mine = online.mine.get(n);
    if (!mine) continue;
    F.forEach((f, i) => ['x', 'z', 'hp', 'meter'].forEach((k, j) => { f[k] += theirs[i][j] - mine[i][j]; }));
    for (const later of online.mine) if (later[0] > n) later[1].forEach((v, i) => v.forEach((_, j) => { v[j] += theirs[i][j] - mine[i][j]; }));
    online.theirs.delete(n); online.mine.delete(n);
  }
}
function leaveOnline(msg) {
  const was = online.on || !$('online').hidden;
  online.on = false; online.host = false; link.close();
  if (!was) return;
  if (game.mode !== 'menu') { timers = []; wins = [0, 0]; preview(); }
  show('online'); $('roomcode').textContent = ''; $('share').hidden = true; $('netmsg').textContent = msg || '';
}

let last = performance.now(), acc = 0, paused = false;
const coarse = matchMedia('(pointer:coarse)').matches;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(100, now - last); last = now;
  if (Math.abs(dt - 16.67) < 4) dt = 16.67; // steady 60 fps: no doubled or skipped frames
  acc += dt;
  const portrait = coarse && innerHeight > innerWidth;
  menuPad();
  while (acc >= 16.6) {
    acc = Math.max(0, acc - 16.67);
    if (online.on) { if (game.mode !== 'over' && game.mode !== 'menu' && !netTick()) { acc = 0; break; } if (game.mode === 'over') { stage.update(++ticks); updateFx(); endSample(); } }
    else if (!paused && !portrait) { const m = playing() ? [sampleInput(0, game.duo), game.duo ? sampleInput(1, true) : null] : null; endSample(); step(m); }
  }
  for (const f of F) {
    syncModel(f);
    const glow = f.flash ? 0xff4020 : (f.safe || f.protect) && Math.floor(now / 90) % 2 ? 0x2a5a99 : raging(f) && !f.rageUsed ? 0x550a05 : 0;
    f.m.mats.forEach(m => m.emissive.setHex(glow));
  }
  updateCamera(); hud();
  renderer.render(scene, camera);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 300));

/* ---------- input devices ---------- */
let usingPad = false;
function showControls() { document.body.classList.toggle('touch', coarse && !usingPad && !pads().length); }
addEventListener('gamepadconnected', e => { usingPad = true; showControls(); unlock(); banner('CONTROLLER CONNECTED', 1100); });
addEventListener('gamepaddisconnected', () => { usingPad = pads().length > 0; showControls(); });
addEventListener('touchstart', () => { document.body.classList.add('touch'); }, { passive: true });
onKeys(e => { unlock(); if (e.code === 'Escape' || e.code === 'Enter' && !e.target.closest?.('button')) togglePause(); });

/* touch stick and buttons */
const stick = $('stick'), knob = $('knob');
let sid = null;
function setDirs(n) { for (const k of ['l', 'r', 'u', 'd']) touchSet(B[k], !!n[k]); }
function stickMove(e) {
  const r = stick.getBoundingClientRect();
  let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(x, y), max = r.width * .36;
  if (d > max) { x *= max / d; y *= max / d; }
  knob.style.transform = `translate(${x}px,${y}px)`;
  const t = r.width * .14;
  setDirs({ l: x < -t, r: x > t, u: y < -t * 1.3, d: y > t * 1.3 });
}
stick.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; stick.setPointerCapture(sid); stickMove(e); });
stick.addEventListener('pointermove', e => { if (e.pointerId === sid) stickMove(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(ev, e => {
  if (e.pointerId !== sid) return; sid = null; knob.style.transform = ''; setDirs({});
});
document.querySelectorAll('[data-b]').forEach(el => {
  const bit = B[el.dataset.b];
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); touchSet(bit, true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { el.classList.remove('on'); touchSet(bit, false); });
});
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchend', unlock);
document.addEventListener('pointerdown', unlock);

/* full screen (PC, Android, iPad) */
const root = document.documentElement;
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsCan = !!(root.requestFullscreen || root.webkitRequestFullscreen);
function toggleFull() {
  if (!fsCan) return;
  const r = fsOn() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
  r?.catch?.(() => banner('CLICK WITH THE MOUSE FOR FULL SCREEN', 1800));
}
document.querySelectorAll('.fs').forEach(b => { b.hidden = !fsCan; b.onclick = toggleFull; });
addEventListener('dblclick', e => { e.preventDefault(); if (!coarse && e.target === $('c')) toggleFull(); });
document.addEventListener('fullscreenchange', () => setTimeout(resize, 100));

/* controller in menus: d-pad moves, A selects, B goes back, Start pauses */
let focusEl = null;
function menuPad() {
  const n = padNav();
  if (n.start) return togglePause();
  const scr = [...document.querySelectorAll('.screen')].find(x => !x.hidden);
  if (!scr) { focusEl?.classList.remove('gp'); focusEl = null; return; }
  if (!usingPad && (n.up || n.down || n.left || n.right || n.a)) { usingPad = true; showControls(); }
  if (!usingPad) return;
  const list = [...scr.querySelectorAll('button')].filter(x => x.offsetParent);
  const set = el => { focusEl?.classList.remove('gp'); focusEl = el; el?.classList.add('gp'); el?.scrollIntoView({ block: 'nearest' }); };
  if (!list.includes(focusEl) || !focusEl.classList.contains('gp')) set(scr.querySelector('.go') && !scr.querySelector('.go').hidden ? scr.querySelector('.go') : list[0]);
  const dx = n.right ? 1 : n.left ? -1 : 0, dy = n.down ? 1 : n.up ? -1 : 0;
  if ((dx || dy) && focusEl) {
    const c = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x, y] = c(focusEl);
    let best = null, score = 1e9;
    for (const el of list) {
      const [ex, ey] = c(el), along = (ex - x) * dx + (ey - y) * dy, side = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
      if (along > 8 && along + side * 2.5 < score) { score = along + side * 2.5; best = el; }
    }
    if (best) set(best);
  }
  if (n.a) focusEl?.click();
  if (n.b) scr.querySelector('.backbtn')?.click();
}

/* ---------- menus ---------- */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id);
  $('ui').hidden = !(id === null || id === 'paused');
}
function renderRoster() {
  $('roster').innerHTML = ROSTER.map((c, i) => `<button class="card${i === game.p1 ? ' sel' : ''}" data-i="${i}" style="--c:#${c.top === 0x24182e ? '9b4dff' : c.top.toString(16).padStart(6, '0')}"><b>${c.name}</b><span>${c.style}</span></button>`).join('');
  $('roster').querySelectorAll('button').forEach(b => b.onclick = () => { game.p1 = +b.dataset.i; renderRoster(); preview(); });
}
function preview() { game.p2 = (game.p1 + 1) % ROSTER.length; setStage(STAGES[Math.max(0, stagePick - 1)].id); spawn(); game.mode = 'menu'; }
$('stage').onclick = () => { stagePick = (stagePick + 1) % (STAGES.length + 1); $('stage').textContent = 'Stage: ' + (stagePick ? STAGES[stagePick - 1].name : 'Random'); preview(); };
$('how').onclick = () => show('help');
function togglePause() {
  if (!$('paused').hidden) { paused = false; show(null); }
  else if (playing() && $('ui').hidden === false) { paused = !online.on; $('resume').textContent = 'Resume'; $('pausetitle').textContent = online.on ? 'MENU' : 'PAUSED'; show('paused'); }
}
/* two players on one computer */
function renderP2() {
  $('roster2').innerHTML = ROSTER.map((c, i) => `<button class="card${i === game.p2 ? ' sel' : ''}" data-j="${i}" style="--c:#${c.top === 0x24182e ? '9b4dff' : c.top.toString(16).padStart(6, '0')}"><b>${c.name}</b><span>${c.style}</span></button>`).join('');
  $('roster2').querySelectorAll('button').forEach(b => b.onclick = () => { game.p2 = +b.dataset.j; const at = b.dataset.j; renderP2(); spawn(); focusEl = null; $('roster2').children[at].focus(); });
  const n = pads().length;
  $('padinfo').textContent = n >= 2 ? 'Two controllers found: one each.' : n === 1 ? 'One controller found: it is Player 2. Player 1 uses the keyboard.' : 'No controller seen yet (press a button on it). Both can share the keyboard.';
}
$('versus').onclick = () => { game.duo = true; game.practice = false; renderP2(); spawn(); show('duo'); };
addEventListener('gamepadconnected', () => { if (!$('duo').hidden) renderP2(); });
$('duogo').onclick = () => { unlock(); game.duo = true; game.practice = false; startMatch(); };
/* online */
$('net').onclick = () => { game.duo = false; $('netmsg').textContent = ''; $('roomcode').textContent = ''; $('share').hidden = true; show('online'); };
$('create').onclick = () => { unlock(); online.host = true; online.match = 0; $('roomcode').textContent = ''; link.host(); };
$('join').onclick = () => { unlock(); online.host = false; online.match = 0; $('roomcode').textContent = ''; $('share').hidden = true; link.join($('code').value); };
$('share').onclick = () => {
  const url = location.origin + location.pathname + '?room=' + $('roomcode').textContent;
  if (navigator.share) navigator.share({ title: 'Fight me in Iron Ring', url }).catch(() => {});
  else navigator.clipboard?.writeText(url).then(() => $('netmsg').textContent = 'Link copied. Send it to your friend.');
};
$('duoback').onclick = $('netback').onclick = () => { online.on = false; online.host = false; link.close(); game.duo = false; show('menu'); preview(); };
$('back').onclick = () => show('menu');
document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
  game.diff = +b.dataset.d;
  document.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('sel', x === b));
});
function go(practice) {
  unlock(); game.practice = practice; game.duo = false;
  const others = ROSTER.map((_, i) => i).filter(i => i !== game.p1);
  game.p2 = others[Math.random() * others.length | 0];
  startMatch();
}
$('fight').onclick = () => go(false);
$('practice').onclick = () => go(true);
$('again').onclick = () => {
  if (!online.on) return startMatch();
  if (online.host) hostStart(); else { link.send({ t: 'again' }); $('result').textContent = 'Waiting for host…'; }
};
$('tomenu').onclick = $('quit').onclick = () => {
  if (online.on) { link.send({ t: 'bye' }); online.on = false; online.host = false; link.close(); }
  game.duo = false; timers = []; paused = false; wins = [0, 0]; show('menu'); preview();
};
$('pause').onclick = togglePause;
$('resume').onclick = () => { paused = false; show(null); };
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound: Off' : 'Sound: On'; };
document.addEventListener('visibilitychange', () => { if (document.hidden && !online.on && (game.mode === 'fight' || game.mode === 'intro')) { paused = true; show('paused'); } });

resize(); renderRoster(); showControls(); show('menu'); preview();
const invite = new URLSearchParams(location.search).get('room');
if (invite) { $('code').value = invite.toUpperCase().slice(0, 5); show('online'); $('netmsg').textContent = 'Pick Join to enter your friend\'s room.'; }
requestAnimationFrame(frame);
window.__g = { game, online, link, get frameNo() { return online.frame; }, setStage, startMove, get shots() { return shots; }, freeze: v => paused = v, get F() { return F; }, press, wins: () => wins };
