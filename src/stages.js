import * as THREE from 'three';
import { toon, outline } from './model.js';
export const STAGES = [
  { id: 'falls', name: 'Waterfall' }, { id: 'space', name: 'Outer Space' }, { id: 'volcano', name: 'Volcano' },
  { id: 'sakura', name: 'Sakura Shrine' }, { id: 'city', name: 'Neon City' },
];
export const ARENA = 6.2;
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const flat = (color, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, o));
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sky = stops => canvasTex(4, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => l.addColorStop(p, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); });

export function buildStage(id, scene, lights) {
  seed = 7;
  const group = new THREE.Group(), tick = [], textures = [];
  scene.add(group);
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; };
  const rock = (r, color) => new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), toon(color));
  const around = (n, radius, fn, off = 0) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + off; fn(Math.cos(a) * radius, Math.sin(a) * radius, a, i); } };
  const floor = (color, edge, rings, y = 0) => {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + .6, ARENA + .2, .5, 56), [toon(edge), toon(color), toon(edge)]);
    f.receiveShadow = true; add(f, 0, -.25 + y, 0);
    for (const [r, c] of rings) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + .07, 72), flat(c)); ring.rotation.x = -Math.PI / 2; add(ring, 0, .006, 0); }
  };
  const drifting = (n, color, size, vy, sway, spread = 12, top = 7) => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - .5) * spread * 2; pos[i * 3 + 1] = rnd() * top; pos[i * 3 + 2] = (rnd() - .5) * spread * 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    add(new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: .9, depthWrite: false })));
    tick.push(t => { for (let i = 0; i < n; i++) { pos[i * 3 + 1] += vy; pos[i * 3] += Math.sin(t * .02 + i) * sway; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = top; if (pos[i * 3 + 1] > top) pos[i * 3 + 1] = 0; } g.attributes.position.needsUpdate = true; });
  };
  const light = (hemiSky, hemiGround, sun, a, b) => { lights.hemi.color.set(hemiSky); lights.hemi.groundColor.set(hemiGround); lights.sun.color.set(sun); lights.a.color.set(a); lights.b.color.set(b); };

  if (id === 'falls') {
    scene.background = sky([[0, '#3f8fe0'], [.55, '#bfe8ff'], [1, '#d8f4e8']]); scene.fog = new THREE.Fog(0xbfe4ee, 20, 52);
    light(0xdff4ff, 0x41603a, 0xfff1d0, 0x66ffcc, 0x66ccff);
    floor(0x8d9a86, 0x5b665a, [[2, 0x6f7d6a], [ARENA, 0xe8f6ff]]);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(30, 48), toon(0x2aa7b8)); pool.rotation.x = -Math.PI / 2; add(pool, 0, -.45, 0);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 64), flat(0xd6fbff, { transparent: true, opacity: .5 })); r.rotation.x = -Math.PI / 2; add(r, 0, -.44, 0); tick.push(t => { const u = ((t * .006 + i / 4) % 1); r.scale.setScalar(ARENA + .5 + u * 7); r.material.opacity = .55 * (1 - u); }); }
    const water = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#7fd4f0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(255,255,255,${.25 + rnd() * .6})`; const x = rnd() * w, y = rnd() * h; g.fillRect(x, y, 1 + rnd() * 3, 14 + rnd() * 50); g.fillRect(x, y - h, 1, 60); } });
    water.wrapS = water.wrapT = THREE.RepeatWrapping; textures.push(water);
    tick.push(() => { water.offset.y += .022; });
    around(26, 18, (x, z, a, i) => { const h = 6 + rnd() * 4; for (let k = 0; k < 3; k++) { const r = rock(2.6 - k * .35, [0x5d6b62, 0x6f7f70, 0x4f5d58][(i + k) % 3]); r.rotation.set(rnd(), rnd() * 3, rnd()); add(r, x * (1 + k * .03), k * h / 3, z * (1 + k * .03)); } const cap = rock(1.7, 0x3f8f4a); cap.scale.y = .45; add(cap, x, h - .6, z); });
    for (const [a, w] of [[-Math.PI / 2, 4.6], [-.55, 2.2], [3.5, 2.6], [1.35, 3]]) {
      const x = Math.cos(a) * 15.4, z = Math.sin(a) * 15.4;
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(w, 9), flat(0xffffff, { map: water, transparent: true, opacity: .93, side: THREE.DoubleSide }));
      add(fall, x, 4, z); fall.lookAt(0, 4, 0);
      for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1), flat(0xffffff, { transparent: true, opacity: .55, depthWrite: false })); const u = (i / 8 - .5) * w; add(m, x * .96 - Math.sin(a) * u, 0, z * .96 + Math.cos(a) * u); tick.push(t => { const s = .7 + Math.sin(t * .11 + i * 1.7) * .3; m.scale.set(s, s * .7, s); }); }
    }
    around(9, 10.5, (x, z) => { const r = rock(.5 + rnd() * .5, 0x66756a); r.rotation.set(rnd(), rnd(), rnd()); outline(r); add(r, x, -.3, z); }, .3);
    drifting(90, 0xffffff, .07, -.008, .004);
  } else if (id === 'space') {
    scene.background = sky([[0, '#02010a'], [.5, '#14093a'], [.8, '#3a1460'], [1, '#05030f']]); scene.fog = null;
    light(0x9db4ff, 0x301a50, 0xeef0ff, 0x8a5cff, 0x2fd3ff);
    floor(0x2a3352, 0x1a2038, [[1.4, 0x6a7bff], [3.6, 0x3b4a80], [ARENA, 0x6ff2ff]]);
    const under = new THREE.Mesh(new THREE.ConeGeometry(ARENA, 4, 24), toon(0x232a44)); under.rotation.x = Math.PI; add(under, 0, -2.5, 0);
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, e = rnd() * 1.6 - .5, r = 40; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: .16 })));
    tick.push(() => { stars.rotation.y += .0004; });
    const planet = (r, c1, c2, x, y, z) => { const tex = canvasTex(64, 128, (g, w, h) => { for (let j = 0; j < h; j += 6) { g.fillStyle = rnd() < .5 ? c1 : c2; g.fillRect(0, j, w, 8); } }); textures.push(tex); const p = add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshToonMaterial({ map: tex })), x, y, z); tick.push(() => { p.rotation.y += .002; }); return p; };
    const saturn = planet(4.2, '#e8a867', '#b86b4a', -7, 4.5, -27); const ring = new THREE.Mesh(new THREE.RingGeometry(5.4, 7.4, 64), flat(0xffe0b0, { side: THREE.DoubleSide, transparent: true, opacity: .7 })); ring.rotation.x = -1.3; ring.rotation.y = .3; add(ring, -7, 4.5, -27);
    planet(2, '#4fa8ff', '#2e6fd0', 16, 5, -18); planet(1.2, '#ff7ab0', '#b0407a', 20, 3, 14); planet(3, '#63e6c0', '#2a9a90', -14, 2, 22);
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = 9 + rnd() * 9, y = -2 + rnd() * 6, m = rock(.25 + rnd() * .7, 0x6a5f7a); outline(m, .05); add(m, Math.cos(a) * d, y, Math.sin(a) * d); tick.push(t => { m.rotation.x += .004; m.rotation.y += .006; m.position.y = y + Math.sin(t * .012 + i) * .4; }); }
    const comet = new THREE.Mesh(new THREE.CylinderGeometry(.01, .12, 5, 6), flat(0xbfe8ff)); comet.rotation.z = -1.2; add(comet);
    tick.push(t => { const u = (t % 420) / 420; comet.position.set(-30 + u * 60, 10 - u * 8, -24); });
  } else if (id === 'volcano') {
    scene.background = sky([[0, '#12040a'], [.45, '#5a1010'], [.75, '#d8481a'], [1, '#2a0804']]); scene.fog = new THREE.Fog(0x4a1208, 16, 46);
    light(0xffb088, 0x701800, 0xffd0a0, 0xff5a1a, 0xff2a00);
    floor(0x3a2a2c, 0x1d1214, [[2, 0x7a2a14], [ARENA, 0xff7a1a]]);
    const lava = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ff5a08'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.fillStyle = ['#ffd23f', '#ff8a10', '#a81c04', '#5a0e04'][i % 4]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 18, 3 + rnd() * 9, rnd() * 3, 0, 7); g.fill(); } });
    lava.wrapS = lava.wrapT = THREE.RepeatWrapping; lava.repeat.set(6, 6); textures.push(lava);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(32, 48), flat(0xffffff, { map: lava })); sea.rotation.x = -Math.PI / 2; add(sea, 0, -.45, 0);
    tick.push(t => { lava.offset.x += .0009; lava.offset.y = Math.sin(t * .01) * .04; });
    const peak = (x, z, r, h) => { add(new THREE.Mesh(new THREE.CylinderGeometry(r * .18, r, h, 9, 1, true), toon(0x2a1618)), x, h / 2 - .6, z); add(new THREE.Mesh(new THREE.CircleGeometry(r * .19, 9).rotateX(-Math.PI / 2), flat(0xffd23f)), x, h - .65, z); for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), flat(0x2b1a1c, { transparent: true, opacity: .7, depthWrite: false })); add(s); tick.push(t => { const u = (t * .002 + i / 10) % 1; s.position.set(x + Math.sin(i * 3 + u * 4) * u * 2, h + u * 6, z); s.scale.setScalar(.4 + u * 2); s.material.opacity = .75 * (1 - u); }); } };
    peak(-6, -22, 9, 7); peak(19, -9, 6, 5); peak(-21, 8, 7, 6); peak(8, 22, 8, 6);
    around(22, 14, (x, z) => { const h = 1 + rnd() * 3.5, m = new THREE.Mesh(new THREE.ConeGeometry(.6 + rnd(), h, 5), toon(0x24131a)); add(m, x * (1 + rnd() * .2), h / 2 - .5, z * (1 + rnd() * .2)); });
    drifting(180, 0xffa030, .09, .02, .006);
  } else if (id === 'sakura') {
    scene.background = sky([[0, '#4a3a8c'], [.45, '#e8769c'], [.7, '#ffc27a'], [1, '#ffe2b0']]); scene.fog = new THREE.Fog(0xf0a890, 18, 48);
    light(0xffe0ee, 0x6a4a3a, 0xffd2a0, 0xff7ab0, 0xffb347);
    floor(0xb98a5e, 0x7a5236, [[1.6, 0x9a6c46], [3.8, 0x9a6c46], [ARENA, 0xc4303a]]);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(32, 48), toon(0x6f9a58)); ground.rotation.x = -Math.PI / 2; add(ground, 0, -.45, 0);
    const torii = (x, z, s) => { const g = new THREE.Group(); const red = toon(0xc4303a), blk = toon(0x2a1a20); const part = (geo, m, px, py) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, 0); g.add(q); }; for (const px of [-2, 2]) part(new THREE.CylinderGeometry(.22, .26, 4.4, 10), red, px, 2.2); part(new THREE.BoxGeometry(6, .32, .5), blk, 0, 4.55); part(new THREE.BoxGeometry(5.4, .26, .42), red, 0, 4.25); part(new THREE.BoxGeometry(4.6, .22, .3), red, 0, 3.4); outline(g, .05); g.position.set(x, -.4, z); g.scale.setScalar(s); g.lookAt(0, -.4, 0); group.add(g); };
    torii(0, -12, 1.05); torii(13, 4, .8);
    around(14, 13, (x, z, a, i) => { const g = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18, .34, 2.6, 7), toon(0x4a2c2a)); trunk.position.y = 1.3; trunk.rotation.z = (rnd() - .5) * .4; g.add(trunk); for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.8 + rnd() * .7, 1), toon([0xffa6c9, 0xff86b4, 0xffc4dc][k % 3])); b.position.set((rnd() - .5) * 2.6, 2.6 + rnd() * 1.6, (rnd() - .5) * 2.6); g.add(b); } g.position.set(x * (1 + rnd() * .25), -.4, z * (1 + rnd() * .25)); group.add(g); }, .22);
    for (const [x, z, s] of [[-12, -24, 11], [14, -22, 8], [-26, 6, 9], [20, 18, 10]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(s, s * .8, 24), toon(0x7a5a98)); add(m, x, s * .4 - 1, z); const cap = new THREE.Mesh(new THREE.ConeGeometry(s * .3, s * .24, 24), toon(0xfff2f6)); add(cap, x, s * .8 - 1 - s * .11, z); }
    add(new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16), flat(0xfff0c8, { fog: false })), 9, 5, -30);
    drifting(220, 0xffc0da, .11, -.012, .01);
  } else {
    scene.background = new THREE.Color(0x140c24); scene.fog = new THREE.Fog(0x140c24, 14, 34);
    light(0xbfd4ff, 0x3a2030, 0xfff0dd, 0xff3d7f, 0x2fd3ff);
    floor(0x2b2340, 0x1c1430, [[2, 0x6b4fb0], [ARENA, 0xff3d7f], [ARENA + .4, 0x2fd3ff]]);
    around(16, 9.5, (x, z, a, i) => { add(new THREE.Mesh(new THREE.BoxGeometry(.35, 3.2, .35), toon(0x1c1430)), x, 1.6, z); add(new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), flat(i % 2 ? 0x2fd3ff : 0xff9a3c)), x, 3.35, z); });
    const win = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#1d1434'; g.fillRect(0, 0, w, h); for (let x = 6; x < w - 6; x += 10) for (let y = 6; y < h - 6; y += 9) if (rnd() < .45) { g.fillStyle = ['#ffd66b', '#6be4ff', '#ff6ba8'][rnd() * 3 | 0]; g.fillRect(x, y, 5, 4); } });
    textures.push(win);
    around(40, 18, (x, z, a) => { const h = 3 + rnd() * 7, b = add(new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), flat(0xffffff, { map: win })), x, h / 2 - .5, z); b.rotation.y = -a; });
    drifting(120, 0x9fd8ff, .05, -.09, 0);
  }
  return {
    update: t => tick.forEach(fn => fn(t)),
    dispose() {
      scene.remove(group);
      group.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.side !== THREE.BackSide && m.dispose()); });
      textures.forEach(t => t.dispose());
    },
  };
}
