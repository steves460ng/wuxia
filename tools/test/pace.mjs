// 속도와 사냥: 갱신 한 번에 드는 시간과 시간당 처치 수가 기준 안인지 본다
import { prep, verdict } from './prep.mjs';
export default async p => { await prep(p, 'paeng', 20); const r = await p.evaluate(() => {
  const s = G.s, now = () => performance.now(), mid = a => a.sort((x, y) => x - y)[a.length >> 1]; M.go('r1'); const q = G.map.packs.find(q => !q.boss && !q.elite && q.ms?.length && q.ms.every(m => Math.abs(m.lv - s.lv) <= 2)) || G.map.packs[0]; M.place(G.p,...G.map.near(q.x + 4, q.z, 3)); G.auto = true;
  // 컴퓨터마다 빠르기가 다르므로, 적 전체의 거리를 열 번 재는 시간을 자로 삼는다
  let sink = 0; const ruler = () => { const t = now(); for (let k = 0; k < 10; k++) for (const e of G.ents) sink += Math.hypot(e.x - k, e.z); return now() - t; };
  const U = [], K = [], k0 = s.cnt.kill, t0 = now(); let T = 0, off = 0, dead = 0; while (T < 2400 && now() - t0 < 40000) { let t = now(); for (let i = 0; i < 20; i++) M.update(.1); U.push((now() - t) / 20); T += 2; K.push(ruler()); if (M.top()) M.close(); if (G.p.dead) { dead++; M.revive(G.p.x, G.p.z); G.auto = true; } if (!G.auto) { off++; G.auto = true; } }
  const u = mid(U), k = mid(K); return { 적: G.ents.length, 갱신ms: +u.toFixed(2), 자ms: +k.toFixed(3), 자의배수: +(u / k).toFixed(1), 초: T, 시간당처치: Math.round((s.cnt.kill - k0) / T * 3600), 죽음: dead, 꺼짐: off, ...(sink ? {} : { sink }) }; });
  verdict('속도', r.자의배수 <= .8, r); /* 정상 0.3~0.4. 둘레 찾기(grid.js)를 쓰기 전 0.6~1.1 */ verdict('사냥', r.시간당처치 >= 200 && !r.꺼짐 && r.죽음 <= 1, r.시간당처치); };
