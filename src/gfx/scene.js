import { SEA, POOL } from '../data/rules.js';
import * as THREE from 'three';
import { G } from '../core/g.js';
import { terrain, buildWater, CH } from './terrain.js';
import { buildProps, wind, see, solidMat, prop, wbox } from './props.js';
import { initFx, updateFx, weather, FX, part } from './fx.js';
import { buildModel, animate, charMaterial, sunView, GB, M4, box, cyl, sph } from './models.js';
import { BIOME, THEME } from '../data/world.js';
import { FAC } from '../data/factions.js';
import { clamp, lerp, rnd, R, TAU, dist2 } from '../core/util.js';
const cam = new THREE.PerspectiveCamera(22, 1, 1, 220), scene = new THREE.Scene(), ray = new THREE.Raycaster(), v3 = new THREE.Vector3();
let rend, sun, hemi, pl, pts = [], world, W = innerWidth, H = innerHeight, zoom = 1, q = 2, shake = 0, lights = [], mapRef, sil, cx = 0, cz = 0, flags = [], sunBase = 2.6, tiles = null;
const wipe = g => g.traverse(o => { if (o.userData.og) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.userData.own) { o.geometry.dispose(); o.material.dispose(); } });
const DIR = new THREE.Vector3(.62, .8, .62).normalize(); // 45° 쿼터뷰
export const gfx = {
  scene, cam, get W() { return W; }, get H() { return H; },
  init(canvas, quality) {
    q = quality; rend = new THREE.WebGLRenderer({ canvas, antialias: q > 0, powerPreference: 'high-performance' }); rend.toneMapping = THREE.ACESFilmicToneMapping; rend.shadowMap.type = THREE.PCFShadowMap;
    hemi = new THREE.HemisphereLight('#ffffff', '#554a3a', 1); sun = new THREE.DirectionalLight('#ffffff', 2.6); sun.castShadow = true; scene.add(hemi, sun, sun.target);
    pl = new THREE.PointLight('#ffd8a0', 0, 13, 1.6); scene.add(pl); for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ff9a40', 0, 9, 1.5); pts.push(l); scene.add(l); }
    initFx(scene); this.quality(q); this.resize(); addEventListener('resize', () => this.resize());
  },
  quality(n) { q = n; rend.shadowMap.enabled = q > 0; sun.castShadow = q > 0; const s = q > 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; FX.setMax([900, 2000, 3200][q]); this.resize(); },
  resize() { W = innerWidth; H = innerHeight; if (!rend) return; rend.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.5, 2][q])); rend.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (FX.mat) FX.mat.uniforms.uH.value = H * rend.getPixelRatio(); },
  zoom(d) { zoom = clamp(zoom * (1 + d), .55, 1.7); }, setZoom(z) { zoom = z; }, shake(a) { shake = Math.min(.5, Math.max(shake, a)); },
  loadMap(map) {
    if (world) { wipe(world); world.removeFromParent(); tiles?.free(); }
    FX.clear(); mapRef = map; world = new THREE.Group(); scene.add(world); FX.setGround((x, z) => map.h(x, z)); flags = [];
    lights = map.lights || []; const dg = map.type === 'dungeon', B = dg ? THEME[map.theme] : BIOME[map.biome], wd = world;
    const t = terrain(map), wg = dg ? this.wallGeo() : [], by = new Map(); for (const p of map.props) { const k = Math.floor(p.x / CH) + ',' + Math.floor(p.z / CH), l = by.get(k); l ? l.push(p) : by.set(k, [p]); }
    tiles = { on: new Map(), make: (i, j) => { const k = i + ',' + j, g = new THREE.Group(), m = t.tile(i, j); if (m) g.add(m); if (by.has(k)) g.add(buildProps(by.get(k))); if (dg) this.walls(map, B, wg, g, i, j); wd.add(g); tiles.on.set(k, { g, x: (i + .5) * CH, z: (j + .5) * CH }); }, free: () => { t.mat.dispose(); wg.forEach(g => g.dispose()); } };
    if (dg) {
      if (B.liquid && map.hasLiquid) { const w = buildWater(map, POOL, B.liquid, ['fire', 'blood'].includes(map.theme)); w.userData.own = 1; world.add(w); }
      scene.background = new THREE.Color('#040308'); scene.fog = new THREE.Fog('#07060c', 62, 92); hemi.color.set(B.amb); hemi.groundColor.set('#3a322c'); hemi.intensity = 2; sun.color.set('#b8c4e8'); sunBase = .9; pl.intensity = 26; pl.color.set('#ffd8a8');
    } else {
      const w = buildWater(map, SEA, map.biome === 'snow' ? '#7fa8c0' : '#2f6a78'); w.userData.own = 1; world.add(w); scene.background = new THREE.Color(B.sky); scene.fog = new THREE.Fog(B.sky, 66, 150); hemi.color.set(B.amb); hemi.groundColor.set('#6a5c44'); const sn = map.biome === 'snow'; hemi.intensity = sn ? .95 : 1.25; sun.color.set(B.sun); sunBase = sn ? 1.75 : 2.7; pl.intensity = 0;
    }
    lights.forEach(l => l.c ||= '#ff9a40');
  },
  // 던전 벽: 조각 하나만큼 만든다. 모양은 맵마다 한 벌을 함께 쓴다
  wallGeo() { const g = new GB(), top = new GB(); g.add(wbox(1, 1, 1), M4([0, .5, 0]), { c: '#8a8a8a', c2: '#ffffff', pat: 2 }); top.add(box(1, .1, 1), M4([0, 1, 0]), { c: '#9a9a9a', flat: 1 }); return [g.build(), top.build()]; },
  walls(map, B, geo, grp, cx, cz) {
    const l = []; for (let z = Math.max(-1, cz * CH); z <= map.H && z < (cz + 1) * CH; z++) for (let x = Math.max(-1, cx * CH); x <= map.W && x < (cx + 1) * CH; x++) if (!map.floorAt(x, z)) { let n = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (map.floorAt(x + i, z + j)) n = Math.max(n, Math.max(Math.abs(i), Math.abs(j)) === 1 ? 2 : 1); if (n) l.push([x, z, n]); } if (!l.length) return;
    const m = new THREE.Matrix4(), cl = new THREE.Color(); geo.forEach((G_, s) => { const im = new THREE.InstancedMesh(G_, solidMat(), l.length); l.forEach(([x, z, n], i) => { const h = 1.75 + ((x * 7 + z * 13) % 5) * .05 + (n === 1 ? .12 : 0); m.makeScale(1, h, 1).setPosition(x + .5, -.05, z + .5); im.setMatrixAt(i, m); im.setColorAt(i, cl.set(B.w).multiplyScalar(!s ? 1.5 : n === 1 ? .4 : .75)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im); });
  },
  // 화면에 들어온 조각은 바로, 그 둘레는 한 번에 하나씩 미리 만든다. 멀어지면 지운다
  stream() {
    const T = tiles; if (!T) return; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) { const q = this.pickGround(x, y); a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.z); d = Math.max(d, q.z); }
    const f = v => Math.floor(v / CH), each = (m, fn) => { for (let j = Math.max(f(c - m), -1); j <= Math.min(f(d + m), f(mapRef.H + 14)); j++) for (let i = Math.max(f(a - m), -1); i <= Math.min(f(b + m), f(mapRef.W + 14)); i++) if (!T.on.has(i + ',' + j) && fn(i, j)) return; };
    each(6, (i, j) => { T.make(i, j); }); each(26, (i, j) => { T.make(i, j); return true; });
    for (const [k, o] of T.on) if (o.x < a - 70 || o.x > b + 70 || o.z < c - 70 || o.z > d + 70) { T.on.delete(k); wipe(o.g); o.g.removeFromParent(); }
  },
  // 거점/성 깃발
  flag(x, z, fac, big = 1) {
    const f = FAC[fac] || FAC.player, c = document.createElement('canvas'); c.width = 96; c.height = 128; const g = c.getContext('2d'); g.fillStyle = f.c[0]; g.fillRect(0, 0, 96, 128); g.strokeStyle = f.c[2]; g.lineWidth = 7; g.strokeRect(5, 5, 86, 118); g.fillStyle = f.c[2]; g.font = '900 66px HanjaSerif, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.h, 48, 68);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(1.5, 2, 10, 4); geo.translate(.78, 0, 0); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .25 })); m.castShadow = true; m.position.y = 4.1; m.userData.own = 1;
    const p = new GB(); p.add(cyl(.06, .08, 5.4, 8), M4([0, 2.7, 0]), { c: '#4a2a1c' }); p.add(sph(.14, 8, 6), M4([0, 5.4, 0]), { c: '#e0b040', shine: 1 }); p.add(cyl(.7, .9, .4, 10), M4([0, .2, 0]), { c: '#8b877c', pat: 2, us: 5, vs: .4 }); p.add(box(1.5, .06, .06), M4([.75, 5.08, 0]), { c: '#4a2a1c' }); const o = new THREE.Group(), pm = new THREE.Mesh(p.build(), solidMat()); pm.userData.og = 1; pm.castShadow = true; o.add(pm, m); o.position.set(x, mapRef.h(x, z), z); o.scale.setScalar(big); o.rotation.y = .75; world.add(o); const F = { o, m, geo, base: geo.attributes.position.array.slice(), remove() { o.removeFromParent(); tx.dispose(); geo.dispose(); pm.geometry.dispose(); m.material.dispose(); flags.splice(flags.indexOf(F), 1); } }; flags.push(F); return F;
  },
  mesh(k, x, z, r = 0, s = 1) { const o = new THREE.Mesh(prop(k).s, solidMat()); o.castShadow = o.receiveShadow = true; o.position.set(x, mapRef.h(x, z), z); o.rotation.y = r; o.scale.setScalar(s); world.add(o); return o; },
  // 엔티티 모델
  attach(e, spec) {
    const st = e.m; if (st) st.dispose(); const m = e.m = buildModel(spec); scene.add(m.root); m.root.position.set(e.x, mapRef ? mapRef.h(e.x, e.z) : 0, e.z);
    if (e.kind === 'player') { const s = new THREE.SkinnedMesh(m.mesh.geometry, sil ||= charMaterial(true)); s.bind(m.sk, new THREE.Matrix4()); s.frustumCulled = false; s.renderOrder = 1; m.mesh.renderOrder = 2; m.root.add(s); }
    return m;
  },
  detach(e) { if (e.m) { e.m.dispose(); e.m = null; } },
  toScreen(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x * .5 + .5) * W, (-v3.y * .5 + .5) * H, v3.z]; },
  pickGround(sx, sy) { ray.setFromCamera({ x: sx / W * 2 - 1, y: -(sy / H) * 2 + 1 }, cam); const o = ray.ray.origin, d = ray.ray.direction; let h = 0, x = 0, z = 0; for (let i = 0; i < 6; i++) { const t = (h - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; h = mapRef.h(x, z); } return { x, z }; },
  pickEnt(sx, sy, f) { let b = null, bd = 1e9; for (const e of G.ents) { if (!e.m || !e.m.root.visible || !f(e)) continue; const y = mapRef.h(e.x, e.z), [ax, ay] = this.toScreen(e.x, y, e.z), [, ty] = this.toScreen(e.x, y + e.m.height, e.z), hh = ay - ty, w = Math.max(20, hh * (e.m.type === 'human' ? .32 : .55)); if (sx > ax - w && sx < ax + w && sy > ty - 12 && sy < ay + 14) { const d = Math.abs(sx - ax) + Math.abs(sy - (ay + ty) / 2) * .5; if (d < bd) { bd = d; b = e; } } } return b; },
  update(dt) {
    wind.value += dt; const p = G.p; if (!p || !mapRef) return;
    cx = p.x; cz = p.z; const py = mapRef.h(cx, cz) + 1, D = 46 / zoom * (W < H ? 1.25 : 1); shake *= Math.exp(-dt * 7); const s = shake;
    cam.position.set(cx + DIR.x * D + rnd(-s, s), py + DIR.y * D + rnd(-s, s), cz + DIR.z * D); cam.lookAt(cx + rnd(-s, s) * .3, py - .2, cz); cam.updateMatrixWorld(); this.stream();
    see.value.set(cx, py, cz).applyMatrix4(cam.matrixWorldInverse); const day = .86 + .14 * Math.cos(G.time / 260); sun.intensity = sunBase * day; const tx = Math.round(cx * 2) / 2, tz = Math.round(cz * 2) / 2; sun.target.position.set(tx, 0, tz); sun.position.set(tx + 13, 30, tz - 11); sunView.value.set(13, 30, -11).transformDirection(cam.matrixWorldInverse);
    if (pl.intensity) { pl.position.set(cx + .4, py + 2.2, cz + .4); pl.intensity = 26 + Math.sin(G.time * 9) * 1.5; }
    const near = lights.filter(l => Math.abs(l.x - cx) + Math.abs(l.z - cz) < 34).sort((a, b) => dist2(a.x, a.z, cx, cz) - dist2(b.x, b.z, cx, cz)); pts.forEach((l, i) => { const n = near[i]; if (n) { l.position.set(n.x, (n.y ?? 1.8) + mapRef.h(n.x, n.z), n.z); l.color.set(n.c); l.intensity = (n.i || 11) * (.88 + .12 * Math.sin(G.time * 11 + i * 3)); } else l.intensity = 0; }); if (q) for (const l of near) if (l.fire && R() < dt * 13) part(l.x + rnd(-.08, .08), (l.y ?? 1.8) + mapRef.h(l.x, l.z), l.z + rnd(-.08, .08), 0, rnd(.7, 1.4), 0, .5, .32, l.c, 5, { a: .7 });
    const wx = mapRef.type === 'dungeon' ? THEME[mapRef.theme].wx : BIOME[mapRef.biome].wx; weather(wx, cx, cz, dt, [0, .6, 1][q]);
    for (const f of flags) { if (Math.abs(f.o.position.x - cx) > 30) continue; const a = f.geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = f.base[i * 3]; a.setZ(i, Math.sin(wind.value * 4 - x * 3 + f.base[i * 3 + 1]) * .13 * x); } a.needsUpdate = true; }
    for (const e of G.ents) { const m = e.m; if (!m || e.kind === 'gate') continue; const vis = Math.abs(e.x - cx) + Math.abs(e.z - cz) < 40 / Math.min(1, zoom) && !e.hidden; m.root.visible = vis; if (!vis) continue; m.root.position.set(e.x, mapRef.h(e.x, e.z) + (e.lift || 0), e.z); m.root.rotation.y = e.dir; animate(m, e.st, e.stT, e.stD || .8, e.id * 1.7 % 7, 0, Math.min(1, dt * 14)); const u = m.mat.u; if (e.flash > 0) e.flash -= dt * 6; u.uFlash.value.set(1, .92, .85, clamp((e.flash || 0) * .34, 0, .34)); const F = e.fxTint; u.uTint.value.setRGB(...(F || [1, 1, 1])); if (e.glowC) u.uGlow.value.set(e.glowC).multiplyScalar(.5 + .2 * Math.sin(G.time * 3)); else u.uGlow.value.setRGB(0, 0, 0); m.mat.transparent = e.fade < 1; m.mat.opacity = e.fade ?? 1; }
    updateFx(dt); rend.render(scene, cam);
  },
  compile() { rend.compile(scene, cam); }, info: () => rend.info, raw: () => rend,
};
G.gfx = gfx;
