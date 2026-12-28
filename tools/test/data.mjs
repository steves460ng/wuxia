// 데이터 정합성: 서로 가리키는 이름이 모두 있는지, 저장에 남는 이름(id)이 바뀌거나 밀리지 않았는지
// 새 콘텐츠를 더해 'id' 줄만 걸렸으면 FIX=1을 앞에 붙여 한 번 돌리면 fixed/ids.json에 더해진다. 이미 있던 id는 FIX로도 바꾸지 않는다
import fs from 'fs'; import path from 'path'; import { prep, verdict } from './prep.mjs';
const file = path.join(path.dirname(process.argv[1]), 'fixed/ids.json');
export default async p => {
  await prep(p, 'paeng', 30, 1);
  const { L, ids } = await p.evaluate(async () => {
    const F = await import('/src/data/factions.js'), K = await import('/src/data/skills.js'), I = await import('/src/data/items.js'), W = await import('/src/data/world.js'), GL = await import('/src/ui/glyph.js'), Q = await import('/src/game/quest.js'), T = await import('/src/game/tower.js'), { WIN } = await import('/src/ui/windows.js'), { MAKE } = await import('/src/data/rules.js');
    const L = [], bad = (n, l) => L.push([n, !l.length, l.slice(0, 8).join(', ')]), { FAC, SPECIES, RIVAL, FACTIONS } = F, { SK, SKILLS, STATS, EL } = K, { ST, CARD } = I, D = [...W.DUNGEONS, ...W.DENS], dup = l => l.filter((x, i) => l.indexOf(x) !== i);
    bad('세력: 적대 문파와 적', FACTIONS.flatMap(f => [FAC[RIVAL[f.id]] ? '' : `${f.id}의 적대 문파`, ...[0, 1, 2].map(r => f.sp.some(s => s.rank === r) ? '' : `${f.id}의 등급 ${r}`)]).filter(Boolean));
    bad('세가', Object.keys(K.CLASSES).filter(c => !FAC[c] || !K.HOUSE[c] || !I.WT[K.CLASSES[c].wt] || !K.skillsOf(c).length));
    bad('무공: 이름이 겹침', dup(SKILLS.map(k => k.id)));
    bad('무공: 가리키는 것', SKILLS.flatMap(k => [FAC[k.own] ? '' : k.id + ' 세력', STATS[k.st] ? '' : k.id + ' 능력치', k.t === 'passive' || EL[k.el] ? '' : k.id + ' 속성', !k.pet || SPECIES[k.pet] ? '' : k.id + ' 소환', !k.form || SPECIES[k.form] ? '' : k.id + ' 화신', GL.skGlyph(k.id) ? '' : k.id + ' 그림']).filter(Boolean));
    bad('무공: 가르치는 여섯', [...K.SECTS, ...Object.keys(K.HOUSE)].filter(f => K.taught(f).length !== K.SECT_REQ.length || K.taught(f).some(k => !k)));
    bad('물건: 그림', Object.keys(ST).filter(k => !GL.stGlyph(k)));
    const give = (n, rw) => Object.keys(rw).filter(k => k !== 'gold' && k !== 'gem' && !ST[k]).map(k => `${n} ${k}`);
    bad('물건: 보상과 제작과 전리품', [...W.QUESTS.flatMap(q => give(q.n, q.rw)), ...Object.entries(MAKE).flatMap(([k, m]) => give(k, { [k]: 1, ...m })), ...Array.from({ length: 3000 }, (_, i) => I.rollStack(i % 3)[0]).filter(k => !ST[k])]);
    bad('화신과 영물', Object.values(CARD).filter(c => !SPECIES[c.sp] || !I.RAR[c.r]).map(c => c.id));
    bad('지역', W.REGIONS.flatMap((r, i) => [W.BIOME[r.biome] ? '' : i + ' 지형', ...[...r.loc, ...r.dem, r.own].map(f => FAC[f] ? '' : `${i} ${f}`)]).filter(Boolean));
    bad('던전', D.flatMap(d => [W.THEME[d.theme] ? '' : d.id + ' 테마', W.REGIONS[d.reg] ? '' : d.id + ' 지역', d.lord && !SPECIES[d.lord] ? d.id + ' 주인' : '', ...d.fac.map(f => FAC[f] ? '' : `${d.id} ${f}`)]).filter(Boolean));
    M.go('r0'); bad('마을 사람: 자리', W.NPCS.filter(n => !G.map.npcs.some(m => m.k === n.k && Number.isFinite(m.x + m.z))).map(n => n.k));
    const s = G.s, q0 = s.q, err = []; W.QUESTS.forEach((q, i) => { s.q = { id: q.id, c: 0 }; try { const [a, b] = Q.qProg(); if (!Number.isFinite(a + b) || !q.n || !q.d || /undefined/.test(q.n + q.d)) err.push(i + ' ' + q.n); } catch (e) { err.push(i + ' ' + e.message); } }); s.q = q0; bad('임무: 진행과 글', err);
    const { QKIND } = await import('/src/game/quest-kind.js'), { RUN } = await import('/src/game/combat.js'); bad('임무: 모르는 종류', W.QUESTS.filter(q => !QKIND[q.t]).map(q => q.id + ' ' + q.t)); bad('무공: 모르는 종류', SKILLS.filter(k => !K.SKIND[k.t] || k.t !== 'passive' && !RUN[k.t]).map(k => k.id + ' ' + k.t));
    const { TALK } = await import('/src/ui/w-town.js'); bad('마을 사람: 말을 걸면 하는 일', W.NPCS.filter(n => !TALK[n.k]).map(n => n.k)); bad('물건: 찾아갈 사람', Object.keys(ST).filter(k => ST[k].at && !W.NPCS.some(n => n.k === ST[k].at)));
    bad('임무: 이름이 겹침', dup(W.QUESTS.map(q => q.id)));
    bad('비무대: 상대와 특성', Array.from({ length: 100 }, (_, i) => T.floorInfo(i + 1)).filter(x => !SPECIES[x.sp] || x.tr.some(t => !T.TRAITS[t])).map(x => x.f));
    // 밸런스 설정(src/config): 빠지거나 남는 이름이 없고, 값이 모두 숫자이며, 등급마다의 칸 수가 맞는지
    const C = Object.fromEntries(await Promise.all('hero gear enhance skill foe fight ally card item reward world war tower auto'.split(' ').map(async f => [f, (await import(`/src/config/${f}.js`)).default]))), only = (a, b) => [...a.filter(x => !b.includes(x)).map(x => x + ' 없음'), ...b.filter(x => !a.includes(x)).map(x => x + ' 남음')];
    const walk = (v, at) => typeof v === 'number' ? Number.isFinite(v) ? [] : [at] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => walk(x, at + '.' + k)) : v === null || at.startsWith('hero.auto.') ? [] : [at];
    bad('설정: 숫자가 아닌 값', Object.entries(C).flatMap(([f, v]) => walk(v, f)));
    bad('설정: 이름', [...only(SKILLS.map(k => k.id), Object.keys(C.skill.list)), ...only(Object.keys(CARD), Object.keys(C.card.mods)), ...only(Object.keys(ST), Object.keys(C.item.list)), ...only(W.QUESTS.map(q => q.id), Object.keys(C.reward.quest)), ...only(D.map(d => d.id), Object.keys(C.world.den)), ...only(Object.keys(K.CLASSES), Object.keys(C.hero.cls)), ...Object.values(SPECIES).filter(x => !C.foe.role[x.a]).map(x => x.id + ' 체형')]);
    const size = (n, o) => Object.entries(o).filter(([, v]) => v.length !== n).map(([k, v]) => `${k} ${v.length}칸(${n}칸이어야 함)`), F_ = C.foe, L_ = C.reward, G_ = C.gear;
    bad('설정: 칸 수', [...size(3, { ...F_.rank, 'skill.dmg': F_.skill.dmg, sight: F_.sight, leash: F_.leash, healer: F_.healer.hp, boost: L_.boost, xpRank: L_.xpRank, goldRank: L_.goldRank, stackN: L_.stackN, gem: L_.gem, herb: L_.herb, rep: L_.rep, grade: L_.grade, shard: L_.shard.n, dmg: C.fight.dmg.rank, venom: C.fight.venom.rank, friend: C.ally.friend.pow, friendHp: C.ally.friend.hp, friendCost: C.ally.friend.cost }), ...size(6, { mul: G_.grade.mul, opt: G_.grade.opt, price: G_.price, mend: G_.mend.grade, ...Object.fromEntries(L_.grade.map((g, i) => ['grade' + i, g])), collect: C.card.collect.n, pity: C.card.pity.w, gear: C.card.gacha.gear.w, form: C.card.gacha.form.w, pet: C.card.gacha.pet.w, sectRep: C.skill.sect.rep, sectGold: C.skill.sect.gold }), ...size(5, { fuse: C.enhance.fuse.up, synth: C.card.synth.up }), ...size(3, { wildHp: F_.wild.hp, wildAtk: F_.wild.atk }), ...size(F_.wild.lv.length, Object.fromEntries(['hp', 'atk'].flatMap(k => F_.wild[k].map((v, i) => ['wild.' + k + i, v])))), ...size(8, { region: C.world.region }), ...size(C.war.post.max + 1, { 'post.foe': C.war.post.foe })]);
    // 저장에 남는 이름과, 순서나 개수에서 나오는 구성
    const ids = { 무공: Object.fromEntries(SKILLS.map(k => [k.id, k.n])), 카드: Object.fromEntries(Object.values(CARD).map(c => [c.id, c.n])), 물건: Object.fromEntries(Object.entries(ST).map(([k, t]) => [k, t.n])), 적: Object.fromEntries(Object.values(SPECIES).map(x => [x.id, x.n])), 던전: Object.fromEntries(D.map(d => [d.id, d.n])), 임무: Object.fromEntries(W.QUESTS.map(q => [q.id, q.t])), 비무대: Object.fromEntries(Array.from({ length: 100 }, (_, i) => { const x = T.floorInfo(i + 1); return [x.f, [x.sp, ...x.tr].join(' ')]; })) };
    return { L, ids };
  });
  for (const l of L) verdict(...l);
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, more = [];
  for (const g in ids) { const o = old[g] || {}, l = Object.keys(o).filter(k => ids[g][k] !== o[k]).map(k => `${k}: ${o[k]} → ${ids[g][k] ?? '없음'}`); verdict(`id ${g}: 있던 것이 그대로`, !l.length, l.slice(0, 5).join(', ') || Object.keys(o).length); const n = Object.keys(ids[g]).filter(k => !(k in o)); if (n.length) more.push(`${g} ${n.slice(0, 5)}`); }
  verdict('id 새것이 모두 적혀 있음', !more.length || !!process.env.FIX, more.join(' / '));
  if (process.env.FIX) fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.keys(ids).map(g => [g, { ...ids[g], ...old[g] }])), null, 1) + '\n');
};
