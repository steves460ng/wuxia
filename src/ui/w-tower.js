// 천하비무대 · 환골탈태 창
import HERO from '../config/hero.js';
import SKL from '../config/skill.js';
import { G, on, emit, toast } from '../core/g.js';
import { fmt, mmss } from '../core/util.js';
import { SPECIES, FAC } from '../data/factions.js';
import { MAXLV } from '../data/world.js';
import { rwText } from '../game/quest.js';
import { TRAITS, floorInfo, startTrial, leaveTrial, canRebirth, rebirth } from '../game/tower.js';
import { WIN, ACT, open, push, close, btn } from './windows.js';
import { TRIAL, pc, mins } from '../data/rules.js';
const RB = HERO.reb, up = (k, n) => '+' + pc(RB[k] * n);
const badge = k => { const t = TRAITS[k]; return `<div class="li"><div class="sk el" style="--e1:${t.c};--e2:${t.c}"><span class="hj">${t.h}</span></div><div class="m"><b>${t.n}</b><div>${t.d}</div></div></div>`; };
WIN.tower = () => {
  const s = G.s, f = s.tw.f, S = G.trial, I = S && !S.done ? S.I : floorInfo(f + 1), sp = SPECIES[I.sp], gap = I.lv - s.lv;
  return { h: '武', t: '천하비무대', cu: 1, b: `<div class="card twc"><div data-th="${I.sp}" class="tth"></div><div><div><b class="gd" style="font-size:28px">${I.f}층</b> <small class="dim">최고 기록 ${f}층</small></div><b style="font-size:18px;color:${FAC[sp.fac].c[2]}">${I.lord ? '❖ ' : ''}${sp.n}</b><p style="margin:2px 0"><span class="${gap > 5 ? 'bad' : gap > 0 ? 'gd' : 'good'}">레벨 ${I.lv}</span> · ${FAC[sp.fac].n} · 제한 ${mins(TRIAL.t)}</p><p class="gm" style="margin:4px 0 0">${rwText(I.rw)}</p></div></div>${I.tr.length ? `<div class="stack">${I.tr.map(badge).join('')}</div>` : ''}<label class="toggle"><span>이기면 바로 다음 층으로</span><input type="checkbox" data-ch="go" ${s.tw.go ? 'checked' : ''}></label><p class="dim">층마다 공격력과 생명력이 영구히 ${pc(TRIAL.up)} 오릅니다. 지금 <b class="gd">+${(f * TRIAL.up * 100).toFixed(1)}%</b>. 져도 경험치를 잃지 않습니다.</p>`, f: S ? btn('비무 포기', 'out', '', 'red') : btn(`${I.f}층 도전`, 'go', '', 'pri') };
};
Object.assign(ACT, {
  'tower.go': v => { if (typeof v === 'boolean') { G.s.tw.go = v; return false; } if (G.siege) { toast('공성전 중에는 할 수 없습니다', 'bad'); return; } if (G.p.dead) return; close(); emit('fade'); startTrial(); return false; },
  'tower.out': () => { close(); emit('fade'); leaveTrial(); return false; },
  'tres.again': () => { close(); emit('fade'); startTrial(); return false; }, 'tres.out': () => { close(); emit('fade'); leaveTrial(); return false; },
  'reborn.go': () => { push('ask', { t: '환골탈태', m: `레벨 1로 돌아가고, 지역마다 레벨이 다시 섞입니다. 되돌릴 수 없습니다.`, y: '다시 태어난다', f: () => { close(); emit('fade'); rebirth(); return false; } }); return false; },
});
on('trialEnd', S => open('tres', { S }));
WIN.tres = ({ S }) => ({ h: S.win ? '勝' : '敗', t: S.win ? `${S.f}층 돌파` : `${S.f}층 패배`, sm: 1, lock: 1, b: S.win ? `<p class="good">비무에서 이겼습니다!</p><p class="gm">${S.msg}</p>` : `<p>${S.late ? '시간이 다 됐습니다.' : '비무대에서 쓰러졌습니다.'} 경험치는 잃지 않았습니다.</p><p class="dim">상대의 남은 생명력 <b class="bad">${Math.max(1, Math.ceil(S.boss.hp / S.boss.maxhp * 100))}%</b>. ${S.I.tr.includes('mist') || S.I.tr.includes('storm') ? '바닥에 표시가 뜨면 직접 움직여 피해 보세요.' : '장비를 강화하거나 무공을 올리고 다시 도전하세요.'}</p>`, f: btn(S.win ? '다음 층' : '다시 도전', 'again', '', 'pri') + btn('나가기', 'out') });
on('trialTick', S => { const e = document.querySelector('#sg'); if (!e) return; e.hidden = false; e.innerHTML = `${S.f}층 <b>${mmss(S.t)}</b>${S.I.tr.map(k => ` <span style="color:${TRAITS[k].c}">${TRAITS[k].n}</span>`).join(' ·')}`; });
WIN.reborn = () => {
  const s = G.s, n = s.reb, ok = canRebirth(), row = (a, b, c) => `<span>${a}</span><b>${b} <span class="good">→ ${c}</span></b>`;
  return { h: '蛻', t: '환골탈태', b: `<div class="card" style="text-align:center"><small class="dim">지금까지</small><div class="gd" style="font-size:30px;font-weight:700">${n}회</div><p style="margin:4px 0 0">레벨 ${MAXLV}에 이르면 낡은 몸을 벗고 레벨 1로 다시 태어납니다.</p></div><h3>영구히 강해지는 것</h3><div class="kv">${row('공격력·생명력', up('up', n), up('up', n + 1))}${row('방어력', up('def', n), up('def', n + 1))}${row('모든 능력치', `+${n * RB.stat}`, `+${(n + 1) * RB.stat}`)}${row('경험치 획득', up('xp', n), up('xp', n + 1))}${row('아이템 획득', up('drop', n), up('drop', n + 1))}${n ? '' : row('입문할 수 있는 문파와 세가', SKL.sect.max + '곳', SKL.sect.maxReb + '곳')}</div><p class="dim">환생할 때마다 강호의 적도 강해집니다. 지역의 레벨과 시작하는 마을도 새로 섞입니다. 비무대의 적은 그대로입니다.</p><h3>그대로 남는 것</h3><p>장비(등급과 강화), 화신, 영물, 무공, 문파, 평판, 성, 거점, 금화, 원보, 비무대 기록</p><h3>처음으로 돌아가는 것</h3><p>레벨, 능력치 점수. 장비 능력치도 레벨을 따라 다시 자랍니다.</p>`, f: btn(ok ? '환골탈태' : `레벨 ${MAXLV} 필요 (지금 ${s.lv})`, 'go', '', 'pri', !ok) };
};
