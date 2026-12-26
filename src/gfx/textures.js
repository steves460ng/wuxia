import * as THREE from 'three';
import { fbmRow, vnoise, rng, TAU, clamp } from '../core/util.js';
const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const shade = (h, k) => '#' + hex(h).map(v => clamp(Math.round(v * k), 0, 255).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => clamp(Math.round(v + (y[i] - v) * t), 0, 255).toString(16).padStart(2, '0')).join(''); };
function toTex(c, rep = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// 픽셀 노이즈 기반 타일 텍스처
function noiseBase(size, c1, c2, seed, freq = 6, contrast = 1) {
  const c = mk(size), g = c.getContext('2d'), im = g.createImageData(size, size), a = hex(c1), b = hex(c2);
  const N = fbmRow(size, x => x / size * freq, seed, 4, freq), F = fbmRow(size, x => x / size * 96, seed + 9, 1, 96);
  for (let y = 0; y < size; y++) { const p = N(y / size * freq), q = F(y / size * 96); for (let x = 0; x < size; x++) {
    const n = p[x], f = q[x];
    const t = clamp((n - .5) * 2.2 * contrast + .5, 0, 1), s = .86 + f * .28, i = (y * size + x) * 4;
    for (let k = 0; k < 3; k++) im.data[i + k] = (a[k] + (b[k] - a[k]) * t) * s; im.data[i + 3] = 255;
  } }
  g.putImageData(im, 0, 0); return c;
}
const wrapDraw = (size, x, y, r, f) => { for (const ox of [0, x < r ? size : x > size - r ? -size : 0]) for (const oy of [0, y < r ? size : y > size - r ? -size : 0]) { f(x + ox, y + oy); if (!ox && !oy) continue; } };
const cache = {};
const memo = (k, f) => cache[k] ||= f();
export const grassTex = (c1, c2) => memo('g' + c1 + c2, () => {
  const S = 512, c = noiseBase(S, shade(c1, .8), c2, 3, 5), g = c.getContext('2d'), r = rng(5);
  for (let i = 0; i < 5200; i++) {
    const x = r() * S, y = r() * S, l = 4 + r() * 9, a = -Math.PI / 2 + (r() - .5) * 1.4;
    g.strokeStyle = shade(r() < .5 ? c1 : c2, .68 + r() * .62); g.globalAlpha = .5; g.lineWidth = .8 + r();
    wrapDraw(S, x, y, 14, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * .4, Y + Math.sin(a) * l * .6, X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); });
  }
  return toTex(c);
});
export const snowTex = (c1, c2) => memo('s' + c1, () => toTex(noiseBase(512, c1, c2, 7, 4, .8)));
export const dirtTex = c1 => memo('d' + c1, () => {
  const S = 512, c = noiseBase(S, shade(c1, .74), shade(c1, 1.12), 11, 6), g = c.getContext('2d'), r = rng(8);
  for (let i = 0; i < 520; i++) { const x = r() * S, y = r() * S, q = 1 + r() * r() * 7, k = .7 + r() * .6; wrapDraw(S, x, y, 10, (X, Y) => { g.globalAlpha = .55; g.fillStyle = shade(c1, k * .55); g.beginPath(); g.ellipse(X + 1, Y + 1.4, q, q * .7, r() * 3, 0, TAU); g.fill(); g.globalAlpha = .8; g.fillStyle = shade(c1, k * 1.15); g.beginPath(); g.ellipse(X, Y, q, q * .7, 0, 0, TAU); g.fill(); }); }
  return toTex(c);
});
export const rockTex = c1 => memo('r' + c1, () => {
  const S = 512, c = noiseBase(S, shade(c1, .6), shade(c1, 1.25), 21, 7, 1.3), g = c.getContext('2d'), r = rng(4);
  g.lineWidth = 1.4; for (let i = 0; i < 70; i++) { let x = r() * S, y = r() * S; g.strokeStyle = shade(c1, r() < .6 ? .4 : 1.35); g.globalAlpha = .45; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 46; y += (r() - .5) * 46; g.lineTo(x, y); } g.stroke(); }
  return toTex(c);
});
export const paveTex = (c1, style = 0) => memo('p' + c1 + style, () => { // 돌바닥
  const S = 512, c = noiseBase(S, shade(c1, .35), shade(c1, .45), 31, 8), g = c.getContext('2d'), r = rng(14), n = style ? 4 : 5, q = S / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n + 1; i++) {
    const off = style ? 0 : (j % 2) * q / 2, x = i * q - off, k = .8 + rng(j * 31 + (i % n) * 7 + 3)() * .36, m = 3;
    if (style && i === n) continue;
    const gr = g.createLinearGradient(x, j * q, x + q, j * q + q); gr.addColorStop(0, shade(c1, k * 1.12)); gr.addColorStop(1, shade(c1, k * .84));
    g.globalAlpha = .93; g.fillStyle = gr; g.beginPath(); g.roundRect(x + m, j * q + m, q - m * 2, q - m * 2, 7); g.fill();
    g.globalAlpha = .4; g.strokeStyle = shade(c1, 1.5); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + m + 5, (j + 1) * q - m - 4); g.lineTo(x + m + 3, j * q + m + 5); g.lineTo(x + q - m - 6, j * q + m + 3); g.stroke();
    if (style) { g.globalAlpha = .28; g.strokeStyle = shade(c1, .4); g.lineWidth = 3; g.strokeRect(x + 22, j * q + 22, q - 44, q - 44); }
  }
  const o = noiseBase(S, '#000000', '#ffffff', 77, 9, 1.2); g.globalAlpha = .16; g.globalCompositeOperation = 'overlay'; g.drawImage(o, 0, 0);
  for (let i = 0; i < 40; i++) { let x = r() * S, y = r() * S; g.globalCompositeOperation = 'source-over'; g.globalAlpha = .35; g.strokeStyle = shade(c1, .35); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 30; y += (r() - .5) * 30; g.lineTo(x, y); } g.stroke(); }
  return toTex(c);
});
// 잎 아틀라스 4x2: 0 활엽 1 침엽 2 꽃 3 대나무 4 풀 5 야자 6 버들 7 들꽃
export const foliageAtlas = () => memo('atlas', () => {
  const Q = 256, c = mk(Q * 4, Q * 2), g = c.getContext('2d'), r = rng(99);
  const cell = (i, f) => { g.save(); g.beginPath(); g.rect((i % 4) * Q, (i >> 2) * Q, Q, Q); g.clip(); g.translate((i % 4) * Q + Q / 2, (i >> 2) * Q + Q / 2); f(); g.restore(); };
  const L = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const leaf = (x, y, a, l, w, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = L(v); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -w, l, 0); g.quadraticCurveTo(l * .5, w, 0, 0); g.fill(); g.restore(); };
  cell(0, () => { for (let i = 0; i < 250; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 98; leaf(Math.cos(a) * d, Math.sin(a) * d, r() * TAU, 20 + r() * 12, 7, Math.round(115 + (i / 250) * 125 + r() * 15)); } });
  cell(1, () => { for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 70, x = Math.cos(a) * d, y = Math.sin(a) * d, v = 110 + i * 3.4; g.strokeStyle = L(Math.round(v)); g.lineWidth = 2.4; for (let k = 0; k < 24; k++) { const b = k / 24 * TAU + r() * .2, l = 26 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l * .8); g.stroke(); } } });
  cell(2, () => { for (let i = 0; i < 130; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 100, x = Math.cos(a) * d, y = Math.sin(a) * d, s = 7 + r() * 5, v = Math.round(165 + i / 130 * 85); for (let k = 0; k < 5; k++) { const b = k / 5 * TAU + i; g.fillStyle = L(v); g.beginPath(); g.arc(x + Math.cos(b) * s * .7, y + Math.sin(b) * s * .7, s * .62, 0, TAU); g.fill(); } g.fillStyle = L(120); g.beginPath(); g.arc(x, y, s * .26, 0, TAU); g.fill(); } });
  cell(3, () => { for (let i = 0; i < 74; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 72; leaf(Math.cos(a) * d, Math.sin(a) * d, .9 + (r() - .5) * 2.6, 46 + r() * 24, 6, Math.round(125 + i / 74 * 120)); } });
  cell(4, () => { for (let i = 0; i < 46; i++) { const x = (r() - .5) * 150, h = 110 + r() * 110, b = (r() - .5) * 90 + x * .4, v = Math.round(120 + r() * 125); g.fillStyle = L(v); g.beginPath(); g.moveTo(x - 5, 126); g.quadraticCurveTo(x + b * .2, 126 - h * .6, x + b, 126 - h); g.quadraticCurveTo(x + b * .2 + 7, 126 - h * .55, x + 5, 126); g.fill(); } });
  cell(5, () => { g.strokeStyle = L(130); g.lineWidth = 6; g.beginPath(); g.moveTo(-124, 0); g.quadraticCurveTo(0, -26, 122, 10); g.stroke(); for (let i = 0; i < 46; i++) { const t = i / 45, x = -118 + t * 236, y = -26 * 4 * t * (1 - t) * .5 + t * 10, l = 74 * Math.sin(Math.PI * (t * .8 + .15)) + 14; for (const s of [-1, 1]) leaf(x, y, s * (1.15 - t * .35), l, 6, Math.round(130 + r() * 100)); } });
  cell(6, () => { for (let i = 0; i < 17; i++) { const x = -110 + i * 13.5 + r() * 6, h = 130 + r() * 110; g.strokeStyle = L(140); g.lineWidth = 2; g.beginPath(); g.moveTo(x, -124); g.lineTo(x + 6, -124 + h); g.stroke(); for (let k = 0; k < h / 9; k++) leaf(x + k * .3, -122 + k * 9, 1.57 + (k % 2 ? .6 : -.6), 24, 4.5, Math.round(140 + r() * 105)); } });
  cell(7, () => { for (let i = 0; i < 18; i++) { const x = (r() - .5) * 170, h = 70 + r() * 110; g.strokeStyle = L(110); g.lineWidth = 3; g.beginPath(); g.moveTo(x * .8, 126); g.lineTo(x, 126 - h); g.stroke(); for (let k = 0; k < 6; k++) { const b = k / 6 * TAU; g.fillStyle = L(250); g.beginPath(); g.arc(x + Math.cos(b) * 10, 126 - h + Math.sin(b) * 10, 8, 0, TAU); g.fill(); } g.fillStyle = L(150); g.beginPath(); g.arc(x, 126 - h, 6, 0, TAU); g.fill(); } });
  // 투명 픽셀의 색을 회색으로 채워 밉맵 가장자리가 검게 번지는 것을 막는다
  const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, o = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, k = ((H - 1 - y) * W + x) * 4, a = d[i + 3]; for (let q = 0; q < 3; q++) o[k + q] = a > 60 ? d[i + q] : 185; o[k + 3] = a; }
  const t = new THREE.DataTexture(o, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
});
// 파티클 아틀라스 4x2: 0 부드러운 빛 1 별빛 2 연기 3 꽃잎 4 눈송이 5 불꽃 6 고리 7 잎
export const particleAtlas = () => memo('part', () => {
  const Q = 64, c = mk(Q * 4, Q * 2), g = c.getContext('2d');
  const at = (i, f) => { g.save(); g.translate((i % 4) * Q + 32, (i >> 2) * Q + 32); f(); g.restore(); };
  const rad = (r, st) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
  at(0, () => rad(30, [[0, 1], [.25, .7], [.6, .18], [1, 0]]));
  at(1, () => { rad(14, [[0, 1], [1, 0]]); g.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -30); g.lineTo(2.5, 0); g.lineTo(-2.5, 0); g.fill(); } });
  at(2, () => { const r = rng(3); for (let i = 0; i < 12; i++) { g.save(); g.translate((r() - .5) * 26, (r() - .5) * 26); rad(16, [[0, .28], [1, 0]]); g.restore(); } });
  at(3, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(18, -14, 14, 12, 0, 18); g.bezierCurveTo(-14, 12, -18, -14, 0, -18); g.fill(); });
  at(4, () => rad(14, [[0, .95], [.6, .7], [1, 0]]));
  at(5, () => { g.scale(.6, 1); rad(28, [[0, 1], [.4, .8], [1, 0]]); });
  at(6, () => { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.stroke(); });
  at(7, () => { g.fillStyle = '#fff'; g.rotate(.7); g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(0, -12, 22, 0); g.quadraticCurveTo(0, 12, -22, 0); g.fill(); });
  return toTex(c, false);
});
// 바닥 문양
export const decalTex = kind => memo('dec' + kind, () => {
  const S = 512, c = mk(S), g = c.getContext('2d'); g.translate(S / 2, S / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  const glow = (r, a) => { const q = g.createRadialGradient(0, 0, r * .2, 0, 0, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 1; g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; };
  if (kind === 'bagua') {
    glow(250, .35); ring(244, 6); ring(228, 2); ring(150, 3); ring(98, 4);
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU); g.globalAlpha = .95; for (let k = 0; k < 3; k++) { const y = -212 + k * 20; if ((i >> k) & 1) g.fillRect(-36, y, 72, 10); else { g.fillRect(-36, y, 30, 10); g.fillRect(6, y, 30, 10); } } g.restore(); }
    g.beginPath(); g.arc(0, 0, 92, -Math.PI / 2, Math.PI / 2); g.arc(0, 46, 46, Math.PI / 2, -Math.PI / 2, true); g.arc(0, -46, 46, Math.PI / 2, -Math.PI / 2); g.fill();
    g.beginPath(); g.arc(0, 46, 13, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, -46, 13, 0, TAU); g.fill();
  } else if (kind === 'ring') { ring(236, 12); ring(210, 3, .6); glow(250, .14); }
  else if (kind === 'target') { ring(226, 14); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.moveTo(0, -170); g.lineTo(26, -212); g.lineTo(-26, -212); g.fill(); g.restore(); } }
  else if (kind === 'crack') { glow(200, .5); const r = rng(6); for (let i = 0; i < 15; i++) { let a = i / 15 * TAU + r() * .3, x = 0, y = 0; g.lineWidth = 9; for (let k = 0; k < 7; k++) { const nx = x + Math.cos(a) * 34, ny = y + Math.sin(a) * 34; g.globalAlpha = 1 - k / 8; g.lineWidth = 9 - k; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (r() - .5) * .9; } } }
  else if (kind === 'soft') glow(250, 1);
  else if (kind === 'talisman') { glow(250, .25); ring(240, 5); ring(170, 3); for (let i = 0; i < 3; i++) { g.save(); g.rotate(i / 3 * TAU); g.lineWidth = 4; g.beginPath(); g.moveTo(0, -238); g.lineTo(206, 119); g.lineTo(-206, 119); g.closePath(); g.stroke(); g.restore(); } for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * TAU); g.fillRect(-3, -200, 6, 22 + (i % 3) * 8); g.restore(); } }
  return toTex(c, false);
});
export const slashTex = () => memo('slash', () => {
  const c = mk(256, 64), g = c.getContext('2d'), im = g.createImageData(256, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const u = x / 255, v = y / 63, i = (y * 256 + x) * 4, e = Math.pow(v, 2.4) * (v > .94 ? (1 - v) / .06 : 1), n = .65 + .35 * vnoise(u * 5, v * 26, 3), a = e * n * Math.pow(u, .9); im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * clamp(a * 1.4, 0, 1); }
  g.putImageData(im, 0, 0); return toTex(c, false);
});
