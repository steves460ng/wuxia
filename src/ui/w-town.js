// 마을 사람의 창: 상점, 창고, 용병, 객잔. 우호 세력과의 대화
import HERO from '../config/hero.js';
import GEAR from '../config/gear.js';
import MATE from '../config/ally.js';
import GOODS_ from '../config/item.js';
import { WIN, btn, ACT, open, push, close, top } from './windows.js';
import { G, toast, emit, on } from '../core/g.js';
import { esc, fmt, chance, pct, pick, weighted, square } from '../core/util.js';
import { ST, makeItem, itemPrice, RAR, WT, SLOTS, itemName, catOf, CATS } from '../data/items.js';
import { stackBox, itemBox } from './icons.js';
import { buy } from '../game/ops.js';
import { CLASSES } from '../data/skills.js';
import { addItem, INVMAX } from '../game/bag.js';
import { sfx } from '../core/audio.js';
import { stash as storage, save } from '../game/save.js';
import { STOREMAX, mins, ALLY, SHOP, REP } from '../data/rules.js';
import { away } from './w-common.js';
import { alive } from '../game/combat.js';
import { mkAlly } from '../game/ents.js';
import { say } from '../gfx/overlay.js';
import { gainXp } from '../game/player.js';
import { MAXLV } from '../data/world.js';
import { calc } from '../game/stats.js';
import { FAC, SPECIES, RIVAL } from '../data/factions.js';
import { att, herbRep, tributeMsg, tribute, expelMsg, addRep } from '../game/faction.js';
import { setPost } from '../game/post.js';
import { inTown } from '../game/act.js';
// ── 상점 ──
const GOODS = {
  potion: ['hp1', 'hp2', 'hp3', 'mp1', 'haste', 'brave', 'tele', 'ret'],
  smith: ['wen', 'aen', 'cen'],
  friend: ['hp1', 'hp2', 'hp3', 'mp1', 'haste', 'brave', 'aen', 'wen', 'cen'],
};
const NP = k => (k === 'friend' ? GOODS_.friend : 1);
WIN.shop = st => {
  const s = G.s,
    n = st.n || 10,
    mul = NP(st.k);
  return {
    h: '商',
    t: { potion: '잡화상', smith: '대장간', friend: '우호 상인' }[st.k],
    cu: 1,
    b: `${st.say ? `<p class="say">“${esc(st.say)}”</p>` : ''}${st.k === 'smith' ? `<div class="row">${btn('장비 강화', 'forge', '', 'pri')}${btn('장비 승급', 'fuse', '', 'pri')}${btn('제작', 'make', '', 'pri')}${btn('수리와 벼림', 'mend', '', 'pri')}</div>` : ''}<div class="row" style="margin:8px 0"><span class="dim">수량</span>${[1, 10, 100].map(q => btn(q, 'n', q, 's' + (q === n ? ' pri' : ''))).join('')}</div><div class="stack">${GOODS[
      st.k
    ]
      .filter(k => s.lv >= (ST[k].lv || 1) - 5)
      .map(k => {
        const c = Math.round(ST[k].p * n * G.d.price * mul);
        return `<div class="li">${stackBox(k, s.bag[k] || 0)}<div class="m"><b>${ST[k].n}</b><div>${ST[k].d}</div></div>${btn(`${n}개<br><span class="gd">${fmt(c)}냥</span>`, 'buy', k, 's', s.gold < c)}</div>`;
      })
      .join('')}</div>`,
  };
};
Object.assign(ACT, {
  'shop.n': (n, st) => {
    st.n = +n;
  },
  'shop.buy': (k, st) => {
    buy(k, st.n || 10, NP(st.k));
  },
});
// 물건은 저장에 남긴다. 다시 열거나 지역을 옮겨서 새 물건을 뽑지 못하게 한다
const getStock = () => {
  const s = G.s,
    now = Date.now();
  if (!s.shop || now - s.shop.t >= SHOP.t * 1e3 || s.shop.t > now) {
    const kinds = { weapon: ['weapon'], armor: ['helm', 'armor', 'glove', 'boots', 'cape'], acc: ['neck', 'ring', 'belt'] };
    s.shop = {
      t: now,
      l: Object.keys(SHOP.n).flatMap(c =>
        Array.from({ length: SHOP.n[c] }, (_, i) =>
          Object.assign(makeItem(+weighted(Object.entries(SHOP.w), x => x[1])[0], { kind: kinds[c][i] || pick(kinds[c]), wt: CLASSES[s.cls].wt }), { lock: 0 }),
        ),
      ),
    };
    save();
  }
  return s.shop.l;
};
const gp = it => Math.round(itemPrice(it) * GEAR.buy * G.d.price);
WIN.gear = st => {
  const tab = st.tab || 'weapon',
    l = getStock().filter(i => catOf(i) === tab),
    m = Math.max(1, Math.ceil((G.s.shop.t + SHOP.t * 1e3 - Date.now()) / 6e4));
  return {
    h: '兵',
    t: '무기·방어구점',
    cu: 1,
    md: 1,
    tabs: Object.entries(CATS),
    tab,
    b: `${st.say ? `<p class="say">“${esc(st.say)}”</p>` : ''}<p class="dim">${m}분 뒤 새 물건이 들어옵니다. 같은 등급끼리 승급하거나, 여러 개를 강화해 살아남은 것을 쓰세요.</p><div class="stack">${l
      .sort((a, b) => b.r - a.r)
      .map(
        i =>
          `<div class="li">${itemBox(i)}<div class="m"><b style="color:${RAR[i.r].c}">${itemName(i)}</b><div>${RAR[i.r].n} · ${i.wt ? WT[i.wt] : SLOTS[i.k]}</div></div>${btn(`구매<br><span class="gd">${fmt(gp(i))}냥</span>`, 'b', i.u, 's', G.s.gold < gp(i))}</div>`,
      )
      .join('') || '<p class="dim">다 팔렸습니다.</p>'}</div>`,
  f: btn('내 장비 팔기', 'bulk'),
  };
};
ACT['gear.b'] = u => {
  const l = getStock(),
    i = l.findIndex(x => x.u == u),
    it = l[i];
  if (!it || G.s.gold < gp(it)) return;
  const g = gp(it);
  if (addItem(it, 1)) {
    G.s.gold -= g;
    l.splice(i, 1);
    if (it.r >= 4) it.lock = 1;
    save();
    sfx('coin');
  }
};
// ── 창고 ──
WIN.store = st => {
  const s = G.s,
    A = storage.get();
  return {
    h: '庫',
    t: '창고',
    md: 1,
    b: `<p class="dim">${s.hard ? '이 인물만 쓰는 창고입니다. 죽으면 귀한 장비 몇 점만 유해에 남을 수 있습니다.' : '이 브라우저의 영생모드 인물이 함께 쓰는 창고입니다.'} 누르면 옮겨집니다.</p><h3>창고 ${A.length} / ${STOREMAX}</h3><div class="inv">${A.map(i => itemBox(i, { act: 'out' })).join('') || '<span class="dim" style="grid-column:1/-1">비어 있음</span>'}</div><h3>가방 ${s.inv.length} / ${INVMAX}</h3><div class="inv">${s.inv.map(i => itemBox(i, { act: 'in' })).join('')}</div>`,
  };
};
Object.assign(ACT, {
  'store.in': u => {
    if (away()) return;
    const A = storage.get(),
      i = G.s.inv.findIndex(x => x.u == u);
    if (i < 0) return;
    if (A.length >= STOREMAX) return toast('창고가 가득 찼습니다', 'bad');
    A.push(...G.s.inv.splice(i, 1));
    storage.set(A);
    save();
    emit('bag');
  },
  'store.out': u => {
    if (away()) return;
    const A = storage.get(),
      i = A.findIndex(x => x.u == u);
    if (i < 0) return;
    if (G.s.inv.length >= INVMAX) return toast('가방이 가득 찼습니다', 'bad');
    G.s.inv.push(...A.splice(i, 1));
    storage.set(A);
    save();
    emit('bag');
  },
});
// ── 용병 · 객잔 · 우호 세력 ──
const MERC = [
    ['paeng5', '철갑 창병', 'spear'],
    ['mudang8', '떠돌이 검객', 'sword'],
    ['jegal8', '은거 술사', 'mage'],
  ].map(([sp, n, k]) => [sp, n, MATE.merc.list[k].pow, MATE.merc.list[k].hp, MATE.merc.list[k].cost, MATE.merc.list[k].draw]),
  hire = () => square(MATE.merc.price, G.s.lv);
