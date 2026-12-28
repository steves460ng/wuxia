// 플레이어의 기본 동작: 사거리, 아이템 사용, 걷기, 순간이동
import HERO from '../config/hero.js';
import { mode } from './mode.js';
import { G, toast, emit } from '../core/g.js';
import { ST, HEALS } from '../data/items.js';
import { CLASSES } from '../data/skills.js';
import { alive, heal, buff, setSt } from './combat.js';
import { POTCD } from './tempo.js';
import { part, ring, pillar, burst, decal } from '../gfx/fx.js';
import { num } from '../gfx/overlay.js';
import { fmt, dist2 } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { forget } from './auto.js';
export const ranged = () => !!CLASSES[G.s.cls].shot && !G.p.buffs.form;
export const atkRange = () => (ranged() ? G.d.range : 2);
// 약이 아닌 물건을 쓰면 하는 일. 쓰지 못하면 알리고 false. 한 장을 줄이는 것은 useItem이 하고, 돌려준 것이 함수면 줄인 뒤에 부른다
const here = () => {
  if (!mode().roam) toast('여기서는 사용할 수 없습니다', 'bad');
  return mode().roam;
};
const USE = {
  ret() {
    if (!here()) return false;
    if (inTown()) {
      toast('이미 마을입니다');
      return false;
    }
    return () => emit('go', 'r' + G.map.reg, 'town');
  },
  tele(p) {
    if (!here() || p.warp) return false; // 떠나는 중에 또 누르면 부적만 사라진다
    warp(...G.map.random(20, p.x, p.z, 60));
    return true;
  },
  manual(p, s) {
    s.sp += HERO.manual;
    toast(`무공 점수 +${HERO.manual}`, 'good');
    return true;
  },
};
export function useItem(k, quiet) {
  const s = G.s,
    p = G.p,
    it = ST[k];
  let done;
  if (!s.bag[k] || !alive(p)) return false;
  if (p.cds['i' + k] > 0) return false;
  if (it.heal) {
    if (p.hp >= p.maxhp) return false;
    heal(p, p.maxhp * it.heal[0] + it.heal[1]);
    HEALS.forEach(h => (p.cds['i' + h] = POTCD));
    part(p.x, G.map.h(p.x, p.z) + 1, p.z, 0, 1, 0, 0.5, 0.8, '#ff8a70', 1);
  } else if (it.mana) {
    p.mp = Math.min(p.maxmp, p.mp + p.maxmp * it.mana);
    num(p, '+' + fmt(p.maxmp * it.mana), 'mana');
    p.cds['i' + k] = POTCD;
  } else if (it.buff) {
    buff(p, k, it.buff, it.dur, { n: it.n, h: it.h, c: it.c });
    ring(p.x, p.z, 1.6, it.c);
    num(p, it.n, 'name');
    sfx('buff');
  } else if (!(done = USE[k]?.(p, s))) return false;
  s.bag[k]--;
  emit('bag');
  emit('used', k);
  if (typeof done === 'function') done();
  return true;
}
export const inTown = () => {
  const t = G.map.town;
  return !!t && dist2(G.p.x, G.p.z, t.x, t.z) < t.r;
};
export function goTo(x, z, then) {
  const p = G.p;
  p.path = G.map.path(p.x, p.z, x, z, 9000);
  p.cmd = { t: 'move', then };
}
// ── 순간이동(축지) ── 기를 모은 뒤 떠난다. 떠난 자리와 도착한 자리에 빛기둥이 선다
export function warpFx(p, in_) {
  const y = G.map.h(p.x, p.z);
  pillar(p.x, p.z, in_ ? 1.5 : 1, '#8fd0ff', in_ ? 1.1 : 0.7, 9);
  ring(p.x, p.z, in_ ? 3.4 : 2, '#c8ecff', 0.7);
  burst(p.x, y + 1, p.z, in_ ? 34 : 20, ['#ffffff', '#8fd0ff', '#5a90ff'], { sp: in_ ? 5 : 3, up: 2, g: 0 });
  if (in_) {
    sfx('port');
    emit('warp');
  }
}
export function warp(x, z, then, wait = 0.35) {
  const p = G.p;
  if (p.dead) return;
  p.warp = { x, z, t: wait, then };
  p.cmd = null;
  p.path = null;
  p.target = null;
  setSt(p, 'cast', wait);
  warpFx(p);
  if (wait > 1) decal('bagua', p.x, p.z, 1.9, '#8fd0ff', wait, { spin: 4, follow: p });
  num(p, '순간이동', 'warp');
}
// 가고 싶은 곳으로: 들판과 던전은 순간이동, 공성전과 비무대는 걸어서
export function travelTo(x, z, then) {
  forget();
  if (!mode().roam) {
    goTo(x, z, then);
    return true;
  }
  const hot = G.time - (G.p.hurtT ?? -9) < 3;
  warp(x, z, then, hot ? 1.5 : 0.35);
  return true;
}
