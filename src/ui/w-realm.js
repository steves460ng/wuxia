// 세력 창: 성·거점·평판, 공성전 신청과 군량, 공성 중의 사건
import WAR from '../config/war.js';
import { garCost, siegeNeed, siegeLv, startSiege, endSiege, leaveSiege } from '../game/siege.js';
import { setupPost } from '../game/post.js';
import { autoDefend } from '../game/realm.js';
import { REGIONS, POSTN, byLv } from '../data/world.js';
import { WIN, btn, ACT, push, close, open, top } from './windows.js';
import { G, toast, emit, on } from '../core/g.js';
import { fmt, esc, josa, square } from '../core/util.js';
import { FAC, FACTIONS, isDemon } from '../data/factions.js';
import { own, sideTag, flagKey, busy, away } from './w-common.js';
import { pc, LAND, mins, SIEGE, POST, REP, AID } from '../data/rules.js';
import { sfx } from '../core/audio.js';
import { expelMsg, att, relOf } from '../game/faction.js';
import { betterThan } from '../game/bag.js';
import { itemGrain, GEM_GRAIN, RAR, itemName } from '../data/items.js';
import { itemBox } from './icons.js';
import { save } from '../game/save.js';
const gCost = (r, g) => Math.round(garCost(r) * WAR.garrison[2] * (g + 1)),
  pCost = (r, g) => Math.round(square(POST.price, REGIONS[r].lv[0]) * (g + 1) * POST.cost);