const hired = () => G.ents.filter(e => e.tag === 'merc' && alive(e)).length;
WIN.merc = st => ({
  h: '傭',
  t: '용병 고용',
  cu: 1,
  sm: 1,
  b: `<p class="say">“${esc(st.say || '')}”</p><p>${mins(ALLY.merc)} 동안 함께 싸웁니다. 지역을 옮기면 계약이 끝나고, ${['한', '두', '세', '네'][MATE.merc.max - 1] || MATE.merc.max} 명까지 부릴 수 있습니다. 현재 ${hired()} / ${MATE.merc.max}</p><div class="stack">${MERC.map(
    (m, i) => {
      const c = Math.round(hire() * m[4] * G.d.price);
      return `<div class="li"><div class="th" style="width:56px;height:66px" data-th="${m[0]}"></div><div class="m"><b>${m[1]}</b><div>공격 ${pct(m[2])} · 생명 ${pct(m[3])}${m[5] >= .5 ? '<br>적의 시선을 끈다' : ''}</div></div>${btn(`고용<br><span class="gd">${fmt(c)}냥</span>`, 'h', i, 's', G.s.gold < c || hired() >= MATE.merc.max)}</div>`;
    },
  ).join('')}</div>`,
});
ACT['merc.h'] = i => {
  const m = MERC[i],
    c = Math.round(hire() * m[4] * G.d.price);
  if (G.s.gold < c || hired() >= MATE.merc.max) return;
  G.s.gold -= c;
  const e = mkAlly(m[0], { life: ALLY.merc, tag: 'merc', name: m[1], title: '용병', pow: m[2], hpk: m[3], draw: m[5] });
  say(e, '값은 하겠소.');
  sfx('coin');
};
WIN.inn = st => {
  const s = G.s,
    xc = Math.round(s.lost * HERO.inn.xp * G.d.price),
    rc = Math.round(square(HERO.inn.reset, s.lv) * G.d.price);
  return {
    h: '宿',
    t: '객잔',
    cu: 1,
    sm: 1,
    b: `<p class="say">“${esc(st.say || '')}”</p><div class="stack"><div class="li"><div class="m"><b>휴식</b><div>생명력과 내력을 모두 회복합니다.</div></div>${btn('무료', 'r', '', 's pri')}</div><div class="li"><div class="m"><b>잃은 경험치 되찾기</b><div>쓰러지며 잃은 경험치 ${fmt(s.lost)}</div></div>${btn(`<span class="gd">${fmt(xc)}냥</span>`, 'x', '', 's', !s.lost || s.lv >= MAXLV || s.gold < xc)}</div><div class="li"><div class="m"><b>능력치 초기화</b><div>찍은 능력치를 모두 되돌립니다.</div></div>${btn(`<span class="gd">${fmt(rc)}냥</span>`, 's', '', 's', s.gold < rc)}</div></div>`,
  };
};
Object.assign(ACT, {
  'inn.r': () => {
    G.p.hp = G.p.maxhp;
    G.p.mp = G.p.maxmp;
    toast('푹 쉬었습니다', 'good');
  },
  'inn.x': () => {
    const s = G.s;
    s.gold -= Math.round(s.lost * HERO.inn.xp * G.d.price);
    const v = s.lost / G.d.xp;
    s.lost = 0;
    gainXp(v);
    toast('잃은 경험치를 되찾았습니다', 'good');
  },
  'inn.s': () => {
    const s = G.s;
    s.gold -= Math.round(square(HERO.inn.reset, s.lv) * G.d.price);
    for (const k in s.st) {
      s.pts += s.st[k];
      s.st[k] = 0;
    }
    s.set.autoStat = false;
    calc();
    open('char');
    toast('능력치를 되돌렸습니다. 새로 분배하세요', 'good');
    return false;
  },
});
const LINE = [
  '오셨소? 요즘 이 근방이 뒤숭숭하오.',
  '대협의 이름은 익히 들었소.',
  '마교 놈들이 또 거점을 노린다더군.',
  '함께 싸울 수 있어 영광이오.',
  '필요한 것이 있으면 말만 하시오.',
];
// 거점을 넘겨받지 못하는 까닭. 창을 연 뒤에 주인이 바뀌거나 쟁탈전이 벌어질 수 있다
const noYield = e =>
  G.war?.i === e.post ? '쟁탈전이 끝난 뒤에 넘겨받을 수 있습니다' : G.s.posts[G.map.reg][e.post].o !== e.fac ? '이제 이 세력의 거점이 아닙니다' : '';
