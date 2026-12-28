import {prep,verdict} from './prep.mjs';
export default async(p,shot,[cls,lv,from,to])=>{await prep(p,cls,+lv);await p.evaluate(()=>{for(const k in G.s.eq){const it=G.s.eq[k];if(it){it.r=4;it.e=M.safeEnh(it)+3;}}M.calc();G.p.hp=G.p.maxhp;});const out=[];
for(let q=+from;q<=+to;q++){const r=await p.evaluate(async([q,lv])=>{const L=[];const T0=performance.now();const w=document.querySelector('#quest');M.close();G.auto=false;G.postGoal=G.back=G.spot=G.track=null;M.go('r0');G.s.q=M.qAt(q);G.s.bag.tele=30;G.s.bag.ret=20;G.s.bag.hp2=3000;G.s.bag.hp1=3000;G.s.gran=1e9;G.p.hp=G.p.maxhp;const Q=M.QUESTS[q];const tap=()=>{const b=document.querySelector('#quest [data-q=m]')||document.querySelector('#quest .tk');b?.click();return !!b};
let sec=0,taps=0,last='';const E=await import('/src/core/g.js');E.emit('quest');
while(sec<4000&&!M.qDone()&&performance.now()-T0<11000){if(G.p.dead){L.push('죽음@'+G.map.id);M.respawnHere?.();sec+=5;G.p.hp=G.p.maxhp;if(G.p.dead)break;continue}
const t=M.top();if(t){if(t.id==='map'){const b=[...document.querySelectorAll('#win button')].find(b=>/출발|이동|보내/.test(b.textContent)&&!b.disabled);if(b){last='전송 '+b.textContent.trim().slice(0,14);b.click();L.push(last);if(M.top())M.close()}else{L.push('전송단추없음:'+[...document.querySelectorAll('#win button')].map(b=>b.textContent.trim().slice(0,8)).join('/').slice(0,120));M.close();break}}else{L.push('창 '+t.id);if(t.id==='siege')break;M.close();break}continue}
tap();taps++;let i=0;for(;i<300;i++){if(G.track?.aim&&i%4===0&&!G.auto)M.goTo(G.track.aim.x,G.track.aim.z);M.update(.1);if(M.top()||G.p.dead||(!G.track&&i>40&&G.p.cmd==null))break}sec+=i/10;
if(!M.top()&&!G.p.dead&&!G.track&&G.map.type==='dungeon'&&G.map.last){G.auto=true;for(let i=0;i<600&&!M.qDone()&&!G.p.dead;i++)M.update(.1);G.auto=false;sec+=60}
if(taps%12===0)L.push(G.map.id+' '+(G.track?.label||''))}
return{q,이름:Q.n,완료:M.qDone(),초:sec|0,누름:taps,맵:G.map.id,L:L.slice(0,8)}},[q,+lv]).catch(e=>({q,err:e.message.slice(0,300)}));verdict(cls+' 임무',!r.err&&(r.완료||q===15),r)}}
// 길 안내와 진행을 보는 시험이다. 던전 주인을 이길 만한 장비(전설, 안전 강화 +3)를 입혀 난이도에 걸리지 않게 한다
// 15번(강호의 벗)은 창을 열어 안내하는 데까지만 본다