WIN.realm = st => {
  const s = G.s,
    tab = st.tab || 'castle';
  let b;
  const my = s.castle.filter(c => c.o === 'player'),
    tr = my.reduce((a, c) => a + c.tr, 0);
  if (tab === 'castle')
    b = `<p class="dim">모은 군량 <b class="gd">${fmt(s.gran)}</b>. 공성전은 마을의 <b>공성 모집관</b>에게 신청합니다. 성을 <b>빼앗기면 수비 강화가 사라집니다.</b></p><div class="stack">${byLv(
      (r, i) => {
        const c = s.castle[i],
          me = c.o === 'player';
        return `<div class="li ${me ? 'on' : ''}"><div class="sk el" style="--e1:${FAC[c.o].c[2]};--e2:${FAC[c.o].c[0]}"><span class="hj">${FAC[c.o].h}</span></div><div class="m"><b>${r.castle}</b> <span class="dim">${r.n} · 레벨 ${r.lv[0]}~${r.lv[1]}</span><div>${own(c.o)}${me ? ` · 수비대 ${c.g}단계 · 세금 <span class="gd">${fmt(c.tr)}냥</span>` : ''}</div></div>${me ? btn(c.g >= WAR.garrisonMax ? '수비 최대' : `수비 강화<br><span class="gd">${fmt(gCost(i, c.g))}</span>`, 'gar', i, 's', c.g >= WAR.garrisonMax || s.gold < gCost(i, c.g)) : `<span class="dim" style="text-align:right">필요 군량<br><b class="gd">${fmt(siegeNeed(i))}</b></span>`}</div>`;
      },
    ).join('')}</div>`;
  else if (tab === 'post')
    b = `<p class="dim">거점마다 경험치 +${pc(LAND.post.xp)}, 금화 +${pc(LAND.post.gold)}와 매분 수입이 생깁니다. 수비를 한 단계 강화할 때마다 수비병이 ${pc(POST.up)}씩 강해지고, ${POST.more}단계까지는 한 명씩 늘어납니다. <b>빼앗기면 강화 단계가 사라집니다.</b></p>${flagKey()}<div class="stack">${byLv((r, i) => `<div class="li"><div class="m"><b>${r.n}</b> <span class="dim">레벨 ${r.lv[0]}~${r.lv[1]}</span>${s.posts[i].map((p, k) => `<div class="row sp" style="min-height:34px"><span>${POSTN[k]} · ${own(p.o)} ${sideTag(p.o, i)}${p.o === 'player' ? ` · 수비 ${p.g}단계` : ''}</span>${p.o === 'player' && p.g < POST.max ? btn(`강화 ${fmt(pCost(i, p.g))}냥`, 'pg', `${i}_${k}`, 's', s.gold < pCost(i, p.g)) : ''}</div>`).join('')}</div></div>`).join('')}</div>`;
  else
    b =
      ['세가', '구파일방', '마교']
        .map(g => {
          const l = FACTIONS.filter(f => f.grp === g || (g === '구파일방' && !['세가', '마교'].includes(f.grp)));
          return `<h3>${{ 세가: '오대세가', 구파일방: '구파일방', 마교: '사대마교' }[g]}</h3><div class="fac">${l
            .map(f => {
              const a = relOf(f.id);
              return `<button class="fc" style="--fc:${f.c[2]}" data-act="bk" data-a="${f.id}"><span class="hj">${f.h}</span><span><b>${f.n}</b><small style="color:${a.c}">${a.n} ${a.v}${a.b ? ` (+${a.b})` : ''}</small></span></button>`;
            })
            .join('')}</div>`;
        })
        .join('') +
      `<p class="dim">평판은 문파 연락관에게 공헌패를 바쳐 올립니다. ${REP.friend} 이상이면 우호, ${REP.ally} 이상이면 동맹입니다. 성을 차지하면 그 지역 토착 세력의 평판이 ${REP.castle}, 거점은 하나당 ${REP.post} 오른 것으로 칩니다. 서로 적대하는 문파가 함께 살면 내 평판이 높은 쪽만 오릅니다. 입문한 문파는 평판이 낮아도 우호로 대합니다.</p>`;
  return {
    h: '城',
    t: `성 ${my.length}/8`,
    cu: 1,
    tabs: [
      ['castle', '성'],
      ['post', '거점'],
      ['rep', '평판'],
    ],
    tab,
    b,
    f: tab === 'castle' && my.length ? btn(`세금 모두 걷기 <span class="gd">${fmt(tr)}냥</span>`, 'tax', '', 'pri', !tr) : '',
  };
};
WIN.realm.live = 1;
Object.assign(ACT, {
  'realm.gar': i => {
    const c = G.s.castle[i],
      k = gCost(i, c.g);
    if (G.s.gold >= k) {
      G.s.gold -= k;
      c.g++;
    }
  },
  'realm.pg': a => {
    const [i, k] = a.split('_').map(Number),
      p = G.s.posts[i][k],
      c = pCost(i, p.g);
    if (G.s.gold >= c) {
      G.s.gold -= c;
      p.g++;
      if (G.map.reg === i && G.map.type === 'field') {
        if (G.war?.i === k) G.war.up = 1; // 싸우는 중에 새로 세우면 쓰러진 수비병이 되살아난다. 끝난 뒤에 적용한다
        else setupPost(k);
      }
    }
  },
  'realm.tax': () => {
    let g = 0;
    for (const c of G.s.castle)
      if (c.o === 'player') {
        g += c.tr;
        c.tr = 0;
      }
    G.s.gold += g;
    sfx('coin');
    toast(`세금 ${fmt(g)}냥을 거뒀습니다`, 'good');
  },
  bk: f => {
    push('book', { tab: f });
    return false;
  },
});
WIN.siege = st => {
  const s = G.s,
    R_ = REGIONS[st.r],
    c = s.castle[st.r],
    q = st.q || 0,
    cost = siegeNeed(st.r, q),
    fr = FACTIONS.filter(f => f.id !== c.o && s.rep[f.id] >= REP.friend),
    L = siegeLv(st.r, 'atk');
  return {
    h: '攻',
    t: `${R_.castle} 공성전`,
    sm: 1,
    b: `<div class="kv"><span>성주</span><b>${own(c.o)}</b><span>모은 군량</span><b class="${s.gran < cost ? 'bad' : 'gd'}">${fmt(s.gran)}</b><span>적 수준</span><b class="${L > s.lv ? 'bad' : ''}">레벨 ${L}</b><span>제한 시간</span><b>${mins(SIEGE.atk)}</b><span>원군</span><b>${fr.length ? fr.map(f => f.n).join(', ') : '없음'}</b></div><p>외성문과 내성문을 부수고 성주를 쓰러뜨린 뒤, 옥좌 위에서 ${SIEGE.hold}초를 버티면 성을 차지합니다. 수비군은 사냥터의 적보다 훨씬 강하고, 성주가 살아 있는 동안 ${mins(SIEGE.more)}마다 증원이 나옵니다.${s.hard ? ' <b class="bad">공성전에서 죽어도 끝입니다.</b>' : ''}${isDemon(c.o) ? '' : ` <span class="bad">${FAC[c.o].n} 평판이 ${REP.siege} 떨어${s.sects.includes(c.o) || att(c.o, st.r) - REP.siege >= REP.friend ? '집니다' : '지고, 수비군을 쓰러뜨릴 때마다 더 떨어집니다'}.</span>`}</p><h3>용병대</h3><div class="stack">${[0, 1, 2, 3].map(n => `<button class="li ${n === q ? 'on' : ''}" data-act="q" data-a="${n}"><div class="m"><b>${['내 방파만', '용병 한 부대', '용병 두 부대', '용병 세 부대'][n]}</b><div>${SIEGE.aid}초마다 ${AID.n + n * AID.squad}명 합류${n ? ` · 능력 +${pc(n * AID.up)}` : ''}</div></div><b class="gd">군량<br>${fmt(siegeNeed(st.r, n))}</b></button>`).join('')}</div>`,
    f: btn(s.gran < cost ? `군량 ${fmt(cost - s.gran)} 부족` : `군량 ${fmt(cost)} 쓰고 선전포고`, 'go', '', 'red', s.gran < cost),
  };
};
Object.assign(ACT, {
  'siege.q': (n, st) => {
    st.q = +n;
  },
  'siege.go': (_, st) => {
    if (busy() || away()) return;
    const r = st.r,
      q = st.q || 0,
      w = expelMsg(G.s.castle[r].o, REP.siege),
      f = () => {
        close();
        emit('fade');
        startSiege(r, 'atk', null, q);
        return false;
      };
    if (w && G.s.gran >= siegeNeed(r, q)) {
      push('ask', { t: '공성전을 시작할까요?', m: w, y: '시작한다', f });
      return false;
    }
    return f();
  },
});
// ── 공성 모집관 · 군량창고 ──
const givable = i => i.r >= 1 && !i.lock,
  bulkG = r => G.s.inv.filter(i => givable(i) && i.r <= r && !i.e && !betterThan(i)),
  grain = l => l.reduce((a, i) => a + itemGrain(i), 0);
