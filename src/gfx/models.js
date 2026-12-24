// 절차 생성 캐릭터: 부품을 하나의 스킨 메시로 합쳐 개체당 드로콜 1회로 그린다.
import * as THREE from 'three';
import { vnoise, clamp, smooth, lerp, TAU, rng } from '../core/util.js';
import { shade, mix } from './textures.js';
import { FAC } from '../data/factions.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...(Array.isArray(s) ? s : [s, s, s])));
const _c = new THREE.Color(), _c2 = new THREE.Color(), _v = V(0, 0, 0), _n = V(0, 0, 0);
export { M4, V, limb };
export class GB { // geometry builder
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.si = []; this.sw = []; this.m = []; this.pat = []; this.sway = []; this.i = []; this.nv = 0; }
  // o: {c 색, c2 위쪽 색, b 뼈, wf(pos)->[[뼈,무게]..], shine, emi, pat, cf(pos,color)}
  add(geo, mat, o = {}) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, nm = new THREE.Matrix3().getNormalMatrix(mat || new THREE.Matrix4());
    geo.computeBoundingBox(); const bb = geo.boundingBox, base = this.nv;
    const A = _c.set(o.c || '#888').clone(), B = _c2.set(o.c2 || o.c || '#888').clone();
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k); const t = (bb.max.y - bb.min.y) > 1e-5 ? (_v.y - bb.min.y) / (bb.max.y - bb.min.y) : 1;
      if (mat) _v.applyMatrix4(mat); _n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize();
      if (o.nf) _n.copy(o.nf(_v)); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      let r = lerp(A.r, B.r, t), g = lerp(A.g, B.g, t), b = lerp(A.b, B.b, t);
      if (!o.c2 && !o.flat) { const ao = .72 + .28 * t; r *= ao; g *= ao; b *= ao; }
      if (o.cf) { const q = o.cf(_v, [r, g, b]); r = q[0]; g = q[1]; b = q[2]; }
      this.c.push(r, g, b); if (o.uvf) this.uv.push(...o.uvf(U.getX(k), U.getY(k))); else this.uv.push(U ? U.getX(k) * (o.us || 1) : 0, U ? U.getY(k) * (o.vs || 1) : 0);
      const w = o.wf ? o.wf(_v) : [[o.b || 0, 1]];
      for (let j = 0; j < 4; j++) { this.si.push(w[j] ? w[j][0] : 0); this.sw.push(w[j] ? w[j][1] : 0); }
      this.m.push(o.shine || 0, o.emi || 0); this.pat.push(o.pat || 0); this.sway.push(o.sway ? o.sway * (o.swayFn ? o.swayFn(_v) : 1) : 0);
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) this.i.push(base + geo.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    this.nv += P.count; return this;
  }
  build(skin) {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aMat', this.m, 2);
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); f('skinWeight', this.sw, 4); }
    else { f('uv', this.uv, 2); f('aPat', this.pat, 1); f('aSway', this.sway, 1); }
    g.setIndex(this.i); return g;
  }
}
// 기본 도형
export const cyl = (rt, rb, h, s = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
export const sph = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cone = (r, h, s = 10) => new THREE.ConeGeometry(r, h, s);
export const tor = (r, t, a = 6, b = 16, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
export const lathe = (pts, s = 16) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s);
function limb(rt, rb, h) { const g = new THREE.CapsuleGeometry(1, 1, 3, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i); const t = clamp((y + 1.5) / 3, 0, 1), r = lerp(rb, rt, t); p.setXYZ(i, p.getX(i) * r, y > .5 ? h / 2 + (y - .5) * r : y < -.5 ? -h / 2 + (y + .5) * r : y * h, p.getZ(i) * r); } g.computeVertexNormals(); return g; }
function blade(len, w, curve = 0, tip = .2, th = .018, widen = 0) { // z 방향 칼날
  const s = new THREE.Shape(), n = 10, f = t => curve * t * t * len, ww = t => (w * (1 + widen * t)) * (t > 1 - tip ? Math.sqrt(Math.max(0, (1 - t) / tip)) : 1);
  s.moveTo(-w / 2, 0); for (let i = 1; i <= n; i++) { const t = i / n; s.lineTo(f(t) - w / 2 + (w - ww(t)) * .15, t * len); }
  for (let i = n - 1; i >= 0; i--) { const t = i / n; s.lineTo(f(t) - w / 2 + ww(t), t * len); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .6, bevelSize: th * .5, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -th / 2);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))); return g; // 폭=y, 길이=z, 두께=x
}
// ── 인체 ──
const HB = { hip: 0, chest: 1, head: 2, uaL: 3, laL: 4, uaR: 5, laR: 6, ulL: 7, llL: 8, ulR: 9, llR: 10, wR: 11, wL: 12, cape: 13, hair: 14 };
const HPOS = [[0, .92, 0], [0, 1.08, 0], [0, 1.44, 0], [.215, 1.36, 0], [.255, 1.09, 0], [-.215, 1.36, 0], [-.255, 1.09, 0], [.09, .88, 0], [.1, .49, .01], [-.09, .88, 0], [-.1, .49, .01], [-.27, .84, .03], [.27, .84, .03], [0, 1.36, -.12], [0, 1.6, -.1]];
const HPAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 6, 4, 1, 2];
function weapon(g, w, C, glow, acc) {
  const R_ = HPOS[11], L_ = HPOS[12], steel = glow ? mix('#aab4c0', glow, .6) : '#a8b0ba', e = glow ? .3 : .02;
  const at = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
  const r = (geo, q, rot, o, left) => g.add(geo, M4(at(left ? L_ : R_, q), rot), { b: left ? 12 : 11, ...o });
  const grip = (len, left, col = '#3a2418') => { r(cyl(.017, .017, len, 6), [0, 0, -len / 2 + .05], [Math.PI / 2, 0, 0], { c: col }, left); };
  if (w === 'sword') { grip(.2); r(blade(.92, .052, 0, .14), [0, 0, .09], [0, 0, 0], { c: steel, flat: 1, shine: 1, emi: e }); r(box(.035, .17, .035), [0, 0, .075], [0, 0, 0], { c: acc, shine: .8 }); r(sph(.028, 8, 6), [0, 0, -.16], [0, 0, 0], { c: acc, shine: .8 }); r(box(.012, .16, .02), [0, -.09, -.18], [0, 0, 0], { c: '#b03030' }); }
  else if (w === 'dao') { grip(.28); r(blade(.95, .105, .13, .2, .022, .55), [0, 0, .1], [0, 0, 0], { c: steel, flat: 1, shine: 1, emi: e }); r(cyl(.062, .062, .025, 10), [0, 0, .09], [Math.PI / 2, 0, 0], { c: acc, shine: .8 }); r(box(.012, .02, .3), [0, .075, .5], [0, 0, 0], { c: acc, shine: .8 }); r(box(.012, .2, .03), [0, -.1, -.23], [0, 0, 0], { c: '#c03028' }); }
  else if (w === 'bigdao') { grip(.5); r(blade(1.25, .15, .12, .22, .03, .7), [0, 0, .16], [0, 0, 0], { c: glow ? steel : '#7d8090', flat: 1, shine: 1, emi: e }); r(box(.05, .24, .05), [0, 0, .14], [0, 0, 0], { c: acc, shine: .8 }); for (let i = 0; i < 5; i++) r(cone(.035, .11, 4), [0, .11 + i * .024, .4 + i * .16], [0, 0, 0], { c: '#5a5a68', shine: .8 }); }
  else if (w === 'spear') { r(cyl(.018, .018, 1.7, 6), [0, 0, .1], [Math.PI / 2, 0, 0], { c: '#5a3420', flat: 1 }); r(blade(.34, .075, 0, .75), [0, 0, .95], [0, 0, 0], { c: steel, flat: 1, shine: 1, emi: e }); r(sph(.055, 8, 6), [0, 0, .92], [0, 0, 0], { c: '#c02a24' }); }
  else if (w === 'staff') { r(cyl(.022, .024, 1.55, 7), [0, 0, .12], [Math.PI / 2, 0, 0], { c: '#6a4a2a', flat: 1 }); r(tor(.075, .018, 6, 14), [0, 0, .95], [0, Math.PI / 2, 0], { c: acc, shine: .8, emi: .1 }); r(sph(.042, 8, 6), [0, 0, .95], [0, 0, 0], { c: glow || acc, emi: .7, flat: 1 }); }
  else if (w === 'hammer') { grip(.6); r(box(.13, .13, .26), [0, 0, .32], [0, Math.PI / 2, 0], { c: '#5a5e66', shine: .7 }); }
  else if (w === 'fan') { const s = new THREE.CircleGeometry(.36, 14, Math.PI * .1, Math.PI * .8); s.rotateY(Math.PI / 2); s.rotateX(Math.PI / 2); const col = mix('#f4f6fa', C[1], .12); for (const q of [-.006, .006]) { const h = s.clone(); if (q > 0) { h.scale(-1, 1, 1); } r(h, [q, 0, .02], [0, 0, 0], { c: col, flat: 1, emi: glow ? .4 : .08, cf: (p, c) => { const k = Math.sin(Math.atan2(p.y - R_[1], p.z - R_[2]) * 34) > .3 ? .78 : 1; return c.map(v => v * k); } }); } const h2 = s.clone(); h2.scale(-1, 1, 1); h2.index.array.reverse(); r(h2, [.01, 0, .02], [0, 0, 0], { c: col, flat: 1, emi: glow ? .4 : .08 }); r(cyl(.014, .014, .16, 6), [0, 0, -.02], [Math.PI / 2, 0, 0], { c: acc }); }
  else if (w === 'dagger') for (const l of [0, 1]) { r(cyl(.015, .015, .12, 6), [0, 0, 0], [Math.PI / 2, 0, 0], { c: '#2c2018' }, l); r(blade(.34, .05, .1, .5, .014), [0, 0, .06], [0, 0, 0], { c: steel, flat: 1, shine: 1, emi: e }, l); r(tor(.026, .008, 5, 10), [0, 0, -.08], [0, Math.PI / 2, 0], { c: acc, shine: .8 }, l); }
  else if (w === 'claw') for (const l of [0, 1]) { r(box(.09, .07, .1), [0, 0, 0], [0, 0, 0], { c: '#3a3238', shine: .6 }, l); for (let i = -1; i < 2; i++) r(blade(.32, .03, .25, .7, .01), [i * .035, 0, .05], [0, 0, 0], { c: glow ? steel : '#d8c8c8', flat: 1, shine: 1, emi: e }, l); }
  else if (w === 'fist') for (const l of [0, 1]) { r(sph(.075, 8, 7), [0, 0, 0], [0, 0, 0], { c: acc, shine: .8, emi: glow ? .5 : .05 }, l); r(cyl(.062, .055, .13, 9), [l ? -.004 : .004, .11, 0], [0, 0, 0], { c: C[1], shine: .5 }, l); }
  else if (w === 'bow') { const b = tor(.5, .017, 5, 18, Math.PI * .8); r(b, [0, 0, -.32], [0, Math.PI / 2, 0], { c: '#6a3e1e', flat: 1 }, 1); g.add(b, M4([L_[0], L_[1], L_[2] - .32], [-Math.PI * .4, -Math.PI / 2, 0]), { c: '#7a4a22', b: 12, flat: 1 }); r(cyl(.004, .004, .95, 4), [0, 0, -.17], [0, 0, 0], { c: '#e8e0d0' }, 1); g.add(cyl(.05, .04, .5, 8), M4([-.08, 1.24, -.17], [0, 0, .5]), { c: '#5a3a22', b: 1 }); }
}
function human(s) {
  const g = new GB(), [c1, c2, c3] = s.c, skin = s.skin || '#e0b088', f = s.female, body = s.body;
  const golem = body === 'golem', sh = f ? .9 : 1;
  if (golem) return golemGeo(s);
  const arm = body === 'armor', robe = body === 'robe' || body === 'monk', cloth = c1, W = f ? .92 : 1;
  // 다리
  for (const [x, u, l] of [[.09, 7, 8], [-.09, 9, 10]]) {
    g.add(limb(.088 * W, .066, .3), M4([x, .7, 0]), { c: robe ? mix(c2, '#222222', .3) : c2, b: u });
    g.add(limb(.066, .05, .28), M4([x * 1.08, .3, .005]), { c: arm ? mix(c2, '#777777', .35) : c2, b: l, shine: arm ? .5 : 0 });
    g.add(limb(.062, .056, .12), M4([x * 1.1, .15, .01]), { c: '#2a1e18', b: l });
    g.add(sph(.075, 9, 6), M4([x * 1.1, .055, .05], [0, 0, 0], [.85, .72, 1.6]), { c: '#241a15', b: l });
    if (arm) { g.add(cyl(.076, .062, .25, 8), M4([x * 1.08, .32, .012]), { c: c1, c2: shade(c1, 1.5), b: l, shine: .9 }); g.add(sph(.05, 8, 6), M4([x * 1.08, .48, .055]), { c: c3, b: l, shine: .9 }); }
  }
  // 몸통
  const tor_ = lathe([[.001, .84], [.145 * W, .86], [.15 * W, .95], [f ? .125 : .15, 1.04], [.175 * W, 1.18], [.19 * W, 1.28], [.17 * W, 1.37], [.08, 1.43], [.05, 1.47], [.045, 1.52]], 16);
  const tw = p => { const t = smooth(.95, 1.12, p.y); return [[0, 1 - t], [1, t]]; };
  g.add(tor_, M4([0, 0, 0], [0, 0, 0], [1, 1, .7]), { c: shade(cloth, .82), c2: shade(cloth, 1.15), wf: tw, cf: (p, c) => p.y > 1.42 ? (_c.set(skin), [_c.r, _c.g, _c.b]) : c });
  if (f) for (const x of [.065, -.065]) g.add(sph(.072, 10, 8), M4([x, 1.235, .085], [0, 0, 0], [1, 1, .8]), { c: cloth, b: 1 });
  // 옷깃
  if (body !== 'monk') for (const q of [1, -1]) g.add(box(.045, .34, .018), M4([q * .052, 1.27, .118], [-.12, 0, q * .36]), { c: body === 'rag' ? c2 : c3, b: 1 });
  g.add(cyl(.158 * W, .162 * W, .085, 16), M4([0, .98, 0], [0, 0, 0], [1, 1, .76]), { c: c2, c2: shade(c2, 1.4), b: 0 });
  g.add(box(.075, .07, .02), M4([0, .98, .125]), { c: c3, b: 0, shine: .9 });
  // 치마/도포 자락
  const skirt = (y0, y1, r0, r1, col, col2, pleat = .012, tear = 0) => {
    const n = 26, m = 7, geo = new THREE.CylinderGeometry(1, 1, 1, n, m, true), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), r = lerp(r0, r1, Math.pow(t, .85)) + Math.sin(a * 9) * pleat * (t + .2); let y = lerp(y0, y1, t); if (tear && t > .9) y += Math.abs(Math.sin(a * 5.5)) * tear; const slit = Math.pow(Math.max(0, Math.cos(a)), 20) * t * .06; p.setXYZ(i, Math.sin(a) * r, y + slit, Math.cos(a) * r * .8); }
    geo.computeVertexNormals();
    const wf = p => { const t = smooth(y0, y1 - .1, p.y), q = smooth(.08, -.08, p.x), k = t * .8, low = smooth(.5, .2, p.y) * .55; return [[0, 1 - k], [7, k * (1 - q)], [9, k * q * (1 - low)], [10, k * q * low]].map(w => w); };
    const side = p => { const t = clamp((y0 - p.y) / (y0 - y1), 0, 1), k = t * .78, q = smooth(-.1, .1, p.x); return [[0, 1 - k], [7, k * q], [9, k * (1 - q)]]; };
    g.add(geo, null, { c: col2 || shade(col, .7), c2: col, wf: side });
    const inn = geo.clone(); inn.index.array.reverse(); inn.scale(.985, 1, .985); const nn = inn.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    g.add(inn, null, { c: shade(col, .32), wf: side });
    return side;
  };
  if (robe) { const w = skirt(1, .1, .155 * W, body === 'monk' ? .27 : .31, c1, shade(c1, .62)); const hem = tor(1, .022, 5, 26); hem.rotateX(Math.PI / 2); const hr = body === 'monk' ? .275 : .315; g.add(hem, M4([0, .115, 0], [0, 0, 0], [hr, .9, hr * .8]), { c: c3, wf: w }); g.add(box(.09, .62, .012), M4([0, .66, .205], [-.13, 0, 0]), { c: c2, c2: shade(c2, 1.4), wf: w }); }
  else if (body === 'light') { skirt(1, .5, .155 * W, .235, c1); }
  else if (body === 'rag') { skirt(1, .42, .155, .24, c1, shade(c1, .5), .02, .13); const r = rng(3); for (let i = 0; i < 6; i++) g.add(box(.08, .07, .012), M4([r.range(-.1, .1), r.range(1.1, 1.3), .128], [0, 0, r() * 3]), { c: r.pick([c3, c2, '#8a7a5a']), b: 1 }); }
  else if (body === 'fur') { skirt(1, .46, .16, .27, c1); const r = rng(5); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU * 2; g.add(cone(.034, .13, 5), M4([Math.sin(a) * (.15 + r() * .05), 1.39 + r() * .05 - (i > 32 ? .05 : 0), Math.cos(a) * (.115 + r() * .04)], [Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9]), { c: shade(c2, 1 + r() * .8), b: 1 }); g.add(cone(.026, .09, 4), M4([Math.sin(a) * .262, .465, Math.cos(a) * .208], [Math.PI, 0, 0]), { c: shade(c2, 1 + r() * .7), wf: p => [[0, .4], [p.x > 0 ? 7 : 9, .6]] }); } }
  if (arm) {
    skirt(.98, .56, .16, .235, c2); const cu = lathe([[.155 * W, 1.0], [.17 * W, 1.05], [.2 * W, 1.18], [.212 * W, 1.28], [.185 * W, 1.38], [.1, 1.42]], 16);
    g.add(cu, M4([0, 0, 0], [0, 0, 0], [1, 1, .74]), { c: shade(c1, .7), c2: shade(c1, 1.2), b: 1, shine: .8, cf: (p, c) => c.map(v => v * (Math.sin(p.y * 105) > .1 ? 1.12 : .74)) });
    g.add(sph(.062, 10, 7), M4([0, 1.24, .145], [0, 0, 0], [1, 1, .45]), { c: c3, b: 1, shine: 1 });
    for (let i = 0; i < 7; i++) { const a = -1.95 + i * .65; g.add(box(.115, .25, .02), M4([Math.sin(a) * .2, .83, Math.cos(a) * .165], [-.17 * Math.cos(a), a, 0]), { c: shade(c1, .75), c2: shade(c1, 1.35), shine: .9, wf: p => [[0, .55], [p.x > 0 ? 7 : 9, .45]] }); }
  }
  if (body === 'monk') { g.add(box(.09, .5, .02), M4([-.02, 1.2, .135], [-.1, 0, .72]), { c: c2, b: 1 }); g.add(box(.09, .46, .02), M4([-.02, 1.2, -.13], [.1, 0, -.72]), { c: c2, b: 1 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.add(sph(.022, 6, 5), M4([Math.sin(a) * .125, 1.3 - Math.max(0, Math.cos(a)) * .12, Math.cos(a) * .12 + .03]), { c: '#6a3a1a', b: 1, shine: .7 }); } }
  // 팔
  for (const [q, u, l] of [[1, 3, 4], [-1, 5, 6]]) {
    const bare = body === 'monk' && q < 0;
    g.add(limb(.07 * sh, .056 * sh, .2), M4([q * .235, 1.235, 0], [0, 0, q * .13]), { c: bare ? skin : cloth, b: u });
    if (robe && !bare) { g.add(cyl(.066, .125, .26, 12, true), M4([q * .262, .97, .01], [0, 0, q * .06]), { c: shade(cloth, .8), c2: shade(cloth, 1.1), b: l }); g.add(cyl(.115, .06, .24, 12, true).scale(-1, 1, 1), M4([q * .262, .965, .01], [Math.PI, 0, -q * .06]), { c: shade(cloth, .35), b: l }); g.add(tor(.122, .012, 5, 12), M4([q * .268, .845, .01], [Math.PI / 2, 0, 0]), { c: c3, b: l }); }
    else g.add(limb(.056 * sh, .042 * sh, .19), M4([q * .264, .975, .01]), { c: bare ? skin : arm ? c2 : cloth, b: l });
    if (arm || body === 'light' || body === 'fur') g.add(cyl(.062, .05, .15, 9), M4([q * .265, .95, .01]), { c: arm ? c1 : c2, c2: shade(arm ? c1 : c2, 1.5), b: l, shine: arm ? 1 : .2 });
    g.add(sph(.046, 8, 7), M4([q * .27, .845, .025], [0, 0, 0], [.85, 1.15, 1]), { c: skin, b: l });
    if (arm) { g.add(sph(.115, 12, 7), M4([q * .245, 1.39, 0], [0, 0, -q * .3], [1.05, .72, 1.05]), { c: shade(c1, .85), c2: shade(c1, 1.25), b: u, shine: .8 }); g.add(tor(.108, .014, 5, 14), M4([q * .255, 1.355, 0], [Math.PI / 2, q * .3, 0]), { c: c3, b: u, shine: 1 }); g.add(sph(.095, 10, 6), M4([q * .262, 1.3, 0], [0, 0, 0], [1, .6, 1]), { c: c1, b: u, shine: 1 }); if (s.big) g.add(cone(.045, .22, 6), M4([q * .3, 1.5, 0], [0, 0, -q * .5]), { c: c3, b: u, shine: 1 }); }
  }
  // 머리
  const HY = 1.6, hd = p => p; const H = (geo, p, r, sc, o) => g.add(geo, M4([p[0], HY + p[1], p[2]], r, sc), { b: 2, ...o });
  H(sph(.128, 14, 11), [0, 0, .005], [0, 0, 0], [.92, 1.1, .98], { c: shade(skin, .88), c2: skin });
  H(sph(.03, 6, 5), [0, -.02, .128], [0, 0, 0], [.7, 1, .8], { c: skin }); for (const q of [1, -1]) { H(sph(.022, 6, 5), [q * .118, -.005, .0], [0, 0, 0], [.5, 1.2, .9], { c: skin }); H(sph(.02, 7, 5), [q * .046, .018, .112], [0, 0, 0], [1.15, .62, .5], { c: s.eye || '#f6f2ea', flat: 1, emi: s.eye ? 1 : 0 }); if (!s.eye) H(sph(.011, 6, 5), [q * .045, .017, .121], [0, 0, 0], [1, 1.1, .5], { c: '#1a100c', flat: 1 }); H(box(.05, .011, .012), [q * .047, .052, .117], [0, q * .25, q * (s.rank ? .28 : .08)], 1, { c: s.hairC || '#1c1410' }); }
  H(box(.04, .009, .01), [0, -.066, .116], [0, 0, 0], 1, { c: f ? '#c04848' : '#8a4a3a' });
  const hair = s.hairC || '#1c1512', hat = s.hat;
  const capH = (k = 1, y = .018) => H(new THREE.SphereGeometry(.14 * k, 14, 9, 0, TAU, 0, Math.PI * .56), [0, y, -.012], [-.32, 0, 0], [.96, 1.06, 1.02], { c: shade(hair, .8), c2: shade(hair, 1.9), shine: .3 });
  const longHair = (len, w = .2) => { const h = new THREE.CylinderGeometry(.1, w * .5, len, 9, 4); g.add(h, M4([0, HY - len / 2 + .04, -.105], [.06, 0, 0], [1, 1, .5]), { c: shade(hair, .8), c2: shade(hair, 1.7), wf: p => { const t = smooth(HY, HY - len, p.y); return [[2, 1 - t], [14, t]]; }, shine: .3 }); };
  if (hat === 'bald') { if (body === 'monk') for (let i = 0; i < 6; i++) H(sph(.009, 5, 4), [(i % 2 - .5) * .035, .132 - (i >> 1) * .008, .05 - (i >> 1) * .025], [0, 0, 0], 1, { c: '#8a5a48' }); }
  if (['topknot', 'band', 'crown', 'hair', 'wild'].includes(hat)) { capH(); }
  if (hat === 'topknot' || hat === 'crown') { H(sph(.05, 9, 7), [0, .165, -.02], [0, 0, 0], [1, 1.15, 1], { c: hair, shine: .3 }); H(cyl(.032, .04, .03, 9), [0, .135, -.02], [0, 0, 0], 1, { c: c3, shine: .9 }); if (robe) longHair(.42, .16); }
  if (hat === 'crown') { H(cyl(.055, .042, .1, 8, false), [0, .19, -.015], [0, 0, 0], 1, { c: c3, shine: 1, emi: .12 }); for (let i = 0; i < 5; i++) { const a = -1 + i * .5; H(cone(.016, .09, 5), [Math.sin(a) * .052, .27, Math.cos(a) * .05 - .015], [0, 0, 0], 1, { c: c3, shine: 1, emi: .15 }); } H(box(.17, .012, .012), [0, .18, -.015], [0, 0, 0], 1, { c: c3, shine: 1 }); }
  if (hat === 'band') { H(cyl(.137, .137, .035, 16, true), [0, .068, -.004], [-.12, 0, 0], [.95, 1, 1.02], { c: c3 }); H(box(.03, .24, .01), [.03, -.03, -.16], [.2, 0, .2], 1, { c: c3, b: 14 }); H(box(.03, .2, .01), [-.02, -.01, -.16], [.25, 0, -.2], 1, { c: c3, b: 14 }); H(sph(.05, 8, 6), [0, .15, -.05], [0, 0, 0], 1, { c: hair }); }
  if (hat === 'hair') { longHair(.62, .24); H(sph(.056, 9, 7), [0, .15, -.05], [.3, 0, 0], [1.35, .8, 1], { c: hair, shine: .4 }); H(tor(.045, .014, 6, 12), [0, .2, -.05], [0, .3, 0], 1, { c: hair, shine: .4 }); for (const q of [1, -1]) { H(limb(.018, .012, .16), [q * .112, -.07, .05], [0, 0, 0], 1, { c: hair }); } H(sph(.02, 7, 6), [.1, .1, .03], [0, 0, 0], 1, { c: c3, emi: .3 }); H(cyl(.005, .005, .2, 4), [0, .15, -.06], [0, 0, 1.2], 1, { c: c3, shine: 1 }); }
  if (hat === 'wild') { const r = rng(9); for (let i = 0; i < 16; i++) { const a = r() * TAU; H(cone(.035, .17 + r() * .1, 5), [Math.sin(a) * .1, .05 + r() * .06, Math.cos(a) * .09 - .03], [Math.cos(a) * 1.1 - .5, 0, -Math.sin(a) * 1.4], 1, { c: hair }); } longHair(.45, .24); }
  if (hat === 'gat') { capH(.98); H(cone(.31, .17, 18), [0, .135, 0], [0, 0, 0], 1, { c: s.straw || '#8a6c3a', c2: '#c8a868', cf: (p, c) => { const k = Math.sin(Math.atan2(p.x, p.z) * 26) > 0 ? .84 : 1.06; return c.map(v => v * k); } }); H(cone(.29, .05, 18), [0, .05, 0], [Math.PI, 0, 0], 1, { c: '#3a2a18' }); }
  if (hat === 'cap') { H(cyl(.135, .142, .09, 14), [0, .09, -.01], [-.1, 0, 0], 1, { c: c2 }); H(sph(.02, 6, 5), [0, .145, 0], [0, 0, 0], 1, { c: c3 }); }
  if (hat === 'helm') { H(new THREE.SphereGeometry(.155, 14, 8, 0, TAU, 0, Math.PI * .5), [0, .03, -.005], [-.08, 0, 0], [1, 1.12, 1.05], { c: shade(c1, .9), c2: shade(c1, 1.25), shine: .8 }); H(tor(.152, .014, 6, 18), [0, .035, -.005], [Math.PI / 2 - .08, 0, 0], 1, { c: c3, shine: 1 }); for (const q of [1, -1]) H(box(.018, .14, .12), [q * .137, -.045, -.03], [0, 0, q * .1], 1, { c: c1, c2: shade(c1, 1.4), shine: 1 }); H(box(.23, .16, .02), [0, -.05, -.14], [.25, 0, 0], 1, { c: c1, shine: .9 }); H(cone(.022, .1, 6), [0, .24, -.01], [0, 0, 0], 1, { c: c3, shine: 1 }); H(sph(.055, 8, 6), [0, .27, -.06], [.5, 0, 0], [.6, 1.3, 1.6], { c: s.plume || '#b02a24', b: 2 }); if (s.big) for (const q of [1, -1]) H(cone(.028, .28, 7), [q * .13, .19, .03], [0, 0, -q * .75], 1, { c: c3, shine: 1 }); }
  if (hat === 'hood') { H(new THREE.SphereGeometry(.17, 14, 10, 0, TAU, 0, Math.PI * .72), [0, .01, -.028], [-.42, 0, 0], [1, 1.12, 1.1], { c: shade(c1, .7), c2: c1 }); H(box(.2, .085, .03), [0, -.065, .115], [.05, 0, 0], 1, { c: c2 }); }
  if (hat === 'mask') { capH(1.05); H(sph(.128, 12, 9), [0, -.005, .022], [0, 0, 0], [.95, 1.1, 1], { c: s.maskC || '#e8e0d0', shine: .5 }); for (const q of [1, -1]) { H(box(.05, .018, .02), [q * .048, .02, .142], [0, 0, q * .35], 1, { c: s.eye || '#ff3a1a', emi: 1, flat: 1 }); H(cone(.03, .2, 7), [q * .085, .17, .04], [.2, 0, -q * .45], 1, { c: c3, shine: .6 }); } H(box(.08, .02, .02), [0, -.085, .13], [0, 0, 0], 1, { c: '#3a0a0a' }); longHair(.4, .2); }
  if (hat === 'zhat') { capH(); H(cyl(.12, .135, .08, 12), [0, .11, 0], [0, 0, 0], 1, { c: '#1c1c28' }); H(cyl(.185, .185, .018, 14), [0, .075, 0], [0, 0, 0], 1, { c: '#1c1c28' }); H(sph(.028, 6, 5), [0, .165, 0], [0, 0, 0], 1, { c: '#c02a24' }); H(box(.062, .19, .006), [0, .0, .15], [-.1, 0, 0], 1, { c: '#f0d860', flat: 1, emi: .25 }); H(box(.012, .13, .008), [0, 0, .154], [-.1, 0, 0], 1, { c: '#b01a14', flat: 1 }); }
  if (s.beard) { const bc = s.beard > 1 ? '#e6e2da' : hair; H(cone(.055, s.beard > 1 ? .3 : .16, 8), [0, s.beard > 1 ? -.21 : -.15, .1], [Math.PI + .18, 0, 0], [1, 1, .55], { c: bc }); for (const q of [1, -1]) H(cone(.013, .1, 5), [q * .035, -.075, .122], [0, 0, q * 2.2], 1, { c: bc }); }
  if (s.beard > 1) { }
  if (s.tali) H(box(.07, .2, .006), [0, 0, .148], [-.1, 0, 0], 1, { c: '#f0d860', flat: 1, emi: .3 });
  // 망토
  if (s.cape) { const geo = new THREE.PlaneGeometry(.46, 1.12, 8, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = .5 - p.getY(i) / 1.12; p.setXYZ(i, x * (1 + t * .55), 1.4 - t * 1.14, -.15 - t * .2 - Math.cos(x * 24) * .018 * (t + .3) + x * x * .6); } geo.computeVertexNormals(); const wf = p => { const t = smooth(1.4, .9, p.y); return [[1, 1 - t], [13, t]]; }; const back = geo.clone(); back.index.array.reverse(); const nn = back.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); g.add(geo, null, { c: shade(s.cape, .4), wf }); g.add(back, null, { c: shade(s.cape, .72), c2: shade(s.cape, 1.1), wf, cf: (p, c) => (p.y < .33 ? (_c.set(c3), [_c.r, _c.g, _c.b]) : c) }); g.add(tor(.13, .028, 6, 16), M4([0, 1.41, -.01], [Math.PI / 2, 0, 0], [1.15, 1, 1]), { c: shade(s.cape, 1.25), b: 1 }); }
  if (s.weapon) weapon(g, s.weapon, s.c, s.glow, c3);
  return { geo: g.build(true), pos: HPOS, par: HPAR };
}
function golemGeo(s) {
  const g = new GB(), [c1, c2, c3] = s.c, st = p => (_c => _c)(p); const cf = (p, c) => { const k = .72 + .5 * vnoise(p.x * 9 + 5, p.y * 9 + p.z * 7, 4); return c.map(v => v * k); };
  const B = (x, y, z, p, b, c = c1, r = [0, 0, 0], o = {}) => { const q = new THREE.BoxGeometry(x, y, z, 2, 2, 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const l = Math.hypot(a.getX(i) / x, a.getY(i) / y, a.getZ(i) / z), k = l > .8 ? .84 : l > .68 ? .93 : 1; a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } q.computeVertexNormals(); g.add(q, M4(p, r), { c: shade(c, .65), c2: shade(c, 1.15), b, cf, ...o }); };
  B(.36, .2, .28, [0, .9, 0], 0, c2); B(.52, .46, .36, [0, 1.2, 0], 1); B(.2, .2, .05, [0, 1.24, .18], 1, c3, [0, 0, .78], { emi: .5 }); B(.27, .27, .27, [0, 1.62, .02], 2); B(.3, .07, .3, [0, 1.73, .02], 2, c2);
  for (const q of [1, -1]) { B(.06, .035, .03, [q * .06, 1.63, .155], 2, c3, [0, 0, 0], { emi: 1, cf: null }); B(.24, .24, .28, [q * .33, 1.38, 0], q > 0 ? 3 : 5, c2); B(.17, .3, .18, [q * .33, 1.2, 0], q > 0 ? 3 : 5); B(.22, .34, .24, [q * .33, .94, .02], q > 0 ? 4 : 6); B(.2, .15, .22, [q * .33, .74, .03], q > 0 ? 4 : 6, c2); B(.2, .4, .22, [q * .12, .68, 0], q > 0 ? 7 : 9); B(.22, .4, .25, [q * .13, .28, .01], q > 0 ? 8 : 10); B(.24, .11, .33, [q * .13, .06, .04], q > 0 ? 8 : 10, c2); }
  return { geo: g.build(true), pos: HPOS, par: HPAR };
}
// ── 네발짐승 ──
const QPAR = [-1, 0, 1, 0, 1, 1, 0, 0, 4, 5, 6, 7, 2];
function quad(s) {
  const g = new GB(), [c1, c2, c3] = s.c, k = s.kind, T = { w: { l: .95, h: .62, w: .19, leg: .05, hd: .15 }, g: { l: 1.15, h: .66, w: .24, leg: .075, hd: .2 }, b: { l: 1.15, h: .78, w: .37, leg: .125, hd: .23 }, o: { l: 1, h: .6, w: .3, leg: .07, hd: .21 } }[k];
  const { l, h, w, leg, hd } = T, z0 = -l * .4, z1 = l * .34, hy = h + (k === 'b' ? .08 : k === 'o' ? 0 : .17), hz = z1 + hd * 1.5 + .06;
  const pos = [[0, h, z0], [0, h, z1 * .5], [0, h + .06, z1 + .05], [0, h + .03, z0 - w * .7], [w * .6, h - .08, z1], [-w * .6, h - .08, z1], [w * .6, h - .06, z0], [-w * .6, h - .06, z0], [w * .6, h * .48, z1 + .02], [-w * .6, h * .48, z1 + .02], [w * .6, h * .5, z0 - .05], [-w * .6, h * .5, z0 - .05], [0, hy - hd * .3, hz]];
  _c.set(c1); const A = [_c.r, _c.g, _c.b]; _c.set(c2); const D = [_c.r, _c.g, _c.b];
  const fur = (p, c) => { const n = vnoise(p.x * 34 + 9, p.y * 14 + p.z * 30, 3); let q = c.map(v => v * (.76 + n * .46)); if (s.stripe) { const t = Math.sin(p.z * 34 + Math.sin(p.y * 13 + Math.abs(p.x) * 8) * 1.6); if (t > .5 && p.y > h * .55) q = D.map(v => v * .8); } if (s.spots) { if (vnoise(p.x * 15 + 30, p.y * 15 + p.z * 15, 8) > .7) q = D.map(v => v * .7); } if (p.y < h - w * .62 && !s.dark) q = q.map(v => Math.min(1, v * 1.3 + .05)); return q; };
  const body = new THREE.SphereGeometry(1, 22, 16), bp = body.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i); const t = z * .5 + .5, prof = k === 'w' ? lerp(.82, 1.12, t) : k === 'o' ? lerp(.8, 1.2, t) : lerp(1, 1.08, t); bp.setXYZ(i, x * w * prof, h + y * w * (k === 'b' ? 1 : 1.05) * prof + (k === 'o' || k === 'b' ? Math.sin(t * 3.1) * .05 : 0), lerp(z0 - w * .8, z1 + w * .95, t)); }
  body.computeVertexNormals(); const wf = p => { const t = smooth(z0, z1 * .8, p.z); return [[0, 1 - t], [1, t]]; };
  g.add(body, null, { c: shade(c1, .7), c2: shade(c1, 1.12), wf, cf: fur });
  // 목 + 머리
  g.add(limb(w * .62, w * .85, .2), M4([0, (h + hy) / 2 + .02, (z1 + hz) / 2 - .02], [.95, 0, 0]), { c: c1, b: 2, cf: fur });
  const H = (geo, p, r, sc, o) => g.add(geo, M4([p[0], hy + p[1], hz + p[2]], r, sc), { b: 2, ...o });
  H(sph(hd, 14, 10), [0, 0, 0], [0, 0, 0], [.92, .88, 1], { c: shade(c1, .85), c2: shade(c1, 1.12), cf: fur });
  const sn = { w: [.45, .9], g: [.62, .55], b: [.5, .7], o: [.55, .95] }[k];
  H(cyl(hd * sn[0] * .8, hd * sn[0] * 1.15, hd * sn[1] * 1.4, 10), [0, -hd * .22, hd * .75 + hd * sn[1] * .3], [Math.PI / 2, 0, 0], [1, 1, .8], { c: s.stripe ? '#f0e6d8' : shade(c1, 1.15) });
  H(sph(hd * .2, 7, 5), [0, -hd * .1, hd * .85 + hd * sn[1]], [0, 0, 0], 1, { c: '#1a1212', shine: .7 });
  g.add(box(hd * .62, hd * .15, hd * .85), M4([0, hy - hd * .62, hz + hd * .75]), { c: '#5a2020', b: 12 });
  for (const q of [1, -1]) { H(sph(hd * .115, 7, 5), [q * hd * .46, hd * .24, hd * .74], [0, 0, 0], 1, { c: s.eye || (k === 'w' ? '#ffd84a' : '#ffb030'), emi: s.eye ? 1 : .5, flat: 1 }); H(k === 'g' || k === 'b' ? sph(hd * .34, 8, 6) : cone(hd * .28, hd * .72, 6), [q * hd * .62, hd * .82, -hd * .1], [0, 0, -q * .25], [1, 1, .5], { c: shade(c1, .8) }); H(cone(hd * .07, hd * .32, 5), [q * hd * .25, -hd * .55, hd * 1.15], [Math.PI, 0, 0], 1, { c: '#f4eede' }); if (k === 'o') { H(cone(hd * .1, hd * .75, 6), [q * hd * .48, -hd * .1, hd * 1.35], [-.6, 0, -q * .5], 1, { c: '#f0e8d0', shine: .4 }); if (s.horn) H(cone(hd * .14, hd * 1.2, 7), [q * hd * .75, hd * .9, 0], [0, 0, -q * .8], 1, { c: '#d8ccb0' }); } if (s.big && k !== 'o') H(cone(hd * .12, hd * 1.1, 6), [q * hd * .4, hd * 1.15, -hd * .1], [-.5, 0, -q * .4], 1, { c: c3, emi: .4 }); }
  if (s.mane) { const r = rng(2); for (let i = 0; i < 40; i++) { const a = r() * TAU, z = r() * .3; g.add(cone(.06, .24 + r() * .12, 5), M4([Math.sin(a) * hd * .95, hy - .02 + Math.cos(a) * hd * .95, hz - .08 - z], [-Math.PI / 2 + Math.cos(a) * .9 - .2, 0, -Math.sin(a) * .9]), { c: shade(c3, .6), c2: c3, b: 2, emi: s.maneE || 0 }); } }
  for (let i = 0; i < 4; i++) { const p = pos[4 + i], q = pos[8 + i], bk = i > 1; g.add(limb(leg * (bk ? 1.9 : 1.55), leg * 1.05, h * .42), M4([p[0], (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [bk ? .12 : -.03, 0, 0]), { c: c1, b: 4 + i, cf: fur }); g.add(limb(leg * 1.05, leg * .8, h * .36), M4([q[0], q[1] * .52, q[2] + (bk ? .02 : 0)]), { c: k === 'o' ? c2 : shade(c1, .9), b: 8 + i, cf: fur }); g.add(sph(leg * 1.35, 8, 6), M4([q[0], leg * .8, q[2] + leg * .6], [0, 0, 0], [1, .7, 1.35]), { c: shade(c1, .6), b: 8 + i }); }
  if (k === 'w') g.add(limb(.075, .03, .4), M4([0, h - .1, z0 - w - .14], [.8, 0, 0]), { c: shade(c1, .8), b: 3, cf: fur }); else if (k === 'g') { g.add(limb(.04, .035, .55), M4([0, h + .02, z0 - w - .24], [1.35, 0, 0]), { c: c1, b: 3, cf: fur }); g.add(sph(.055, 7, 6), M4([0, h - .04, z0 - w - .54]), { c: s.mane ? c3 : c2, b: 3 }); } else g.add(sph(.07, 7, 6), M4([0, h + .05, z0 - w * .9]), { c: c1, b: 3 });
  if (s.armorC) g.add(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI * .48), M4([0, h + .02, 0], [0, 0, 0], [w * 1.12, w * 1.14, l * .5]), { c: shade(s.armorC, .7), c2: shade(s.armorC, 1.4), shine: 1, wf });
  return { geo: g.build(true), pos, par: QPAR };
}
// ── 맹금 ──
function bird(s) {
  const g = new GB(), [c1, c2, c3] = s.c, Y = 1.15; const pos = [[0, Y, 0], [0, Y + .1, .2], [.1, Y + .04, .02], [.52, Y + .06, .02], [-.1, Y + .04, .02], [-.52, Y + .06, .02], [0, Y, -.25]], par = [-1, 0, 0, 2, 0, 4, 0];
  g.add(sph(.17, 12, 9), M4([0, Y, 0], [.15, 0, 0], [.85, .85, 1.75]), { c: shade(c1, .8), c2: shade(c1, 1.2) });
  g.add(limb(.08, .1, .12), M4([0, Y + .1, .27], [.7, 0, 0]), { c: c1, b: 1 }); g.add(sph(.1, 10, 8), M4([0, Y + .17, .37]), { c: s.bat ? c1 : shade(c1, 1.25), b: 1 }); g.add(cone(.04, .15, 6), M4([0, Y + .145, .5], [Math.PI / 2 + .25, 0, 0]), { c: '#e0a030', b: 1 });
  for (const q of [1, -1]) {
    g.add(sph(.018, 6, 5), M4([q * .06, Y + .2, .44]), { c: s.eye || '#ffcc30', emi: .9, b: 1, flat: 1 }); if (s.bat) g.add(cone(.04, .14, 5), M4([q * .055, Y + .29, .34]), { c: c1, b: 1 });
    for (let k = 0; k < 9; k++) { const t = k / 8, x = .12 + t * .92, len = (.42 + .22 * Math.sin(t * 2.6)) * (s.bat ? .8 : 1), bone = x < .52 ? (q > 0 ? 2 : 4) : (q > 0 ? 3 : 5); const f = new THREE.SphereGeometry(1, 6, 5); g.add(f, M4([q * x, Y + .05 + k * .002, .02 - len * .42 + t * .06], [0, q * -t * .35, 0], [s.bat ? .09 : .068, .012, len * .55]), { c: k % 2 ? c1 : shade(c2, 1.15), b: bone }); }
    g.add(limb(.032, .045, .36), M4([q * .3, Y + .06, .05], [0, 0, Math.PI / 2]), { c: c1, b: q > 0 ? 2 : 4 }); g.add(limb(.016, .032, .42), M4([q * .74, Y + .06, .06], [0, 0, q > 0 ? Math.PI / 2 : -Math.PI / 2]), { c: c1, b: q > 0 ? 3 : 5 });
    g.add(limb(.018, .014, .14), M4([q * .07, Y - .2, -.05], [-.3, 0, 0]), { c: '#d09030' });
  }
  for (let k = -2; k < 3; k++) g.add(sph(1, 6, 5), M4([k * .05, Y, -.45], [0, -k * .16, 0], [.045, .012, s.long ? .4 : .24]), { c: k % 2 ? c2 : (s.long ? c3 : c1), b: 6 });
  return { geo: g.build(true), pos, par };
}
// ── 독충 ──
function bug(s) {
  const g = new GB(), [c1, c2, c3] = s.c, pos = [[0, .4, 0], [0, .42, -.2]], par = [-1, 0]; const sc = s.scorp;
  g.add(sph(.2, 12, 9), M4([0, .4, .08], [0, 0, 0], [1, .75, 1.1]), { c: shade(c1, .7), c2: shade(c1, 1.3), shine: .8 });
  if (!sc) g.add(sph(.32, 14, 11), M4([0, .5, -.38], [-.2, 0, 0], [1, .9, 1.15]), { c: shade(c1, .6), c2: shade(c1, 1.1), b: 1, shine: .7, cf: (p, c) => { const k = vnoise(p.x * 11 + 20, p.z * 11 + 20, 6); if (k > .62) { _c.set(c3); return [_c.r, _c.g, _c.b]; } return c; } });
  else { for (let i = 0; i < 6; i++) { const a = i / 5 * 2.2; g.add(sph(.13 - i * .012, 9, 7), M4([0, .42 + (1 - Math.cos(a)) * .42, -.2 - Math.sin(a) * .42]), { c: shade(c1, .8 + i * .08), b: 1, shine: .8 }); } g.add(cone(.05, .24, 7), M4([0, 1.05, -.36], [1.9, 0, 0]), { c: c3, b: 1, emi: .5 }); for (const q of [1, -1]) { g.add(limb(.05, .05, .24), M4([q * .24, .36, .38], [1.3, 0, q * .5]), { c: c1, shine: .8 }); g.add(sph(.12, 9, 7), M4([q * .3, .36, .58], [0, -q * .3, 0], [.7, .6, 1.4]), { c: c1, shine: .8 }); } }
  for (let i = 0; i < 4; i++) g.add(sph(.03, 6, 5), M4([(i % 2 ? 1 : -1) * (.05 + (i >> 1) * .06), .48, .27]), { c: s.eye || '#ff4030', emi: 1, flat: 1 });
  for (const q of [1, -1]) { if (!sc) g.add(cone(.028, .14, 5), M4([q * .06, .3, .3], [Math.PI, 0, 0]), { c: c3 }); for (let i = 0; i < 4; i++) { const a = -.75 + i * .5, b = pos.length; pos.push([q * .15, .4, .02 + a * .2]); par.push(0); const dx = q * Math.cos(a), dz = Math.sin(a); g.add(limb(.026, .034, .38), M4([q * .15 + dx * .2, .54, a * .2 + dz * .2], [0, -Math.atan2(dz, dx), 0]).multiply(M4([0, 0, 0], [0, 0, -Math.PI / 2 + .75])), { c: c2, b, shine: .6 }); g.add(limb(.014, .024, .6), M4([q * .15 + dx * .52, .33, a * .2 + dz * .52], [0, -Math.atan2(dz, dx), 0]).multiply(M4([0, 0, 0], [0, 0, .42])), { c: c1, b, shine: .6 }); } }
  return { geo: g.build(true), pos, par };
}
// ── 뱀/용 ──
function serpent(s) {
  const g = new GB(), [c1, c2, c3] = s.c, dr = s.dragon, n = dr ? 13 : 9, L = dr ? 3.9 : 2, pos = [], par = []; const Y = t => dr ? .9 + Math.sin(t * 5) * .3 + (1 - smooth(0, .35, t)) * .9 : .1 + Math.pow(1 - smooth(0, .4, t), 1.4) * .72, Z = t => dr ? 1.1 - t * L * .8 : .3 - t * L * .8 - (t < .25 ? 0 : 0), X = t => Math.sin(t * 7) * (dr ? .3 : .26) * smooth(.15, .5, t), Rr = t => (dr ? .24 : .115) * (Math.sin(Math.min(1, t * 3 + .5) * 1.57)) * (1 - smooth(.55, 1, t) * .88);
  for (let i = 0; i < n; i++) { const t = i / (n - 1); pos.push([X(t), Y(t), Z(t)]); par.push(i - 1); }
  const seg = 44, ra = 12, p = [], idx = [], uv = [], C = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => V(X(i / 23), Y(i / 23), Z(i / 23)))), fr = C.computeFrenetFrames(seg);
  for (let i = 0; i <= seg; i++) { const t = i / seg, c = C.getPoint(t), tg = C.getTangent(t), sx = V(0, 1, 0).cross(tg).normalize(), up = tg.clone().cross(sx); for (let j = 0; j <= ra; j++) { const a = j / ra * TAU, r = Rr(t) * (s.hood && t > .04 && t < .22 && Math.abs(Math.cos(a)) > .4 ? 1.75 : 1); p.push(c.x + (sx.x * Math.cos(a) + up.x * Math.sin(a)) * r, c.y + (sx.y * Math.cos(a) + up.y * Math.sin(a)) * r, c.z + (sx.z * Math.cos(a) + up.z * Math.sin(a)) * r); uv.push(j / ra, t); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ra; j++) { const a = i * (ra + 1) + j, b = a + ra + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const near = q => { let bi = 0, bd = 9; for (let i = 0; i < n - 1; i++) { const a = pos[i], b = pos[i + 1], ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((q.x - a[0]) * ab[0] + (q.y - a[1]) * ab[1] + (q.z - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0, 1), d = Math.hypot(q.x - a[0] - ab[0] * t, q.y - a[1] - ab[1] * t, q.z - a[2] - ab[2] * t); if (d < bd) { bd = d; bi = i + t; } } const i = Math.floor(bi), f = bi - i; return i >= n - 1 ? [[n - 1, 1]] : [[i, 1 - f], [i + 1, f]]; };
  g.add(geo, null, { c: c1, c2: c1, wf: near, shine: .5, cf: (q, c) => { const sc = Math.sin(q.z * 60 + Math.sin(q.x * 60)) * .5 + .5, band = Math.sin(q.z * 13) > .4 ? 1 : 0; let o = c.map(v => v * (.62 + sc * .55)); if (band) { _c.set(c2); o = [_c.r, _c.g, _c.b].map(v => v * (.7 + sc * .5)); } return o; } });
  const hy = Y(0), hz = Z(0), k = dr ? 1.9 : 1; const H = (ge, q, r, sc, o) => g.add(ge, M4([q[0] * k, hy + q[1] * k, hz + q[2] * k], r, Array.isArray(sc) ? sc.map(v => v * k) : sc * k), { b: 0, ...o });
  H(sph(.13, 12, 9), [0, .02, .08], [.1, 0, 0], [1, .72, 1.4], { c: shade(c1, .8), c2: shade(c1, 1.25), shine: .6 }); H(box(.13, .03, .17), [0, -.07, .17], [.25, 0, 0], 1, { c: '#a02a2a' });
  for (const q of [1, -1]) { H(sph(.026, 7, 5), [q * .085, .07, .17], [0, 0, 0], 1, { c: s.eye || '#ffd030', emi: 1, flat: 1 }); H(cone(.014, .1, 5), [q * .045, -.05, .24], [Math.PI, 0, 0], 1, { c: '#fff8e8' }); if (dr) { H(cone(.03, .34, 6), [q * .08, .2, -.06], [-.7, 0, -q * .25], 1, { c: c3, shine: .6 }); H(limb(.006, .01, .4), [q * .16, -.02, .28], [.4, 0, q * 1.1], 1, { c: c3, emi: .5 }); H(cone(.045, .2, 5), [q * .14, .03, -.05], [-1.2, 0, -q * .9], 1, { c: c3 }); } }
  if (dr) for (let i = 0; i < 26; i++) { const t = .03 + i / 27 * .92, c = C.getPoint(t); g.add(cone(.055, .28 * (1 - t * .6), 4), M4([c.x, c.y + Rr(t) + .05, c.z], [-.6, 0, 0]), { c: shade(c3, .7), c2: c3, emi: .3, wf: near }); }
  return { geo: g.build(true), pos, par };
}
// ── 공유 재질 ──
const PRG = 'char-v1';
export const sunView = { value: V(0, 1, 0) };
export function charMaterial(silhouette) {
  if (silhouette) return new THREE.MeshBasicMaterial({ color: '#5aa0ff', depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .4, fog: false });
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.u = { uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uRim: { value: new THREE.Color('#5a6a80') }, uTint: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: new THREE.Color(0, 0, 0) }, uSun: sunView };
  m.customProgramCacheKey = () => PRG;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMat; varying vec2 vMat; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat; vRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vMat; varying vec3 vRest; uniform vec4 uFlash; uniform vec3 uRim,uTint,uGlow,uSun;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float nz=n3(vRest*vec3(38.,16.,38.)+7.)*.6+n3(vRest*90.+3.)*.4; diffuseColor.rgb*=(.66+.5*nz)*uTint; diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.84);`)
      .replace('#include <opaque_fragment>', `vec3 V_=normalize(vViewPosition); float nv_=dot(normal,V_); float ndv=max(nv_,0.); float rim=nv_<-.15?0.:pow(1.-ndv,2.6);
outgoingLight+=rim*(uRim*.55+uGlow*1.6)+uGlow*.12; vec3 Hh=normalize(V_+normalize(uSun)); float sp=pow(max(dot(normal,Hh),0.),26.);
outgoingLight+=vMat.x*(sp*1.3*(diffuseColor.rgb*.7+.3)+rim*diffuseColor.rgb*.8); outgoingLight+=diffuseColor.rgb*vMat.y*2.2; outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a);
#include <opaque_fragment>`);
  };
  return m;
}
const geoCache = new Map();
const BUILD = { human, quad, bird, bug, serpent };
export function buildModel(spec) {
  const key = JSON.stringify(spec); let g = geoCache.get(key);
  if (!g) { g = BUILD[spec.type](spec); if (geoCache.size > 160) { const k0 = geoCache.keys().next().value; geoCache.delete(k0); } geoCache.set(key, g); }
  const bones = g.pos.map((p, i) => { const b = new THREE.Bone(), q = g.par[i] >= 0 ? g.pos[g.par[i]] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.p = b.position.clone(); return b; });
  g.par.forEach((q, i) => { if (q >= 0) bones[q].add(bones[i]); });
  const inv = g.pos.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  const mat = charMaterial(), mesh = new THREE.SkinnedMesh(g.geo, mat); mesh.add(bones[0]);
  const sk = new THREE.Skeleton(bones, inv); mesh.bind(sk, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
  const root = new THREE.Group(); root.add(mesh); const sc = spec.scale || 1; root.scale.setScalar(sc);
  return { root, mesh, mat, bones, sk, spec, type: spec.type, scale: sc, height: sc * ({ human: 1.95, quad: 1.25, bird: 1.75, bug: 1.1, serpent: spec.dragon ? 2.7 : 1.3 }[spec.type]), dispose() { sk.dispose(); mat.dispose(); root.removeFromParent(); } };
}
// ── 애니메이션 ──
const E = (b, x, y, z, k = 1) => { b.rotation.x += (x - b.rotation.x) * k; b.rotation.y += (y - b.rotation.y) * k; b.rotation.z += (z - b.rotation.z) * k; };
const ease = t => t * t * (3 - 2 * t);
// st: idle run atk cast hit die sit, t: 상태 경과 시간, d: 상태 길이, ph: 개체 위상
export function animate(m, st, t, d, ph, v = 0, k = .35) {
  const b = m.bones, T = t + ph; let y = 0;
  if (m.type === 'human') {
    const w = m.spec.weapon, z = m.spec.zombie, two = w === 'dagger' || w === 'claw' || w === 'fist';
    if (st === 'run') {
      const c = T * (z ? 5 : 9.5), s = Math.sin(c), q = Math.cos(c), A = z ? .45 : .95; y = Math.abs(q) * .045;
      E(b[0], .08, s * .1, 0, k); E(b[1], z ? .1 : .2, -s * .2, 0, k); E(b[2], -.16, s * .1, 0, k);
      E(b[7], -s * A, 0, 0, k); E(b[9], s * A, 0, 0, k); E(b[8], Math.max(0, .35 + q * .95) * (z ? .4 : 1), 0, 0, k); E(b[10], Math.max(0, .35 - q * .95) * (z ? .4 : 1), 0, 0, k);
      if (z) { E(b[3], -1.45, 0, .1, k); E(b[4], -.1, 0, 0, k); E(b[5], -1.45, 0, -.1, k); E(b[6], -.1, 0, 0, k); }
      else { E(b[3], s * .8, 0, .18, k); E(b[4], -.85, 0, 0, k); E(b[5], -s * .6 + .1, 0, -.2, k); E(b[6], -.75, 0, 0, k); }
      E(b[13], .75 + s * .1, 0, q * .06, k); E(b[14], .5 + q * .1, 0, 0, k);
    } else if (st === 'atk') {
      const p = clamp(t / d, 0, 1), v_ = m.combo || 0; let a = p < .38 ? ease(p / .38) : p < .55 ? 1 : 1, sw = p < .38 ? 0 : p < .58 ? ease((p - .38) / .2) : 1, out = p > .7 ? ease((p - .7) / .3) : 0;
      const L = (x0, x1, x2) => lerp(lerp(lerp(0, x0, a), x1, sw), x2 || 0, out);
      if (w === 'bow') { E(b[0], 0, L(-.7, -.7), 0, .6); E(b[1], 0, L(-.4, -.3), 0, .6); E(b[2], 0, L(.9, .8), 0, .6); E(b[3], L(-1.5, -1.5, -.3), 0, L(.5, .5), .6); E(b[4], L(0, 0, -.5), 0, 0, .6); E(b[5], L(-1.45, -1.3, -.2), 0, L(-.6, -1.1), .6); E(b[6], L(-1.9, -.5, -.6), 0, 0, .6); }
      else if (w === 'dagger' || w === 'fan') { const lf = v_ % 2 && w === 'dagger'; E(b[0], 0, L(lf ? -.5 : .5, lf ? .45 : -.45), 0, .6); E(b[1], L(-.12, .28), L(lf ? -.35 : .35, lf ? .5 : -.5), 0, .6); const U = lf ? b[3] : b[5], Q = lf ? b[4] : b[6], o = lf ? 1 : -1; E(U, L(-2.3, -1.1, -.2), 0, L(o * .8, o * -.25, o * .15), .65); E(Q, L(-1.5, -.1, -.6), 0, 0, .65); E(lf ? b[5] : b[3], .3, 0, -o * .35, k); E(lf ? b[6] : b[4], -.9, 0, 0, k); }
      else if (w === 'spear') { E(b[0], 0, L(.7, -.3), 0, .6); E(b[1], L(0, .3), L(.4, -.3), 0, .6); E(b[5], L(.7, -.9, -.2), 0, -.25, .7); E(b[6], L(-1.9, -.6, -.7), 0, 0, .7); E(b[3], L(-.6, -1.2), 0, 0, .6); E(b[4], -.7, 0, 0, .6); }
      else if (two || z || m.spec.body === 'golem') { const lf = v_ % 2, U = lf ? b[3] : b[5], Q = lf ? b[4] : b[6], o = lf ? 1 : -1; E(b[0], 0, L(o * -.4, o * .5), 0, .6); E(b[1], L(-.1, .3), L(o * -.4, o * .5), 0, .6); E(U, L(.6, -1.5, -.4), 0, L(o * .4, o * -.1), .7); E(Q, L(-2, -.05, -.9), 0, 0, .7); E(lf ? b[5] : b[3], z ? -1.3 : -.5, 0, -o * .2, k); E(lf ? b[6] : b[4], z ? 0 : -1.5, 0, 0, k); }
      else if (v_ % 3 === 1) { E(b[0], 0, L(.75, -.7), 0, .6); E(b[1], .1, L(.6, -.6), 0, .6); E(b[5], L(-1.35, -1.35, -.2), L(-.9, .7), L(-1.1, .5, -.2), .7); E(b[6], L(-.5, -.15, -.7), 0, 0, .7); E(b[3], .2, 0, .5, k); E(b[4], -.7, 0, 0, k); }
      else if (v_ % 3 === 2) { E(b[0], 0, L(-.5, .5), 0, .6); E(b[1], L(.2, -.12), L(-.5, .4), 0, .6); E(b[5], L(.4, -2.4, -.2), 0, L(.3, -.35, -.2), .7); E(b[6], L(-.5, -.3, -.7), 0, 0, .7); E(b[3], .1, 0, .5, k); E(b[4], -.7, 0, 0, k); }
      else { E(b[0], L(0, .12), L(.35, -.3), 0, .6); E(b[1], L(-.2, .42), L(.3, -.25), 0, .6); E(b[5], L(-2.85, -.75, -.2), 0, L(-.25, .1, -.2), .7); E(b[6], L(-.9, -.15, -.7), 0, 0, .7); E(b[3], w === 'bigdao' ? L(-2.6, -.8) : .15, 0, .4, k); E(b[4], -.8, 0, 0, k); }
      E(b[7], L(.15, -.5), 0, 0, .5); E(b[8], L(.2, .45), 0, 0, .5); E(b[9], L(-.2, .4), 0, 0, .5); E(b[10], L(.2, .15), 0, 0, .5); if (!(w === 'bow')) E(b[2], L(0, -.1), 0, 0, k); y = -.03 * sw * (1 - out); E(b[13], .3 + sw * .4, 0, 0, .3);
    } else if (st === 'cast') {
      const p = clamp(t / d, 0, 1), u = p < .45 ? ease(p / .45) : 1, r = p < .45 ? 0 : p < .62 ? ease((p - .45) / .17) : 1, o = p > .8 ? ease((p - .8) / .2) : 0, L = (a, c) => lerp(lerp(0, a, u), c, r) * (1 - o); y = Math.sin(u * Math.PI * .5) * .1 * (1 - r);
      E(b[0], 0, 0, 0, .5); E(b[1], L(-.22, .28), 0, 0, .5); E(b[2], L(-.25, .05), 0, 0, .5); E(b[3], L(-2.7, -1.45), 0, L(.5, .15), .5); E(b[5], L(-2.7, -1.45), 0, L(-.5, -.15), .5); E(b[4], L(-.5, -.1), 0, 0, .5); E(b[6], L(-.5, -.1), 0, 0, .5); E(b[7], L(.1, -.3), 0, 0, .5); E(b[8], L(.4, .3), 0, 0, .5); E(b[9], L(.1, .3), 0, 0, .5); E(b[10], L(.4, .1), 0, 0, .5); E(b[13], .5, 0, 0, .2);
    } else if (st === 'die') {
      const p = ease(clamp(t / .7, 0, 1)); y = -p * .78; E(b[0], -p * 1.5, 0, 0, 1); E(b[1], -.1, 0, 0, .3); E(b[2], -.3 * p, 0, .3 * p, .3); E(b[3], -.4 * p, 0, 1.2 * p, .3); E(b[5], -.4 * p, 0, -1.2 * p, .3); E(b[4], -.4, 0, 0, .3); E(b[6], -.3, 0, 0, .3); E(b[7], -.2, 0, .2, .3); E(b[9], -.35, 0, -.2, .3); E(b[8], .5, 0, 0, .3); E(b[10], .25, 0, 0, .3); E(b[13], 0, 0, 0, .3);
    } else if (st === 'sit') { y = -.62; E(b[0], 0, 0, 0, k); E(b[1], Math.sin(T * 1.2) * .02, 0, 0, k); E(b[2], .1, 0, 0, k); E(b[7], -1.4, 0, .7, k); E(b[9], -1.4, 0, -.7, k); E(b[8], 2.1, 0, 0, k); E(b[10], 2.1, 0, 0, k); E(b[3], -.4, 0, .3, k); E(b[5], -.4, 0, -.3, k); E(b[4], -.7, 0, 0, k); E(b[6], -.7, 0, 0, k); }
    else {
      const s = Math.sin(T * 1.9), h = st === 'hit' ? 1 - clamp(t / .25, 0, 1) : 0; y = s * .008;
      E(b[0], 0, z ? 0 : .22, 0, k); E(b[1], .03 + s * .02 - h * .35, z ? 0 : .06, z ? Math.sin(T * .8) * .06 : 0, h ? .7 : k); E(b[2], h * .4, z ? 0 : -.24, z ? .15 : 0, k);
      if (z) { E(b[3], -1.35 + s * .05, 0, .08, k); E(b[5], -1.35 - s * .05, 0, -.08, k); E(b[4], 0, 0, 0, k); E(b[6], 0, 0, 0, k); }
      else { E(b[3], .08 + s * .03, 0, .2 + h * .4, k); E(b[4], -.35, 0, 0, k); E(b[5], w ? -.12 + s * .03 : .05, 0, -.2 - h * .4, k); E(b[6], w === 'staff' || w === 'spear' ? -1.35 : w && !two ? -.85 : -.35, 0, 0, k); }
      E(b[7], -.12, 0, .05, k); E(b[8], .12, 0, 0, k); E(b[9], .12, 0, -.07, k); E(b[10], .1, 0, 0, k); E(b[13], .06 + s * .03, 0, 0, k); E(b[14], s * .03, 0, 0, k);
    }
    if (w === 'staff' || w === 'spear') E(b[11], st === 'idle' ? 0 : 0, 0, 0, k);
    b[0].position.y = b[0].userData.p.y + y;
  } else if (m.type === 'quad') {
    const s = Math.sin(T * 2);
    if (st === 'run') { const c = T * 11; y = Math.abs(Math.sin(c)) * .06; E(b[0], Math.sin(c) * .09, 0, 0, k); E(b[1], -Math.sin(c) * .12, 0, 0, k); E(b[2], Math.sin(c) * .08, 0, 0, k); for (let i = 0; i < 4; i++) { const o = i < 2 ? i * .5 : 2.6 + (i - 2) * .5; E(b[4 + i], Math.sin(c + o) * .85, 0, 0, .5); E(b[8 + i], (i < 2 ? 1 : -1) * Math.max(0, Math.cos(c + o)) * .9, 0, 0, .5); } E(b[3], .5, Math.sin(c * .5) * .3, 0, k); E(b[12], .25, 0, 0, k); }
    else if (st === 'atk' || st === 'cast') { const p = clamp(t / d, 0, 1), a = p < .4 ? ease(p / .4) : 1, w = p < .4 ? 0 : p < .55 ? (p - .4) / .15 : 1, o = p > .65 ? ease((p - .65) / .35) : 0, L = (x, z) => lerp(lerp(0, x, a), z, w) * (1 - o); E(b[0], L(-.35, .1), 0, 0, .6); E(b[1], L(-.15, .12), 0, 0, .6); E(b[2], L(-.4, .35), 0, 0, .6); E(b[4], L(-.8, -.5), 0, 0, .6); E(b[5], L(-1.1, -.2), 0, 0, .6); E(b[8], L(.9, 0), 0, 0, .6); E(b[9], L(1, 0), 0, 0, .6); E(b[6], L(.3, -.2), 0, 0, .6); E(b[7], L(.3, -.2), 0, 0, .6); E(b[12], L(.7, .05), 0, 0, .7); y = L(.08, 0); }
    else if (st === 'die') { const p = ease(clamp(t / .6, 0, 1)); E(b[0], 0, 0, p * 1.5, 1); y = -p * (b[0].userData.p.y - .2); for (let i = 4; i < 8; i++) E(b[i], .3, 0, 0, .2); E(b[2], .3, 0, 0, .2); }
    else { const h = st === 'hit' ? 1 - clamp(t / .25, 0, 1) : 0; y = s * .008; E(b[0], 0, 0, 0, k); E(b[1], s * .015 - h * .2, h * .3, 0, k); E(b[2], .08 + Math.sin(T * .7) * .1 + h * .4, Math.sin(T * .45) * .3, 0, k); for (let i = 4; i < 12; i++) E(b[i], 0, 0, 0, k); E(b[3], 0, Math.sin(T * 2.6) * .35, 0, k); E(b[12], .08, 0, 0, k); }
    b[0].position.y = b[0].userData.p.y + y;
  } else if (m.type === 'bird') {
    const f = T * (st === 'run' ? 13 : st === 'atk' ? 15 : 8), s = Math.sin(f); y = -s * .07 + Math.sin(T * 1.3) * .06; const p = st === 'atk' || st === 'cast' ? Math.sin(clamp(t / d, 0, 1) * Math.PI) : 0;
    if (st === 'die') { const q = clamp(t / .5, 0, 1); y = -q * 1.02; E(b[0], q * .4, 0, q * 2.4, .4); E(b[2], 0, 0, .9, .3); E(b[4], 0, 0, -.9, .3); } else { E(b[0], (st === 'run' ? .25 : -.15) + p * .8, 0, 0, k); y -= p * .4; E(b[2], 0, 0, s * .6, .8); E(b[3], 0, 0, Math.sin(f - .9) * .6, .8); E(b[4], 0, 0, -s * .6, .8); E(b[5], 0, 0, -Math.sin(f - .9) * .6, .8); E(b[1], p * -.5, 0, 0, k); E(b[6], s * .1, 0, 0, k); }
    b[0].position.y = b[0].userData.p.y + y;
  } else if (m.type === 'bug') {
    const p = st === 'atk' || st === 'cast' ? Math.sin(clamp(t / d, 0, 1) * Math.PI) : 0, r = st === 'run' ? 1 : .08;
    if (st === 'die') { const q = clamp(t / .5, 0, 1); E(b[0], 0, 0, q * 3.1, .5); y = -.12 * q; for (let i = 2; i < 10; i++) E(b[i], 0, 0, (i < 6 ? 1 : -1) * -.8, .2); } else { E(b[0], -p * .4, 0, 0, k); y = Math.sin(T * 3) * .015 + p * .1; for (let i = 0; i < 8; i++) { const o = i * 2.1 + (i > 3 ? 3.1 : 0); E(b[2 + i], 0, Math.sin(T * 16 + o) * .35 * r, Math.max(0, Math.cos(T * 16 + o)) * .25 * r * (i < 4 ? 1 : -1), .6); } E(b[1], m.spec.scorp ? p * 1.1 + Math.sin(T * 2) * .05 : Math.sin(T * 3) * .06, 0, 0, .5); }
    b[0].position.y = b[0].userData.p.y + y;
  } else { // serpent
    const n = b.length, dr = m.spec.dragon, p = st === 'atk' || st === 'cast' ? clamp(t / d, 0, 1) : 0, st_ = p ? (p < .4 ? -ease(p / .4) * .5 : p < .55 ? -.5 + (p - .4) / .15 * 1.6 : 1.1 * (1 - ease((p - .55) / .45))) : 0, dead = st === 'die' ? ease(clamp(t / .8, 0, 1)) : 0;
    b[0].position.copy(b[0].userData.p); b[0].position.z += st_ * (dr ? .7 : .4); b[0].position.y += Math.sin(T * 1.8) * (dr ? .18 : .03) - dead * (b[0].userData.p.y - .12); E(b[0], st_ * .5 + dead * .3, Math.sin(T * 1.4) * .12, dead * 1.2, .5);
    const sp = st === 'run' ? 7 : 2.4; for (let i = 1; i < n; i++) E(b[i], dead ? (i < 4 ? -.22 : 0) : dr ? Math.sin(T * sp * .7 - i * .8) * .12 : 0, Math.sin(T * sp - i * .85) * (st === 'run' ? .3 : .13) * (1 - dead), 0, .4);
  }
}
// ── 사양 생성 ──
const SKIN = ['#e2b48c', '#d8a47c', '#ecc4a0', '#c89468'];
const LOOKHAT = { armor: ['helm', 'topknot', 'band'], light: ['band', 'gat', 'hood', 'topknot'], robe: ['topknot', 'gat', 'hair', 'crown'], monk: ['bald', 'bald', 'gat'], rag: ['wild', 'gat', 'band'], fur: ['band', 'wild', 'topknot'] };
export function creatureSpec(sp) {
  const f = FAC[sp.fac], [c1, c2, c3] = f.c, a = sp.a, r = sp.rank, h = sp.i * 7 + f.id.length * 3, demon = f.grp === '마교', scale = [1, 1.22, 1.62][r] * (a === 't' ? 1.08 : 1) + (sp.i % 3) * .02, big = r > 0 ? 1 : 0;
  const nm = sp.n, fem = /녀|여|시녀|비구니|옥녀|선자|신녀|성녀|마후|사태|소소|예운|무희|사란|화$|야$/.test(nm) && !/여해|여창|여우$|철|석상/.test(nm);
  const c = r === 2 ? [mix(c1, c3, .12), c2, c3] : r === 1 ? [mix(c1, '#ffffff', .1), c2, c3] : sp.i % 2 ? [c1, c2, c3] : [mix(c1, c2, .3), mix(c2, '#4a4038', .3), mix(c3, '#807060', .3)];
  const eye = demon && (r || sp.i % 2) ? c3 : undefined;
  if ('wgbo'.includes(a)) { const pal = { w: /흰|백|설|빙/.test(nm) ? ['#dfe6ec', '#a8b4c0'] : /마견|혈|화염/.test(nm) ? [c1, c2] : /원숭이/.test(nm) ? ['#8a6a44', '#5a4028'] : ['#8a8478', '#4a463e'], g: /백액|은|설/.test(nm) ? ['#e8eaee', '#3a3e48'] : /마수/.test(nm) ? ['#2a2430', '#ff4a2a'] : ['#d8883a', '#1e1612'], b: /백/.test(nm) ? ['#e8eef4', '#b0c0d0'] : ['#5a4030', '#33241a'], o: /우마/.test(nm) ? ['#9a7040', '#5a3e20'] : /산양/.test(nm) ? ['#e0dcd0', '#8a8070'] : ['#5e4a3a', '#3a2c22'] }[a]; return { type: 'quad', kind: a, c: [...pal, c3], scale: scale * (a === 'b' ? 1.12 : 1) * (r === 2 ? 1.1 : 1), stripe: a === 'g' && !/표|사자/.test(nm), spots: /표/.test(nm), mane: /사자|낭왕|백랑/.test(nm) || r === 2 ? 1 : 0, maneE: /화염|마수/.test(nm) ? .8 : 0, horn: /우마|산양/.test(nm), eye: eye || (r ? c3 : undefined), big: r === 2 ? 1 : 0, dark: demon ? 1 : 0, armorC: r === 1 || /우마/.test(nm) ? c1 : undefined }; }
  if (a === 'v') return { type: 'bird', c: /백|학|설|은/.test(nm) ? ['#eef2f6', '#2a3038', '#d03028'] : /박쥐|마응/.test(nm) ? ['#3a2430', '#5a2030', c3] : r === 2 ? [c2, c3, c3] : ['#7a5a3a', '#4a3422', c3], bat: /박쥐/.test(nm), long: /학|왕/.test(nm), eye, scale: scale * (r ? 1.2 : 1) };
  if (a === 'p') return { type: 'bug', c: [mix(c1, '#201820', .45), mix(c2, '#302020', .3), c3], scorp: /전갈/.test(nm), eye, scale: scale * 1.05 };
  if (a === 's') return { type: 'serpent', c: [/금빛/.test(nm) ? '#d8a83a' : c1, c2, c3], hood: sp.i % 2 === 0 || r, eye, scale: scale * 1.15 };
  if (a === 'd') return { type: 'serpent', dragon: 1, c: [c1, c2, c3], eye: c3, scale: 1.25 };
  if (a === 'k') { const st = /목/.test(nm) ? ['#8a6238', '#5a3c20'] : /청동/.test(nm) ? ['#4a8a78', '#8a6a3a'] : /빙/.test(nm) ? ['#9acbe4', '#5a8ab0'] : /성화/.test(nm) ? ['#5a3a30', '#3a2420'] : ['#8a8880', '#5e5c58']; return { type: 'human', body: 'golem', c: [...st, c3], scale: scale * 1.08, weapon: null }; }
  if (a === 'z') return { type: 'human', body: 'rag', c: [mix(c1, '#3a4450', .4), '#2a2a30', c3], skin: '#8fa584', hat: 'zhat', zombie: 1, eye: '#ff3020', scale, weapon: r ? 'claw' : null };
  const wp = { m: f.wp === 'fan' ? 'sword' : f.wp === 'bow' ? 'staff' : f.wp, r: /궁|노|사냥|군마|연노/.test(nm) ? 'bow' : 'dagger', c: f.wp === 'fan' ? 'fan' : 'staff', t: demon ? 'bigdao' : f.look === 'monk' ? 'fist' : f.wp === 'dao' ? 'dao' : 'spear', q: f.wp === 'claw' ? 'claw' : 'dagger', x: 'fan' }[a];
  const look = a === 't' && f.look !== 'monk' ? 'armor' : a === 'c' || a === 'x' ? (f.look === 'monk' ? 'monk' : 'robe') : a === 'q' ? 'light' : f.look;
  let hat = r === 2 ? (demon ? (a === 't' ? 'helm' : fem ? 'hair' : 'mask') : f.look === 'monk' ? 'bald' : look === 'armor' ? 'helm' : 'crown') : a === 'q' ? 'hood' : fem ? 'hair' : demon && r ? 'mask' : LOOKHAT[look][h % LOOKHAT[look].length]; if (fem && hat !== 'hood') hat = 'hair'; if (/탈|무격/.test(nm)) hat = 'mask';
  return { type: 'human', body: look, c, hat, weapon: wp, female: fem ? 1 : 0, cape: r === 2 || (r === 1 && a !== 'c') ? (demon ? '#4a0c14' : c2) : undefined, beard: !fem && hat !== 'mask' && hat !== 'hood' ? (r === 2 ? (h % 2 ? 2 : 1) : /노|도인|진인|의/.test(nm) ? 2 : h % 4 === 0 ? 1 : 0) : 0, skin: SKIN[h % 4], eye, rank: r, big, glow: r === 2 ? c3 : undefined, hairC: r === 2 && h % 2 ? '#d8d4cc' : undefined, scale };
}
const CLOOK = { paeng: 'armor', dang: 'light', jegal: 'robe', namgung: 'armor', moyong: 'fur' }, CHAT = { paeng: 'helm', dang: 'band', jegal: 'crown', namgung: 'topknot', moyong: 'wild' };
export function playerSpec(cls, gender, o = {}) {
  const f = FAC[cls], t = o.tier || 0, glow = o.enh >= 10 ? '#ff5a3a' : o.enh >= 9 ? '#c06aff' : o.enh >= 7 ? '#5ab0ff' : o.rar >= 5 ? '#ffc83d' : o.rar >= 4 ? '#c77dff' : undefined;
  return { type: 'human', body: CLOOK[cls], c: f.c, hat: gender ? 'hair' : CHAT[cls], weapon: f.wp, female: gender ? 1 : 0, cape: (o.cape ?? 1) ? mix(f.c[1], f.c[2], .12) : undefined, skin: '#e8bc96', glow, big: t >= 2 ? 1 : 0, scale: 1.05, hairC: cls === 'jegal' ? '#2a2430' : undefined };
}
export const npcSpec = l => ({ type: 'human', skin: '#e2b48c', scale: 1, hat: 'topknot', ...l });
