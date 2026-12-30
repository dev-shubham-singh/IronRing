import * as THREE from 'three';
/* anime-style articulated fighter: smooth tapered limbs, big eyes, ink outline */
const ramp = new THREE.DataTexture(new Uint8Array([125,125,125,255, 205,205,205,255, 255,255,255,255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toon = color => new THREE.MeshToonMaterial({ color, gradientMap: ramp });
export const ink = new THREE.MeshBasicMaterial({ color: 0x0a0610, side: THREE.BackSide });
export function outline(root, w = .028) {
  const list = [];
  root.traverse(o => { if (o.isMesh && !o.userData.noInk) list.push(o); });
  for (const m of list) {
    m.geometry.computeBoundingBox();
    const size = m.geometry.boundingBox.getSize(new THREE.Vector3()), mid = m.geometry.boundingBox.getCenter(new THREE.Vector3());
    const l = new THREE.Mesh(m.geometry, ink);
    l.scale.set(1 + w / Math.max(size.x, .03), 1 + w / Math.max(size.y, .03), 1 + w / Math.max(size.z, .03));
    l.position.set(mid.x * (1 - l.scale.x), mid.y * (1 - l.scale.y), mid.z * (1 - l.scale.z));
    l.userData.noInk = true; m.add(l);
  }
}
/* lathe from [radius, y] pairs */
const loft = (pts, mat, seg = 16) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat);
const limb = (len, r1, bulge, r2, mat) => {
  const g = new THREE.Group();
  g.add(loft([[0, -len - r2 * .7], [r2 * .8, -len - r2 * .35], [r2, -len], [r2 * 1.12, -len * .75], [bulge, -len * .34], [r1 * 1.02, -len * .08], [r1, 0], [r1 * .75, r1 * .6], [0, r1 * .8]], mat));
  return g;
};
const ball = (r, mat) => new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const capsule = (r, l, mat) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), mat);

