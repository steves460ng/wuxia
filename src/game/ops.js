// 강화 · 뽑기 · 합성 · 거래
import ENH from '../config/enhance.js';
import CARDS from '../config/card.js';
import GEAR from '../config/gear.js';
import { G, emit, log, toast } from '../core/g.js';
import { josa, R, rint, chance, weighted, pick, clamp } from '../core/util.js';
import { ST, RAR, GACHA, PITY, FORMS, PETS, CARD, makeItem, enhChance, safeEnh, isAcc, MAX_ENH, itemName, itemPrice, catOf, raise, axVal } from '../data/items.js';
import { CLASSES } from '../data/skills.js';
import { FUSE, MAKE, SYNTH } from '../data/rules.js';
import { calc } from './stats.js';
import { betterThan } from './bag.js';
import { step } from './quest.js';
import { save } from './save.js';
export const scrollsFor = it => it.k === 'weapon' ? ['wen', 'bwen'] : isAcc(it.k) ? ['cen'] : ['aen', 'baen'];
export function enhance(it, sc, prot) { // 'ok' | 'fail' | 'saved' | 에러 문자열
  const s = G.s; if (!s.bag[sc]) return { err: '주문서가 없습니다' }; if (it.e >= MAX_ENH) return { err: '최대 강화 수치입니다' }; const ch = enhChance(it), risky = ch < 1; s.bag[sc]--; s.cnt.enh++; step('enh'); let up = 1; if (sc[0] === 'b') up = weighted(ENH.bless.map((w, i) => [i + 1, w]), x => x[1])[0];
  let r; if (R() < ch) { it.e = Math.min(MAX_ENH, it.e + (it.e < safeEnh(it) ? up : 1)); /* 축복 주문서는 안전 구간의 끝을 건너뛴다. 밖에서는 한 단계다 */ r = { ok: 1 }; if (it.e >= safeEnh(it) + 2) emit('world', `${s.name}님이 ${itemName(it)} 강화에 성공했습니다!`); }
  else if (prot && s.bag.prot > 0) { s.bag.prot--; r = { saved: 1 }; } else { s.inv = s.inv.filter(x => x !== it); for (const k in s.eq) if (s.eq[k] === it) s.eq[k] = null; r = { gone: 1 }; log(`${josa(String(itemName(it)), '이/가')} 강렬하게 빛나더니 증발했다…`, 'bad'); }
  calc(); emit('bag'); emit('eq'); save(); return r;
}
// 장비 승급: +0 장비 둘을 합쳐 등급 하나를 노린다. 대상은 실패해도 그대로다. 강화한 장비는 대상도 재료도 되지 않는다
export const fuseOk = (it, m) => m !== it && !it.e && !m.e && !m.lock && !Object.values(G.s.eq).includes(m) && catOf(m) === catOf(it) && m.r === it.r;
const axSum = m => m.ax.reduce((s, x) => s + axVal(x), 0);
export const matsFor = it => G.s.inv.filter(m => fuseOk(it, m)).sort((a, b) => betterThan(a) - betterThan(b) || axSum(a) - axSum(b));
export const fuseChance = it => it.e ? 0 : FUSE.up[it.r] ?? 0;
export function fuse(it, m) {
  const s = G.s, sc = scrollsFor(it)[0], ch = fuseChance(it); if (!ch || !fuseOk(it, m)) return { err: '승급에 쓸 수 없는 장비입니다' }; if ((s.bag[sc] || 0) < FUSE.n) return { err: '주문서가 부족합니다' };
  const was = itemName(m); s.bag[sc] -= FUSE.n; s.inv = s.inv.filter(x => x !== m); const ok = R() < ch; if (ok) { raise(it); if (it.r >= 3) emit('world', `${s.name}님이 승급으로 [${RAR[it.r].n}] ${josa(itemName(it), '을/를')} 얻었습니다!`); }
  log(`${josa(was, '을/를')} 녹여 승급: ${ok ? `${itemName(it)} 성공` : '실패'}`, ok ? 'good' : ''); calc(); emit('bag'); emit('eq'); save(); return ok ? { ok: 1 } : { no: 1 };
}
// 제작: 재료가 닿는 만큼만 만든다. 만든 수를 돌려준다
export const canMake = k => Math.min(...Object.entries(MAKE[k]).map(([m, n]) => Math.floor((G.s.bag[m] || 0) / n)));
export function make(k, n = 1) { const s = G.s; n = Math.min(n, canMake(k)); if (!(n > 0)) return 0; for (const m in MAKE[k]) s.bag[m] -= MAKE[k][m] * n; s.bag[k] = (s.bag[k] || 0) + n; log(`${ST[k].n} ${n}개를 만들었다`, 'item'); emit('bag'); save(); return n; }
export function gacha(kind, n) {
  const s = G.s, g = GACHA[kind], c = n === 1 ? g.one : g.ten; if (s.gem < c) return { err: '원보가 부족합니다' }; if (kind === 'gear' && s.inv.length + n > 150) return { err: '가방을 비워 주세요' }; s.gem -= c; s.cnt.gacha += n; step('gacha', n); const out = [];
  for (let i = 0; i < n; i++) { s.pity[kind]++; let r = weighted(g.w.map((w, r) => ({ w, r }))).r; if (s.pity[kind] >= PITY && r < 3) r = weighted(CARDS.pity.w.map((w, r) => ({ w, r })).filter(x => x.w)).r; if (n === 11 && i === 10 && r < 2) r = 2; if (r >= 3) s.pity[kind] = 0;
    if (kind === 'gear') { const it = makeItem(r, chance(CARDS.ownWeapon) ? { wt: CLASSES[s.cls].wt } : {}); s.inv.push(it); it.nw = 1; out.push({ it, r }); } else { const l = (kind === 'form' ? FORMS : PETS).filter(x => x.r === r), x = pick(l), nw = !s.cards[x.id]; s.cards[x.id] = (s.cards[x.id] || 0) + 1; out.push({ card: x, r, nw }); } if (r >= 4) emit('world', `${s.name}님이 [${RAR[r].n}] ${out[i].it ? out[i].it.n : out[i].card.n} 획득!`); }
  calc(); emit('bag'); save(); return { out };
}
export const dupes = (kind, r) => (kind === 'form' ? FORMS : PETS).filter(c => c.r === r).reduce((a, c) => a + Math.max(0, (G.s.cards[c.id] || 0) - 1), 0);
export function synth(kind, r) { const s = G.s, L = kind === 'form' ? FORMS : PETS; if (dupes(kind, r) < SYNTH.n || r >= 5) return null; let k = SYNTH.n; for (const c of L) if (c.r === r) while (k && s.cards[c.id] > 1) { s.cards[c.id]--; k--; } const up = R() < SYNTH.up[r], x = pick(L.filter(c => c.r === (up ? r + 1 : r))), nw = !s.cards[x.id]; s.cards[x.id] = (s.cards[x.id] || 0) + 1; calc(); if (up && r >= 2) emit('world', `${s.name}님이 합성으로 [${RAR[r + 1].n}] ${x.n} 획득!`); return { card: x, r: x.r, nw, up }; }
export const sellPrice = it => Math.round(itemPrice(it) * GEAR.sell);
export function sell(l) { const s = G.s; let g = 0; for (const it of l) { if (it.lock) continue; g += sellPrice(it); s.inv = s.inv.filter(x => x !== it); } s.gold += g; emit('bag'); return g; }
export function buy(k, n, mul = 1) { const s = G.s, c = Math.round(ST[k].p * n * G.d.price * mul); if (s.gold < c) { toast('금화가 부족합니다', 'bad'); return false; } s.gold -= c; s.bag[k] = (s.bag[k] || 0) + n; emit('bag'); emit('sfx', 'coin'); return true; }
