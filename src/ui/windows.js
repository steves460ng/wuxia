// 창 프레임워크: 스택형 모달, data-act 위임, 스크롤 보존
import { G, on, emit } from '../core/g.js';
import { fmt, esc } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { fillThumbs } from '../gfx/thumbs.js';
const el = document.querySelector('#win'); const stack = []; let down = false, dirty = false, dt_ = 0, lastF = null;
export const WIN = {}, ACT = {};
export const top = () => stack[stack.length - 1];
export const isOpen = () => stack.length > 0;
export function open(id, st = {}) { if (!WIN[id]) return; if (!stack.length) lastF = document.activeElement; stack.length = 0; push(id, st); }
export function push(id, st = {}) { stack.push({ id, st, y: 0 }); render(true); }
export function back() { const t = top(); if (t?.lock) return; stack.pop(); if (stack.length) render(true); else close(); }
export function close() { emit('win'); stack.length = 0; el.className = ''; el.innerHTML = ''; lastF?.focus?.({ preventScroll: true }); lastF = null; }
export function render(fresh) {
  const t = top(); if (!t) return; if (fresh) emit('win'); const v = WIN[t.id](t.st); if (!v) return close(); t.lock = v.lock; const b = el.querySelector('.wb'); if (b && !fresh) t.y = b.scrollTop; const tabs = el.querySelector('.tabs')?.scrollLeft || 0;
  el.className = 'on'; el.innerHTML = `<div class="w ${v.sm ? 'sm' : v.md ? 'md' : ''} ${v.tabs ? 'tb' : ''}" role="dialog" aria-label="${esc(v.t)}"><div class="wh">${stack.length > 1 ? '<button class="x" data-act="back" aria-label="뒤로">‹</button>' : ''}<span class="hj">${v.h || ''}</span><h2>${esc(v.t)}</h2>${v.cu ? `<span class="cu">금 ${fmt(G.s.gold)}<i>원보 ${fmt(G.s.gem)}</i></span>` : ''}${v.lock ? '' : '<button class="x" data-act="close" aria-label="닫기">✕</button>'}</div>${v.tabs ? `<div class="tabs" role="tablist">${v.tabs.map(([k, n]) => `<button class="tab ${k === v.tab ? 'on' : ''}" role="tab" aria-selected="${k === v.tab}" data-act="tab" data-a="${k}">${n}</button>`).join('')}</div>` : ''}<div class="wb">${v.b}</div>${v.f ? `<div class="wf">${v.f}</div>` : ''}</div>`;
  const n = el.querySelector('.wb'); n.scrollTop = t.y; const T = el.querySelector('.tabs'); if (T) { T.scrollLeft = tabs; if (fresh) T.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); } fillThumbs(el); v.after?.(n); if (fresh) t.st.fresh = 0; dirty = false;
}
el.addEventListener('pointerdown', () => { down = true; }); addEventListener('pointerup', () => { setTimeout(() => { down = false; }, 60); }); addEventListener('pointercancel', () => { down = false; });
el.addEventListener('click', e => {
  if (e.target === el) { back(); return; } const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act, x = b.dataset.a, t = top(); if (!t) return;
  if (a === 'close') { if (!t.lock) { sfx('ui'); close(); } return; } if (a === 'back') { sfx('ui'); back(); return; } if (a === 'tab') { t.st.tab = x; t.y = 0; sfx('ui'); render(true); return; } if (a === 'open') { sfx('ui'); push(x); return; }
  const f = ACT[t.id + '.' + a] || ACT[a]; if (!f) return; sfx('ui'); const r = f(x, t.st, b); if (r !== false && top() === t) render();
});
el.addEventListener('change', e => { const b = e.target.closest('[data-ch]'); if (!b) return; const t = top(), f = ACT[t.id + '.' + b.dataset.ch] || ACT[b.dataset.ch]; const v = b.type === 'checkbox' ? b.checked : b.value; if (f && f(v, t.st, b) !== false && top() === t) render(); });
el.addEventListener('input', e => { const b = e.target.closest('[data-in]'); if (b) ACT[top().id + '.' + b.dataset.in]?.(b.value, top().st, b); });
for (const k of ['bag', 'eq', 'terr', 'quest', 'sect', 'rep', 'level', 'skillup']) on(k, () => { dirty = true; });
export function winTick(dt) { if (!dirty || !stack.length) return; if ((dt_ += dt) < .7 || down) return; const a = document.activeElement; if (el.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; dt_ = 0; if (WIN[top().id].live) render(); dirty = false; }
export const btn = (t, act, a = '', c = '', dis) => `<button class="btn ${c}" data-act="${act}" data-a="${esc(a)}" ${dis ? 'disabled' : ''}>${t}</button>`;
