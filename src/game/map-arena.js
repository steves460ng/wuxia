// 공성전과 비무대
import { WIDE } from '../data/rules.js';
import { GMap } from './map-core.js';
import { BIOME, mapInfo } from '../data/world.js';
import { fbm, smooth, dist2, TAU } from '../core/util.js';
export function siege(id) {
  const w = WIDE,
    W = 66 * w,
    H = 112 * w,
    m = new GMap(id, W, H),
    R = m.r,
    B = BIOME[(m.biome = mapInfo(id).r.biome)],
    C = W / 2;
  m.cx = C;
  m.start = { x: C, z: H - 11 };
  m.throne = { x: C, z: 14 * w };
  m.g1 = 64 * w;
  m.g2 = 36 * w;
  const yard = m.g1 + 6;
  const sd = m.seed % 999;
  for (let z = 0; z <= H; z++)
    for (let x = 0; x <= W; x++) {
      const k = z * (W + 1) + x,
        e = Math.min(x, W - x),
        n = fbm(x / 9, z / 9, sd, 3);
      m.hh[k] = e < 5 ? Math.pow(5 - e, 1.3) * 0.7 * (0.6 + n) : z > yard ? (n - 0.5) * 0.5 * smooth(yard, yard + 6, z) : 0;
      m.rock[k] = e < 5 ? 1 : 0;
      m.dirt[k] = z > m.g1 + 2 ? Math.max(1 - smooth(3, 7, Math.abs(x - C) + n * 5), 0.35 + n * 0.3) : 0;
      m.pave[k] = z <= m.g1 + 2 && e >= 4 ? 1 : 0;
    }
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (x < 5 || x >= W - 5 || z < 3 || z >= H - 4) m.set(x, z, 0);
  for (const gz of [m.g1, m.g2]) {
    m.add('gatehouse', C, gz, { r: 0 });
    for (const s of [1, -1]) {
      for (let i = 0; 6.4 + i * 4 < C; i++) m.add('wall', C + s * (6.4 + i * 4), gz, { r: 0 });
      for (let d = 11; d < C - 4; d += 28) m.add('tower', C + s * d, gz + 0.2, { r: 0 });
      m.lights.push({ x: C + s * 3.1, z: gz + 2, y: 2, c: '#ff8a30', i: 12, fire: 1 });
      m.add('brazier', C + s * 3.4, gz + 2.6, { r: 0, br: 0.3 });
    }
    m.rect(0, gz - 1.6, W, gz + 1.6);
    m.rect(C - 2, gz - 2, C + 2, gz + 2, 1);
  }
  const T = m.throne.z;
  m.add('keep', C - 13, T - 4, { r: 0 });
  m.rect(C - 20, T - 8.5, C - 6.6, T + 0.5);
  m.add('hall1', C + 14, T - 4, { r: 0 });
  m.rect(C + 10, T - 7, C + 18, T - 1);
  m.add('throne', C, m.throne.z - 5, { r: 0 });
  m.rect(C - 3.5, T - 8, C + 3.5, T - 2.4);
  for (let z = 14; z < m.g1 - 12; z += 24) {
    if (Math.abs(z - m.g2) < 10) continue;
    for (let x = 16; x < C - 12; x += 24)
      for (const s of [1, -1]) {
        const X = C + s * x + R.range(-3, 3),
          Z = z + R.range(-3, 3);
        if ((Math.abs(Z - T) < 14 && x < 30) || R() < 0.25) continue;
        m.add(z > m.g2 ? 'hall2' : 'hall0', X, Z, { r: 0 });
        m.rect(X - 3, Z - 2.6, X + 3, Z + 2.6);
      }
  }
  for (const [k, x, z] of [
    ['lion', -4, T + 4],
    ['lion', 4, T + 4],
    ['crate', -9, m.g2 + 8],
    ['jar', 9, m.g2 + 10],
    ['crate', 10, m.g2 - 8],
    ['stall', -10, m.g1 - 9],
  ])
    m.add(k, C + x, z, { r: 0, br: 0.7 });
  for (let i = 0; T + 8 + (i >> 1) * 17 < m.g1 - 4; i++) {
    if (Math.abs(T + 8 + (i >> 1) * 17 - m.g2) < 4) continue;
    m.add('pole', C + (i % 2 ? 6 : -6), T + 8 + (i >> 1) * 17, { r: 0, br: 0.2 });
  }
  for (const [x, z] of [
    [-10, 10],
    [9, 12],
    [-6, 18],
    [12, 22],
    [-14, 24],
    [0, 14],
  ])
    for (let q = 0; q < w; q++) m.add('barricade', C + x + (q ? R.range(-30, 30) : 0), m.g1 + z + q * 30, { r: R.range(-0.3, 0.3), br: 0.8 });
  for (const x of [-12, -8, 8, 12]) m.add('tent', C + x, H - 8, { br: 1.2 });
  for (let z = 4; z < H; z += 5)
    for (const x of [2, W - 2]) m.add('crag', x, z + R() * 2, { c: B.k, br: 0, s: R.range(0.7, 1.2), y: m.h(x, z) - 0.5 });
  for (let i = 0; i < 60 * w * w; i++) {
    const x = R.range(6, W - 6),
      z = R.range(yard, H - 5);
    if (Math.abs(x - C) > 9 && m.ok(x, z)) m.add(R() < 0.25 ? R.pick(B.trees) : 'grass', x, z, { lc: B.leaf[0], br: 0.3 });
  }
  m.flood(C, m.start.z);
  m.reach = null;
  return m;
}
export function arena(id) {
  // 천하비무대: 둥근 돌바닥 결투장
  const S = 48 * WIDE,
    q = 13 * WIDE,
    m = new GMap(id, S, S),
    R = m.r,
    B = BIOME[(m.biome = mapInfo(id).r.biome)],
    C = S / 2,
    sd = m.seed % 999;
  m.cx = C;
  m.cz = C;
  m.start = { x: C, z: C + 6 }; // q: 난간까지의 거리
  for (let z = 0; z <= S; z++)
    for (let x = 0; x <= S; x++) {
      const k = z * (S + 1) + x,
        d = dist2(x, z, C, C) - q,
        n = fbm(x / 8, z / 8, sd, 3);
      m.hh[k] = d < 1 ? 0 : smooth(1, 11, d) * (1 + n * 3.5);
      m.pave[k] = d < -0.4 ? 1 : 0;
      m.dirt[k] = d < 4 ? 1 - smooth(0, 4, d) : 0;
      m.rock[k] = d > 7 ? smooth(7, 10, d) : 0;
    }
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) if (dist2(x + 0.5, z + 0.5, C, C) > q - 0.8) m.set(x, z, 0);
  const n = 12 * WIDE;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + TAU / n / 2,
      x = C + Math.cos(a) * q,
      z = C + Math.sin(a) * q;
    m.add(i % 2 ? 'brazier' : 'pole', x, z, { r: 0, br: 0 });
    if (i % 2) m.lights.push({ x, z, y: 1.4, c: '#ff8a30', i: 9, fire: 1 });
  }
  for (const s of [1, -1]) m.add('lion', C + s * 2.6, C - q - 1, { r: 0, br: 0 });
  m.add('pagoda', C - 13, C - q - 4, { r: 0, v: 0, y: 0 });
  m.add('hall1', C, C - q - 6, { r: 0, y: 0 });
  m.add('hall0', C + 13, C - q - 4, { r: 0, y: 0 });
  for (let i = 0; i < 70 * WIDE; i++) {
    const a = R() * TAU,
      d = q + R.range(2.5, 10),
      x = C + Math.cos(a) * d,
      z = C + Math.sin(a) * d;
    if (z < C && Math.abs(x - C) < 18) continue;
    m.add(R() < 0.35 ? R.pick(B.trees) : 'grass', x, z, { lc: B.leaf[0], br: 0 });
  }
  m.flood(C, C);
  m.reach = null;
  return m;
}
