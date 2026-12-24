// 툴팁. data-tip="종류:이름"을 붙인 곳에 뜬다. PC는 마우스를 올리면, 휴대폰은 길게 누르면 나온다
import { G, on } from '../core/g.js';
import { fmt, esc } from '../core/util.js';
import { SK, STATS, skillPow, modText, EL } from '../data/skills.js';
import { ST, HEALS } from '../data/items.js';
import { FAC } from '../data/factions.js';
import { skillInfo } from '../game/combat.js'; import { skOff } from '../game/faction.js';
import { POTCD, HEALK } from '../game/tempo.js';
import { COND, skCond, profI } from '../game/prof.js';
import { ACTS, keyName } from '../core/keys.js';
import { skGlyph, stGlyph } from './glyph.js';
export const TY = { hit: '단일 근접', cone: '전방 부채꼴', nova: '주위 광역', proj: '투사체', aoe: '지정 광역', chain: '연쇄', dash: '돌진', blink: '회피 이동', buff: '강화', heal: '치유', summon: '소환', passive: '상시' };
const sec = v => `${+v.toFixed(1)}초`, EX = [['stun', v => `기절 ${sec(v)}`], ['freeze', v => `빙결 ${sec(v)}`], ['root', v => `속박 ${sec(v)}`], ['slow', () => '둔화 3초'], ['poison', () => '중독'], ['bleed', () => '출혈'], ['burn', () => '화상'], ['pierce', () => '관통'], ['selfheal', () => '생명력 회복'], ['selfdmg', () => '자신도 피해'], ['taunt', () => '적의 시선을 끎'], ['party', () => '동료에게도 적용']];
export function skInfo(id) { // 무공 수치. 툴팁과 무공 창이 함께 쓴다
  const k = SK[id], h = G.s.sk[id], i = skillInfo(id), n = k.hits || k.ticks || k.n_ || 1, r = [['성취', h ? `${i.lv}성 (최대 ${i.cap}성)` : '미습득']];
  if (k.m) r.push(['위력', `공격력의 ${Math.round(k.m * i.pow * 100)}%${n > 1 ? ` × ${n}` : ''}`]); if (k.heal) r.push(['치유', `최대 생명력의 ${Math.round(k.heal * HEALK * (1 + .03 * (i.lv - 1)) * (1 + i.st * .003) * G.d.heal * 100)}%`]); if (k.t === 'summon') r.push(['소환', `${k.n_ || 1}마리`]);
  if (k.mods) r.push(['효과', modText(k.mods, k.t === 'passive' ? i.lv * (1 + i.st * .002) : (1 + .035 * (i.lv - 1)) * (1 + i.st * .002))]);
  const x = EX.filter(e => k[e[0]]).map(e => e[1](k[e[0]])); if (x.length) r.push(['추가 효과', x.join(', ')]); if (k.dur) r.push(['지속', `${k.dur}초`]); if (k.t !== 'passive') r.push(['내력 소모', i.cost], ['재사용', `${i.cd.toFixed(1)}초`]); return r;
}
export const kvs = r => `<div class="kv">${r.map(x => `<span>${x[0]}</span><b>${x[1]}</b>`).join('')}</div>`;
const head = (g, c, n, s) => `<div class="th_"><div class="sk el" style="--e1:${c[0]};--e2:${c[1]}">${g}</div><div><b>${n}</b><small>${s}</small></div></div>`, key = (a, m) => m ? '' : `<p class="ky"><kbd>${esc(keyName(a))}</kbd>`;
export const TIP = {
  s(id, el, tch) { const k = SK[id]; if (!k) return ''; const b = G.s.bar.indexOf(id), au = skCond(id), c = EL[k.el || 'holy'];
    return `${head(skGlyph(id), c, k.n, `${FAC[k.own].n} · ${TY[k.t]} · ${STATS[k.st][0]}`)}<p>${k.d}</p>${skOff(id) ? `<p class="bad">${FAC[k.own].n} 평판이 0보다 낮아 쓸 수 없습니다</p>` : ''}${kvs(skInfo(id))}${b < 0 || !G.s.sk[id] ? '' : `<p class="au_">자동 사냥 ${profI() + 1}번 설정: <b>${COND[au]}</b></p>${tch ? `<button class="btn s" data-tog="${b}">자동 사용 ${au === 'off' ? '켜기' : '끄기'}</button>` : `${key('s' + (b + 1))} 사용 · 오른쪽 클릭 자동 사용 ${au === 'off' ? '켜기' : '끄기'}</p>`}`}`; },
  i(k, el, tch) { const slot = k; if (k === 'hp') k = [...HEALS].reverse().find(h => G.s.bag[h] > 0) || 'hp1'; const t = ST[k], r = [['보유', `${fmt(G.s.bag[k] || 0)}개`]]; if (!t) return ''; if (t.heal) r.push(['회복량', `약 ${fmt(G.p.maxhp * t.heal[0] + t.heal[1])}`]); if (t.mana) r.push(['회복량', `약 ${fmt(G.p.maxmp * t.mana)}`]); if (t.heal || t.mana) r.push(['재사용', `${POTCD}초`]);
    const a = el.closest('#hud') ? slot : ''; return `${head(stGlyph(k), [t.c, t.c], t.n, '소모품')}<p>${t.d}</p>${kvs(r)}${a === 'hp' ? '<p class="au_">가진 회복약 가운데 가장 좋은 것부터 씁니다.</p>' : ''}${a && !tch ? `${key(a)} 사용</p>` : ''}`; },
  b(id) { if (id === 'venom') { const d = G.p.dots?.poison; return d ? `<b class="bad">중독</b><p>생명력이 조금씩 줄어듭니다. 마을에 가도 풀릴 때까지 이어집니다.</p><p class="au_">남은 시간 ${Math.ceil(d.t)}초</p>` : ''; } const b = G.p.buffs[id]; if (!b) return ''; const n = Object.keys(b.mods || {}).length ? modText(b.mods) : ''; return `<b>${esc(b.n || '강화 효과')}</b>${n ? `<p>${n}</p>` : ''}<p class="au_">남은 시간 ${b.t > 99 ? Math.ceil(b.t / 60) + '분' : Math.ceil(b.t) + '초'}</p>`; },
  k(a, el, tch) { const n = ACTS.find(x => x[0] === a)?.[1]; return tch || !n ? '' : `<b>${n}</b>${key(a)}${/^p\d/.test(a) ? ' 바꾸기 · 켜진 번호를 클릭하면 고치기' : a === 'auto' ? ' 켜기·끄기' : ''}</p>`; },
};
const box = document.createElement('div'); box.id = 'tip'; box.setAttribute('role', 'tooltip'); box.hidden = true; document.body.append(box);
let cur = null, el_ = null, tm = 0, held = 0, mx = 0, my = 0, px = 0, py = 0, tch = false;
const find = t => { const e = t?.closest?.('[data-tip]'); return e && !box.contains(e) ? e : null; };
function show(e, touch) { const [t, ...a] = e.dataset.tip.split(':'), h = TIP[t]?.(a.join(':'), e, touch); if (!h) return hide(); cur = e.dataset.tip; el_ = e; tch = touch; if (box.innerHTML !== h) box.innerHTML = h; box.classList.toggle('tch', !!touch); box.hidden = false; place(); }
function place() { const r = el_.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, W = innerWidth, H = innerHeight, g = 9; let x = r.left + r.width / 2 - w / 2, y = r.top - h - g; if (y < 6) { y = r.bottom + g; if (y + h > H - 6) { y = Math.max(6, Math.min(H - h - 6, r.top + r.height / 2 - h / 2)); x = r.right + g + w < W ? r.right + g : r.left - w - g; } } box.style.left = Math.max(6, Math.min(W - w - 6, x)) + 'px'; box.style.top = y + 'px'; }
export function hide() { clearTimeout(tm); cur = el_ = null; box.hidden = true; }
addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX; my = e.clientY; const t = find(e.target); if (!t) { if (box.contains(e.target)) return; if (!tch) hide(); return; } if (t.dataset.tip === cur && t === el_) return; clearTimeout(tm); if (cur) show(t); else tm = setTimeout(() => t.isConnected && show(t), 220); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } else if (tm && Math.hypot(e.clientX - px, e.clientY - py) > 12) { clearTimeout(tm); tm = 0; } }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { if (!tch) hide(); });
addEventListener('pointerdown', e => { held = 0; if (box.contains(e.target)) return; hide(); if (e.pointerType === 'mouse') return; const t = find(e.target); if (!t) return; px = e.clientX; py = e.clientY; tm = setTimeout(() => { tm = 0; if (!t.isConnected) return; show(t, true); if (!box.hidden) { held = 1; try { navigator.vibrate?.(15); } catch { } } }, 420); }, { capture: true });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (!box.hidden) return; clearTimeout(tm); tm = 0; }, { capture: true });
addEventListener('click', e => { if (held) { held = 0; if (!box.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } return; } const b = e.target.closest?.('#tip [data-tog]'); if (b) { TIP.toggle?.(+b.dataset.tog); if (el_) show(el_, true); return; }
  if (e.pointerType === 'mouse') return; const t = find(e.target); if (t && !t.closest('[data-act],#sks,.sk[data-k],[data-open],[data-p],#auto')) show(t, true); }, { capture: true }); // 휴대폰에서 다른 일을 하지 않는 아이콘은 한 번만 눌러도 뜬다
addEventListener('contextmenu', e => { if (held || tm && find(e.target)) e.preventDefault(); }, { capture: true });
addEventListener('scroll', () => { if (!box.hidden) hide(); }, { capture: true, passive: true }); addEventListener('keydown', () => { if (tch) hide(); }); on('map', hide); on('win', hide);
setInterval(() => { if (box.hidden || !cur) return; if (!el_.isConnected || el_.dataset.tip !== cur) { const t = tch ? [...document.querySelectorAll('[data-tip]')].find(x => x.dataset.tip === cur) : find(document.elementFromPoint(mx, my)); if (!t) return hide(); el_ = t; } if (!el_.getClientRects().length) return hide(); show(el_, tch); }, 250); // 창이 다시 그려져도 따라가고, 수치도 새로 고친다
