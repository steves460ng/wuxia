// 무리와 우두머리를 내고, 쓰러진 뒤 다시 나오게 한다
import FOE from '../config/foe.js';
import { G, log } from '../core/g.js';
import { rint, clamp, rnd, josa } from '../core/util.js';
import { RESPAWN } from '../data/rules.js';
import { mkMob } from './ents.js';
// 기다리는 일 { t 남은 초, f 할 일 }. loop.js가 줄이고, 맵을 옮기면 비운다
export const respawn = [];
function pickSp(fac, t, kind) { const i = kind === 2 ? 12 + rint(0, 2) : kind === 1 ? 8 + clamp(Math.floor(t * 3 + rnd(0, 1.6)), 0, 3) : clamp(Math.round(t * 6.5 + rnd(-1.6, 1.6)), 0, 7); return fac + i; }
export function spawnPack(q, i, o = {}) {
  const m = G.map, lv0 = m.lv[0] + (m.lv[1] - m.lv[0]) * q.t, k = q.boss && i === 0 ? 2 : q.elite && i === 0 ? 1 : 0, [x, z] = m.near(q.x, q.z, k ? 1 : 3.4), lv = Math.max(1, Math.round(lv0 + rnd(-.8, .8) + FOE.rank.lv[k])); const sp = k === 2 && q.boss === 3 && m.D?.lord ? m.D.lord : k === 2 ? q.fac + (q.boss === 3 ? 14 : 12 + rint(0, q.boss === 2 ? 1 : 2)) : pickSp(q.fac, q.t, k); const e = mkMob(sp, lv, x, z, { pack: q, pi: i, wild: 1, ...o }); if (k === 2 && q.boss === 3) { e.lord = 1; e.hp = e.maxhp *= FOE.lord; e.mark = null; } (q.ms ||= [])[i] = e; return e;
}
// 우두머리 재등장 시각은 저장해 둔다: 맵을 나갔다 와도 바로 되살아나지 않는다
const bossKey = q => G.map.id + ':' + G.map.packs.indexOf(q), bossLater = (q, t) => respawn.push({ t, f: () => { const e = spawnPack(q, 0); log(`우두머리 ${josa(String(e.name), '이/가')} 나타났다!`, 'war'); } });
// 맵에 들어설 때 무리를 모두 낸다. 아직 돌아올 때가 아닌 우두머리는 기다린다
export function spawnAll() { const s = G.s; for (const q of G.map.packs) { q.ms = []; const w = q.boss ? (s.bt[bossKey(q)] || 0) - s.t : 0; if (w > 0) bossLater(q, w); for (let i = w > 0 ? 1 : 0; i < q.n; i++) spawnPack(q, i); } }
// 무리의 하나가 쓰러졌다
export function packDown(b) { const q = b.pack; if (b.noRespawn || b.side === 'P' || !q) return; if (b.rank === 2) { const t = b.lord ? RESPAWN.lord : RESPAWN.boss; G.s.bt[bossKey(q)] = Math.round(G.s.t + t); bossLater(q, t); } else respawn.push({ t: rnd(...RESPAWN.mob), f: () => spawnPack(q, b.pi) }); }
