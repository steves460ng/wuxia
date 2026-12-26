// 맵의 공통 틀: 높이, 걸을 수 있는 칸, 물건 놓기, 닿는 곳, 들판 마무리
import { mapInfo } from '../data/world.js';
import { hashStr, rng, clamp, vnoise, dist2, TAU, lerp } from '../core/util.js';
import { PINFO } from '../gfx/props.js';
import { WADE } from '../data/rules.js';
import { findPath } from './map-path.js';
// 적·나무·방의 수는 넓이(WIDE²)에 맞춰 늘어 빽빽함이 그대로다
export class GMap {
  constructor(id, W, H) {
    Object.assign(this, mapInfo(id), { W, H });
    this.walk = new Uint8Array(W * H).fill(1);
    const n = (W + 1) * (H + 1);
    this.hh = new Float32Array(n);
    this.dirt = new Float32Array(n);
    this.rock = new Float32Array(n);
    this.pave = new Float32Array(n);
    this.props = [];
    this.lights = [];
    this.packs = [];
    this.npcs = [];
    this.portals = [];
    this.posts = [];
    this.keep = new Uint8Array(W * H);
    this.solid = new Uint8Array(W * H);
    /* 물건이 막은 칸(물과 구분) */ this.seed = hashStr(id);
    this.r = rng(this.seed);
  }
  vi(x, z) {
    return clamp(z, 0, this.H) * (this.W + 1) + clamp(x, 0, this.W);
  }
  h(x, z) {
    x = clamp(x, 0, this.W - 0.001);
    z = clamp(z, 0, this.H - 0.001);
    const i = x | 0,
      j = z | 0,
      u = x - i,
      v = z - j,
      k = j * (this.W + 1) + i,
      a = this.hh;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + this.W + 1] * (1 - u) + a[k + this.W + 2] * u) * v;
  }
  ground(x, z) {
    const o = Math.max(-x, -z, x - this.W, z - this.H, 0),
      k = this.vi(x, z);
    return {
      h: this.hh[k] + (o ? o * 0.55 + vnoise(x * 0.3, z * 0.3, 5) * o * 0.5 : 0),
      dirt: this.dirt[k],
      rock: Math.max(this.rock[k], o ? 1 : 0),
      pave: this.pave[k],
      ao: this.ao ? this.ao(x, z) : 1,
    };
  }
  ok(x, z) {
    const i = Math.floor(x),
      j = Math.floor(z);
    return i >= 0 && j >= 0 && i < this.W && j < this.H && this.walk[j * this.W + i] === 1;
  }
  set(x, z, v) {
    const i = Math.floor(x),
      j = Math.floor(z);
    if (i >= 0 && j >= 0 && i < this.W && j < this.H) {
      this.walk[j * this.W + i] = v;
      this.solid[j * this.W + i] = v ? 0 : 1;
    }
  }
  block(x, z, r) {
    for (let j = Math.floor(z - r); j <= z + r; j++)
      for (let i = Math.floor(x - r); i <= x + r; i++) if (dist2(i + 0.5, j + 0.5, x, z) <= r + 0.25) this.set(i, j, 0);
  }
  rect(x0, z0, x1, z1, v = 0) {
    for (let j = Math.floor(z0); j < z1; j++) for (let i = Math.floor(x0); i < x1; i++) this.set(i, j, v);
  }
  add(k, x, z, o = {}) {
    const v = o.v ?? (PINFO[k]?.[1] ? this.r.int(0, PINFO[k][1] - 1) : 0);
    this.props.push({ k, v, x, z, y: o.y ?? this.h(x, z), r: o.r ?? this.r() * TAU, s: o.s || 1, sy: o.sy, c: o.c, lc: o.lc });
    const br = o.br ?? PINFO[k]?.[0];
    if (br) this.block(x, z, (this.props.at(-1).br = br * (o.s || 1)));
  }
  los(x0, z0, x1, z1) {
    const d = dist2(x0, z0, x1, z1),
      n = Math.ceil(d * 3);
    let a = x0,
      b = z0;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = lerp(x0, x1, t),
        z = lerp(z0, z1, t);
      if (!this.pass(a, b, x, z)) return false;
      a = x;
      b = z;
    }
    return true;
  }
  // 막힌 두 칸 사이의 모서리를 대각선으로 빠져나가지 못한다. 그러면 길 찾기로는 나올 수 없는 틈에 갇힌다
  pass(x0, z0, x, z) {
    return this.ok(x, z) && (Math.floor(x0) === Math.floor(x) || Math.floor(z0) === Math.floor(z) || this.ok(x0, z) || this.ok(x, z0));
  }
  flood(x, z) {
    const { W, H, walk } = this,
      a = (this.reach = new Uint8Array(W * H)),
      s = new Int32Array(W * H); // 칸마다 한 번만 넣는다
    let n = 1;
    s[0] = Math.floor(z) * W + Math.floor(x);
    a[s[0]] = 1;
    const put = c => {
      if (c > 0 && c < W * H && !a[c] && walk[c]) {
        a[c] = 1;
        s[n++] = c;
      }
    };
    while (n) {
      const c = s[--n],
        i = c % W;
      if (i) put(c - 1);
      if (i < W - 1) put(c + 1);
      put(c - W);
      put(c + W);
    }
  }
  reachable(x, z) {
    return this.ok(x, z) && (!this.reach || this.reach[Math.floor(z) * this.W + Math.floor(x)] === 1);
  }
  near(x, z, r = 2) {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * TAU,
        d = Math.random() * r * (1 + k / 20),
        X = x + Math.cos(a) * d,
        Z = z + Math.sin(a) * d;
      if (this.reachable(X, Z)) return [X, Z];
    }
    for (let q = 1; q < 40; q++)
      for (let j = -q; j <= q; j++)
        for (let i = -q; i <= q; i++) if (this.reachable(x + i, z + j)) return [Math.floor(x + i) + 0.5, Math.floor(z + j) + 0.5];
    return [x, z];
  }
  random(minD = 0, x = 0, z = 0, maxD = 1e9) {
    for (let k = 0; k < 4000; k++) {
      const X = maxD < 1e9 ? x + (Math.random() * 2 - 1) * maxD : 3 + Math.random() * (this.W - 6),
        Z = maxD < 1e9 ? z + (Math.random() * 2 - 1) * maxD : 3 + Math.random() * (this.H - 6);
      if (this.reachable(X, Z) && dist2(X, Z, x, z) >= minD) return [X, Z];
    }
    return [this.start.x, this.start.z];
  }
  // 드나들 수 없는 고립된 칸은 막아 둔다
  seal(x, z) {
    this.flood(x, z);
    for (let c = 0; c < this.walk.length; c++) if (this.walk[c] && !this.reach[c]) this.walk[c] = 0;
  }
  // 들판 마무리: 길을 덮은 바위를 치우고, 물가의 마른 땅은 걸을 수 있게 한다. 배치를 바꾸지 않도록 모두 놓은 뒤에 한다
  tidy() {
    const { W, H } = this,
      over = p => {
        if (!['rock', 'boulder', 'crag'].includes(p.k) || !p.br) return false;
        const r = p.br * 1.1;
        for (let j = Math.floor(p.z - r); j <= p.z + r; j++)
          for (let i = Math.floor(p.x - r); i <= p.x + r; i++) if (this.keep[j * W + i] && dist2(i + 0.5, j + 0.5, p.x, p.z) <= r) return true;
        return false;
      };
    const out = this.props.filter(over);
    if (out.length) {
      const S = new Set(out);
      this.props = this.props.filter(p => !S.has(p));
      for (const p of out)
        for (let j = Math.floor(p.z - p.br - 1); j <= p.z + p.br + 1; j++)
          for (let i = Math.floor(p.x - p.br - 1); i <= p.x + p.br + 1; i++)
            if (this.wet[j * W + i] !== 2 && dist2(i + 0.5, j + 0.5, p.x, p.z) <= p.br + 0.25) {
              this.solid[j * W + i] = 0;
              this.walk[j * W + i] = this.wet[j * W + i] ? 0 : 1;
            }
      const nb = new Set();
      for (const q of out) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) nb.add(((q.x >> 3) + i) * 4096 + (q.z >> 3) + j);
      for (const p of this.props)
        if (p.br && nb.has((p.x >> 3) * 4096 + (p.z >> 3)) && out.some(q => dist2(p.x, p.z, q.x, q.z) < p.br + q.br + 2)) this.block(p.x, p.z, p.br);
    }
    for (let z = 0; z < H; z++)
      for (let x = 0; x < W; x++) {
        const c = z * W + x;
        if (this.wet[c] === 1 && !this.solid[c] && this.h(x + 0.5, z + 0.5) > WADE) this.walk[c] = 1;
      }
    this.seal(this.start.x, this.start.z);
  }
  path(...a) {
    return findPath(this, ...a);
  }
}
