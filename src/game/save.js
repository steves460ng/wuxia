import { G, emit } from '../core/g.js';
import { CLASSES, skillsOf } from '../data/skills.js';
import { FAC, FACTIONS, isDemon, RIVAL } from '../data/factions.js';
import { REGIONS, BASE, newWorld } from '../data/world.js';
import { makeItem, fixItem } from '../data/items.js';
import { initProf } from './prof.js';
import { MAPV } from '../data/rules.js';
const KEY = 'wuxia.v1.', ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(KEY + k); v === null ? localStorage.removeItem(KEY + k) : localStorage.setItem(KEY + k, v); return true; } catch { return null; } };
export const SLOTN = 3;
export const CREW = ['merc', 'friend']; // 따라다니는 용병과 동행. 게임을 닫아도 남은 시간만큼 함께한다
export const peek = i => { try { const s = JSON.parse(ls('slot' + i)); return s && CLASSES[s.cls] ? s : null; } catch { return null; } };
export const erase = i => { ls('slot' + i, null); ls('own' + i, null); };
// 같은 인물을 두 창에서 열면 마지막에 시작한 창만 저장한다. 먼저 연 창이 최근 기록을 덮거나 지우지 못한다
const ID = Date.now().toString(36) + Math.random().toString(36).slice(2); let own = false, lost = false;
export const claim = () => { own = !!ls('own' + G.slot, ID); };
export const mine = () => { if (lost) return false; if (!own || G.noSave || ls('own' + G.slot) === ID) return true; lost = G.noSave = true; emit('stale'); return false; };
export const callSave = () => ls('call', ID + Date.now()); // 다른 창에 지금까지의 기록을 저장해 달라고 알린다
export const storage = { get() { try { return (JSON.parse(ls('storage')) || []).map(fixItem); } catch { return []; } }, set(a) { ls('storage', JSON.stringify(a)); } };
export const corpses = { get() { try { return (JSON.parse(ls('corpses')) || []).map(c => (c.items?.forEach(fixItem), c)); } catch { return []; } }, set(a) { ls('corpses', JSON.stringify(a)); } };
// 영생모드가 아닌 인물의 창고는 그 인물만의 것이라 저장에 함께 들어간다
export const stash = { get: () => G.s.hard ? G.s.store : storage.get(), set(a) { if (G.s.hard) G.s.store = a; else storage.set(a); } };
export const DEFSET = { pot: .5, mpot: .25, buffPot: true, boss: false, elite: true, sellR: 0, flee: false, vol: .5, bgm: .35, q: null, autoRet: true, autoMend: true, chat: true, full: true, joy: null, zoom: null, tapMove: false };
// 방파 이름: 글자, 숫자, 빈칸만 남긴다. 화면에 그대로 쓰이므로 다른 기호는 받지 않는다
export const guildOk = v => String(v ?? '').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
export const guildOf = name => guildOk(name) || '내 방파'; // 비워 두면 인물 이름이 방파 이름이 된다
// 내 방파의 이름을 모든 창과 소식에 쓴다. 시작할 때와 이름을 바꿀 때 부른다
export function nameGuild(v) { const s = G.s; if (v) { s.guild = v; s.gn = 1; if (G.p) G.p.title = `<${v}>`; } s.guild = FAC.player.n = guildOf(s.guild); }
export function newSave(name, cls, gender, hard = false, guild = '') {
  const rep = {}; for (const f of FACTIONS) rep[f.id] = isDemon(f.id) ? -900 : 0; rep[cls] = 700; rep[RIVAL[cls]] = -150;
  const ord = newWorld(), s = { v: 1, ord, den: ord[0], mapv: MAPV, name, cls, gender, guild: guildOk(guild) || guildOf(name), gn: guildOk(guild) ? 1 : 0, lv: 1, xp: 0, gold: 500, gem: 300, pts: 0, sp: 0, st: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, hp: 1e9, mp: 1e9, inv: [], eq: {}, bag: { hp1: 30, mp1: 10, ret: 3, tele: 5, haste: 2 }, sk: {}, sects: [], bar: [null, null, null, null, null, null, null, null], auto: {}, rep, castle: REGIONS.map(r => ({ o: r.own, g: 0, tr: 0 })), posts: REGIONS.map(r => [0, 1, 2].map(i => ({ o: i === 0 ? r.loc[0] : i === 1 ? r.dem[0] : r.loc[1] || r.dem[1], g: 0 }))), cards: {}, form: null, pet: null, q: { i: 0, c: 0 }, qold: 0, bounty: null, set: { ...DEFSET, flee: hard }, map: 'r' + ord[0], pos: null, pity: { gear: 0, form: 0, pet: 0 }, cnt: { kill: 0, boss: 0, elite: 0, die: 0, enh: 0, gacha: 0, siege: 0 }, kills: {}, lost: 0, gran: 0, t: 0, last: Date.now(), clears: {}, bt: {}, hard, store: [], shop: null, reb: 0, sg: null, crew: null, tw: { f: 0, go: true } };
  const w = makeItem(0, { kind: 'weapon', wt: CLASSES[cls].wt }), a = makeItem(0, { kind: 'armor' }); w.ax = []; s.eq.weapon = w; s.eq.armor = a; const k = skillsOf(cls)[0]; s.sk[k.id] = { lv: 1, xp: 0 }; s.bar[0] = k.id; initProf(s); return s;
}
export function save() { const s = G.s; if (!s || G.noSave || !mine()) return; if (G.p && !G.siege && !G.trial) { s.hp = Math.max(1, G.p.hp); s.mp = G.p.mp; s.map = G.map.id; s.pos = [G.p.x, G.p.z]; s.crew = { reg: G.map.reg, l: G.ents.filter(e => CREW.includes(e.tag) && !e.dead && e.hp > 0).map(e => ({ from: e.from, life: Math.round(e.life), hp: e.hp, maxhp: e.maxhp })) }; /* 비무대와 공성전에 있는 동안에는 떠나기 전에 적은 것을 남긴다 */ if (G.p.dead) { s.map = 'r' + G.map.reg; s.pos = null; } /* 쓰러진 채 닫으면 마을에서 이어 한다 */ } s.last = Date.now(); if (!ls('slot' + G.slot, JSON.stringify(s))) emit('toast', '저장 공간을 사용할 수 없어 저장하지 못했습니다', 'bad'); }
export function load(i) { const s = peek(i); if (!s) return null; if (s.mapv !== MAPV) { s.mapv = MAPV; s.pos = null; s.bt = {}; } /* 넓어지기 전 저장은 마을이나 던전 입구에서 시작한다 */ s.ord ||= [...BASE]; s.den ??= 7; /* 지역 레벨을 섞기 전의 저장은 하던 배치 그대로 잇고, 환생할 때부터 섞는다 */ for (const it of [...s.inv || [], ...Object.values(s.eq || {}), ...s.store || []]) fixItem(it); /* 아이템 레벨이 있던 때의 장비 */ s.qold ??= +[9, 10].includes(s.q?.i); /* 순서가 바뀐 두 임무를 하던 저장(quest.js의 questAt) */ initProf(s); const d = newSave(s.name || '무명', s.cls, s.gender || 0);
  for (const k in d) { const a = d[k], b = s[k]; if (b == null) { if (a !== null) s[k] = a; } else if (['st', 'rep', 'cnt', 'pity', 'set', 'q', 'tw'].includes(k)) s[k] = { ...a, ...b }; } for (const f in s.rep) s.rep[f] = Math.round(s.rep[f]); return s; // 옛 저장에 없는 항목은 기본값으로 채운다
  }
export const exportCode = () => { save(); return btoa(unescape(encodeURIComponent(JSON.stringify(G.s)))); };
export function importCode(c, slot) { try { const s = JSON.parse(decodeURIComponent(escape(atob(c.trim())))); if (!s || s.v !== 1 || !CLASSES[s.cls] || !s.sk || !s.rep) return false; return !!ls('slot' + slot, JSON.stringify(s)); } catch { return false; } }
