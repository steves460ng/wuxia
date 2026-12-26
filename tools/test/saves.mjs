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
  // 지금 게임에 없는 것이 남은 저장: 그것만 빠지고 나머지는 그대로 열린다
  const raw = fs.readFileSync(path.join(dir, 'save-4-questorder.json'), 'utf8');
  const run = async (n, f, ok) => { const r = await p.evaluate(`(async raw => { const V = await import('/src/game/save.js'), F = await import('/src/game/faction.js'), o = JSON.parse(raw), open = o => { localStorage['wuxia.v1.slot2'] = JSON.stringify(o); const s = V.load(2); localStorage.removeItem('wuxia.v1.slot2'); G.s = s; M.setWorld(s.ord, s.den); M.calc(); M.go(s.map, s.pos); return s; }; return (${f})(o, open, F); })(${JSON.stringify(raw)})`).catch(e => ({ err: e.message.slice(0, 300) })); verdict(n, !r.err && ok(r), r); };
  await run('없어진 무공·카드·물건·세력', (o, open, F) => { o.sk.gone_1 = { lv: 3, xp: 0 }; o.bar[3] = 'gone_1'; o.cards.gone = 2; o.form = 'gone'; o.bag.gone = 1; o.rep.gone = 900; o.sects.push('gone'); o.kills.gone1 = 5; o.bounty = { f: 'gone', reg: 0, c: 1, n: 0 }; const s = open(o); F.leave('sorim'); return [Object.keys(s.sk).join(), s.bar[3], Object.keys(s.cards).join(), s.form, s.pet, s.bag.gone ?? 0, s.rep.gone ?? 0, s.sects.length, s.bounty]; }, r => r.join('|') === 'namgung_0,namgung_1||f1,p11||p11|0|0|0|');
  await run('성과 거점이 모자란 저장', (o, open) => { o.castle.length = 5; o.posts.length = 5; o.posts[2].length = 1; const s = open(o); return [s.castle.length, s.posts.length, s.posts[2].length, s.castle[3].o, s.castle.every(c => c.o), s.posts.flat().every(q => q.o)]; }, r => r.join() === '8,8,3,player,true,true');
  await run('순서 번호로 적힌 임무를 모두 옮긴다', (o, open) => { const OLD = 'kill equip enh gacha demon sect elite post boss lv14 dun0 dun1 castle1 lv25 dun2 friend dun3 dun4 castle3 dun5 dun6 dun7 deep castle8 tower30 reborn tower100'.split(' ') /* 번호로 적던 때의 순서. 고치지 않는다 */, l = [], next = M.QUESTS.find(q => !OLD.includes(q.id))?.id ?? null; for (let i = 0; i <= 27; i++) { const a = JSON.parse(JSON.stringify(o)); a.q = { i, c: 0 }; a.qold = 0; const s = open(a); l.push(s.q.id === (OLD[i] ?? next) && s.qd.length === i && !('qold' in s)); } return l; }, r => r.length === 28 && r.every(Boolean));
  await run('임무를 끼우거나 옮기거나 빼도 이어진다', async (o, open) => { const Q = await import('/src/game/quest.js'), L = M.QUESTS, all = [...L], OLD = 'kill equip enh gacha demon sect elite post boss lv14 dun0 dun1 castle1 lv25 dun2 friend dun3 dun4 castle3 dun5 dun6 dun7 deep castle8 tower30 reborn tower100'.split(' '), keep = OLD.map(id => L.find(q => q.id === id)).filter(Boolean), out = []; o.q = { i: 6, c: 2 }; o.qold = 0; const s = open(o), saved = JSON.parse(JSON.stringify(s)); const re = f => { L.splice(0, L.length, ...keep); f(); const t = open(JSON.parse(JSON.stringify(saved))); out.push(`${t.q.id} ${t.q.c} ${Q.todo()[0].id}`); }; re(() => L.splice(2, 0, { ...L[0], id: 'new' })); re(() => L.reverse()); re(() => L.splice(6, 1)); L.splice(0, L.length, ...all); return out; }, r => r.join('/') === 'elite 2 new/elite 2 tower100/post 0 boss');
  await run('배치가 모자라거나 맵이 없는 저장', (o, open) => { o.ord = [5, 2, 1, 3, 4]; o.map = 'q9'; o.den = 12; const s = open(o); return [s.ord.join(''), s.map, s.den, G.map.id]; }, r => r.join() === '52134067,r5,5,r5');
};
