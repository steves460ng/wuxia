// 지금 어떤 곳에 있는가. 맵의 종류마다 규칙이 어떻게 다른지를 이 표 하나에 적는다
// 새로운 종류의 맵이나 싸움을 더할 때는 여기에 한 줄을 더하고, 다른 파일에서는 mode()의 성질을 읽는다
// 성문, 옥좌, 비무 상대처럼 그 싸움에만 있는 일은 G.siege와 G.trial을 직접 본다
import FIGHT from '../config/fight.js';
import { G } from '../core/g.js';
//   roam  자유롭게 다닌다: 부적과 길 안내를 쓰고, 자동 사냥이 자리를 지키며 달아나고 마을에 다녀온다. 천하의 성도 움직인다
//   keep  여기서 게임을 닫으면 이 자리에서 이어 한다
//   crew  용병과 동행이 함께 다닌다
//   dots  맵에 들어설 때 걸려 있던 독이 남는다
//   seek  눈앞에 적이 없으면 찾아다닌다
//   wear  싸우면 장비가 닳는다
//   mortal 쓰러지면 창이 뜨고, 영생모드가 아니면 끝이다
//   lose  쓰러지면 경험치를 잃는다
//   mood  음악(없으면 마을과 들판, 쟁탈전에 따라 바뀐다), dmg 피해 배수(없으면 tempo.js의 사냥터 배수), sight 자동 사냥이 보는 거리(없으면 hunt.js의 SIGHT)
const OPEN = { roam: 1, keep: 1, crew: 1, dots: 1, seek: 1, wear: 1, mortal: 1, lose: 1 };
export const MODE = {
  field: { ...OPEN },
  dungeon: { ...OPEN, mood: 'dungeon' },
  siege: { n: '공성전', dots: 1, seek: 1, wear: 1, mortal: 1, mood: 'war', dmg: FIGHT.dmg.siege },
  arena: { n: '비무', mood: 'war', dmg: FIGHT.dmg.arena, sight: 32 },
};
export const mode = () => MODE[G.siege ? 'siege' : G.trial ? 'arena' : G.map?.type === 'dungeon' ? 'dungeon' : 'field'];
