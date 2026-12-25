// 가방: 장비를 넣고 버리고 입고 벗기
import { G, toast, emit, log } from '../core/g.js';
import { itemPrice, itemScore } from '../data/items.js';
import { josa } from '../core/util.js';
import { CLASSES } from '../data/skills.js';
import { calc } from './stats.js';
import { playerLook } from './ents.js';
import { sfx } from '../core/audio.js';
export const INVMAX = 150;
// 가방이 가득 차면 가장 쓸모없는 것을 팔아 자리를 만든다(잠금·강화·영웅 이상·더 좋은 장비는 제외)
let fullT = -99;
function overflow(it) {
  const s = G.s,
    junk = s.inv.filter(i => i.r < 3 && !i.lock && !i.e && !betterThan(i)).sort((a, b) => a.r - b.r || itemPrice(a) - itemPrice(b))[0],
    better = it.r >= 3 || betterThan(it) || (junk && (it.r > junk.r || (it.r === junk.r && itemPrice(it) > itemPrice(junk))));
  const out = better && junk ? junk : it;
  if (G.time - fullT > 60) {
    fullT = G.time;
    toast('가방이 가득 차 낮은 장비부터 버립니다. 마을에서 정리하세요', 'bad');
  }
  if (out !== it) {
    s.inv = s.inv.filter(i => i !== out);
    s.inv.push(it);
    it.nw = 1;
    if (it.r >= 3) emit('rareitem', it);
  } else if (it.r >= 3) log(`가방에 자리가 없어 ${josa(String(it.n), '을/를')} 버렸습니다`, 'bad');
  emit('bag');
  return true;
}
export function addItem(it, quiet) {
  const s = G.s;
  if (s.inv.length >= INVMAX && !quiet) return overflow(it);
  if (s.inv.length >= INVMAX) {
    toast('가방이 가득 찼습니다', 'bad');
    return false;
  }
  s.inv.push(it);
  it.nw = 1;
  if (it.r >= 3) {
    emit('rareitem', it);
  }
  emit('bag');
  return true;
}
export const canEquip = it => it.k !== 'weapon' || it.wt === CLASSES[G.s.cls].wt;
export function betterThan(it) {
  if (!canEquip(it)) return false;
  const s = G.s,
    sl = it.k === 'ring' ? ['ring', 'ring2'] : [it.k];
  return sl.some(k => !s.eq[k] || itemScore(it) > itemScore(s.eq[k]));
}
export function equip(it) {
  const s = G.s;
  if (!canEquip(it)) {
    toast('다른 세가의 무기입니다', 'bad');
    return;
  }
  let k = it.k;
  if (k === 'ring') k = !s.eq.ring ? 'ring' : !s.eq.ring2 ? 'ring2' : itemScore(s.eq.ring) <= itemScore(s.eq.ring2) ? 'ring' : 'ring2';
  const o = s.eq[k];
  s.inv = s.inv.filter(x => x !== it);
  if (o) s.inv.push(o);
  s.eq[k] = it;
  it.nw = 0;
  calc();
  playerLook();
  emit('bag');
  emit('quest');
  sfx('ui');
}
export function unequip(k) {
  const s = G.s;
  if (!s.eq[k]) return;
  if (s.inv.length >= INVMAX) {
    toast('가방이 가득 차 벗을 수 없습니다', 'bad');
    return;
  }
  s.inv.push(s.eq[k]);
  s.eq[k] = null;
  calc();
  playerLook();
  emit('bag');
}
export function equipBest() {
  let n = 0;
  for (const it of [...G.s.inv].sort((a, b) => itemScore(b) - itemScore(a)))
    if (betterThan(it)) {
      equip(it);
      n++;
    }
  toast(n ? `더 좋은 장비 ${n}개를 착용했습니다` : '이미 최선의 장비입니다', n ? 'good' : '');
}
