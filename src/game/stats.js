import HERO from '../config/hero.js';
import GEAR from '../config/gear.js';
import CARDS from '../config/card.js';
import SKL from '../config/skill.js';
import { G, emit, on } from '../core/g.js';
import { CLASSES, SK, skillPow, STATS } from '../data/skills.js';
import { itemStats, setGearLv, axVal, isStat, CARD, RAR, dura } from '../data/items.js';
import { clamp, curve } from '../core/util.js';
import { HEALK } from './tempo.js';
import { LAND, TRIAL } from '../data/rules.js';
on('sect', () => calc());
const S1 = HERO.stat, MAX = HERO.max, RB = HERO.reb;
export const statOf = k => G.d?.st[k] ?? 10;
export function calc() {
  const s = G.s, C = CLASSES[s.cls], L = s.lv, st = {}, m = {}; setGearLv(L); for (const k in STATS) st[k] = C.base[k] + s.st[k] + s.reb * RB.stat;
  const add = (o, k = 1) => { for (const q in o) m[q] = (m[q] || 0) + o[q] * k; }; let w = 0, df = 0, ih = 0;
  for (const k in s.eq) { const it = s.eq[k]; if (!it) continue; const q = itemStats(it), h = dura(it) > 0 ? 1 : GEAR.wear.broken; w += (q.atk || 0) * h; df += (q.def || 0) * h; ih += (q.hp || 0) * h; for (const a of it.ax) if (isStat(a.k)) st[a.k] += Math.floor(axVal(a) * h); else m[a.k] = (m[a.k] || 0) + a.v * h; }
  for (const id in s.sk) { const k = SK[id]; if (k?.t === 'passive') add(k.mods, s.sk[id].lv * (1 + st[k.st] * S1.passive)); }
  if (s.form) add(CARD[s.form].mods); if (s.pet) add(CARD[s.pet].mods);
  let col = 0; for (const id in s.cards) col += CARDS.collect.n[CARD[id].r]; m.atk = (m.atk || 0) + col * CARDS.collect.k; m.hp = (m.hp || 0) + col * CARDS.collect.k;
  const castles = s.castle.filter(c => c.o === 'player').length, posts = s.posts.flat().filter(p => p.o === 'player').length; add({ xp: posts * LAND.post.xp + castles * LAND.castle.xp, gold: posts * LAND.post.gold + castles * LAND.castle.gold, atk: castles * LAND.castle.atk });
  const up = (1 + s.reb * RB.up) * (1 + s.tw.f * TRIAL.up); add({ xp: s.reb * RB.xp, drop: s.reb * RB.drop });
  if (G.p) for (const id in G.p.buffs) add(G.p.buffs[id].mods);
  const g = k => m[k] || 0, main = st[C.main];
  const d = G.d = { st, m, main, col,
    atk: (curve(HERO.atk, L) + w) * (1 + main * S1.atk) * (1 + g('atk')) * up,
    def: (df + L * HERO.def) * C.def * (1 + st.con * S1.def) * Math.max(.2, 1 + g('def')) * (1 + s.reb * RB.def),
    hp: Math.round((curve(HERO.hp, L) + ih) * (1 + st.con * S1.hp) * C.hp * (1 + g('hp')) * up),
    mp: Math.round((curve(HERO.mp, L) + st.int * S1.mp) * C.mp * (1 + g('mp'))),
    crit: clamp(HERO.crit + st.dex * S1.crit + g('crit'), 0, MAX.crit), critd: HERO.critd + g('critd'), eva: clamp(HERO.eva + st.dex * S1.eva + g('eva'), 0, MAX.eva), aspd: 1 + st.dex * S1.aspd + g('aspd'), spd: HERO.spd * (1 + clamp(g('spd'), -.5, MAX.spd)),
    hpreg: HERO.hpreg + g('hpreg') * HEALK, mpreg: curve(HERO.mpreg, L) + st.wis * S1.mpreg, mpregp: g('mpreg'), lifesteal: g('lifesteal'), reflect: g('reflect'), cdr: clamp(g('cdr'), 0, MAX.cdr), ally: 1 + st.cha * S1.ally + g('ally'), heal: 1 + g('heal'), gold: 1 + g('gold'), drop: 1 + g('drop'), xp: 1 + g('xp'), bossd: g('bossd'), poisond: 1 + g('poisond'), onpoison: g('onpoison'), range: C.range * (1 + g('range')), rep: 1 + (st.cha - 10) * S1.rep, price: clamp(1 - (st.cha - 10) * S1.price, HERO.minPrice, 1) };
  if (s.form && !G.p?.buffs.form) d.range = Math.max(d.range, C.range);
  d.power = Math.round(d.atk * d.aspd * (1 + d.crit * (d.critd - 1)) * 2.2 + d.def * 1.3 + d.hp * .22 + Object.entries(s.sk).reduce((a, [id, k]) => a + k.lv * 12 * (SK[id]?.own === s.cls ? 1 : 1.2), 0));
  if (G.p) { const p = G.p, r = p.maxhp ? p.hp / p.maxhp : 1, q = p.maxmp ? p.mp / p.maxmp : 1; if (p.maxhp && p.maxhp !== d.hp) p.hp = Math.max(p.hp > 0 ? 1 : 0, r * d.hp); if (p.maxmp && p.maxmp !== d.mp) p.mp = q * d.mp; p.maxhp = d.hp; p.maxmp = d.mp; p.hp = Math.min(p.hp, d.hp); p.mp = Math.min(p.mp, d.mp); p.atk = d.atk; p.def = d.def; p.lv = L; }
  emit('stats'); return d;
}
