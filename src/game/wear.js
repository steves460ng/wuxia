// 내구도: 싸우는 동안 닳고, 금화로 수리하고, 같은 부위 장비를 녹여 되살린다. 닳아도 사라지지는 않는다
import GEAR from '../config/gear.js';
import { mode } from './mode.js';
import { G, emit, toast, log } from '../core/g.js';
import { fmt } from '../core/util.js';
import { RAR, dura, duraMax, itemName, lvCost } from '../data/items.js';
import { calc } from './stats.js';
export const LIFE = GEAR.wear.life; // 100이 다 닳는 데 걸리는 싸움 시간
export const LOSS = GEAR.wear.loss; // 수리한 만큼에 견주어 줄어드는 최대 내구도
export const LOW = GEAR.wear.low;   // 최대 내구도가 여기까지 줄면 더는 수리되지 않는다
const AUTO = 10;
const worn = () => Object.values(G.s.eq).filter(Boolean);
export const spent = it => duraMax(it) <= LOW;
export const canMend = it => !spent(it) && duraMax(it) - dura(it) >= 1;
export const mendCost = it => canMend(it) ? Math.max(1, Math.round((duraMax(it) - dura(it)) / 100 * GEAR.mend.k * lvCost() * GEAR.mend.grade[it.r] * (1 + it.e * GEAR.mend.up) * G.d.price)) : 0;
export function mend(list) { // 싼 것부터 금화가 닿는 만큼. 고친 수와 든 금화를 돌려준다
  const s = G.s; let n = 0, c = 0; for (const it of list.filter(canMend).sort((a, b) => mendCost(a) - mendCost(b))) { const g = mendCost(it); if (s.gold < g) break; s.gold -= g; c += g; n++; it.mx = Math.max(LOW, duraMax(it) - (duraMax(it) - dura(it)) * LOSS); it.du = it.mx; }
  if (n) { calc(); emit('bag'); emit('wear'); } return { n, c };
}
// 벼림: 같은 부위 장비를 녹인다. 한 등급 아래까지 쓸 수 있다
export const temperGain = (it, m) => m === it || m.k !== it.k || m.lock || m.r < it.r - 1 || worn().includes(m) ? 0 : Math.round(GEAR.temper[m.r < it.r ? 0 : m.r === it.r ? 1 : 2] * duraMax(m) / 100);
export function temper(it, m) { const g = temperGain(it, m); if (!g || duraMax(it) >= 100) return 0; G.s.inv = G.s.inv.filter(x => x !== m); it.du = Math.min(100, dura(it) + g); it.mx = Math.min(100, duraMax(it) + g); calc(); emit('bag'); emit('wear'); return g; }
export const broken = () => worn().filter(it => dura(it) <= 0), tired = () => worn().filter(it => dura(it) > 0 && spent(it));
// 자동 사냥이 마을에 들를 만큼 닳았는지, 들렀을 때 고칠 것
export const needMend = () => worn().some(it => dura(it) <= AUTO && canMend(it)), mendWorn = () => mend(worn().filter(it => dura(it) <= 50));
let acc = 0;
export function wearTick(dt) {
  const p = G.p; if (!p || p.dead || !mode().wear || G.time - p.inCombat > 3) return; if ((acc += dt) < 5) return; const w = acc / (LIFE * 36); acc = 0; const out = [];
  for (const it of worn()) { const o = dura(it); if (o <= 0) continue; it.du = Math.max(0, o - w); if (it.du <= 0) out.push(it); }
  if (out.length) { calc(); emit('bag'); emit('wear'); for (const it of out) { toast(`${itemName(it)}의 내구도가 다해 능력이 절반이 됩니다`, 'bad'); log(`${itemName(it)}의 내구도가 다했다`, 'bad'); } }
}