WIN.friend = st => {
  const e = st.e,
    F = FAC[e.fac],
    s = G.s,
    c = Math.round(square(MATE.friend.price, e.lv) * MATE.friend.cost[e.rank]),
    hf = G.ents.some(x => x.tag === 'friend' && alive(x)),
    ally = att(e.fac) >= REP.ally,
    beast = 'wgbosvpd'.includes(SPECIES[e.sp]?.a);
  st.c = c;
  return {
    h: F.h,
    t: e.name,
    cu: 1,
    sm: 1,
    b: `<div class="li"><div class="th" style="width:72px;height:84px" data-th="${e.sp}"></div><div class="m"><b class="good">${F.n} · ${ally ? '동맹' : '우호'}</b><div>${beast ? '낮게 울며 곁을 맴돈다.' : `“${(st.l ||= pick(LINE))}”`}</div></div></div><div class="stack" style="margin-top:9px">${beast ? '' : `<button class="li" data-act="tr"><div class="m"><b>거래</b><div>${F.n} 물자를 ${pct(1 - GOODS_.friend)} 싸게 삽니다.</div></div></button>`}<button class="li" data-act="jo" ${hf || (s.gold < c && !ally) ? 'disabled' : ''}><div class="m"><b>동행 부탁 ${ally ? '<span class="good">무료</span>' : `<span class="gd">${fmt(c)}냥</span>`}</b><div>${hf ? '이미 동행이 있습니다.' : mins(ALLY.friend) + ' 동안 함께 싸웁니다.'}</div></div></button><button class="li" data-act="gi" ${s.bag.herb ? '' : 'disabled'}><div class="m"><b>공헌패 바치기 <span class="gd">보유 ${s.bag.herb || 0}</span></b><div>${F.n} 평판 +${Math.round(herbRep())} · ${FAC[RIVAL[e.fac]].n} 평판 하락</div></div></button>${e.post != null && ally ? `<button class="li" data-act="po" ${noYield(e) ? 'disabled' : ''}><div class="m"><b>거점 양도 요청</b><div>${noYield(e) || `평판 ${REP.give}을 쓰고 이 거점을 넘겨받습니다.`}</div></div></button>` : ''}</div>`,
  };
};
Object.assign(ACT, {
  'friend.tr': () => {
    push('shop', { k: 'friend' });
    return false;
  },
  'friend.jo': (_, st) => {
    const s = G.s;
    if (att(st.e.fac) < REP.ally) {
      if (s.gold < st.c) return;
      s.gold -= st.c;
    }
    const e = mkAlly(st.e.sp, {
      life: ALLY.friend,
      tag: 'friend',
      title: FAC[st.e.fac].n + ' 동행',
      pow: MATE.friend.pow[st.e.rank],
      hpk: MATE.friend.hp[st.e.rank],
      draw: MATE.friend.draw,
    });
    say(e, '함께 가겠소!');
    close();
    return false;
  },
  'friend.gi': (_, st) => {
    const w = tributeMsg(st.e.fac, 1),
      f = () => {
        if (tribute(st.e.fac, 1)) sfx('coin');
      };
    if (w) {
      push('ask', { t: '공헌패를 바칠까요?', m: w, y: '바친다', f });
      return false;
    }
    f();
  },
  'friend.po': (_, st) => {
    const f = st.e.fac,
      i = st.e.post,
      no = noYield(st.e),
      w = expelMsg(f, REP.give);
    if (no) return toast(no, 'bad');
    if (w && !st.ok) {
      push('ask', {
        t: '거점을 넘겨받을까요?',
        m: w,
        y: '넘겨받는다',
        f: () => {
          st.ok = 1;
          return ACT['friend.po'](_, st);
        },
      });
      return false;
    }
    addRep(f, -REP.give, true);
    G.s.posts[G.map.reg][i].o = 'player';
    G.s.posts[G.map.reg][i].g = 0;
    close();
    setPost(i, 'player');
    return false;
  },
});
// 말을 걸면 하는 일. a는 창에 줄 인사말, e는 그 사람. 새 사람은 data/world.js의 NPCS에 더하고 여기에 한 줄을 더한다
export const TALK = {
  potion: a => open('shop', { k: 'potion', ...a }),
  smith: a => open('shop', { k: 'smith', ...a }),
  gear: a => open('gear', a),
  store: () => open('store'),
  siege: a => open('camp', a),
  tele: (a, e) => {
    open('map', { tab: 'world', npc: 1, r: e.want });
    e.want = undefined;
  },
  envoy: () => open('sect'),
  gacha: () => open('gacha'),
  merc: a => open('merc', a),
  bounty: () => open('quest', { tab: 'b', npc: 1 }),
  inn: a => open('inn', a),
  corpse: (a, e) => open('corpse', { id: e.npc.c.id }),
  gate: () => (G.s.castle[G.map.reg].o === 'player' ? open('realm') : toast('공성전은 마을의 공성 모집관에게 신청하세요')),
};
on('talk', e => {
  if (e.kind === 'npc') {
    const n = e.npc;
    say(e, n.say);
    TALK[n.k]?.({ say: n.say }, e);
  } else open('friend', { e });
});
// ── 마을에서만 쓰는 창 ──
const TOWNW = ['store', 'camp', 'siege', 'gear', 'forge', 'mend', 'temper', 'fuse', 'make', 'bulk', 'gacha', 'sect', 'merc', 'inn'],
  townOnly = t => t && (TOWNW.includes(t.id) || (t.id === 'shop' && t.st.k !== 'friend') || t.st.npc);
on('frame', () => {
  G.shop = !!townOnly(top());
  if (G.p && townOnly(top()) && !inTown()) {
    close();
    toast('마을을 벗어나 창을 닫았습니다');
  }
});
