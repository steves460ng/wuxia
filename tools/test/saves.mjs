// 옛 저장: 지난 판의 게임에서 실제로 만든 저장(fixed/save-*.json)을 열어 잃은 것이 없는지, 창이 모두 열리는지 본다
// 1 첫 판 / 2 맵이 넓어지기 전 / 3 장비에 레벨이 있던 때 / 4 임무 순서가 바뀌기 전. 모두 남궁세가 레벨 30, 첫 던전 임무 중
import fs from 'fs'; import path from 'path'; import { prep, verdict } from './prep.mjs';
const dir = path.join(path.dirname(process.argv[1]), 'fixed');
export default async p => {
  await prep(p, 'paeng', 1, 1);
  for (const f of fs.readdirSync(dir).filter(f => f.startsWith('save-')).sort()) {
    const r = await p.evaluate(async raw => {
      const V = await import('/src/game/save.js'), Q = await import('/src/game/quest.js'), K = await import('/src/data/skills.js'), F = await import('/src/game/faction.js'), o = JSON.parse(raw);
      localStorage['wuxia.v1.slot2'] = raw; const s = V.load(2); localStorage.removeItem('wuxia.v1.slot2'); G.slot = 2; G.s = s; M.setWorld(s.ord, s.den); G.d = null; M.calc(); M.go(s.map, s.pos);
      const L = [], ok = (n, c, x) => L.push([n, !!c, x]);
      ok('이름과 재산', s.name === o.name && s.lv === o.lv && s.gold === o.gold && s.gem === o.gem && s.inv.length === o.inv.length, [s.name, s.lv, s.gold]);
      ok('무공', K.SK.namgung_1.n === '검기방출' && s.sk.namgung_1.lv === 4 && K.SK.sorim_0.n === '나한권' && s.sk.sorim_0.lv === 3 && s.bar.join() === o.bar.join() && s.sects.join() === 'sorim', s.bar);
      ok('하던 임무', Q.curQ().t === 'dungeon', Q.curQ().n);
      ok('성과 거점', s.castle.length === M.REGIONS.length && s.posts.length === M.REGIONS.length && s.castle[3].o === 'player' && s.posts[5][1].o === 'player', [s.castle.length, s.posts.length]);
      ok('카드', s.cards.f1 === 2 && s.cards.p11 === 1 && s.form === 'f1' && s.pet === 'p11', s.cards);
      ok('지역 배치', o.ord ? s.ord.join() === o.ord.join() : s.ord.join('') === '01234567', s.ord);
      const nan = Object.entries(G.d).filter(([, v]) => typeof v === 'number' && !Number.isFinite(v)).map(x => x[0]); ok('능력치', !nan.length && G.p.maxhp > 100, nan.join() || G.p.maxhp);
      const bad = []; for (const id of ['char', 'bag', 'skill', 'moves', 'card', 'sect', 'map', 'quest', 'tower', 'reborn', 'book', 'set', 'prof', 'realm', 'gear', 'store']) { try { M.close(); M.open(id); const t = document.querySelector('#win').textContent; if (!t || /undefined|NaN/.test(t)) bad.push(id); } catch (e) { bad.push(id + ' ' + e.message); } } M.close(); ok('창', !bad.length, bad.join(' / '));
      const again = JSON.stringify(s); localStorage['wuxia.v1.slot2'] = again; const s2 = V.load(2); localStorage.removeItem('wuxia.v1.slot2'); ok('다시 저장하고 열어도 같다', JSON.stringify(s2) === again);
      F.leave('sorim'); ok('문파 떠나기', !s.sk.sorim_0 && !s.bar.includes('sorim_0')); for (let i = 0; i < 40; i++) M.update(.1); return L;
    }, fs.readFileSync(path.join(dir, f), 'utf8')).catch(e => [['오류', false, e.message.slice(0, 400)]]);
    for (const l of r) verdict(`${f.slice(5, -5)} ${l[0]}`, l[1], l[2] ?? '');
  }
};
