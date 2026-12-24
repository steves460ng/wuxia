// PC 단축키. 기본 배치를 두고, 설정 → 단축키에서 바꾼 것만 이 브라우저에 저장한다
import { emit } from './g.js';
export const ACTS = [['auto', '자동 사냥', 'Backquote'], ...[1, 2, 3].map(i => ['p' + i, `자동 사냥 설정 ${i}번`, 'Digit' + i]), ...['Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus'].map((c, i) => ['s' + (i + 1), `무공 ${i + 1}번 칸`, c]),
  ['hp', '회복약', 'KeyQ'], ['mp1', '운기단', 'KeyZ'], ['tele', '순간이동 부적', 'KeyX'], ['ret', '귀환 부적', 'KeyV'], ['atk', '공격', 'Space'],
  ['bag', '가방', 'KeyI'], ['char', '인물', 'KeyC'], ['skill', '무공', 'KeyK'], ['sect', '문파', 'KeyP'], ['gacha', '뽑기', 'KeyG'], ['map', '지도', 'KeyM'], ['realm', '세력', 'KeyO'], ['quest', '임무', 'KeyJ']];
const DEF = Object.fromEntries(ACTS.map(a => [a[0], a[2]])), LS = 'wuxia.v1.keys'; let own = {};
try { const o = JSON.parse(localStorage.getItem(LS)); for (const k in o) if (k in DEF && typeof o[k] === 'string') own[k] = o[k]; } catch { }
export const codeOf = a => own[a] ?? DEF[a], actOf = c => ACTS.find(a => codeOf(a[0]) === c)?.[0], changed = () => Object.keys(own).length > 0;
const NM = { Backquote: '`~', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Space: '스페이스', CapsLock: 'Caps', Backspace: '백스페이스', Insert: 'Ins', Delete: 'Del' };
export const keyName = a => { const c = codeOf(a); return c ? NM[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, '숫자판 ') : '없음'; };
const put = () => { try { localStorage.setItem(LS, JSON.stringify(own)); } catch { } emit('keys'); };
export const RESERVED = /^(Arrow|Key[WASD]$|Escape|Tab|Enter|F\d|Shift|Control|Alt|Meta|ContextMenu|Lang|HangulMode|Hanja|Convert|NonConvert)/;
export function bind(a, code) { const old = codeOf(a), other = actOf(code); if (other === a) return null; const set = (x, c) => { if (DEF[x] === c) delete own[x]; else own[x] = c; }; set(a, code); if (other) set(other, old); put(); return other || null; } // 겹치면 서로 바꾼다
export function resetKeys() { own = {}; put(); }
