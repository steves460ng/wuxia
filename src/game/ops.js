// 강화 · 뽑기 · 합성 · 거래
import { G, emit, log, toast } from '../core/g.js';
import { josa, R, rint, chance, weighted, pick, clamp } from '../core/util.js';
import { ST, RAR, GACHA, PITY, FORMS, PETS, CARD, makeItem, enhChance, safeEnh, isAcc, MAX_ENH, itemName, itemPrice } from '../data/items.js';
import { CLASSES } from '../data/skills.js';
import { calc } from './stats.js';
import { addItem } from './player.js';
import { step } from './quest.js';
import { save } from './save.js';
export const scrollsFor = it => it.k === 'weapon' ? ['wen', 'bwen'] : isAcc(it.k) ? ['cen'] : ['aen', 'baen'];
export function enhance(it, sc, prot) { // 'ok' | 'fail' | 'saved' | 에러 문자열
  const s = G.s; if (!s.bag[sc]) return { err: '주문서가 없습니다' }; if (it.e >= MAX_ENH) return { err: '최대 강화 수치입니다' }; const ch = enhChance(it), risky = ch < 1; s.bag[sc]--; s.cnt.enh++; step('enh'); let up = 1; if (sc[0] === 'b') up = weighted([[1, 60], [2, 30], [3, 10]], x => x[1])[0];
  let r; if (R() < ch) { if (it.e < safeEnh(it)) it.e = Math.min(it.e + up, Math.max(safeEnh(it), it.e + 1)); else it.e = Math.min(MAX_ENH, it.e + 1); r = { ok: 1 }; if (it.e >= safeEnh(it) + 2) emit('world', `${s.name}님이 ${itemName(it)} 강화에 성공했습니다!`); }
  else if (prot && s.bag.prot > 0) { s.bag.prot--; r = { saved: 1 }; } else { s.inv = s.inv.filter(x => x !== it); for (const k in s.eq) if (s.eq[k] === it) s.eq[k] = null; r = { gone: 1 }; log(`${josa(String(itemName(it)), '이/가')} 강렬하게 빛나더니 증발했다…`, 'bad'); }
  calc(); emit('bag'); emit('eq'); save(); return r;
}
export function gacha(kind, n) {
  const s = G.s, g = GACHA[kind], c = n === 1 ? g.one : g.ten; if (s.gem < c) return { err: '원보가 부족합니다' }; if (kind === 'gear' && s.inv.length + n > 150) return { err: '가방을 비워 주세요' }; s.gem -= c; s.cnt.gacha += n; step('gacha', n); const out = [];
  for (let i = 0; i < n; i++) { s.pity[kind]++; let r = weighted(g.w.map((w, r) => ({ w, r }))).r; if (s.pity[kind] >= PITY && r < 3) r = weighted([{ r: 3, w: 88 }, { r: 4, w: 11 }, { r: 5, w: 1 }]).r; if (n === 11 && i === 10 && r < 2) r = 2; if (r >= 3) s.pity[kind] = 0;
    if (kind === 'gear') { const it = makeItem(s.lv + 2, r, chance(.6) ? { wt: CLASSES[s.cls].wt } : {}); s.inv.push(it); it.nw = 1; out.push({ it, r }); } else { const l = (kind === 'form' ? FORMS : PETS).filter(x => x.r === r), x = pick(l), nw = !s.cards[x.id]; s.cards[x.id] = (s.cards[x.id] || 0) + 1; out.push({ card: x, r, nw }); } if (r >= 4) emit('world', `${s.name}님이 [${RAR[r].n}] ${out[i].it ? out[i].it.n : out[i].card.n} 획득!`); }
  calc(); emit('bag'); save(); return { out };
}
export const dupes = (kind, r) => (kind === 'form' ? FORMS : PETS).filter(c => c.r === r).reduce((a, c) => a + Math.max(0, (G.s.cards[c.id] || 0) - 1), 0);
export function synth(kind, r) { const s = G.s, L = kind === 'form' ? FORMS : PETS; if (dupes(kind, r) < 4 || r >= 5) return null; let k = 4; for (const c of L) if (c.r === r) while (k && s.cards[c.id] > 1) { s.cards[c.id]--; k--; } const up = R() < [.35, .3, .25, .18, .1][r], x = pick(L.filter(c => c.r === (up ? r + 1 : r))), nw = !s.cards[x.id]; s.cards[x.id] = (s.cards[x.id] || 0) + 1; calc(); if (up && r >= 2) emit('world', `${s.name}님이 합성으로 [${RAR[r + 1].n}] ${x.n} 획득!`); return { card: x, r: x.r, nw, up }; }
export const sellPrice = it => Math.round(itemPrice(it) * .3);
export function sell(l) { const s = G.s; let g = 0; for (const it of l) { if (it.lock) continue; g += sellPrice(it); s.inv = s.inv.filter(x => x !== it); } s.gold += g; emit('bag'); return g; }
export function buy(k, n, mul = 1) { const s = G.s, c = Math.round(ST[k].p * n * G.d.price * mul); if (s.gold < c) { toast('금화가 부족합니다', 'bad'); return false; } s.gold -= c; s.bag[k] = (s.bag[k] || 0) + n; emit('bag'); emit('sfx', 'coin'); return true; }
