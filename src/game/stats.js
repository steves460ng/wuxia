import { G, emit, on } from '../core/g.js';
import { CLASSES, SK, skillPow, STATS } from '../data/skills.js';
import { itemStats, setGearLv, axVal, isStat, CARD, RAR, dura } from '../data/items.js';
import { clamp } from '../core/util.js';
import { HEALK } from './tempo.js';
import { LAND, TRIAL } from '../data/rules.js';
on('sect', () => calc());
export const statOf = k => G.d?.st[k] ?? 10;
export function calc() {
  const s = G.s, C = CLASSES[s.cls], L = s.lv, st = {}, m = {}; setGearLv(L); for (const k in STATS) st[k] = C.base[k] + s.st[k] + s.reb * 5;
  const add = (o, k = 1) => { for (const q in o) m[q] = (m[q] || 0) + o[q] * k; }; let w = 0, df = 0, ih = 0;
  for (const k in s.eq) { const it = s.eq[k]; if (!it) continue; const q = itemStats(it), h = dura(it) > 0 ? 1 : .5; w += (q.atk || 0) * h; df += (q.def || 0) * h; ih += (q.hp || 0) * h; for (const a of it.ax) if (isStat(a.k)) st[a.k] += Math.floor(axVal(a) * h); else m[a.k] = (m[a.k] || 0) + a.v * h; }
  for (const id in s.sk) { const k = SK[id]; if (k?.t === 'passive') add(k.mods, s.sk[id].lv * (1 + st[k.st] * .002)); }
  if (s.form) add(CARD[s.form].mods); if (s.pet) add(CARD[s.pet].mods);
  let col = 0; for (const id in s.cards) col += [1, 2, 4, 9, 20, 45][CARD[id].r]; m.atk = (m.atk || 0) + col * .0012; m.hp = (m.hp || 0) + col * .0012;
  const castles = s.castle.filter(c => c.o === 'player').length, posts = s.posts.flat().filter(p => p.o === 'player').length; add({ xp: posts * LAND.post.xp + castles * LAND.castle.xp, gold: posts * LAND.post.gold + castles * LAND.castle.gold, atk: castles * LAND.castle.atk });
  const up = (1 + s.reb * .2) * (1 + s.tw.f * TRIAL.up); add({ xp: s.reb * .5, drop: s.reb * .1 });
  if (G.p) for (const id in G.p.buffs) add(G.p.buffs[id].mods);
  const g = k => m[k] || 0, main = st[C.main];
  const d = G.d = { st, m, main, col,
    atk: (4 + 1.5 * L + .05 * L * L + w) * (1 + main * .006) * (1 + g('atk')) * up,
    def: (df + L * 3) * C.def * (1 + st.con * .004) * Math.max(.2, 1 + g('def')) * (1 + s.reb * .1),
    hp: Math.round((80 + 18 * L + .9 * L * L + ih) * (1 + st.con * .006) * C.hp * (1 + g('hp')) * up),
    mp: Math.round((45 + 4 * L + st.int * 1.6) * C.mp * (1 + g('mp'))),
    crit: clamp(.05 + st.dex * .0008 + g('crit'), 0, .8), critd: 1.6 + g('critd'), eva: clamp(.03 + st.dex * .0006 + g('eva'), 0, .6), aspd: 1 + st.dex * .001 + g('aspd'), spd: 4.7 * (1 + clamp(g('spd'), -.5, .8)),
    hpreg: .002 + g('hpreg') * HEALK, mpreg: 1.5 + L * .08 + st.wis * .06, mpregp: g('mpreg'), lifesteal: g('lifesteal'), reflect: g('reflect'), cdr: clamp(g('cdr'), 0, .5), ally: 1 + st.cha * .006 + g('ally'), heal: 1 + g('heal'), gold: 1 + g('gold'), drop: 1 + g('drop'), xp: 1 + g('xp'), bossd: g('bossd'), poisond: 1 + g('poisond'), onpoison: g('onpoison'), range: C.range * (1 + g('range')), rep: 1 + (st.cha - 10) * .01, price: clamp(1 - (st.cha - 10) * .003, .7, 1) };
  if (s.form && !G.p?.buffs.form) d.range = Math.max(d.range, C.range);
  d.power = Math.round(d.atk * d.aspd * (1 + d.crit * (d.critd - 1)) * 2.2 + d.def * 1.3 + d.hp * .22 + Object.entries(s.sk).reduce((a, [id, k]) => a + k.lv * 12 * (SK[id]?.own === s.cls ? 1 : 1.2), 0));
  if (G.p) { const p = G.p, r = p.maxhp ? p.hp / p.maxhp : 1, q = p.maxmp ? p.mp / p.maxmp : 1; if (p.maxhp && p.maxhp !== d.hp) p.hp = Math.max(p.hp > 0 ? 1 : 0, r * d.hp); if (p.maxmp && p.maxmp !== d.mp) p.mp = q * d.mp; p.maxhp = d.hp; p.maxmp = d.mp; p.hp = Math.min(p.hp, d.hp); p.mp = Math.min(p.mp, d.mp); p.atk = d.atk; p.def = d.def; p.lv = L; }
  emit('stats'); return d;
}
