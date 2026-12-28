// 들판: 마을, 성, 거점, 길, 수풀, 적 무리
import FOE from '../config/foe.js';
import { WIDE, SHORE } from '../data/rules.js';
import { GMap } from './map-core.js';
import { BIOME, mapInfo, DUNGEONS, DENS, NPCS } from '../data/world.js';
import { dist2, smooth, fbm, fbmRow, lerp, clamp } from '../core/util.js';
// 멀고 가까움만 가릴 때 쓰는 빠른 거리. 끝자리가 dist2와 달라질 수 있어 값을 남기는 데에는 쓰지 않는다
const gap = (ax, az, bx, bz) => Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz));
const LAY = [
  // (WIDE를 곱하기 전 자리) 마을, 성, 거점3, 동굴2
  {
    town: [70, 98],
    castle: [66, 24],
    posts: [
      [24, 66],
      [108, 62],
      [64, 60],
    ],
    caves: [
      [24, 104],
      [112, 28],
    ],
  },
  {
    town: [30, 92],
    castle: [98, 30],
    posts: [
      [30, 44],
      [70, 74],
      [108, 88],
    ],
    caves: [
      [62, 22],
      [92, 112],
    ],
  },
  {
    town: [96, 92],
    castle: [36, 30],
    posts: [
      [88, 40],
      [40, 74],
      [60, 110],
    ],
    caves: [
      [18, 104],
      [114, 60],
    ],
  },
  {
    town: [66, 72],
    castle: [66, 22],
    posts: [
      [22, 40],
      [110, 44],
      [30, 108],
    ],
    caves: [
      [106, 108],
      [66, 116],
    ],
  },
].map(l => {
  const k = p => p.map(v => v * WIDE);
  return { town: k(l.town), castle: k(l.castle), posts: l.posts.map(k), caves: l.caves.map(k) };
});
// 건물이 막은 자리. 뒤에 길 위의 칸을 다시 열 때 건물 속까지 열리지 않게 적어 둔다
function shut(m, ...a) {
  m.rect(...a);
  (m.shut ||= []).push(a);
}
function building(m, k, x, z, w, d, rot = 0) {
  m.add(k, x, z, { r: rot ? Math.PI / 2 : 0, v: 0 });
  const [a, b] = rot ? [d, w] : [w, d];
  shut(m, x - a / 2 - 0.6, z - b / 2 - 0.6, x + a / 2 + 0.6, z + b / 2 + 0.6);
}
let land = null;
// 땅의 높이와 흙, 바위, 돌바닥
function raise(m, S, B, L, poi, road) {
  const sd = m.seed % 9999,
    [tx, tz] = L.town,
    [kx, kz] = L.castle;
  // 45만 점을 도는 가장 무거운 곳이다. 잡음은 줄마다 한꺼번에 구하고, 닿지 않는 터는 거리를 재지 않는다
  const nz = (d, o, s, oct = 3) => fbmRow(S + 1, x => x / d + o, s, oct),
    [nh, nw, ne, nr, nd, nk] = [nz(21, 0, sd), nz(27, 40, sd + 3), nz(8, 0, sd + 5), nz(3, 0, 8, 2), nz(9, 0, sd + 11), nz(13, 7, sd + 21)];
  for (let z = 0; z <= S; z++) {
    const rowH = nh(z / 21),
      rowW = nw(z / 27 + 9),
      rowE = ne(z / 8),
      rowR = nr(z / 3),
      rowD = nd(z / 9),
      rowK = nk(z / 13),
      pz = poi.filter(p => Math.abs(z - p[1]) < p[2] * 1.45),
      qz = L.posts.filter(p => Math.abs(z - p[1]) < 8);
    for (let x = 0; x <= S; x++) {
      const k = z * (S + 1) + x,
        rd = road[k];
      let f = 1;
      for (const p of pz) if (Math.abs(x - p[0]) < p[2] * 1.45) f = Math.min(f, smooth(p[2] * 0.9, p[2] * 1.45, dist2(x, z, p[0], p[1])));
      const rf = smooth(1.5, 5, rd),
        ff = Math.min(f, 0.25 + 0.75 * rf);
      let h = (rowH[x] - 0.45) * 2.3 * ff;
      const lf = Math.min(f, rf),
        sink = smooth(B.water + 0.06, B.water - 0.02, rowW[x]) * lf;
      h = lerp(h, -1.15, sink);
      if (lf < 1) h = Math.max(h, lerp(0.02, h, lf));
      const e = Math.min(x, z, S - x, S - z),
        n = rowE[x],
        eb = 7 + n * 5;
      if (e < eb && f > 0.02) h += Math.pow(eb - e, 1.35) * 0.34 * (0.6 + n);
      m.hh[k] = h;
      let dirt = Math.max(1 - smooth(0.6, 2.6, rd + (rowR[x] - 0.5) * 2), smooth(0.62, 0.8, rowD[x]) * 0.7, h < -0.1 && h > -0.6 ? 0.75 : 0);
      for (const p of qz) if (Math.abs(x - p[0]) < 8) dirt = Math.max(dirt, 1 - smooth(4, 8, dist2(x, z, p[0], p[1]) + n * 4));
      m.dirt[k] = dirt;
      m.rock[k] = Math.max(e < eb ? smooth(eb, eb - 3, e) : 0, smooth(0.66, 0.8, rowK[x]) * 0.85);
      if (Math.abs(x - tx) < 17 && Math.abs(z - tz) < 17) m.pave[k] = 1 - smooth(13.5, 16.5, dist2(x, z, tx, tz) + n * 3);
      else if (Math.abs(x - kx) < 11 && Math.abs(z - kz + 2) < 8) m.pave[k] = 1;
    }
  }
}
export function field(id) {
  const S = 134 * WIDE,
    A = WIDE * WIDE,
    m = new GMap(id, S, S),
    R = m.r,
    B = BIOME[(m.biome = mapInfo(id).r.biome)],
    L = LAY[m.reg % 4],
    sd = m.seed % 9999;
  const [tx, tz] = L.town,
    [kx, kz] = L.castle;
  m.town = { x: tx, z: tz, r: 17 };
  m.castle = { x: kx, z: kz };
  m.start = { x: tx, z: tz + 5 };
  const caves = [...DUNGEONS, ...DENS].filter(d => (d.apart ? 7 : d.reg) === m.reg), // 심마굴의 reg는 들어온 지역이라 바뀐다. 옛 입구가 있던 곤륜의 배치만 그대로 지킨다
    poi = [[tx, tz, 19], [kx, kz - 1, 17], ...L.posts.map(p => [...p, 8]), ...caves.map((c, i) => [...L.caves[i], 5])];
  m.wet = new Uint8Array(S * S); // 1 물, 2 지도 가장자리
  // 길
  const road = new Float32Array((S + 1) * (S + 1)).fill(99);
  const carve = (a, b) => {
    const mx = (a[0] + b[0]) / 2 + R.range(-13, 13) * WIDE * 0.7,
      mz = (a[1] + b[1]) / 2 + R.range(-13, 13) * WIDE * 0.7;
    for (let t = 0; t <= 1; t += 0.008 / WIDE) {
      const u = 1 - t,
        x = u * u * a[0] + 2 * u * t * mx + t * t * b[0],
        z = u * u * a[1] + 2 * u * t * mz + t * t * b[1];
      for (let j = -5; j <= 5; j++)
        for (let i = -5; i <= 5; i++) {
          const X = Math.round(x) + i,
            Z = Math.round(z) + j;
          if (X < 0 || Z < 0 || X > S || Z > S) continue;
          const k = Z * (S + 1) + X,
            q = road[k],
            dx = X - x,
            dz = Z - z;
          if (dx * dx + dz * dz < q * q * 1.001) road[k] = Math.min(q, dist2(X, Z, x, z)); // 이미 더 가까우면 거리를 재지 않는다
        }
    }
  };
  const T = [tx, tz];
  for (const p of L.posts) carve(T, p);
  carve(L.posts[2], [kx, kz + 11]);
  carve(T, [kx, kz + 11]);
  caves.forEach((c, i) => carve(L.posts[i], [L.caves[i][0], L.caves[i][1] + 2]));
  // 땅은 지역마다 늘 같고 만든 뒤에 바뀌지 않는다. 귀환하거나 던전에서 나올 때 다시 구하지 않게 마지막 것을 둔다
  if (land?.id !== id) {
    raise(m, S, B, L, poi, road);
    land = { id, hh: m.hh, dirt: m.dirt, rock: m.rock, pave: m.pave };
  } else Object.assign(m, land);
  for (let z = 0; z < S; z++)
    for (let x = 0; x < S; x++) {
      const e = Math.min(x, z, S - 1 - x, S - 1 - z);
      if (e < 6 || m.h(x + 0.5, z + 0.5) < SHORE) {
        m.walk[z * S + x] = 0;
        m.wet[z * S + x] = e < 6 ? 2 : 1;
      }
      if (road[z * (S + 1) + x] < 2.3) m.keep[z * S + x] = 1;
    }
  const kept = (x, z) => m.keep[Math.floor(z) * S + Math.floor(x)] === 1;
  // 마을
  building(m, 'hall1', tx, tz - 11.5, 6.6, 4.6);
  building(m, 'hall0', tx - 9.5, tz - 9, 5, 4);
  building(m, 'hall3', tx + 9.5, tz - 9.5, 5.6, 4);
  building(m, 'hall2', tx - 13, tz, 4, 3.6, 1);
  building(m, 'hall2', tx - 12.5, tz + 8, 4, 3.6, 1);
  building(m, 'hall0', tx + 13.5, tz - 1.5, 5, 4);
  m.add('pagoda', tx - 16.5, tz - 14, { r: 0, v: 0 });
  shut(m, tx - 19, tz - 16.5, tx - 14, tz - 11.5);
  m.add('well', tx + 4.5, tz + 1.5, { r: 0, br: 1 });
  for (const [x, z, r] of [
    [-5.6, -4.3, 0],
    [5.6, -4.6, 0],
    [9.5, 5, 0],
  ]) {
    m.add('stall', tx + x, tz + z, { r, br: 0 });
    m.rect(tx + x - 1, tz + z - 0.5, tx + x + 1, tz + z + 0.6);
  }
  for (const [x, z] of [
    [-3.4, -7.8],
    [3.4, -7.8],
    [-8, 3.5],
    [8, 9],
    [-6, 11],
    [2.5, 12.5],
  ]) {
    m.add('pole', tx + x, tz + z, { r: 0, br: 0.2 });
    m.lights.push({ x: tx + x + 0.65, z: tz + z, y: 2.2, c: '#ff7a3a', i: 7 });
  }
  for (const [k, x, z] of [
    ['jar', -7.5, -6],
    ['crate', 7.6, -5.8],
    ['crate', -10, 3.6],
    ['jar', 11.5, 3],
    ['lion', -2.2, -8.6],
    ['lion', 2.2, -8.6],
    ['stele', 6.5, 12],
  ])
    m.add(k, tx + x, tz + z, { r: 0, br: 0.6 });
  m.add('paifang', tx, tz + 15, { r: 0 });
  for (const x of [-2.6, -1.35, 1.35, 2.6]) m.block(tx + x, tz + 15, 0.5);
  for (const n of NPCS) m.npcs.push({ ...n, x: tx + n.at[0], z: tz + n.at[1], dir: n.dir || 0.5 });
  // 성
  const c0 = m.props.length;
  m.add('gatehouse', kx, kz + 6, { r: 0 });
  m.add('gatedoor', kx, kz + 6, { r: 0 });
  for (const s of [1, -1]) {
    for (let i = 0; i < 2; i++) m.add('wall', kx + s * (6.4 + i * 4), kz + 6, { r: 0 });
    m.add('tower', kx + s * 13.4, kz + 6, { r: 0 });
    m.add('tower', kx + s * 13.4, kz - 11, { r: 0 });
    for (let i = 0; i < 4; i++) m.add('wall', kx + s * 13.4, kz + 2.4 - i * 4, { r: Math.PI / 2 });
    m.add('lion', kx + s * 3, kz + 9, { r: 0, br: 0.5 });
  }
  for (let i = 0; i < 6; i++) m.add('wall', kx - 10 + i * 4, kz - 11, { r: 0 });
  m.add('keep', kx, kz - 4, { r: 0 });
  m.rect(kx - 15, kz - 13, kx + 15, kz + 7.6);
  m.npcs.push({
    k: 'gate',
    n: '수성 문관',
    t: '성문 문관',
    x: kx + 4.4,
    z: kz + 9.6,
    dir: 0.6,
    look: { body: 'armor', c: ['#6a2a2a', '#2a2020', '#e0b040'], hat: 'helm', weapon: 'spear' },
    say: '이 성을 원한다면 마을의 공성 모집관을 찾으시오.',
  });
  m.castleFlag = { x: kx - 4.8, z: kz + 9.6 };
  // 거점
  L.posts.forEach(([x, z], i) => {
    m.posts.push({ i, x, z });
    for (const [k, a, d] of [
      ['tent', 0.4, 6.2],
      ['tent', 2.6, 6.2],
      ['barricade', 4.3, 5.8],
      ['barricade', 5.4, 5.8],
      ['crate', 1.6, 5.4],
    ]) {
      const X = x + Math.cos(a) * d,
        Z = z + Math.sin(a) * d;
      if (!kept(X, Z)) m.add(k, X, Z, { r: k === 'barricade' ? a : a + 1, br: k === 'tent' ? 1.3 : 0.9 });
    }
    m.block(x, z, 0.6);
    m.lights.push({ x: x + 1.5, z: z + 2, y: 1.1, c: '#ff8a30', i: 12, fire: 1 });
    m.add('brazier', x + 1.5, z + 2, { r: 0, br: 0.3 });
  });
  caves.forEach((c, i) => {
    const [x, z] = L.caves[i];
    m.rect(x - 4.4, z - 4.6, x + 4.4, z - 0.2);
    if (c.apart) {
      // 심마굴은 전송 술사만 보내 준다. 입구가 있던 자리는 눈 덮인 소나무로 막아 맵 배치를 지킨다. 난수를 쓰면 뒤의 배치가 모두 밀리므로 v와 r을 적어 준다
      for (const k of [-3, 0, 3]) m.add('snowpine', x + k, z - 2.4, { v: 0, r: k, s: 1.5, lc: B.leaf[0] });
      return;
    }
    m.add('cave', x, z - 1.4, { r: 0, s: 1.15 });
    m.portals.push({ x, z: z + 1, to: c.id + '_0', n: c.n, lv: c.lv, den: c.id[0] === 'm' });
    for (const s of [1, -1]) m.lights.push({ x: x + s * 2.07, z: z - 0.4, y: 2, c: '#ff8a30', i: 10, fire: 1 });
  });
  // 수풀
  const lc = () => {
      const v = R();
      return B.leaf[v < 0.6 ? 0 : 1];
    },
    far = (x, z, k = 1) => poi.every(p => gap(x, z, p[0], p[1]) > p[2] * k),
    clr = (x, z) => m.ok(x, z) && !kept(x, z);
  for (let i = 0; i < 820 * B.tree * A; i++) {
    const x = R.range(2, S - 2),
      z = R.range(2, S - 2),
      d = fbm(x / 15, z / 15, sd + 31, 3),
      e = Math.min(x, z, S - x, S - z);
    if (d < 0.47 && e > 9) continue;
    if (e < 6.5) {
      if (R() < 0.45 && far(x, z, 1.15)) m.add(R.pick(B.trees), x, z, { lc: lc(), br: 0, s: R.range(0.9, 1.35), sy: R.range(0.9, 1.15) });
      continue;
    }
    if (!clr(x, z) || !far(x, z, 1.12) || !clr(x + 1.3, z) || !clr(x - 1.3, z) || !clr(x, z + 1.3)) continue;
    m.add(R.pick(B.trees), x, z, { lc: lc(), s: R.range(0.85, 1.25), sy: R.range(0.9, 1.15) });
  }
  for (let i = 0; i < 120 * A; i++) {
    const x = R.range(6, S - 6),
      z = R.range(6, S - 6),
      q = R();
    if (!clr(x, z) || !far(x, z, 1.1)) continue;
    m.add(q < 0.5 ? 'rock' : q < 0.85 ? 'boulder' : 'crag', x, z, { c: q < 0.85 ? B.k : B.k, s: q < 0.85 ? R.range(0.7, 1.3) : R.range(0.5, 0.8) });
  }
  for (let i = 0; i < 58 * WIDE; i++) {
    const a = (i / (58 * WIDE)) * 4,
      s = a | 0,
      t = (a % 1) * S,
      o = 2.5;
    const [x, z] = [
      [t, o],
      [S - o, t],
      [S - t, S - o],
      [o, S - t],
    ][s];
    if (R() < 0.8) m.add('crag', x, z, { c: B.k, br: 0, s: R.range(0.8, 1.4), y: m.h(x, z) - 0.6 });
  }
  for (let i = 0; i < 2600 * B.grass * A; i++) {
    const x = R.range(4, S - 4),
      z = R.range(4, S - 4);
    if (gap(x, z, tx, tz) < 15 || !m.ok(x, z) || (kept(x, z) && R() < 0.85) || (Math.abs(x - kx) < 15 && Math.abs(z - kz) < 14)) continue;
    const q = R();
    m.add(q < 0.86 ? 'grass' : q < 0.95 ? 'flower' : 'bush', x, z, {
      lc: q < 0.86 ? R.pick(B.g) : q < 0.95 ? '#ffffff' : lc(),
      br: 0,
      s: R.range(0.7, 1.25),
    });
  }
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) if (kept(x, z) && m.hh[z * (S + 1) + x] > -0.3 && far(x, z, 0.8)) m.set(x, z, 1);
  for (const a of m.shut) m.rect(...a);
  m.flood(m.start.x, m.start.z);
  // 무리 배치: 세력 근거지(보로노이)
  const F = [];
  mapInfo(id).r.loc.forEach((f, i) => {
    F.push(f);
    F.push(mapInfo(id).r.dem[i % 2]);
  });
  if (F.length < 4) F.push(...mapInfo(id).r.loc, mapInfo(id).r.dem[1]);
  const anc = [];
  for (let i = 0; i < 10 * A; i++) {
    const [x, z] = [R.range(14, S - 14), R.range(14, S - 14)];
    anc.push([x, z, F[i % F.length]]);
  }
  // 정예의 무리를 먼저 멀찍이 놓고, 남은 땅에 졸개의 무리를 놓는다. 우두머리는 정예의 자리 가운데서 고른다
  const N = FOE.pack.field * A;
  for (let i = 0; i < N; i++) {
    const elite = i < N * FOE.pack.elite;
    let x,
      z,
      k = 0;
    do {
      x = R.range(9, S - 9);
      z = R.range(9, S - 9);
    } while (
      k++ < 300 &&
      (!m.reachable(x, z) ||
        gap(x, z, tx, tz) < 23 ||
        m.packs.some(p => gap(p.x, p.z, x, z) < FOE.pack.gap[elite || p.elite ? 1 : 0]) ||
        L.posts.some(p => gap(p[0], p[1], x, z) < 10) ||
        gap(x, z, kx, kz) < 17)
    );
    if (k > 300) continue;
    const t = clamp((dist2(x, z, tx, tz) - 20) / (80 * WIDE), 0, 1),
      a = anc.reduce((b, c) => (gap(c[0], c[1], x, z) < gap(b[0], b[1], x, z) ? c : b));
    m.packs.push({ x, z, fac: a[2], t, n: R.int(...FOE.pack.n), elite });
  }
  const bs = m.packs.filter(p => p.elite && p.t > 0.45);
  for (let i = 0; i < FOE.pack.boss && bs.length; i++) {
    const p = bs.splice(R.int(0, bs.length - 1), 1)[0];
    p.boss = 1;
    p.elite = false;
    p.n = FOE.pack.bossN;
    if (i % 2) p.fac = mapInfo(id).r.dem[0];
    else p.fac = mapInfo(id).r.loc[0];
  }
  m.tidy();
  return m;
}
