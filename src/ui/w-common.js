// 여러 창이 함께 쓰는 조각
import { FAC } from '../data/factions.js';
import { side } from '../game/faction.js';
import { G, toast } from '../core/g.js';
import { inTown } from '../game/act.js';
export const own = f => `<span style="color:${FAC[f].c[2]}">${FAC[f].n}</span>`;
// 거점 깃발: 내 것은 금색, 우호는 초록, 적대는 붉은색. 우호 세력의 거점은 빼앗을 수 없다
export const sideTag = (o, reg) => {
  const [n, c] = side(o, reg);
  return `<span style="color:${c}">⚑ ${n}</span>`;
};
// 깃발 색의 뜻. 지도와 거점 창이 함께 쓴다. 중립도 빼앗을 수 있어 붉은색이다
export const flagKey = () => `<p class="dim fk"><span style="color:#ffd24a">⚑ 금색</span> 내 방파가 점령<br><span style="color:#7dff8a">⚑ 초록</span> 우호 세력이 점령(빼앗을 수 없음)<br><span style="color:#ff6a5a">⚑ 붉은색</span> 적대·중립 세력이 점령(빼앗을 수 있음)</p>`;
export const busy = () => {
  if (G.siege) {
    toast('공성전 중에는 할 수 없습니다', 'bad');
    return true;
  }
  if (G.trial) {
    toast('비무 중에는 할 수 없습니다', 'bad');
    return true;
  }
  if (G.p.dead) {
    toast('쓰러진 상태입니다', 'bad');
    return true;
  }
  return false;
};
// 마을 밖이면 알리고 true
export const away = () => {
  if (inTown()) return false;
  toast('마을에서만 할 수 있습니다', 'bad');
  return true;
};
