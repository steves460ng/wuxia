// 사건을 잇는 곳: 이동, 어그로, 쓰러짐과 되살아남. 맵 전환은 travel.js, 거점은 post.js, 공성전은 siege.js, 천하 정세는 realm.js, 무리는 spawn.js, 메인 루프는 loop.js
import MATE from '../config/ally.js';
import LOOT from '../config/reward.js';
import { G, log, emit, toast, on } from '../core/g.js';
import { CARD } from '../data/items.js';
import { dist2, R } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { burst, pillar } from '../gfx/fx.js';
import { removeEnt, aggroPack } from './ents.js';
import { foe, setSt } from './combat.js';
import { give } from './quest.js';
import { die, onKill, revive } from './player.js';
import { go } from './travel.js';
import { packDown } from './spawn.js';
import { postDown } from './post.js';
G.cardOf = id => CARD[id];
on('go', (id, pos) => go(id, pos)); on('aggro', (b, a) => { if (b.kind === 'player' || b.back || !foe(b, a) && b.side) return; if (!b.tgt || a.kind === 'player' && R() < MATE.back[b.tgt.draw ? 1 : 0] || a.draw && b.kind === 'mob' && R() < a.draw) b.tgt = a; /* 고용한 동료는 적의 시선을 끈다 */ b.back = 0; if (!b.side) aggroPack(b, a); });
on('die', (b, a) => {
  if (b.dead) return; if (b.kind === 'player') return die(a); b.dead = true; b.hp = 0; b.tgt = null;
  if (b.kind === 'gate') { G.map.rect(b.x - 2, b.z - 2, b.x + 2, b.z + 2, 1); burst(b.x, 1.8, b.z, 90, 'earth', { sp: 9, size: 2.2, tex: 2, solid: 1, life: 1.8 }); burst(b.x, 1.8, b.z, 50, 'fire', { sp: 8, size: 1.6 }); G.gfx.shake(.45); sfx('boom'); sfx('gong'); toast(`${b.name}이 무너졌다!`, 'war'); for (const e of G.ents) if (e.tgt === b) e.tgt = null; setTimeout(() => removeEnt(b), 0); emit('siege', G.siege); return; }
  setSt(b, 'die', 1); b.st = 'die'; b.stT = 0; b.dieT = 0; if (b.immortal) { b.revT = MATE.base.back; }
  if (b.kind === 'mob') packDown(b); if (b.post != null && b.kind === 'mob') postDown(b);
  if (b.kind === 'mob' && b.side !== 'P' && (a.side === 'P' || b.tgtP || dist2(b.x, b.z, G.p.x, G.p.z) < 9 && G.time - G.p.inCombat < 3)) { if (G.siege) G.siege.kills++; if (b.trial) { emit('trialDown', b); } else onKill(b); if (b.lord && G.map.type === 'dungeon' && G.map.last) { const id = G.map.D.id, first = !G.s.clears[id]; G.s.clears[id] = (G.s.clears[id] || 0) + 1; toast(`${G.map.D.n} 정복!`, 'good'); if (first) { const t = give(LOOT.clear); log(`최초 정복 보상: ${t}`, 'rare'); } emit('quest'); } } if (b.rank === 2) { sfx('gong'); G.gfx.shake(.3); pillar(b.x, b.z, 1.6, '#ffb050', 1.4, 8); }
});
export function respawnHere(paid) { if (G.siege) { const m = G.map; revive(...m.near(m.cx, G.siege.mode === 'atk' ? m.start.z - 1 : m.throne.z + 8, 2)); return; } if (paid) { revive(G.p.x, G.p.z); return; } G.p.dead = false; G.p.hp = 1; go('r' + G.map.reg, 'town'); revive(G.p.x, G.p.z); }
export function interact(e) { G.p.cmd = { t: 'talk', e }; G.p.path = null; }
