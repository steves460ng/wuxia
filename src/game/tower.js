// 천하비무대(끝없는 1대1 결투) · 환골탈태(환생)
import TOWER from '../config/tower.js';
import LOOT from '../config/reward.js';
import { G, on, emit, log, toast } from '../core/g.js';
import { dist2, pick, square } from '../core/util.js';
import { FAC, SPECIES } from '../data/factions.js';
import { MAXLV, mobXp, newWorld, setWorld } from '../data/world.js';
import { mkMob } from './ents.js';
import { alive, damage, heal, buff, after } from './combat.js';
import { calc } from './stats.js';
import { setAuto } from './auto.js'; import { gainXp, revive } from './player.js';
import { give } from './quest.js';
import { save } from './save.js';
import { go } from './travel.js';
import { sfx, setMood } from '../core/audio.js';
import { areaFx, burst, decal, pillar, ring } from '../gfx/fx.js';
import { say } from '../gfx/overlay.js';
import { TRIAL } from '../data/rules.js';

// 상대의 특성. 새 특성은 여기에 한 줄로 더한다. start는 시작할 때, tick은 매 순간, beat는 몇 초마다 부른다(e 상대, S 비무, p 나). 층에 나오게 하려면 아래 TK에도 더한다
export const TRAITS = {
  iron: { h: '鐵', n: '철벽', d: '받는 피해가 N% 줄어든다'.replace('N', Math.round(TOWER.iron * 100)), c: '#c0c8d8', start: e => { e.guard = 1 - TOWER.iron; } },
  swift: { h: '疾', n: '질풍', d: '움직임과 공격이 빠르다', c: '#9affd8', start: e => buff(e, 'swift', { ...TOWER.swift }, 999) },
  thorn: { h: '反', n: '반탄', d: '때릴 때마다 피해를 되돌려준다', c: '#ffb060', start: e => { e.onHurt = a => { if (a.kind === 'player' && !(e.thT > G.time)) { e.thT = G.time + TOWER.thorn.t; damage(e, a, TOWER.thorn.k, { refl: 1 }); } }; } },
  vamp: { h: '血', n: '흡혈', d: '때릴 때마다 생명력을 되찾는다', c: '#ff4a6a', start: e => { e.onHit = () => { if (!(e.vpT > G.time)) { e.vpT = G.time + TOWER.vamp.t; heal(e, e.maxhp * TOWER.vamp.k); } }; } },
  clone: {
    h: '分', n: '분신', d: '생명력이 줄면 분신을 부른다', c: '#c0a0ff',
    tick(e, S, p) {
      if (!(e.hp < e.maxhp * (TOWER.clone.at[S.step] ?? -1))) return; S.step++; say(e, '어느 쪽이 진짜일까?'); const I = S.I;
      for (let i = 0; i < TOWER.clone.n; i++) { const [x, z] = G.map.near(e.x, e.z, 2.5), c = mkMob(I.sp, I.lv, x, z, { side: 'E', noRespawn: 1, still: 1, trial: 2, scale: .82 }); c.name = '분신'; c.hp = c.maxhp = e.maxhp * TOWER.clone.hp; c.atk = c.base.atk = e.base.atk * TOWER.clone.atk; c.add = 1; c.skT = 99; c.tgt = p; burst(x, 1, z, 24, 'dark', { sp: 4 }); }
    },
  },
  rage: { h: '狂', n: '광폭', d: '시간이 갈수록 강해진다', c: '#ff5a40', beat(e, S) { const k = Math.min(TOWER.rage.max, S.n); buff(e, 'rage', { atk: k * TOWER.rage.atk, aspd: k * TOWER.rage.aspd }, 999); ring(e.x, e.z, 2, '#ff4a30', .5); } },
  mist: { h: '毒', n: '독안개', d: '발밑에 독안개를 피운다. 벗어나야 한다', c: '#a0ff50', beat(e, S, p) { const q = { x: p.x, z: p.z, r: TOWER.mist.r, t: TOWER.mist.t, w: .9 }; S.pools.push(q); decal('soft', q.x, q.z, q.r, '#6ac820', q.t + .5, { a: .55, out: .6 }); decal('target', q.x, q.z, q.r, '#a0ff50', .9, { a: .7, out: .05 }); } },
  storm: { h: '雷', n: '천벌', d: '머리 위로 벼락을 떨어뜨린다', c: '#8ab8ff', beat(e, S, p) { const x = p.x, z = p.z, r = TOWER.storm.r; decal('target', x, z, r, '#8ab8ff', 1.1, { a: .8, out: .05 }); after(1.1, () => { if (!alive(e) || G.trial !== S) return; areaFx('storm', x, z, r, 'thunder'); sfx('boom'); if (dist2(p.x, p.z, x, z) < r + .3) damage(e, p, TOWER.storm.k, { el: 'thunder' }); }); } },
  aegis: { h: '罡', n: '호신강기', d: '주기적으로 보호막을 두른다', c: '#ffe08a', beat(e, S) { if (S.n % 2) return; e.shield = e.maxhp * TOWER.aegis; pillar(e.x, e.z, 1.2, '#ffe08a', .8, 4); } },
};
// 상대가 가진 특성의 일을 표에 적은 차례로 부른다
const fire = (when, S, e, p) => { for (const k in TRAITS) if (TRAITS[k][when] && S.I.tr.includes(k)) TRAITS[k][when](e, S, p); };
// 비무대에 나오는 특성과 세력. 층의 구성이 이 차례와 개수에서 나오므로, 새로 더하면 모든 층이 바뀐다. 일부러 바꿀 때만 고친다
const TK = 'iron thorn clone mist rage vamp swift storm aegis'.split(' '), BOSS = 'paeng dang jegal namgung moyong sorim mudang hwasan ami gonryun jeomchang gongdong jongnam cheongseong gaebang cheonma hyeol bae myeong'.split(' ').flatMap(f => FAC[f].sp.filter(x => x.rank === 2).map(x => x.id));
export function floorInfo(f) {
  const lord = f % 10 === 0, i = (f * 7) % BOSS.length, sp = lord ? BOSS[i - i % 3 + 2] : BOSS[i], n = TOWER.trait.find(x => f < x[0])[1], tr = [];
  for (let k = 0; tr.length < n; k++) { const t = TK[(f * 5 + k * 4 + (f / 9 | 0)) % TK.length]; if (!tr.includes(t)) tr.push(t); }
  const lv = Math.min(TOWER.lv[2], TOWER.lv[0] + f * TOWER.lv[1]), k = lord ? TOWER.lord : 1, g = TOWER.gem, rw = { gold: Math.round(square(TOWER.gold, lv) * k), gem: (g[0] + Math.min(f, g[2]) * g[1]) * k };
  if (f % 5 === 0) rw.manual = TOWER.manual[lord ? 1 : 0]; if (lord) Object.assign(rw, TOWER.extra);
  return { f, sp, lord, tr, lv, rw, mul: (lord ? TOWER.hard.lord : 1) * Math.pow(TOWER.hard.k, Math.max(0, f - TOWER.hard.from)) };
}
const tw = () => G.s.tw;
export function startTrial() {
  const s = G.s, old = G.trial, f = tw().f + 1, I = floorInfo(f); if (G.siege) return;
  if (!old) save(); const back = old?.back || [G.map.id, [G.p.x, G.p.z]], orig = old ? old.auto : G.auto, on_ = old ? old.fa : true;
  G.trial = { f, I, t: TRIAL.t, back, auto: orig, fa: on_, pools: [], tick: 0, next: TOWER.first, step: 0 }; if (G.p.dead) { G.p.dead = false; G.p.hp = 1; }
  go('a' + f); const p = G.p, S = G.trial; p.cds = {}; p.hp = p.maxhp; p.mp = p.maxmp; p.target = null; if (G.auto !== on_) { setAuto(on_); }
  const e = S.boss = mkMob(I.sp, I.lv, G.map.cx, G.map.cz - 5.5, { side: 'E', noRespawn: 1, still: 1, trial: 1, mul: I.mul, scale: I.lord ? 1.25 : 1 });
  e.hp = e.maxhp *= Math.pow(SPECIES[I.sp].hp, -TOWER.hard.even); // 종족별 생명력 차이를 줄여 층 난이도를 고르게
  e.dir = 0; e.add = 1; e.think = 1.6; fire('start', S, e, p);
  for (const [x, z] of [[-9, -6], [9, -6], [-9, 6], [9, 6]]) G.gfx.flag(G.map.cx + x, G.map.cz + z, z < 0 ? SPECIES[I.sp].fac : 'player');
  setMood('war'); sfx('gong'); say(e, I.lord ? '여기까지 온 자는 오랜만이군. 오너라!' : pick(['한 수 가르침을 청하오!', '비무대에 오른 이상 봐주지 않겠다.', '네 무공을 보여라!'])); emit('trial', S);
}
export function updTrial(dt) {
  const S = G.trial; if (!S) return; const p = G.p, e = S.boss;
  if (S.done) { if (S.wait != null && (S.wait -= dt) <= 0) { S.wait = null; if (S.win && tw().go) startTrial(); else emit('trialEnd', S); } return; }
  if (!p.dead) S.fa = G.auto; S.t -= dt; if ((S.hud = (S.hud || 0) - dt) <= 0) { S.hud = .25; emit('trialTick', S); }
  if (p.dead) return end(false); if (S.t <= 0) return end(false, 1); if (!alive(e)) return;
  if (!e.tgt && S.t < TRIAL.t - 1.5) e.tgt = p;
  fire('tick', S, e, p); if ((S.next -= dt) <= 0) { S.next = TOWER.beat; S.n = (S.n || 0) + 1; fire('beat', S, e, p); }
  for (let i = S.pools.length - 1; i >= 0; i--) { const q = S.pools[i]; q.t -= dt; if (q.w > 0) { q.w -= dt; continue; } if (q.t <= 0) { S.pools.splice(i, 1); continue; } if ((q.k = (q.k || 0) - dt) <= 0 && dist2(p.x, p.z, q.x, q.z) < q.r) { q.k = .5; damage(e, p, TOWER.mist.k, { el: 'poison', refl: 1 }); } }
}
function end(win, late) {
  const S = G.trial; if (!S || S.done) return; S.done = 1; S.win = win; S.late = late; S.pools.length = 0;
  if (win) {
    const s = G.s, f = S.f; tw().f = f; s.cnt.boss++; S.msg = give(S.I.rw); gainXp(mobXp(Math.min(S.I.lv, s.lv + TOWER.xpLv)) * TOWER.xp); calc(); G.p.hp = G.p.maxhp; S.wait = 2.4;
    for (const e of G.ents) if (e.trial === 2 && alive(e)) e.life = .1; toast(`${f}층 돌파! ${S.msg}`, 'good'); log(`천하비무대 ${f}층 돌파 — ${S.msg}`, 'rare'); if (S.I.lord) emit('world', `${s.name}님이 천하비무대 ${f}층을 돌파했습니다!`); emit('quest'); save();
  } else S.wait = 1.4;
}
on('trialDown', b => { if (G.trial && b === G.trial.boss) end(true); });
export function leaveTrial() { const S = G.trial; if (!S) return; G.trial = null; if (G.p.dead) { G.p.dead = false; G.p.hp = 1; } G.p.dots = null; go(...S.back); revive(G.p.x, G.p.z); G.p.hp = G.p.maxhp; if (S.auto !== G.auto) { setAuto(S.auto); } emit('trial', null); }
// ── 환골탈태 ──
export const canRebirth = () => G.s.lv >= MAXLV && !G.siege && !G.trial && !G.p.dead;
export function rebirth() {
  if (!canRebirth()) return false; const s = G.s; s.reb++; s.lv = 1; s.xp = 0; s.lost = 0; s.pts = 0; for (const k in s.st) s.st[k] = 0; setAuto(false); /* 변신, 보호막, 독은 맵을 옮겨도 따라가므로 먼저 지운다 */ Object.assign(G.p, { buffs: {}, cds: {}, shield: 0, dots: null }); calc(); s.ord = newWorld(s.ord[0]); s.den = s.ord[0]; setWorld(s.ord, s.den); s.bounty = null; /* 지역 레벨이 바뀌어 하던 의뢰는 이어 할 수 없다 */ go('r' + s.ord[0], 'town'); const p = G.p; calc(); p.hp = p.maxhp; p.mp = p.maxmp;
  for (let i = 0; i < 6; i++) after(i * .25, () => { pillar(p.x, p.z, 1 + i * .25, i % 2 ? '#ffffff' : '#ffd970', 1.4, 8); burst(p.x, 1.5, p.z, 36, i % 2 ? 'gold' : 'holy', { sp: 6, size: 1.4, life: 1.4 }); ring(p.x, p.z, 2 + i, '#ffe08a', .7); }); sfx('gong'); sfx('level'); G.gfx.shake(.4);
  give(LOOT.reborn); toast(`환골탈태! ${s.reb}번째 새 삶이 시작됩니다`, 'good'); log(`낡은 껍질을 벗고 다시 태어났다! (환골탈태 ${s.reb}회)`, 'rare'); log(`강호의 판도가 바뀌었다. 이번 생은 ${G.map.n}에서 시작한다. 천하 지도에서 지역마다 달라진 레벨을 볼 수 있다.`, 'war'); emit('world', `${s.name}님이 환골탈태에 성공했습니다!`); emit('stats'); emit('quest'); save(); return true;
}