WIN.camp = st => {
  const s = G.s,
    tab = st.tab || 's';
  let b;
  if (tab === 's')
    b = `<p class="say">“${esc(st.say || '')}”</p><p>군량을 모아 성을 칩니다. 신청하면 이기든 지든 군량이 줄어듭니다.</p><div class="stack">${byLv(
      (r, i) => {
        const c = s.castle[i],
          me = c.o === 'player',
          n = siegeNeed(i),
          v = Math.min(1, s.gran / n);
        return `<div class="li ${me ? 'on' : ''}"><div class="m"><b>${r.castle}</b> <span class="dim">${r.n} · 레벨 ${r.lv[0]}~${r.lv[1]}</span><div>${own(c.o)}${me ? '' : ` · 군량 <span class="${v < 1 ? 'dim' : 'gd'}">${fmt(s.gran)} / ${fmt(n)}</span>`}</div>${me ? '' : `<div class="gb"><i style="width:${v * 100}%"></i></div>`}</div>${me ? '<span class="good">내 성</span>' : btn('공성전', 'go', i, 's red', v < 1)}</div>`;
      },
    ).join('')}</div>`;
  else
    b = `<p>금화, 원보, 고급(초록) 이상 장비를 군량으로 바꿉니다. <b class="bad">맡긴 것은 돌려받지 못합니다.</b></p><h3>금화 <span class="dim">1냥 = 군량 1</span></h3><div class="row">${[1e4, 1e5, 1e6].map(n => btn(`${fmt(n)}냥`, 'gold', n, 's', s.gold < n)).join('')}${btn('전부', 'gold', 'all', 's', s.gold < 1)}</div><h3>원보 <span class="dim">1개 = 군량 ${GEM_GRAIN}</span></h3><div class="row">${[10, 100, 1000].map(n => btn(`${fmt(n)}개`, 'gem', n, 's', s.gem < n)).join('')}</div><h3>장비 <span class="dim">파는 값보다 후하고, 많이 강화할수록 크게 쳐 줍니다</span></h3><div class="row">${[
      1, 2, 3,
    ]
      .map(r => {
        const l = bulkG(r);
        return btn(
          `<span style="color:${RAR[r].c}">${RAR[r].n}${r > 1 ? ' 이하' : ''}</span> ${l.length}개<br><span class="gd">${fmt(grain(l))}</span>`,
          'bulk',
          r,
          's',
          !l.length,
        );
      })
      .join(
        '',
      )}</div><p class="dim">한꺼번에 맡길 때는 잠근 것, 강화한 것, 지금보다 좋은 것을 뺍니다. 하나씩 맡기려면 아래에서 누르세요.</p><div class="inv">${
      s.inv
        .filter(givable)
        .sort((a, b) => itemGrain(b) - itemGrain(a))
        .map(i => itemBox(i, { act: 'it' }))
        .join('') || '<span class="dim">맡길 장비가 없습니다</span>'
    }</div>`;
  return {
    h: '糧',
    t: `군량 ${fmt(s.gran)}`,
    cu: 1,
    tabs: [
      ['s', '공성전'],
      ['g', '군량창고'],
    ],
    tab,
    b,
    f: tab === 's' ? btn('내 성과 거점 관리', 'realm') : '',
  };
};
ACT['camp.realm'] = () => {
  push('realm', { npc: 1 });
  return false;
};
const stockUp = n => {
    G.s.gran += n;
    sfx('coin');
    toast(`군량 ${fmt(n)}을 쌓았습니다`, 'good');
    save();
  },
  giveItems = l => {
    const n = grain(l),
      k = new Set(l.map(i => i.u));
    G.s.inv = G.s.inv.filter(i => !k.has(i.u));
    emit('bag');
    stockUp(n);
  };
