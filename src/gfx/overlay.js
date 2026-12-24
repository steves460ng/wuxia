// 이름표 · 체력바 · 데미지 숫자 (2D 캔버스)
import { G } from '../core/g.js';
import { clamp, R } from '../core/util.js';
let cv, g, dpr = 1; const nums = [], bub = [];
export function initOverlay(c) { cv = c; g = c.getContext('2d'); }
const STY = { name: ['#ffe9b0', 16], warp: ['#a8e0ff', 22], hit: ['#ffffff', 19], crit: ['#ffd23f', 29], skill: ['#ffb060', 23], player: ['#ff5a4a', 20], heal: ['#7dff8a', 19], mana: ['#7ac0ff', 17], miss: ['#b8b8b8', 16], dot: ['#b8f060', 16], xp: ['#e0c8ff', 15], gold: ['#ffe08a', 15], ally: ['#a8d8ff', 16], shield: ['#a0e8ff', 17], big: ['#ff8a3a', 34] };
export function num(e, txt, k = 'hit') { if (nums.length > 90) nums.shift(); nums.push({ x: e.x, y: G.map.h(e.x, e.z) + (e.m?.height || 1.8) * .85 + (k === 'name' || k === 'warp' ? 1.2 : 0), z: e.z, txt: String(txt), k, t: 0, ox: k === 'name' || k === 'warp' ? 0 : (R() - .5) * 44, v: 62 + R() * 26 }); }
export function say(e, txt, d = 3.5) { const i = bub.findIndex(b => b.e === e); if (i >= 0) bub.splice(i, 1); bub.push({ e, txt, t: d }); }
const text = (s, x, y, c, w = 3) => { g.lineWidth = w; g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineJoin = 'round'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
export function drawOverlay(dt) {
  const { W, H } = G.gfx; const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); if (!G.p) return; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const p = G.p, small = W < 700;
  const F = "'Gowun Batang',serif";
  for (const l of G.loot) { if (l.gold || l.t < .3) continue; const [x, y, z] = G.gfx.toScreen(l.x, G.map.h(l.x, l.z) + .8, l.z); if (z > 1 || x < 0 || x > W || y < 0 || y > H) continue; g.font = `700 12px ${F}`; text(l.name, x, y, l.c); }
  for (const e of G.ents) {
    if (!e.m || !e.m.root.visible || e.hidden) continue; const h = G.map.h(e.x, e.z) + (e.lift || 0), [x, y, z] = G.gfx.toScreen(e.x, h + e.m.height + .12, e.z); if (z > 1 || x < -80 || x > W + 80 || y < -20 || y > H + 40) continue;
    const dead = e.st === 'die'; if (dead && !e.corpse) continue; const tg = p.target === e, hurt = e.hp < e.maxhp, boss = e.rank === 2; let yy = y;
    const showBar = e.kind !== 'npc' && e.kind !== 'prop' && (hurt || tg || boss || e.kind === 'player' || e.kind === 'gate');
    if (showBar) { const w = boss ? 92 : e.kind === 'gate' ? 80 : 46, r = clamp(e.hp / e.maxhp, 0, 1); g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(x - w / 2 - 1, yy - 6, w + 2, boss ? 8 : 6); g.fillStyle = e.side === 'P' ? '#4ade5a' : e.friendly ? '#5ad0ff' : boss ? '#ff3a2a' : '#e84a38'; g.fillRect(x - w / 2, yy - 5, w * r, boss ? 6 : 4); if (e.shield > 0) { g.fillStyle = '#a0e8ff'; g.fillRect(x - w / 2, yy - 7, w * clamp(e.shield / e.maxhp, 0, 1), 2); } yy -= 10; }
    const near = Math.abs(e.x - p.x) + Math.abs(e.z - p.z) < 17; if (!(near || boss || tg || e.kind === 'npc')) continue;
    g.font = `700 ${boss ? 16 : e.rank ? 14 : 12.5}px ${F}`; text((e.rank === 1 ? '◆ ' : boss ? '❖ ' : '') + e.name, x, yy, e.nameC || '#fff', 3.5); yy -= boss ? 18 : 15;
    if (e.title && (boss || tg || e.kind === 'npc' || e.kind === 'player' || e.friendly)) { g.font = `400 11px ${F}`; text(e.title, x, yy, e.titleC || '#c8b890'); yy -= 13; }
    if (e.mark) { g.font = `700 22px ${F}`; text(e.mark, x, yy - 2 + Math.sin(G.time * 4) * 3, '#ffe04a', 4); }
  }
  const A = G.track?.aim; if (A && !p.dead) { // 목적지 화살표
    const [x, y] = G.gfx.toScreen(p.x, G.map.h(p.x, p.z) + .9, p.z), [X, Y] = G.gfx.toScreen(p.x + (A.x - p.x) * .2, G.map.h(p.x, p.z) + .9, p.z + (A.z - p.z) * .2), a = Math.atan2(Y - y, X - x), r = 82 + Math.sin(G.time * 5) * 5;
    g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.save(); g.rotate(a); g.beginPath(); g.moveTo(22, 0); g.lineTo(-10, -17); g.lineTo(-3, 0); g.lineTo(-10, 17); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.85)'; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); g.restore(); g.textAlign = 'center'; g.font = `700 14px ${F}`; text(`${A.d}보`, 0, 36, '#ffe9b0', 4); g.restore();
  }
  for (let i = bub.length - 1; i >= 0; i--) { const b = bub[i]; b.t -= dt; if (b.t <= 0 || !b.e.m) { bub.splice(i, 1); continue; } if (!b.e.m.root.visible) continue; let [x, y] = G.gfx.toScreen(b.e.x, G.map.h(b.e.x, b.e.z) + b.e.m.height + .95, b.e.z); g.font = `400 13px ${F}`; const w = g.measureText(b.txt).width + 18; if (x > 0 && x < W && w < W - 8) x = Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, x)); g.globalAlpha = Math.min(1, b.t * 2); g.fillStyle = 'rgba(16,12,8,.86)'; g.strokeStyle = '#8a7040'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, y - 24, w, 24, 6); g.fill(); g.stroke(); g.fillStyle = '#f4e8c8'; g.fillText(b.txt, x, y - 7); g.globalAlpha = 1; }
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t += dt * 1.15; if (n.t > 1) { nums.splice(i, 1); continue; } const [x, y, z] = G.gfx.toScreen(n.x, n.y, n.z); if (z > 1) continue; const [c, s] = STY[n.k] || STY.hit, pop = n.t < .12 ? 1.7 - n.t * 5.8 : 1; g.globalAlpha = n.t > .6 ? (1 - n.t) / .4 : 1; g.font = `700 ${s * pop * (small ? .85 : 1)}px ${F}`; text(n.txt, x + n.ox * Math.min(1, n.t * 3), y - n.v * (1 - Math.pow(1 - n.t, 2.4)), c, 4); } g.globalAlpha = 1;
}
