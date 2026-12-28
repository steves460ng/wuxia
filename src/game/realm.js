// 천하 정세: 거점과 성의 수입, 다른 지역의 다툼, 내 성을 노리는 침공
import WAR from '../config/war.js';
import { G, log, emit, toast } from '../core/g.js';
import { rint, clamp, rnd, josa, R, chance, pick, square } from '../core/util.js';
import { FAC } from '../data/factions.js';
import { REGIONS, POSTN } from '../data/world.js';
import { VAULT } from '../data/rules.js';
import { mode } from './mode.js';
import { calc } from './stats.js';
import { isFriendFac } from './faction.js';
import { startWar, fallP } from './post.js';
const RAID = WAR.raid, INC = WAR.income;
let tick = 0, evT = 70, cstT = 420;
export function world(dt) {
  if ((tick += dt) >= 60) { tick -= 60; const s = G.s; s.posts.forEach((r, k) => r.forEach(p => { if (p.o === 'player') s.gold += Math.round(square(INC.post, REGIONS[k].lv[1])); })); s.castle.forEach((c, k) => { const u = square(INC.castle, REGIONS[k].lv[1]); if (c.o === 'player') c.tr = Math.min(c.tr + Math.round(u), u * VAULT); }); emit('terr'); }
  if (G.over) return; if ((evT -= dt) <= 0) { evT = rnd(...RAID.every); const reg = G.map.type === 'field' && chance(RAID.here) ? G.map.reg : rint(0, 7), i = rint(0, 2), R_ = REGIONS[reg], d = G.s.posts[reg][i], f = pick([...R_.loc, ...R_.dem, ...R_.dem].filter(f => f !== d.o && !(d.o === 'player' && isFriendFac(f, reg)))); /* 우호 세력은 내 거점을 노리지 않는다(되찾을 수 없으므로) */ if (!f) return; if (reg === G.map.reg && G.map.type === 'field') { if (!(d.o !== 'player' && R() < RAID.calm) && G.s.lv > 3) startWar(i, f); } else { const w = chance(d.o === 'player' ? fallP(d) : RAID.far), n = `${R_.n} ${POSTN[i]} 거점`; if (w) { if (d.o === 'player') toast(`${josa(FAC[f].n, '이/가')} ${josa(n, '을/를')} 빼앗았습니다!`, 'bad'); d.o = f; d.g = 0; calc(); emit('terr'); log(`[정세] ${josa(FAC[f].n, '이/가')} ${josa(n, '을/를')} 점령했다.`, 'war'); } else log(`[정세] ${josa(FAC[d.o].n, '이/가')} ${n}에서 ${josa(FAC[f].n, '을/를')} 물리쳤다.`, 'war'); } }
  if (mode().roam && (cstT -= dt) <= 0) { cstT = rnd(...RAID.castle); const reg = rint(0, 7), c = G.s.castle[reg], R_ = REGIONS[reg], f = pick([...R_.loc, ...R_.dem].filter(f => f !== c.o && !isFriendFac(f, reg))); if (!f) return; if (c.o === 'player') { if (chance(RAID.castleP)) emit('castleAtk', reg, f); } else if (chance(RAID.castleP)) { c.o = f; log(`[공성] ${josa(FAC[f].n, '이/가')} ${josa(R_.castle, '을/를')} 함락시켰다!`, 'war'); emit('terr'); castleFlag(); } }
}
export function autoDefend(reg, f) { const DF = WAR.defend, c = G.s.castle[reg], pw = clamp(DF.base + c.g * DF.up + (G.s.lv - REGIONS[reg].lv[0]) * DF.lv, DF.min, DF.max), w = chance(pw); if (w) log(`[공성] 수비대가 ${josa(FAC[f].n, '으로/로')}부터 ${josa(REGIONS[reg].castle, '을/를')} 지켜냈다!`, 'war'); else { c.o = f; c.g = 0; c.tr = 0; castleFlag(); toast(`${josa(REGIONS[reg].castle, '이/가')} 함락되었습니다`, 'bad'); log(`[공성] ${josa(FAC[f].n, '이/가')} ${josa(REGIONS[reg].castle, '을/를')} 빼앗았다!`, 'war'); } calc(); emit('terr'); return w; }
let cFlag; export function castleFlag() { if (G.map.type !== 'field') return; const c = G.map.castleFlag; cFlag?.remove?.(); cFlag = null; try { cFlag = G.gfx.flag(c.x, c.z, G.s.castle[G.map.reg].o, 1.25); } catch { } }