export function buildModel(c, alt) {
  const skin = toon(c.skin), top = toon(alt ? c.trim : c.top), pants = toon(c.pants), hair = toon(c.hair), trim = toon(alt ? c.top : c.trim);
  const fem = !!c.fem, big = c.scale > 1.05;
  const bulk = big ? 1.25 : fem ? .84 : 1;
  const root = new THREE.Group(), tip = new THREE.Group(), body = new THREE.Group();
  root.add(tip); tip.add(body);
  const flap = [];

  const hips = loft(fem ? [[0,-.13],[.1,-.11],[.17,-.02],[.13,.09],[.105,.15],[0,.15]] : [[0,-.13],[.1,-.11],[.145*bulk,-.02],[.13*bulk,.09],[.12*bulk,.15],[0,.15]], pants);
  hips.scale.x = .8; body.add(hips);
  const belt = loft([[.128*bulk,.07],[.14*bulk,.09],[.14*bulk,.13],[.125*bulk,.15]], trim); belt.scale.x = .84; belt.userData.noInk = true; body.add(belt);

  const torso = new THREE.Group(); torso.position.y = .1; body.add(torso);
  const chest = loft(fem
    ? [[0,0],[.108,.02],[.11,.12],[.145,.26],[.175,.36],[.17,.46],[.13,.53],[.055,.56],[0,.57]]
    : [[0,0],[.125*bulk,.02],[.135*bulk,.13],[.19*bulk,.3],[.235*bulk,.42],[.215*bulk,.5],[.13*bulk,.55],[.06,.58],[0,.58]], top, 20);
  chest.scale.x = .72; torso.add(chest);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.085, .022, 8, 20), trim); collar.rotation.x = Math.PI / 2; collar.position.y = .555; collar.userData.noInk = true; torso.add(collar);

  const neck = loft([[0,.52],[.058,.53],[.052,.66],[0,.67]], skin); torso.add(neck);
  const head = new THREE.Group(); head.position.y = .64; head.scale.setScalar(1.17); torso.add(head);
  // pointed anime jaw
  const skull = loft([[0,.015],[.04,.028],[.088,.07],[.12,.13],[.128,.18],[.112,.24],[.072,.28],[0,.295]], skin, 22); skull.position.x = .012; head.add(skull);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.012, .035, 6), skin); nose.position.set(.138, .125, 0); nose.rotation.z = -1.9; head.add(nose);

  const flat = col => new THREE.MeshBasicMaterial({ color: col });
  const white = flat(0xffffff), dark = flat(0x1a0d14), iris = flat(c.eye), lip = flat(0x8c3a3a);
  const deco = (mesh, x, y, z, sx = 1, sy = 1, sz = 1) => { mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.userData.noInk = true; head.add(mesh); return mesh; };
  for (const z of [-.052, .052]) {
    const a = Math.atan2(z, .12), x = .012 + Math.cos(a) * .115, zz = Math.sin(a) * .124;
    const eye = new THREE.Group(); eye.position.set(x, .158, zz); eye.rotation.y = -a; head.add(eye);
    const add = (m, px, py, pz, sx, sy, sz) => { m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.userData.noInk = true; eye.add(m); return m; };
    add(ball(.033, white), 0, 0, 0, .3, fem ? 1.12 : .9, 1);
    add(ball(.022, iris), .008, -.002, -Math.sign(z) * .003, .3, fem ? 1.3 : 1.12, 1);
    add(ball(.011, dark), .014, -.002, -Math.sign(z) * .003, .3, 1.4, 1);
    add(ball(.007, white), .018, .011, Math.sign(z) * .006, .5, 1, 1);
    add(box(.008, .012, .07, dark), .008, fem ? .036 : .03, 0, 1, 1, 1).rotation.x = Math.sign(z) * -.12;
    add(box(.008, fem ? .007 : .014, .07, hair), .004, .064, 0, 1, 1, 1).rotation.x = Math.sign(z) * -(fem ? .12 : .34);
  }
  deco(box(.006, .008, .036, lip), .12, .075, 0);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(.142, 20, 12, 0, Math.PI * 2, 0, Math.PI * .52), hair);
  cap.position.set(-.004, .178, 0); cap.rotation.z = .42; head.add(cap);
  const lock = (x, y, z, len, r, rz, rx = 0, mat = hair) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz);
    const m = loft([[0,-len*.12],[r*.7,0],[r,len*.2],[r*.55,len*.62],[0,len]], mat, 7); m.scale.x = .62; g.add(m); head.add(g); return g;
  };
  const tail = (x, y, z, len, r, rz, mat = hair, rx = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz);
    g.add(loft([[0,-len],[r*.5,-len*.75],[r,-len*.35],[r*.65,-len*.08],[r*.4,0],[0,.01]], mat, 10)); head.add(g);
    flap.push({ g, base: rz, k: 1 }); return g;
  };
  const fringe = (n, len, r, sweep, mat = hair) => { for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5; lock(.095 - Math.abs(u) * .045, .272, u * .2, len * (1 - Math.abs(u) * .3), r, -2.45 + sweep * u, -u * .9, mat); } };
  const h = c.hairStyle;
  if (h === 'flame') { fringe(4, .1, .03, .4); for (let i = 0; i < 6; i++) lock(.05 - i * .042, .29 - i * .016, (i % 2 ? .045 : -.045) * (i ? 1 : 0), .19 + (i % 3) * .035, .058, .35 + i * .26, (i % 2 ? .25 : -.25), i % 3 === 2 ? trim : hair); }
  else if (h === 'ponytail') { fringe(5, .13, .032, .3); tail(-.11, .28, 0, .62, .085, -.7); for (const z of [-.12, .12]) tail(.035, .2, z, .25, .022, -.05); const tie = ball(.045, trim); tie.position.set(-.11, .285, 0); head.add(tie); }
  else if (h === 'mohawk') { for (let i = 0; i < 7; i++) lock(.09 - i * .042, .29 - Math.abs(i - 2) * .014, 0, .14, .048, -.25 + i * .24); const beard = loft([[0,-.07],[.045,-.02],[.075,.05],[.05,.085],[0,.09]], hair, 8); beard.position.set(.075, .02, 0); beard.scale.x = .6; head.add(beard); }
  else if (h === 'topknot') { fringe(4, .11, .028, -.5); const k = ball(.07, hair); k.position.set(-.05, .32, 0); head.add(k); const band = new THREE.Mesh(new THREE.TorusGeometry(.134, .016, 6, 24), trim); band.rotation.x = Math.PI / 2; band.position.y = .215; head.add(band); for (const z of [-.03, .03]) tail(-.14, .215, z, .42, .024, -1.1, trim); }
  else if (h === 'windswept') { for (let i = 0; i < 7; i++) lock(.085 - i * .032, .275 - i * .012, ((i % 3) - 1) * .065, .2, .05, 1.15 + i * .09, ((i % 3) - 1) * -.45); fringe(3, .11, .03, .2); for (const z of [-.04, .04]) { const s = tail(-.09, .0, z, .6, .04, -1.15, trim); flap[flap.length - 1].k = 1.6; } const wrap = new THREE.Mesh(new THREE.TorusGeometry(.078, .034, 8, 18), trim); wrap.rotation.x = Math.PI / 2; wrap.position.y = .01; head.add(wrap); }
  else if (h === 'twintails') { fringe(6, .125, .028, .2); for (const z of [-.12, .12]) { tail(-.04, .275, z, .6, .068, -.3, hair, z > 0 ? -.3 : .3); const bow = ball(.035, trim); bow.position.set(-.04, .28, z); head.add(bow); } }
  else if (h === 'long') { fringe(5, .17, .034, .5); for (const z of [-.085, -.03, .03, .085]) tail(-.085, .25, z, .55, .058, -.28); const mask = loft([[.092,.03],[.128,.085],[.135,.11]], trim, 22); mask.position.x = .012; head.add(mask); }
  else { fringe(5, .12, .03, .35); for (let i = 0; i < 5; i++) { const b = ball(.052 - i * .006, hair); b.position.set(-.13 - i * .035, .17 - i * .085, 0); head.add(b); } const halo = new THREE.Mesh(new THREE.TorusGeometry(.13, .012, 8, 30), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); halo.rotation.x = Math.PI / 2; halo.position.y = .41; halo.userData.noInk = true; head.add(halo); }

  const arms = {}, legs = {};
  for (const [k, z] of [['l', -1], ['r', 1]]) {
    const sz = fem ? .2 : .255 * bulk;
    const up = limb(.3, .072 * bulk, .082 * bulk, .05 * bulk, skin); up.position.set(0, .46, z * sz);
    const sleeve = loft([[.086*bulk,-.11],[.098*bulk,-.02],[.085*bulk,.05],[.05*bulk,.085],[0,.095]], top); up.add(sleeve);
    const fore = limb(.27, .052 * bulk, .066 * bulk, .038 * bulk, skin); fore.position.y = -.3;
    const band = loft([[.05*bulk,-.27],[.058*bulk,-.25],[.06*bulk,-.17],[.052*bulk,-.155]], trim); fore.add(band);
    const fist = new THREE.Group(); fist.position.y = -.31; fore.add(fist);
    const palm = capsule(.052 * bulk, .035, skin); fist.add(palm);
    const glove = capsule(.056 * bulk, .012, trim); glove.position.set(-.004, .012, 0); fist.add(glove);
    up.add(fore); torso.add(up); arms[k] = { up, fore };

    const th = limb(.45, .105 * bulk, .112 * bulk, .066 * bulk, pants); th.position.set(0, -.02, z * (fem ? .095 : .112 * bulk));
    const sh = limb(.42, .07 * bulk, .082 * bulk, .046 * bulk, pants); sh.position.y = -.45;
    const cuff = loft([[.052*bulk,-.43],[.075*bulk,-.39],[.068*bulk,-.31],[.055*bulk,-.3]], trim); sh.add(cuff);
    const foot = new THREE.Group(); foot.position.y = -.43; sh.add(foot);
    const shoe = capsule(.052 * bulk, .14, top); shoe.rotation.z = Math.PI / 2; shoe.position.set(.06, -.015, 0); shoe.scale.z = 1.1; foot.add(shoe);
    const sole = box(.22, .025, .105 * bulk, dark); sole.position.set(.06, -.062, 0); foot.add(sole);
    th.add(sh); body.add(th); legs[k] = { th, sh, foot };
  }
  for (const z of [-.06, .06]) {
    const g = new THREE.Group(); g.position.set(-.1, .1, z);
    g.add(loft([[0,-.38],[.04,-.3],[.028,-.05],[.014,0],[0,0]], trim, 6)); g.children[0].scale.x = .4; body.add(g); flap.push({ g, base: -.3, k: 1.3 });
  }
  outline(root);
  root.traverse(o => { if (o.isMesh && o.material !== ink) o.castShadow = true; });
  root.scale.setScalar(c.scale);
  return { root, tip, body, torso, head, arms, legs, flap, mats: [skin, top, pants, hair, trim] };
}

export function applyPose(f) {
  const p = f.pose, m = f.m;
  m.body.position.set(p.x, p.y - .98, 0);
  m.tip.position.set(0, .98, 0); m.tip.rotation.z = p.fall + p.flip;
  m.torso.rotation.set(p.roll, p.twist * .65, p.lean);
  m.body.rotation.y = p.twist * .35;
  m.head.rotation.set(-p.roll * .6, -p.twist * .45, p.head - p.lean * .3);
  for (const [k, z] of [['l', -1], ['r', 1]]) {
    const a = m.arms[k], l = m.legs[k];
    a.up.rotation.set(-z * (.13 + p[k + 'Sx']), 0, p[k + 'S']); a.fore.rotation.z = p[k + 'E'];
    l.th.rotation.set(-z * p[k + 'Hx'], 0, p[k + 'H']); l.sh.rotation.z = p[k + 'K'];
    // keep the foot flat when grounded, point the toes when the leg is raised
    const free = Math.min(1, Math.max(0, (Math.abs(p[k + 'H']) - .6) / .8));
    l.foot.rotation.z = -(p[k + 'H'] + p[k + 'K'] + p.fall) * (1 - free) - .75 * free;
  }
}
