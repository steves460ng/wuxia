// 강화, 계승, 회수, 카드 합성의 연출. 창 위에 잠깐 떴다 사라진다
// 결과(commit)는 연출이 끝나는 순간에 정한다. 도중에 창이 닫히면 없던 일이 되고 아무것도 쓰지 않는다
import { on } from '../core/g.js';
import { sfx } from '../core/audio.js';
import { fillThumbs } from '../gfx/thumbs.js';
import { render, top } from './windows.js';
let now = null; // 지금 하는 연출 { el, ids, st, commit, end }
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const HAM = '<svg class="ham" viewBox="0 0 64 64"><path d="M27 22h9l3 40h-14z" fill="#7a4d26" stroke="#2a170a" stroke-width="2"/><path d="M8 6h44l6 8-6 9H8z" fill="#aab2bd" stroke="#20242a" stroke-width="2.5"/><path d="M10 8h41l3 4H10z" fill="#eef3f8"/></svg>';
const SHOW = { ok: 950, no: 850, gone: 1150 };
// 불똥: 가운데에서 n개가 흩어진다. 조금 뒤 스스로 사라진다
function sparks(n, c, far = 1) { const s = now.el.querySelector('.fxs'); for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = Math.random() * 6.283, r = (50 + Math.random() * 90) * far; e.className = 'spk'; e.style.cssText = `--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 26}px;--c:${c};animation-duration:${.4 + Math.random() * .4}s`; e.onanimationend = () => e.remove(); s.append(e); } }
const at = (ms, f) => now.ids.push(setTimeout(f, ms));
function stop() { if (!now) return; now.ids.forEach(clearTimeout); now.el.remove(); now = null; }
const hit = () => { sfx('anvil'); sparks(9, '#ffc45a'); };
// kind: forge 망치질, heir 강화 옮기기, melt 녹이기, card 카드 합치기. a, b는 보여 줄 물건의 HTML
// risk가 참이면 결과 앞에 뜸을 들인다. commit은 { k: 'ok'|'no'|'gone', t: 문구, h: 결과 물건, big: 크게 축하 }를 돌려준다
export function craft(kind, { a, b = '', c = '#ffd76a', risk, commit }) {
  if (now) return false; if (still()) { commit(); return; }
  const el = document.createElement('div'); el.id = 'craft'; el.className = kind; el.style.setProperty('--gc', c);
  el.innerHTML = `<div class="fxs" aria-hidden="true"><div class="ray"></div><div class="rng"></div>${kind === 'card' ? [0, 1, 2, 3].map(i => `<div class="cbk" style="--i:${i}">化</div>`).join('') : `<div class="fxi fa">${a}</div>`}${b ? `<div class="fxi fb">${b}</div>` : ''}${kind === 'forge' ? HAM : ''}${kind === 'heir' ? '<div class="orb"></div>' : ''}</div><b class="fxt" role="status"></b><small>누르면 바로 결과</small>`;
  document.body.append(el); fillThumbs(el); now = { el, ids: [], st: top()?.st, commit }; el.onclick = finish;
  let t; if (kind === 'forge') { for (const m of [230, 580, 930]) at(m, hit); t = 1150; } else if (kind === 'heir') { at(60, () => sfx('port')); t = 1050; } else if (kind === 'melt') { at(60, () => { sfx('cast'); sparks(8, '#ff8a3a'); }); at(420, () => sparks(10, '#ff8a3a')); t = 950; } else { at(60, () => sfx('port')); t = 900; }
  if (risk) { at(t, () => el.classList.add('tense')); t += 650; } at(t, finish); return false;
}
function finish() {
  if (!now || now.end) return; now.ids.forEach(clearTimeout); now.ids = []; now.end = 1; const { el, st, commit } = now, r = commit(); if (!r) { stop(); if (top()?.st === st) render(); return; }
  el.classList.remove('tense'); el.classList.add('end', r.k); if (r.big) el.classList.add('big'); const s = el.querySelector('.fxs'); if (r.h) { s.querySelectorAll('.fxi,.cbk').forEach(e => e.remove()); s.insertAdjacentHTML('beforeend', `<div class="fxi res">${r.h}</div>`); fillThumbs(el); }
  el.querySelector('.fxt').textContent = r.t; el.querySelector('small').textContent = ''; if (r.k === 'ok') sparks(r.big ? 26 : 14, r.big ? '#fff0a8' : '#ffd76a', r.big ? 1.5 : 1.1); else if (r.k === 'gone') sparks(20, '#8a8078', 1.2);
  if (top()?.st === st) render(); // 창은 결과로 바꿔 두고, 연출이 걷히면 보인다
  el.onclick = null; at(300, () => { el.onclick = stop; }); at(SHOW[r.k] + (r.big ? 450 : 0), () => { el.classList.add('out'); at(180, stop); });
}
on('win', stop);
export const crafting = () => !!now;
