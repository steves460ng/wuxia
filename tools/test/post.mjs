// 거점 지키기와 다른 상황 겹치기
import {prep,verdict} from './prep.mjs';
export default async(p,shot,[cls])=>{await prep(p,cls,25,1);await p.evaluate(async()=>{Object.assign(M,await import('/src/game/tower.js'),{F:await import('/src/game/faction.js')});window.S0=(reg=0,i=1,flee='none',hold=true)=>{const s=G.s;s.prof.forEach(x=>{x.hold=hold;x.flee=flee;x.when='hand'});s.posts[reg].forEach((d,k)=>{d.o=k===i?'player':M.REGIONS[reg].dem[0];d.g=0});M.go('r'+reg);G.p.hp=G.p.maxhp;const P=G.map.posts[i];M.place(G.p,...G.map.near(P.x,P.z,2));G.spot=null;G.auto=true;return P};window.R=n=>{for(let i=0;i<n*20;i++)M.update(.05)};window.DD=P=>Math.hypot(G.p.x-P.x,G.p.z-P.z).toFixed(1)});
const at=x=>x<14/* 거점을 맡은 동안 쫓는 거리는 13칸까지다 */,t=async(n,f,ok)=>{try{const r=await p.evaluate(f);verdict(n,ok(r),r)}catch(e){console.log(n,'!! ',e.message.slice(0,200))}};
await t('자동으로 맡음',()=>{const P=S0();R(3);return [G.postGoal,DD(P)]},r=>r[0]===1&&at(r[1]));
await t('순간이동 부적',()=>{const P=S0();R(2);M.useItem('tele');R(1);const a=DD(P);R(30);return [a,DD(P),G.postGoal]},r=>r[2]===1&&at(r[1]));
await t('귀환 부적',()=>{const P=S0();R(2);M.useItem('ret');R(4);const a=DD(P);R(12);return [a,DD(P),G.postGoal]},r=>r[0]>100);
await t('자동 껐다 켬',()=>{const P=S0();R(2);G.auto=false;R(1);G.input.x=1;R(4);G.input.x=0;const a=DD(P);R(1);G.auto=true;R(8);return [a,DD(P),G.postGoal]},r=>r[2]===1&&at(r[1]));
await t('조금 걸어감',()=>{const P=S0();R(2);G.input.x=1;R(1);G.input.x=0;const a=DD(P);R(8);return [a,DD(P),G.postGoal]},r=>r[2]===1&&at(r[1]));
await t('죽고 부활',()=>{const P=S0();R(2);M.die(G.ents.find(e=>M.alive(e)&&e.kind==='mob'));R(2);const a=[G.p.dead,G.postGoal];M.revive(G.map.town.x,G.map.town.z);G.auto=true;R(15);return [a,DD(P),G.postGoal,G.p.dead]},r=>r[0][0]===true&&!r[3]);
await t('위급 순간이동',()=>{const P=S0(0,1,'tele');R(1);G.p.hp=G.p.maxhp*.1;const e=G.ents.find(e=>M.alive(e)&&M.foe(G.p,e)&&!e.post);M.place(e,G.p.x+1,G.p.z);e.home={x:e.x,z:e.z};/* 집이 멀면 바로 돌아가 버린다 */e.tgt=G.p;R(1);const a=[DD(P),G.p.rest];R(40);return [a,DD(P),G.postGoal]},r=>r[2]===1&&at(r[1]));
await t('위급 귀환',()=>{const P=S0(0,1,'ret');R(1);G.p.hp=G.p.maxhp*.1;const e=G.ents.find(e=>M.alive(e)&&M.foe(G.p,e)&&!e.post);M.place(e,G.p.x+1,G.p.z);e.home={x:e.x,z:e.z};/* 집이 멀면 바로 돌아가 버린다 */e.tgt=G.p;R(1);const a=DD(P);R(30);return [a,DD(P),G.postGoal]},r=>r[0]>100&&r[2]===1&&at(r[1]));
await t('다른 지역으로',()=>{S0();R(2);M.go('r1');const a=G.postGoal;R(10);return [a,G.postGoal,G.map.id]},r=>r[0]===null&&r[2]==='r1');
await t('던전',()=>{S0();R(2);M.go('d0_0');R(20);return [G.postGoal,G.map.id,G.s.cnt.kill]},r=>r[0]===null&&r[1]==='d0_0');
await t('공성전',()=>{const P=S0();R(2);G.s.gran=1e12;M.startSiege(0,'atk',G.s.castle[0].o,2);const a=G.postGoal;R(60);const d=G.siege?.t;const g=G.siege?.gates?.map(x=>(x.hp/x.maxhp).toFixed(2));M.endSiege(false,1);M.leaveSiege();M.close();R(5);return [a,d,g,G.map.id,G.postGoal,G.auto]},r=>r[0]===null&&r[1]>0&&r[2].length===2&&r[3]==='r0');
await t('비무대',()=>{S0();R(2);M.startTrial?.(1);R(30);return [G.map.id,!!G.trial,G.postGoal]},r=>/^a/.test(r[0])&&r[2]===null);
await t('빼앗김 뒤 되찾기',()=>{if(G.trial)M.leaveTrial();const P=S0();R(2);M.setPost(1,'hyeol');const a=G.postGoal;let k=0;while(k<200&&G.s.posts[0][1].o!=='player'){R(1);k++}return [a,k+'초',G.s.posts[0][1].o]},r=>r[2]==='player');
await t('우호 세력이 빼앗음',()=>{const P=S0();R(2);G.s.rep.sorim=3000;M.setPost(1,'sorim');R(20);return [G.postGoal,DD(P)]},r=>r[0]===null);
await t('옆 거점 전쟁',()=>{const P=S0();R(2);M.startWar(0,'sorim');R(60);return [G.postGoal,DD(P)]},r=>r[0]===1&&at(r[1]));
await t('우두머리가 옆에',()=>{const P=S0();const b=G.ents.find(e=>e.rank===2);b.lv=20;M.place(b,P.x+5,P.z);b.tgt=G.p;R(20);return [DD(P),M.alive(b),G.p.dead]},r=>at(r[0])&&!r[2]);
await t('사냥하다 지나가는 내 거점에 붙잡히지 않는다',()=>{const P=S0();G.auto=true;G.spot={m:'r0',x:P.x+20,z:P.z};G.postGoal=null;R(.2);return [G.postGoal]},r=>r[0]===null);
await t('끄면 거점을 빼앗고 떠난다',()=>{const P=S0(0,1,'none',false);const s=G.s;s.lv=60;M.calc();G.p.hp=G.p.maxhp;M.setPost(1,'bae');G.postGoal=1;let k=0;while(k<90&&s.posts[0][1].o!=='player'){R(1);k++}const o=s.posts[0][1].o;let d=0;for(let i=0;i<60;i++){R(1);d=Math.max(d,+DD(P))}return [o,G.postGoal,d]},r=>r[0]==='player'&&r[1]===null&&r[2]>14);
await t('우호 거점은 빼앗지 않는다',()=>{const P=S0();const s=G.s;for(const f in s.rep)s.rep[f]=0;s.rep.sorim=600;s.castle[0].o='bae';M.setPost(1,'sorim');M.place(G.p,...G.map.near(P.x,P.z,2));G.postGoal=1;let d=0;for(let i=0;i<30;i++){R(1);d+=s.posts[0][1].o!=='sorim'}return [s.posts[0][1].o,G.postGoal,d]},r=>r[0]==='sorim'&&r[2]===0);
await t('저장 뒤 이어하기',async()=>{const m=await import('/src/game/save.js');S0();m.save();const k=Object.keys(localStorage).filter(k=>/slot/.test(k));return JSON.parse(localStorage[k[0]])?.prof?.[0]?.hold??'키 확인'},r=>r===true);}