Object.assign(ACT, {
  'camp.go': r => {
    push('siege', { r: +r });
    return false;
  },
  'camp.gem': n => {
    if (away() || G.s.gem < +n) return;
    G.s.gem -= +n;
    stockUp(+n * GEM_GRAIN);
  },
  'camp.gold': a => {
    const f = n => {
      if (away() || n < 1 || G.s.gold < n) return;
      G.s.gold -= n;
      stockUp(n);
    };
    if (a !== 'all') return f(+a);
    const n = Math.floor(G.s.gold);
    push('ask', {
      t: '금화를 전부 맡길까요?',
      m: `${fmt(n)}냥을 모두 군량으로 바꿉니다. 돌려받지 못합니다.`,
      y: '맡긴다',
      f: () => f(Math.floor(G.s.gold)),
    });
    return false;
  },
  'camp.bulk': r => {
    if (away()) return;
    const l = bulkG(+r);
    if (l.length) giveItems(l);
  },
  'camp.it': u => {
    const i = G.s.inv.find(x => x.u == u);
    if (!i || !givable(i)) return;
    push('ask', {
      t: '장비를 맡길까요?',
      m: `<b style="color:${RAR[i.r].c}">${itemName(i)}</b><br>군량 <b class="gd">${fmt(itemGrain(i))}</b>이 됩니다. 돌려받지 못합니다.`,
      y: '맡긴다',
      f: () => {
        if (!away() && G.s.inv.includes(i)) giveItems([i]);
      },
    });
    return false;
  },
});
// ── 공성 중의 사건 ──
on('siegeEnd', (win, S, msg) => {
  if (G.over) return;
  const R_ = REGIONS[S.reg];
  setTimeout(
    () => {
      if (G.p.dead) {
        G.p.dead = false;
        G.p.st = 'idle';
        G.p.hp = 1;
      }
      open('sres', { win, S, msg, n: R_.castle });
    },
    win ? 2600 : 900,
  );
});
// 공성전 퇴각: 전황판이나 귀환 부적을 누르면 묻는다
WIN.quit = () => {
  const S = G.siege;
  if (!S || S.done || G.p.dead) return null;
  return {
    h: '退',
    t: '퇴각하시겠습니까?',
    sm: 1,
    b: `<p>${S.mode === 'atk' ? '공성전을 포기하고 돌아갑니다. 쓴 군량은 돌려받지 못합니다.' : `성을 내주고 돌아갑니다. <b class="bad">${josa(REGIONS[S.reg].castle, '을/를')} 빼앗깁니다.</b>`}${G.s.hard ? ' 목숨이 먼저입니다.' : ''}</p>`,
    f: btn('퇴각', 'a', '', 'pri') + btn('계속 싸운다', 'b'),
  };
};
WIN.quit.live = 1;
Object.assign(ACT, {
  'quit.a': () => {
    close();
    if (G.siege && !G.p.dead) endSiege(false, 1);
    return false;
  },
  'quit.b': () => {
    close();
    return false;
  },
});
const askQuit = () => {
  if (G.siege && !G.siege.done && !G.p.dead && !top()) open('quit');
};
on('askQuit', askQuit);
document.addEventListener('click', e => {
  if (e.target.closest?.('#sg')) askQuit();
});
WIN.sres = st => ({
  h: st.win ? '勝' : '敗',
  t: st.win ? '승리' : '패배',
  sm: 1,
  lock: 1,
  b: `<div style="text-align:center"><div class="hj" style="font-size:88px;line-height:1.1;color:${st.win ? '#ffd970' : '#c05040'}">${st.win ? '勝' : '敗'}</div><p><b>${st.S.mode === 'atk' ? (st.win ? `${josa(st.n, '을/를')} 차지했습니다!` : `${st.n} 함락에 실패했습니다.`) : st.win ? `${josa(st.n, '을/를')} 지켜냈습니다!` : `${josa(st.n, '을/를')} 빼앗겼습니다.`}</b></p><p class="dim">전장 처치 ${st.S.kills}명</p>${st.msg.map(m => `<p class="gm">${m}</p>`).join('')}</div>`,
  f: btn('돌아가기', 'x', '', 'pri'),
});
ACT['sres.x'] = () => {
  close();
  emit('fade');
  leaveSiege();
  return false;
};
// 침공을 수비대에 맡긴다. 창이 뜰 때 적어 둔 표시는 지운다
const hand = st => {
  if (G.s.sg === st.sg) G.s.sg = null;
  autoDefend(st.reg, st.f);
  save();
};
on('castleAtk', (reg, f) => {
  if (G.over) return;
  const R_ = REGIONS[reg];
  sfx('horn');
  toast(`${josa(FAC[f].n, '이/가')} ${josa(R_.castle, '을/를')} 침공합니다!`, 'war');
  if (G.p.dead || top()?.lock) {
    autoDefend(reg, f);
    return;
  }
  const st = { reg, f, sg: { m: 'def', r: reg, f, g: 0 } };
  G.s.sg = st.sg; // 창이 떠 있는 사이 게임이 닫혀도 settleSiege가 수비대로 결판낸다
  save();
  open('cdef', st);
  setTimeout(() => {
    if (st.ok) return;
    st.ok = 1;
    if (top()?.st === st) close();
    hand(st);
  }, SIEGE.ask * 1000);
});
WIN.cdef = st => ({
  h: '守',
  t: `${REGIONS[st.reg].castle} 침공!`,
  sm: 1,
  lock: 1,
  b: `<p>${own(st.f)}의 군세가 성문 앞에 진을 쳤습니다. 다섯 차례 공세를 막으면 승리합니다.</p><p class="dim">맡기면 수비대 단계(${G.s.castle[st.reg].g})에 따라 결과가 정해집니다. ${SIEGE.ask}초 안에 고르지 않으면 수비대가 맡습니다.</p>`,
  f: btn('직접 지휘', 'a', '', 'pri') + btn('수비대에 맡김', 'b'),
});
Object.assign(ACT, {
  'cdef.a': (_, st) => {
    st.ok = 1;
    close();
    if (G.siege) return false;
    if (G.p.dead) {
      hand(st); // 창이 떠 있는 사이 쓰러졌으면 지휘할 수 없다
      return false;
    }
    emit('fade');
    startSiege(st.reg, 'def', st.f);
    return false;
  },
  'cdef.b': (_, st) => {
    st.ok = 1;
    close();
    hand(st);
    return false;
  },
});
