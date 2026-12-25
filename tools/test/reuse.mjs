// 강화 재활용: 계승과 주문서 회수를 화면의 단추로 해 보고, 이득이 나는 꼼수가 없는지 확인한다
import { prep, verdict } from './prep.mjs';
export default async p => { await p.emulateMedia({ reducedMotion: 'reduce' }); /* 연출 없이 바로 결과. 연출은 craft가 본다 */ await prep(p, 'paeng', 40, 1); const L = await p.evaluate(async () => {
  const O = await import('/src/game/ops.js'), I = await import('/src/data/items.js'), { HEIR, RECLAIM } = await import('/src/data/rules.js'), out = [], ok = (n, c, x) => out.push([n, !!c, x ?? '']), s = G.s, W = () => document.querySelector('#win'), clk = q => { const b = W().querySelector(q); if (!b || b.disabled) return false; b.click(); return true; };
  const mk = (k, il, r, e, o = {}) => { const it = I.makeItem(il, r, { kind: k, wt: 'dao' }); Object.assign(it, { il, e, lock: 0 }, o); s.inv.push(it); return it; };
  M.go('r0', 'town'); M.setAuto(false); s.inv = []; s.gold = 1e7;
  const a = mk('weapon', 30, 1, 9), b = mk('weapon', 45, 2, 0); s.inv = [b]; s.eq.weapon = a; M.calc(); const c = O.heirCost(a, b), g = s.gold;
  M.open('shop', { k: 'smith' }); clk('[data-act=reuse]'); clk(`[data-act=pick][data-a="${a.u}"]`); ok('착용 중인 장비는 회수할 수 없다', W().querySelector('[data-act=back_]')?.disabled); clk(`[data-act=heir][data-a="${b.u}"]`); ok('묻기 전에는 그대로', s.eq.weapon === a && !b.e); clk('[data-act=yes]');
  ok('계승: 두 단계 깎이고 바로 입는다', b.e === 9 - HEIR.loss && s.eq.weapon === b && !s.inv.includes(a) && !s.inv.includes(b) && s.gold === g - c, [b.e, s.eq.weapon === b, g - s.gold, c]); ok('끝난 뒤 안내', /이어받았습니다/.test(W().textContent) && M.top()?.id === 'reuse');
  const r1 = mk('ring', 30, 2, 5), r2 = mk('ring', 35, 2, 0), r3 = mk('ring', 35, 2, 1); s.inv = [r2]; s.eq.ring = r3; s.eq.ring2 = r1; O.inherit(r1, r2); ok('반지는 비운 자리에 낀다', s.eq.ring === r3 && s.eq.ring2 === r2 && r2.e === 3);
  s.inv = []; const h = mk('helm', 40, 2, 9), no = { 두등급위: mk('helm', 40, 4, 0), 레벨차이: mk('helm', 61, 2, 0), 다른부위: mk('glove', 40, 2, 0), 이미높음: mk('helm', 40, 2, 7), 자신: h }; for (const k in no) ok('계승 못함 ' + k, O.heirTo(h, no[k]) === 0 && O.inherit(h, no[k]).err); h.lock = 1; ok('잠근 장비는 녹이지 못함', !O.reclaim(h) && !O.heirTo(h, mk('helm', 40, 2, 0)) && s.inv.includes(h));
  s.inv = []; s.gold = 0; const p1 = mk('helm', 40, 2, 6), p2 = mk('helm', 40, 2, 0); ok('금화가 모자라면 그대로', O.inherit(p1, p2).err && p1.e === 6 && s.inv.length === 2); s.gold = 1e7;
  s.inv = []; const w = mk('weapon', 20, 1, 6), n = s.bag.wen || 0; M.open('reuse'); clk(`[data-act=pick][data-a="${w.u}"]`); clk('[data-act=back_]'); clk('[data-act=yes]'); ok('회수: 절반의 주문서', s.bag.wen - n === 6 * RECLAIM && !s.inv.includes(w), s.bag.wen - n);
  // 손익: 직접 강화하는 것보다 싸게 얻는 길이 없어야 한다
  for (const k of ['weapon', 'helm', 'ring']) { const need = [0]; const ch = e => I.enhChance({ k, e }); /* +0에서 +e가 될 때까지 드는 평균 주문서(증발하면 처음부터) */ for (let e = 0; e < I.MAX_ENH; e++) need.push((need[e] + 1) / ch(e));
    ok(`${k}: 회수가 들인 것보다 적다`, need.every((v, e) => Math.floor(e * RECLAIM) <= v * RECLAIM + 1e-9)); ok(`${k}: 계승이 들인 것을 넘지 않는다`, need.every((v, e) => e < HEIR.loss || need[e - HEIR.loss] < v || !e)); }
  // 주문서만으로 안전 구간을 다시 올리는 값보다 수수료가 비싸면 쓸 까닭이 없다
  const q1 = mk('armor', 40, 2, 4), q2 = mk('armor', 40, 2, 0); ok('수수료는 아낀 주문서보다 싸다', O.heirCost(q1, q2) < 2 * I.ST.aen.p, O.heirCost(q1, q2));
  M.close(); return out; }); for (const l of L) verdict(...l); };
