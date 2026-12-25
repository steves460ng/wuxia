// 길 찾기
// 가까우면 곧장, 아니면 A*(이진 힙). 끝까지 못 찾으면 가장 가까운 데까지의 길을 돌려준다
export function findPath(m, x0, z0, x1, z1, lim = 5200) {
  const { W, H, walk } = m;
  let sx = Math.floor(x0),
    sz = Math.floor(z0),
    ex = Math.floor(x1),
    ez = Math.floor(z1);
  if (!m.ok(x1, z1)) {
    const n = m.near(x1, z1, 1);
    ex = Math.floor(n[0]);
    ez = Math.floor(n[1]);
    x1 = n[0];
    z1 = n[1];
  }
  if (m.los(x0, z0, x1, z1)) return [[x1, z1]];
  const st = ++m.stamp || (m.stamp = 1);
  if (!m.gs) {
    m.gs = new Float32Array(W * H);
    m.gt = new Uint32Array(W * H);
    m.from = new Int32Array(W * H);
    m.cl = new Uint32Array(W * H);
  }
  const { gs, gt, from, cl } = m,
    S = sz * W + sx,
    E = ez * W + ex,
    hp = [],
    hf = [];
  const far = Math.max(Math.abs(sx - ex), Math.abs(sz - ez)) > 50,
    wt = far ? 1.5 : 1;
  if (far || (lim >= 5000 && m.fl) /* 던전은 가까워도 길이 멀리 돈다 */) lim = Math.max(lim, 150000);
  /* 먼 길은 조금 돌더라도 빨리 찾는다 */ const hst = c => {
    const dx = Math.abs((c % W) - ex),
      dz = Math.abs(((c / W) | 0) - ez);
    return (dx + dz - 0.586 * Math.min(dx, dz)) * wt;
  };
  const push = (c, f) => {
    let i = hp.length;
    hp.push(c);
    hf.push(f);
    while (i) {
      const p = (i - 1) >> 1;
      if (hf[p] <= f) break;
      hp[i] = hp[p];
      hf[i] = hf[p];
      i = p;
    }
    hp[i] = c;
    hf[i] = f;
  };
  const pop = () => {
    const r = hp[0],
      c = hp.pop(),
      f = hf.pop(),
      n = hp.length;
    if (n) {
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= n) break;
        if (k + 1 < n && hf[k + 1] < hf[k]) k++;
        if (hf[k] >= f) break;
        hp[i] = hp[k];
        hf[i] = hf[k];
        i = k;
      }
      hp[i] = c;
      hf[i] = f;
    }
    return r;
  };
  gs[S] = 0;
  gt[S] = st;
  from[S] = -1;
  push(S, hst(S));
  let it = 0,
    best = S,
    bh = hst(S);
  while (hp.length && it++ < lim) {
    const c = pop();
    if (c === E) {
      best = E;
      break;
    }
    if (cl[c] === st) continue;
    cl[c] = st;
    const hh = hst(c);
    if (hh < bh) {
      bh = hh;
      best = c;
    }
    const cx = c % W,
      cz = (c / W) | 0;
    for (let j = -1; j < 2; j++)
      for (let i = -1; i < 2; i++) {
        if (!i && !j) continue;
        const X = cx + i,
          Z = cz + j;
        if (X < 0 || Z < 0 || X >= W || Z >= H) continue;
        const n = Z * W + X;
        if (!walk[n] || cl[n] === st) continue;
        if (i && j && (!walk[cz * W + X] || !walk[Z * W + cx])) continue;
        const g = gs[c] + (i && j ? 1.414 : 1);
        if (gt[n] !== st || g < gs[n]) {
          gs[n] = g;
          gt[n] = st;
          from[n] = c;
          push(n, g + hst(n));
        }
      }
  }
  const r = [];
  for (let c = best; c !== -1 && c !== S; c = from[c]) r.push([(c % W) + 0.5, ((c / W) | 0) + 0.5]);
  r.reverse();
  if (best === E && r.length) r[r.length - 1] = [x1, z1];
  const o = [];
  let cx = x0,
    cz = z0,
    i = 0;
  while (i < r.length) {
    let k = Math.min(r.length - 1, i + 14);
    while (k > i && !m.los(cx, cz, r[k][0], r[k][1])) k--;
    o.push(r[k]);
    [cx, cz] = r[k];
    i = k + 1;
  }
  return o;
}
