// 죽음, 유해, 자리 비움 보상
import WAR from '../config/war.js';
import LOOT from '../config/reward.js';
import { mode } from '../game/mode.js';
import { WIN, btn, ACT, close, open, top } from './windows.js';
import { G, on, toast } from '../core/g.js';
import { esc, fmt, josa, curve, square } from '../core/util.js';
import { respawnHere } from '../game/game.js';
import { itemBox } from './icons.js';
import { kindTxt, place, loot, graves } from '../game/corpse.js';
import { ST, KEEP } from '../data/items.js';
import { save } from '../game/save.js';
import { sfx } from '../core/audio.js';
import { AWAY, VAULT } from '../data/rules.js';
import { mobXp, xpNeed, REGIONS, MAXLV } from '../data/world.js';
import { gainXp } from '../game/player.js';
WIN.dead = st => {
  const s = G.s,
    sg = !mode().roam;
  return {
    h: '敗',
    t: '쓰러졌습니다',
    sm: 1,
    lock: 1,
    b: `<p>${st.by ? `<b class="bad">${esc(st.by)}</b>에게 당했습니다.` : '기력이 다했습니다.'}</p><p class="dim">${sg ? `${mode().n}에서는 경험치를 잃지 않습니다.` : s.lv >= MAXLV ? '더 오를 레벨이 없어 경험치를 잃지 않습니다. 회복약 사용 기준을 높이거나 장비를 강화해 보세요.' : '잃은 경험치는 마을 객잔에서 되찾을 수 있습니다. 회복약 사용 기준을 높이거나 장비를 강화해 보세요.'}</p>`,
    f: sg
      ? btn('전장 복귀', 'a', '', 'pri')
      : btn('마을에서 부활', 'a', '', 'pri') + btn(`제자리 부활 <span class="gm">원보 20</span>`, 'b', '', '', s.gem < 20),
  };
};
Object.assign(ACT, {
  'dead.a': () => {
    close();
    respawnHere();
    return false;
  },
  'dead.b': () => {
    if (G.s.gem < 20) return;
    G.s.gem -= 20;
    close();
    respawnHere(1);
    return false;
  },
});
on('dead', by =>
  setTimeout(() => {
    if (G.over) {
      open('perish');
      return;
    }
    if (G.p.dead && mode().mortal) open('dead', { by: by?.name });
  }, 1100),
);
on('revive', () => {
  if (top()?.id === 'dead') close();
});
// ── 죽음과 유해 ──
const relicBox = c =>
  `${c.items.length ? `<div class="inv">${c.items.map(i => itemBox(i)).join('')}</div>` : ''}<p>${KEEP.filter(k => c.bag[k])
    .map(k => `${ST[k].n} ${c.bag[k]}`)
    .concat(c.gold ? [`금화 ${fmt(c.gold)}`] : [])
    .join(' · ')}</p>`;
WIN.perish = () => {
  const c = G.over;
  return {
    h: '終',
    t: '강호행이 끝났습니다',
    sm: 1,
    lock: 1,
    b: `<p style="text-align:center;margin:4px 0"><b class="gd" style="font-size:21px">${esc(c.name)}</b><br>${kindTxt(c)}</p><div class="kv"><span>쓰러진 곳</span><b>${place(c)}</b>${c.by ? `<span>마지막 상대</span><b class="bad">${esc(c.by)}</b>` : ''}<span>강호에서 보낸 시간</span><b>${Math.floor(c.t / 3600)}시간 ${Math.floor(c.t / 60) % 60}분</b><span>처치</span><b>${fmt(c.kill)}명</b></div><h3>유해에 남은 유품</h3>${relicBox(c)}<p class="dim">다음 인물이 이곳을 찾아가면 거둘 수 있습니다.</p>`,
    f: btn('새 인물로 이어 가기', 'x', '', 'pri'),
  };
};
ACT['perish.x'] = () => {
  location.reload();
  return false;
};
ACT['perish.item'] = () => false;
WIN.corpse = st => {
  const c = graves().find(c => c.id === st.id);
  if (!c) return { h: '骸', t: '유해', sm: 1, b: '<p>이미 거둔 유해입니다.</p>' };
  return {
    h: '骸',
    t: `${c.name}의 유해`,
    sm: 1,
    b: `<p>${kindTxt(c)}${c.by ? `<br><span class="dim">${esc(josa(c.by, '에게/에게'))} 쓰러졌다.</span>` : ''}</p><h3>유품</h3>${relicBox(c)}<p class="dim">장비의 강화 수치는 그대로입니다. 다른 세가의 무기는 착용할 수 없습니다.</p>`,
    f: btn('유품 거두기', 'x', c.id, 'pri'),
  };
};
ACT['corpse.item'] = () => false;
ACT['corpse.x'] = id => {
  const r = loot(id);
  if (!r) return;
  sfx('rare');
  save();
  if (r.left) {
    toast(`가방이 가득 차 장비 ${r.left}개를 남겼습니다`, 'bad');
    return;
  }
  close();
  toast('선인의 유품을 거두고 명복을 빌었습니다', 'good');
  return false;
};
// 폐관수련(자리 비움 보상)
export function offline(sec) {
  const s = G.s,
    m = Math.min(AWAY.max, sec / 60);
  if (m < AWAY.min) return;
  const xp = Math.round(Math.min(m * curve(AWAY.kill, s.lv) * mobXp(s.lv), xpNeed(s.lv) * AWAY.maxLv)),
    gold = Math.round(m * AWAY.gold[0] * curve(LOOT.gold, s.lv) * AWAY.gold[1]),
    tax = Math.floor(m);
  s.castle.forEach((c, k) => {
    if (c.o === 'player') {
      const u = square(WAR.income.castle, REGIONS[k].lv[1]);
      c.tr = Math.min(c.tr + Math.round(u * tax), u * VAULT);
    }
  });
  s.gold += gold;
  gainXp(xp / G.d.xp);
  save();
  if (top()?.lock) toast(`폐관수련: 경험치 ${fmt(xp)}, 금화 ${fmt(gold)}`, 'good');
  else open('off', { m, xp, gold });
}
WIN.off = st => ({
  h: '閉',
  t: '폐관수련',
  sm: 1,
  lock: 1,
  b: `<p>자리를 비운 <b>${st.m >= 60 ? Math.floor(st.m / 60) + '시간 ' : ''}${Math.floor(st.m % 60)}분</b> 동안 수련했습니다. (최대 ${AWAY.max / 60}시간)</p><div class="kv"><span>경험치</span><b>${fmt(st.xp)}</b><span>금화</span><b class="gd">${fmt(st.gold)}</b></div>`,
  f: btn('확인', 'x', '', 'pri'),
});
ACT['off.x'] = () => {
  close();
  sfx('coin');
  return false;
};
