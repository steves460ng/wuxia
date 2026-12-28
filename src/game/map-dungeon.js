// 던전과 마굴
import FOE from '../config/foe.js';
import { mapInfo, THEME } from '../data/world.js';
import { WIDE } from '../data/rules.js';
import { GMap } from './map-core.js';
import { dist2, smooth, fbmRow, clamp } from '../core/util.js';
export function dungeon(id) {
  const I = mapInfo(id),
    S = 78 * WIDE,
    A = WIDE * WIDE,
    m = new GMap(id, S, S),
    R = m.r,
    th = (m.theme = I.D.theme),
    T = THEME[th];
  m.walk.fill(0);
  const fl = new Uint8Array(S * S);
  m.fl = fl;
  m.floorAt = (x, z) => x >= 0 && z >= 0 && x < S && z < S && fl[z * S + x] > 0;
  m.floorNear = (x, z) => {
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (m.floorAt(x + i, z + j)) return true;
    return false;
  };
  const rooms = [];
  for (let k = 0; k < 12000 && rooms.length < 6 * A; k++) {
    const big = rooms.length === 0 && I.last,
      w = big ? 18 : R.int(8, 22),
      h = big ? 17 : R.int(8, 21),
      x = R.int(3, S - w - 3),
      z = R.int(3, S - h - 3);
    if (rooms.some(r => x < r.x + r.w + 3 && x + w + 3 > r.x && z < r.z + r.h + 3 && z + h + 3 > r.z)) continue;
    rooms.push({ x, z, w, h, cx: x + w / 2, cz: z + h / 2, big });
  }
  const cut = (x, z) => {
    if (x > 1 && z > 1 && x < S - 2 && z < S - 2) {
      fl[z * S + x] = fl[z * S + x] || 1;
    }
  };
  for (const r of rooms) {
    const round = !r.big && R() < 0.35;
    for (let j = 0; j < r.h; j++)
      for (let i = 0; i < r.w; i++) {
        if (round && Math.hypot((i + 0.5) / r.w - 0.5, (j + 0.5) / r.h - 0.5) > 0.53) continue;
        const ch = r.w > 9 && (i < 2 || i > r.w - 3) && (j < 2 || j > r.h - 3);
        if (!round && ch && (r.cx | 0) % 2) continue;
        cut(r.x + i, r.z + j);
      }
  }
  const cor = new Uint8Array(S * S);
  /* 통로 자리: 물건을 놓지 않아야 끊긴 방이 생기지 않는다 */ const con = [rooms[0]],
    rest = rooms.slice(1),
    link = (a, b) => {
      let x = a.cx | 0,
        z = a.cz | 0;
      const ex = b.cx | 0,
        ez = b.cz | 0,
        f = R() < 0.5;
      const put = () => {
        for (let j = -1; j < 2; j++)
          for (let i = -1; i < 2; i++) {
            cut(x + i, z + j);
            cor[(z + j) * S + x + i] = 1;
          }
      };
      const mx = () => {
          while (x !== ex) {
            put();
            x += Math.sign(ex - x);
          }
        },
        mz = () => {
          while (z !== ez) {
            put();
            z += Math.sign(ez - z);
          }
        };
      f ? (mx(), mz()) : (mz(), mx());
      put();
    };
  while (rest.length) {
    let b = null;
    for (const a of con)
      for (const c of rest) {
        const d = dist2(a.cx, a.cz, c.cx, c.cz);
        if (!b || d < b[2]) b = [a, c, d];
      }
    link(b[0], b[1]);
    b[1].dep = (b[0].dep || 0) + 1;
    con.push(b[1]);
    rest.splice(rest.indexOf(b[1]), 1);
  }
  for (let i = 0; i < 3 * A; i++) {
    const a = R.pick(rooms),
      n = rooms.filter(b => b !== a).sort((b, c) => dist2(a.cx, a.cz, b.cx, b.cz) - dist2(a.cx, a.cz, c.cx, c.cz));
    link(a, n[R.int(1, 4)]);
  }
  const deep = Math.max(...rooms.map(r => r.dep || 0));
  const boss = rooms[0],
    far = rooms.slice(1).reduce((a, b) => (dist2(b.cx, b.cz, boss.cx, boss.cz) > dist2(a.cx, a.cz, boss.cx, boss.cz) ? b : a));
  far.ent = 1;
  m.start = { x: far.cx, z: far.cz + 2 };
  for (let i = 0; i < S * S; i++) if (fl[i]) m.walk[i] = 1;
  const nd = fbmRow(S + 1, x => x / 6, m.seed % 99, 3);
  for (let z = 0; z <= S; z++) {
    const row = nd(z / 6);
    for (let x = 0; x <= S; x++) m.dirt[z * (S + 1) + x] = smooth(0.52, 0.75, row[x]);
  }
  for (const r of rooms)
    if (r.big || R() < 0.4) for (let j = 2; j <= r.h - 2; j++) for (let i = 2; i <= r.w - 2; i++) m.pave[(r.z + j) * (S + 1) + r.x + i] = 1;
  // 액체 웅덩이
  if (T.liquid)
    for (const r of rooms)
      if (!r.ent && r !== boss /* 내려가는 계단 자리 */ && !r.big && R() < 0.55) {
        const px = r.cx + R.range(-1.5, 1.5),
          pz = r.cz + R.range(-1.5, 1.5),
          pr = Math.min(r.w, r.h) * 0.24;
        m.hasLiquid = 1;
        r.pool = [px, pz, pr];
        for (let z = Math.floor(pz - pr - 1); z <= pz + pr + 1; z++)
          for (let x = Math.floor(px - pr - 1); x <= px + pr + 1; x++) {
            const d = dist2(x, z, px, pz);
            if (d < pr) m.hh[z * (S + 1) + x] = -1.1;
            if (dist2(x + 0.5, z + 0.5, px, pz) < pr + 0.3 && m.floorAt(x, z)) m.walk[z * S + x] = 0;
          }
        m.lights.push({ x: px, z: pz, y: 0.8, c: T.liquid, i: 14 });
      }
  m.ao = (x, z) => {
    let n = 0;
    for (const [i, j] of [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
    ])
      if (!m.floorAt(x + i, z + j)) n++;
    return [1, 0.72, 0.58, 0.5, 0.4][n];
  };
  let tc = 0;
  for (let z = 1; z < S - 1; z++)
    for (let x = 1; x < S - 1; x++) {
      if (m.floorAt(x, z)) continue;
      const a = m.floorAt(x, z + 1),
        b = m.floorAt(x + 1, z);
      if ((a || b) && (x * 7 + z * 11) % 9 === 0 && !m.lights.some(l => dist2(l.x, l.z, x, z) < 7)) {
        m.add('torch', a ? x + 0.5 : x + 1.03, a ? z + 1.03 : z + 0.5, { r: a ? 0 : Math.PI / 2, br: 0, c: '#ffffff' });
        m.lights.push({ x: a ? x + 0.5 : x + 1.3, z: a ? z + 1.3 : z + 0.5, y: 1.85, c: T.acc, i: 13, fire: 1 });
        tc++;
      }
    }
  const tint = { crystal: th === 'ice' ? '#a8e4ff' : '#b070ff', pillar: T.w === '#7a9ab8' ? '#b8d4ea' : '#9a8f80', rock: T.w, spike: '#ffffff' };
  for (const r of rooms) {
    const n = r.big ? 0 : Math.round(R.int(2, 5) * Math.max(1, (r.w * r.h) / 130));
    for (let i = 0; i < n; i++) {
      const k = R.pick(T.props),
        x = r.x + (R() < 0.5 ? R.range(1.2, 2.2) : r.w - R.range(1.2, 2.2)),
        z = r.z + R.range(1.4, r.h - 1.4);
      if (!m.ok(x, z) || (!m.ok(x + 1, z) && !m.ok(x - 1, z))) continue;
      if (
        [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ].some(([a, b]) => cor[Math.floor(z + b) * S + Math.floor(x + a)])
      )
        continue;
      m.add(k, x, z, {
        c: tint[k],
        r: ['pillar', 'coffin', 'terracotta', 'brazier'].includes(k) ? 0 : undefined,
        br: k === 'coffin' ? 0.9 : k === 'bones' ? 0 : k === 'brazier' ? 0.3 : undefined,
      });
      if (k === 'brazier') m.lights.push({ x, z, y: 1.1, c: T.acc, i: 11, fire: 1 });
    }
    if (r.big)
      for (const [i, j] of [
        [3, 3],
        [r.w - 3, 3],
        [3, r.h - 3],
        [r.w - 3, r.h - 3],
        [3, r.h / 2],
        [r.w - 3, r.h / 2],
      ]) {
        m.add('pillar', r.x + i, r.z + j, { r: 0, c: tint.pillar, br: 0.6 });
        m.lights.push({ x: r.x + i + 0.8, z: r.z + j + 0.8, y: 1.5, c: T.acc, i: 13 });
      }
  }
  // 통로를 확실히 이어 준다
  m.set(boss.cx, boss.cz + 1, 1);
  m.set(boss.cx, boss.cz + 2, 1);
  m.set(boss.cx, boss.cz + 3, 1);
  m.set(far.cx, far.cz - 1.2, 1);
  m.set(far.cx, far.cz, 1);
  m.set(far.cx, far.cz + 1, 1);
  m.flood(m.start.x, m.start.z);
  if (!m.reachable(boss.cx, boss.cz)) {
    m.props = m.props.filter(p => p.k === 'torch' || p.k === 'bones');
    for (let i = 0; i < S * S; i++) if (fl[i]) m.walk[i] = 1;
    for (const r of rooms)
      if (r.pool)
        for (let z = 0; z < S; z++)
          for (let x = 0; x < S; x++) if (dist2(x + 0.5, z + 0.5, r.pool[0], r.pool[1]) < r.pool[2] + 0.3) m.walk[z * S + x] = 0;
    m.flood(m.start.x, m.start.z);
  }
  const F = I.D.fac;
  rooms.forEach((r, i) => {
    if (r.ent) return;
    const f = F[i % F.length],
      b = r.big,
      elite = b || R() < FOE.pack.denElite,
      c = elite ? 1 : Math.max(2, Math.round((r.w * r.h) / 62)),
      n = Math.round(((r.w * r.h) / 26 / c) * 2);
    for (let k = 0; k < c; k++) {
      const p = c > 2 ? m.near(r.x + r.w * (0.2 + 0.6 * R()), r.z + r.h * (0.2 + 0.6 * R()), 3) : m.near(r.cx + (k ? 2 : -2), r.cz, 3);
      m.packs.push({
        x: p[0],
        z: p[1],
        fac: b ? F[F.length - 1] : k ? F[(i + 1) % F.length] : f,
        t: clamp(((r.dep || 0) / deep) * 0.8 + R() * 0.3, 0, 1),
        n: b ? FOE.pack.lordN : clamp(n >> 1, 2, 4),
        elite,
        boss: b ? 3 : 0,
      });
    }
  });
  m.seal(m.start.x, m.start.z);
  m.add('stairs', far.cx, far.cz - 2, { r: 0, br: 0, c: '#ffffff' });
  m.portals.push({
    x: far.cx,
    z: far.cz - 1.2,
    to: I.floor ? `${I.D.id}_${I.floor - 1}` : 'r' + I.reg,
    n: I.floor ? `${I.floor}층으로` : '바깥으로',
    up: 1,
  });
  m.lights.push({ x: far.cx, z: far.cz - 1, y: 1.4, c: '#80c8ff', i: 12 });
  if (!I.last) {
    m.add('stairs', boss.cx, boss.cz, { r: 0, br: 0 });
    m.portals.push({ x: boss.cx, z: boss.cz + 1, to: `${I.D.id}_${I.floor + 1}`, n: `${I.floor + 2}층으로` });
    m.lights.push({ x: boss.cx, z: boss.cz, y: 1.4, c: '#ff70c0', i: 12 });
  } else m.bossAt = { x: boss.cx, z: boss.cz };
  return m;
}
