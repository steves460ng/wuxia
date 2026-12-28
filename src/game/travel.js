// 맵 전환: 있던 것을 치우고, 새 맵에 인물과 무리를 세우고, 용병과 동행을 데려온다
import MATE from '../config/ally.js';
import { G, emit } from '../core/g.js';
import { CARD } from '../data/items.js';
import { clamp } from '../core/util.js';
import { setMood } from '../core/audio.js';
import { MODE } from './mode.js';
import { removeEnt, mkPlayer, playerLook, mkNpc, mkAlly } from './ents.js';
import { clearCombat, alive } from './combat.js';
import { clear, near } from './grid.js';
import { onGo } from './auto.js';
import { genMap } from './map.js';
import { calc } from './stats.js';
import { inTown, warpFx } from './act.js';
import { save, CREW } from './save.js';
import { respawn, spawnAll } from './spawn.js';
import { setupPost, clearPosts, leaveWar } from './post.js';
import { castleFlag } from './realm.js';
let wait_ = null; // 비무대나 공성전에 간 동안 기다리는 용병과 동행
export function go(id, pos) {
  leaveWar(); const s = G.s, old = G.map, hp0 = G.p && !G.p.dead ? G.p.hp : s.hp, dots = G.p && !G.p.dead ? G.p.dots : null; const crew = G.ents.filter(e => CREW.includes(e.tag) && alive(e)); clearCombat(); /* removeEnt가 dead를 세우기 전에 생명력을 적어 둔다 */ for (const e of [...G.ents]) removeEnt(e); clear(); G.loot.length = 0; respawn.length = 0; onGo(old?.id === id); clearPosts(); G.siegeGoal = null; const buffs = G.p?.buffs, pp = G.p;
  const m = G.map = genMap(id); G.gfx.loadMap(m); let x, z; if (Array.isArray(pos)) [x, z] = m.near(pos[0], pos[1], .5); else { let st = m.start; if (old && pos !== 'town' && m.type === 'field' && old.type === 'dungeon') { const q = m.portals.find(q => q.to.split('_')[0] === old.D.id); if (q) st = { x: q.x, z: q.z + 3 }; } else if (old && old.type === 'dungeon' && m.type === 'dungeon' && old.floor > m.floor) { const q = m.portals.find(q => !q.up); if (q) st = { x: q.x, z: q.z + 2.5 }; } [x, z] = m.near(st.x, st.z, 1); }
  const p = mkPlayer(x, z); if (buffs) p.buffs = buffs; if (pp) p.cds = pp.cds; if (dots && MODE[m.type].dots) p.dots = dots; /* 귀환해도 독은 풀릴 때까지 남는다 */ p.shield = pp?.shield || 0; calc(); p.hp = clamp(hp0, 1, p.maxhp); p.mp = clamp(pp ? pp.mp : s.mp, 0, p.maxmp); p.portalLock = 1; playerLook();
  // 용병과 동행은 같은 지역의 마을과 던전을 오갈 때 따라온다. 지역을 옮기면 떠난다. 비무대와 공성전에는 함께 가지 않고, 돌아오면 다시 만난다
  const near_ = t => MODE[t].crew; let come = []; if (old && !near_(m.type)) { if (near_(old.type)) wait_ = { s, reg: old.reg, l: crew }; } else { if (old) come = near_(old.type) ? (old.reg === m.reg ? crew : []) : wait_?.s === s && wait_.reg === m.reg ? wait_.l : []; else if (s.crew?.reg === m.reg) come = s.crew.l; /* 게임을 다시 열었다 */ wait_ = null; }
  for (const c of come) { const [sp, o] = c.from, e = mkAlly(sp, { ...o, life: c.life }); e.hp = e.maxhp * c.hp / c.maxhp; }
  if (s.pet) petIn(); for (const n of m.npcs) mkNpc(n); spawnAll(); if (m.type === 'field') { m.posts.forEach((_, i) => setupPost(i)); castleFlag(); }
  attachNear(99); setMood(MODE[m.type].mood || (inTown() ? 'town' : 'field')); emit('map', m); if (old) warpFx(p, 1); if (MODE[m.type].keep) { s.map = id; save(); }
}
export function petIn() { for (const e of G.ents.filter(e => e.pet)) removeEnt(e); const c = CARD[G.s.pet]; if (c) mkAlly(c.sp, { pet: 1, tag: 'pet', name: c.n, title: '영물', pow: MATE.pet.pow + c.r * MATE.pet.grade, hpk: MATE.pet.hp }); }
export function attachNear(lim) { let n = 0; const p = G.p; for (const e of near(p.x, p.z, 46)) if (!e.m && !e.hidden && Math.abs(e.x - p.x) + Math.abs(e.z - p.z) < 46 && n < lim) { G.gfx.attach(e, e.spec); n++; } }
export const detachFar = () => { const p = G.p; for (const e of G.ents) if (e.m && e.kind !== 'player' && e.kind !== 'gate' && Math.abs(e.x - p.x) + Math.abs(e.z - p.z) > 70) G.gfx.detach(e); };
