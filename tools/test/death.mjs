// 죽은 인물이 처음 화면에 남지 않는지, 유해는 지도와 죽은 자리에 그대로 있는지
import { prep, verdict } from './prep.mjs';
export default async (p, shot, [tag]) => {
  await p.evaluate(() => { globalThis.HARD = 1; }); await prep(p, 'paeng', 20); const nm = await p.evaluate(() => { M.close(); M.go('r0'); M.save?.(); G.auto = true; const n = G.s.name; M.die(G.ents.find(e => e.kind === 'mob')); return { n, auto: G.auto, slot: localStorage.getItem('wuxia.v1.slot0') }; });
  verdict('죽으면 저장과 자동 사냥이 끝남', !nm.slot && !nm.auto, nm); await p.reload(); await p.waitForFunction('window.__ok'); await p.waitForTimeout(700); await shot(tag + 'title.png');
  const t = await p.evaluate(() => document.querySelector('#title').textContent); verdict('처음 화면에 죽은 인물이 없음', !t.includes(nm.n) && !t.includes('유해') && (t.match(/새 인물/g) || []).length === 3, t.slice(0, 90));
  await p.evaluate(() => { globalThis.HARD = 1; }); await prep(p, 'dang', 1); const r = await p.evaluate(() => { M.close(); M.go('r0'); const e = G.ents.some(e => e.corpse); M.open('map', { tab: 'world' }); return { 자리: e, 지도: document.querySelector('#win').textContent }; }); verdict('유해는 죽은 자리와 천하 지도에 있음', r.자리 && r.지도.includes(nm.n), { 자리: r.자리, 지도: r.지도.includes(nm.n) });
  // 영생모드 인물에게는 지도에도 땅에도 처음 소식에도 없고, 유해 자체는 지워지지 않는다
  const im = await p.evaluate(async nm => { const C = await import('/src/game/corpse.js'), S = await import('/src/game/save.js'); const id = S.corpses.get()[0].id, h = G.s.hard, gold = G.s.gold; G.s.hard = false; M.close(); M.go('r1'); M.go('r0'); const 자리 = G.ents.some(e => e.corpse), got = C.loot(id); let 지도 = false; for (let r = 0; r < 9; r++) { M.close(); M.open('map', { tab: 'world', r }); 지도 ||= document.querySelector('#win').textContent.includes(nm); } M.close(); const o = { hard: h, 자리, 지도, 거둠: !!got || G.s.gold !== gold, 남음: S.corpses.get().some(c => c.id === id) }; G.s.hard = true; M.go('r1'); M.go('r0'); o.다시 = G.ents.some(e => e.corpse); G.s.hard = h; return o; }, nm.n);
  verdict('영생모드에서는 유해가 보이지 않음', im.hard && !im.자리 && !im.지도 && !im.거둠 && im.남음 && im.다시, im);
};
