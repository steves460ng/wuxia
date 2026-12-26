// 용병과 동행이 게임을 닫았다 열어도 남는지. 페이지를 실제로 새로 연다
import { prep, verdict } from './prep.mjs';
export default async p => {
  await prep(p, 'dang', 20, 1);
  const begin = `const S = await import('/src/game/save.js'), W = await import('/src/game/travel.js'); G.noSave = false; G.slot = 2; S.claim(); W.go('r1'); W.go('r0'); /* 앞에서 데리고 있던 이를 떠나보낸다 */`;
  const crew = async (n, act, ok) => { await p.evaluate(`(async () => { ${begin} const E = await import('/src/game/ents.js'), L = await import('/src/game/loop.js'), T = await import('/src/game/tower.js'); const m = (tag, life, k) => { const e = E.mkAlly('paeng5', { life, tag, name: '창병', title: '용병', pow: .3, hpk: 1 }); e.hp = e.maxhp * k; return e; }; ${act} })()`); await p.reload(); await p.waitForFunction('window.__ok', null, { timeout: 60000 }); await p.click('[data-go="2"]'); const r = await p.evaluate(async () => { const { G } = await import('/src/core/g.js'); G.paused = true; window.G = G; return { 맵: G.map.id, l: G.ents.filter(e => ['merc', 'friend'].includes(e.tag)).map(e => [e.tag, Math.round(e.life), +(e.hp / e.maxhp).toFixed(1), e.name, e.side]) }; }); verdict(n, ok(r.l, r), r); };
  const near = (a, b) => a <= b && a > b - 6; // 화면이 뜨고 멈추기까지 몇 초가 흐른다
  await crew('새로 고쳐도 용병과 동행이 남는다', `m('merc', 500, .5); m('friend', 200, 1);`, l => l.length === 2 && l[0][0] === 'merc' && near(l[0][1], 500) && l[0][2] >= .5 && l[0][2] < .8 && l[1][0] === 'friend' && near(l[1][1], 200) && l.every(x => x[3] === '창병' && x[4] === 'P'));
  await crew('던전에서 닫아도 남는다', `W.go('d0_0'); m('merc', 400, 1);`, (l, r) => r.맵 === 'd0_0' && l.length === 1 && near(l[0][1], 400));
  await crew('비무대에서 닫아도 남는다', `m('merc', 300, 1); T.startTrial(); for (let i = 0; i < 20; i++) L.update(.05);`, (l, r) => r.맵 === 'r0' && l.length === 1 && near(l[0][1], 300));
  await crew('계약이 끝난 용병은 돌아오지 않는다', `m('merc', 1, 1); for (let i = 0; i < 40; i++) L.update(.05);`, l => !l.length);
  await crew('지역을 옮겨 떠난 용병은 돌아오지 않는다', `m('merc', 300, 1); W.go('r1');`, (l, r) => r.맵 === 'r1' && !l.length);
};
