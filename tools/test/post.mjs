// 거점 지키기와 다른 상황 겹치기
import {prep} from './prep.mjs';
export default async(p,shot,[cls])=>{await prep(p,cls,25,1);await p.evaluate(async()=>{Object.assign(M,await import('/src/game/tower.js'),{F:await import('/src/game/faction.js')});window.S0=(reg=0,i=1,flee='none',hold=true)=>{const s=G.s;s.prof.forEach(x=>{x.hold=hold;x.flee=flee;x.when='hand'});s.posts[reg].forEach((d,k)=>{d.o=k===i?'player':M.REGIONS[reg].dem[0];d.g=0});M.go('r'+reg);G.p.hp=G.p.maxhp;const P=G.map.posts[i];[G.p.x,G.p.z]=G.map.near(P.x,P.z,2);G.auto=true;return P};window.R=n=>{for(let i=0;i<n*20;i++)M.update(.05)};window.DD=P=>Math.hypot(G.p.x-P.x,G.p.z-P.z).toFixed(1)});
const t=async(n,f)=>{try{console.log(n,'→',await p.evaluate(f))}catch(e){console.log(n,'!! ',e.message.slice(0,200))}};
await t('자동으로 맡음',()=>{const P=S0();R(3);return [G.postGoal,DD(P)]});
await t('순간이동 부적',()=>{const P=S0();R(2);M.useItem('tele');R(1);const a=DD(P);R(12);return [a,DD(P),G.postGoal]});
await t('귀환 부적',()=>{const P=S0();R(2);M.useItem('ret');R(4);const a=DD(P);R(12);return [a,DD(P),G.postGoal]});
await t('자동 껐다 켬',()=>{const P=S0();R(2);G.auto=false;R(1);G.input.x=1;R(4);G.input.x=0;const a=DD(P);R(1);G.auto=true;R(8);return [a,DD(P),G.postGoal]});
await t('조금 걸어감',()=>{const P=S0();R(2);G.input.x=1;R(1);G.input.x=0;const a=DD(P);R(8);return [a,DD(P),G.postGoal]});
await t('죽고 부활',()=>{const P=S0();R(2);M.die(G.ents.find(e=>M.alive(e)&&e.kind==='mob'));R(2);const a=[G.p.dead,G.postGoal];M.revive(G.map.town.x,G.map.town.z);G.auto=true;R(15);return [a,DD(P),G.postGoal,G.p.dead]});
await t('위급 순간이동',()=>{const P=S0(0,1,'tele');R(1);G.p.hp=G.p.maxhp*.1;const e=G.ents.find(e=>M.alive(e)&&M.foe(G.p,e)&&!e.post);[e.x,e.z]=[G.p.x+1,G.p.z];e.tgt=G.p;R(1);const a=[DD(P),G.p.rest];R(40);return [a,DD(P),G.postGoal]});
await t('위급 귀환',()=>{const P=S0(0,1,'ret');R(1);G.p.hp=G.p.maxhp*.1;const e=G.ents.find(e=>M.alive(e)&&M.foe(G.p,e)&&!e.post);[e.x,e.z]=[G.p.x+1,G.p.z];e.tgt=G.p;R(1);const a=DD(P);R(30);return [a,DD(P),G.postGoal]});
await t('다른 지역으로',()=>{S0();R(2);M.go('r1');const a=G.postGoal;R(10);return [a,G.postGoal,G.map.id]});
await t('던전',()=>{S0();R(2);M.go('d0_0');R(20);return [G.postGoal,G.map.id,G.s.cnt.kill]});
await t('공성전',()=>{const P=S0();R(2);G.s.gold=1e7;M.startSiege(0,'atk',G.s.castle[0].o,2);const a=G.postGoal;R(60);const d=G.siege?.t;const g=G.siege?.gates?.map(x=>(x.hp/x.maxhp).toFixed(2));M.endSiege(false,1);R(5);return [a,d,g,G.map.id,G.postGoal,G.auto]});
await t('비무대',()=>{S0();R(2);M.startTrial?.(1);R(30);return [G.map.id,!!G.trial,G.postGoal]});
await t('빼앗김 뒤 되찾기',()=>{if(G.trial)M.leaveTrial();const P=S0();R(2);M.setPost(1,'hyeol');const a=G.postGoal;let k=0;while(k<200&&G.s.posts[0][1].o!=='player'){R(1);k++}return [a,k+'초',G.s.posts[0][1].o]});
await t('우호 세력이 빼앗음',()=>{const P=S0();R(2);G.s.rep.sorim=3000;M.setPost(1,'sorim');R(20);return [G.postGoal,DD(P)]});
await t('옆 거점 전쟁',()=>{const P=S0();R(2);M.startWar(0,'sorim');R(60);return [G.postGoal,DD(P)]});
await t('우두머리가 옆에',()=>{const P=S0();const b=G.ents.find(e=>e.rank===2);b.lv=20;[b.x,b.z]=[P.x+5,P.z];b.tgt=G.p;R(20);return [DD(P),M.alive(b),G.p.dead]});
await t('저장 뒤 이어하기',async()=>{const m=await import('/src/game/save.js');S0();m.save();const k=Object.keys(localStorage).filter(k=>/slot/.test(k));return JSON.parse(localStorage[k[0]])?.prof?.[0]?.hold??'키 확인'});}
