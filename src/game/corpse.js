// 죽음과 유해(영생모드 제외): 쓰러진 인물은 저장에서 사라지고, 죽은 자리에 유품 일부가 남는다
import LOOT from '../config/reward.js';
import { near as around } from './grid.js';
import { G, on, emit, log } from '../core/g.js';
import { chance } from '../core/util.js';
import { REGIONS, mapInfo, MAXLV } from '../data/world.js';
import { FAC } from '../data/factions.js';
import { itemScore, KEEP } from '../data/items.js';
import { playerSpec } from '../gfx/models.js';
import { corpses, erase } from './save.js';
import { addItem, INVMAX } from './bag.js';
import { mkNpc, removeEnt } from './ents.js'; import { MAPV, WIDE, WIDTHS } from '../data/rules.js';
const L = LOOT.relic; export const MAXC = 10, MAXITEM = L.max;
// 유품: 무기는 반드시, 나머지 착용 장비는 절반, 가방과 창고의 영웅 이상은 셋 중 하나. 강화 수치는 그대로
function relics(s) {
  const eq = Object.keys(s.eq).filter(k => s.eq[k] && (k === 'weapon' || chance(L.worn))).map(k => s.eq[k]), etc = [...s.inv, ...(s.store || [])].filter(i => (i.r >= 3 || i.e >= 7) && chance(L.bag)).sort((a, b) => b.r - a.r || itemScore(b) - itemScore(a));
  const bag = {}; for (const k of KEEP) { const n = Math.ceil((s.bag[k] || 0) * L.item); if (n) bag[k] = n; }
  const learned = Math.floor((s.lv + s.reb * MAXLV) / L.manual); if (learned) bag.manual = (bag.manual || 0) + learned; // 평생 익힌 무공도 비급으로 남는다
  return { items: [...eq, ...etc].slice(0, MAXITEM), bag, gold: Math.round(s.gold * L.gold) };
}
export function perish(by) {
  const s = G.s, p = G.p, m = G.map; let map = m.id, x = p.x, z = p.z; if (m.type === 'siege') { map = 'r' + m.reg; x = z = null; } // 공성전에서 죽으면 성문 앞에 묻힌다
  const c = { id: Date.now().toString(36) + (Math.random() * 1e4 | 0), name: s.name, cls: s.cls, g: s.gender, lv: s.lv, reb: s.reb, map, mv: MAPV, x, z, by: by?.name || '', ar: s.eq.armor?.r ?? 0, t: Math.round(s.t), kill: s.cnt.kill, ...relics(s) };
  G.noSave = true; G.over = c; erase(G.slot); corpses.set([c, ...corpses.get()].slice(0, MAXC)); log(`${s.name}의 강호행이 끝났다…`, 'bad'); return c;
}
export const graves = () => G.s?.hard ? corpses.get() : []; // 영생모드 인물에게는 유해가 보이지 않는다. 창고를 나눈 것과 같은 까닭이다
export const place = c => { const i = mapInfo(c.map); return i.type === 'field' ? `${REGIONS[i.reg].n}` : i.apart ? i.n : `${REGIONS[i.reg].n} · ${i.n}`; };
export const kindTxt = c => `${FAC[c.cls].n} · 레벨 ${c.lv}${c.reb ? ` · 환생 ${c.reb}` : ''}`;
on('map', m => { for (const c of graves()) if (c.map === m.id && !G.ents.some(e => e.corpse === c.id)) put(c); });
function put(c) {
  const m = G.map, at = m.castle || m.spawn || m.portals[0], old = c.x != null && c.mv !== MAPV, k = m.type === 'field' ? WIDE / (WIDTHS[c.mv] || 1) : 0, /* 넓어지기 전의 유해: 들판은 같은 비율의 자리로, 던전은 입구로 옮긴다 */ X = old && k ? c.x * k : old ? at.x : c.x ?? at.x, Z = old && k ? c.z * k : old ? at.z + 4 : c.z ?? at.z + 7, near = (x, z) => around(x, z, 2.4).some(e => e.kind === 'npc'); let [x, z] = m.near(X, Z, .6);
  for (let i = 0; i < 24 && near(x, z); i++) { const r = 2.6 + (i >> 3) * 2.4, a = i * Math.PI / 4, q = m.near(X + Math.cos(a) * r, Z + Math.sin(a) * r, .6); if (m.reachable(...q)) [x, z] = q; } // 다른 유해나 마을 사람과 겹치지 않게 떨어져 눕는다
  const e = mkNpc({ k: 'corpse', n: `${c.name}의 유해`, t: `레벨 ${c.lv}`, x, z, dir: 1, look: {}, say: '', c });
  e.spec = playerSpec(c.cls, c.g, { tier: c.ar >= 3 ? 2 : 1, enh: 0, rar: 0 }); e.st = 'die'; e.stT = 5; e.corpse = c.id; e.titleC = '#ff9a88'; e.nameC = '#ffd8c8';
}
// 거두기: 가방에 자리가 없으면 남은 것은 유해에 그대로 둔다
export function loot(id) {
  const all = graves(), c = all.find(c => c.id === id), s = G.s; if (!c) return null; let n = 0; const left = [];
  for (const it of c.items) if (s.inv.length < INVMAX) { it.u = Date.now() % 1e9 + Math.random() * 1e6 | 0; addItem(it, 1); n++; } else left.push(it);
  for (const k in c.bag) s.bag[k] = (s.bag[k] || 0) + c.bag[k]; s.gold += c.gold; const r = { n, left: left.length }; c.items = left; c.bag = {}; c.gold = 0;
  corpses.set(left.length ? all : all.filter(x => x !== c)); if (!left.length) for (const e of G.ents.filter(e => e.corpse === id)) removeEnt(e); emit('bag'); emit('quest'); return r;
}
