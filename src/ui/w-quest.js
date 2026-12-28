// 임무 창과 도감
import LOOT from '../config/reward.js';
import { WIN, btn, ACT } from './windows.js';
import { G, emit } from '../core/g.js';
import { curQ, todo, qProg, rwText, qDone, claimQ, newBounty, claimBounty } from '../game/quest.js';
import { REGIONS, DUNGEONS, DENS } from '../data/world.js';
import { relOf } from '../game/faction.js';
import { FAC, SPECIES, FACTIONS, RANK_NAME } from '../data/factions.js';
WIN.quest = st => {
  const s = G.s,
    tab = st.tab || 'm',
    q = curQ();
  let b;
  if (tab === 'm') {
    b = q
      ? `<div class="card"><b class="gd" style="font-size:18px">${s.qd.length + 1}. ${q.n}</b><p>${q.d}</p><p>진행 <b>${qProg()[0]} / ${qProg()[1]}</b></p><p class="gm">${rwText(q.rw)}</p>${btn('보상 받기', 'cl', '', 'pri', !qDone())}</div><h3>다음 임무</h3>${
          todo()
            .slice(0, 5)
            .map(x => `<p class="dim">${x.n} — ${x.d}</p>`)
            .join('') || '<p class="dim">마지막 임무입니다.</p>'
        }`
      : '<p class="gd">모든 임무를 마쳤습니다. 강호는 당신의 것입니다.</p>';
  } else {
    const B = s.bounty;
    b = `<p class="dim">지역 세력을 처치하고 돈을 받는 반복 의뢰입니다. 지금 있는 지역을 기준으로 나옵니다.</p>${B ? `<div class="card"><b class="gd">${FAC[B.f].n} ${B.elite ? '정예 ' : ''}${B.c}명 처치</b><p>${REGIONS[B.reg].n} · 진행 <b>${B.n} / ${B.c}</b></p><p class="gm">${rwText(B.rw)}</p><div class="row">${st.npc ? btn('보상 받기', 'bc', '', 'pri', B.n < B.c) : ''}${btn('포기', 'bx', '', 'red')}</div></div>` : st.npc ? btn('새 의뢰 받기', 'bn', '', 'pri') : ''}${st.npc ? '' : '<p>의뢰를 받고 보상을 받으려면 마을의 <b>포두</b>를 찾아가세요.</p>'}`;
  }
  return {
    h: '令',
    t: '임무',
    tabs: [
      ['m', '주 임무'],
      ['b', '현상금'],
    ],
    tab,
    b,
  };
};
WIN.quest.live = 1;
Object.assign(ACT, {
  'quest.cl': () => {
    claimQ();
  },
  'quest.bn': () => {
    newBounty();
  },
  'quest.bc': () => {
    claimBounty();
    newBounty();
  },
  'quest.bx': () => {
    G.s.bounty = null;
    emit('quest');
  },
});
// ── 도감 ──
WIN.book = st => {
  const s = G.s,
    tab = st.tab || G.map.r?.loc?.[0] || 'gaebang',
    F = FAC[tab],
    a = relOf(tab),
    tot = Object.keys(SPECIES).filter(k => s.kills[k]).length,
    where = REGIONS.filter(r => r.loc.includes(tab) || r.dem.includes(tab))
      .map(r => r.n)
      .concat([...DUNGEONS, ...DENS].filter(d => d.fac.includes(tab)).map(d => d.n));
  return {
    h: '獸',
    t: `도감 ${tot} / ${Object.keys(SPECIES).length}`,
    tabs: FACTIONS.map(f => [f.id, f.n]),
    tab,
    b: `<p>${F.desc} <span style="color:${a.c}">${a.n} ${Math.round(s.rep[tab])}</span></p><p class="dim">출몰지: ${where.join(', ')}</p><p class="dim">${LOOT.codex.at.join(' · ')}회 처치할 때마다 원보를 받습니다.</p><div class="cards">${F.sp
      .map(x => {
        const n = s.kills[x.id] || 0;
        return `<div class="cd_ ${n ? '' : 'no'}" style="--rc:${['#8a7a5a', '#ff9a30', '#ff4aff'][x.rank]}"><div class="th" data-th="${x.id}"></div>${x.n}<br><small class="dim">${RANK_NAME[x.rank] ? RANK_NAME[x.rank] + ' · ' : ''}${n}회</small></div>`;
      })
      .join('')}</div>`,
  };
};
