import {prep} from './prep.mjs';
export default async(p,shot,[tag])=>{await prep(p,'paeng',12,1);const run=(n,f)=>p.evaluate(f).then(x=>console.log(n,JSON.stringify(x))).catch(e=>console.log(n,'!!',e.message.slice(0,300)));
await p.evaluate(async()=>{window.D=(a,b)=>+Math.hypot(a.x-b.x,a.z-b.z).toFixed(1);window.st=n=>{for(let i=0;i<n*10;i++){G.p.hp=Math.max(G.p.hp,G.p.maxhp*.5);M.update(.1)}};window.R=()=>({auto:G.auto,마을:M.inTown(),추적:G.track?.label,화살표:G.track?.aim?.d});window.hunt=m=>{M.close();G.auto=false;G.back=G.spot=G.track=G.postGoal=null;G.sup=0;M.go(m);const q=G.map.packs.find(q=>!q.boss&&q.ms?.length&&q.ms.every(m=>m.lv<=G.s.lv));[G.p.x,G.p.z]=G.map.near(q.x+5,q.z,3);G.auto=true;st(5)}});
await run('자동 켠 채 귀환 부적',()=>{hunt('r0');const a=G.auto,sp={...G.spot};M.useItem('ret');const s={x:G.p.x,z:G.p.z};st(30);return{전:a,...R(),움직임:D(G.p,s)}});
await run('임무로 마을 안내 뒤',()=>{hunt('r0');const T=G.map.town;G.p.cmd=null;const s0=G.map.near(T.x,T.z+5,1);M.travelTo(...s0);st(20);return{...R(),움직임:D(G.p,{x:s0[0],z:s0[1]})}});
await run('던전에서 귀환',()=>{hunt('d0_0');M.useItem('ret');st(20);return R()});
await p.evaluate(()=>{G.paused=false;G.track=null});await p.locator('#auto').tap();await p.waitForTimeout(900);await run('마을에서 자동 누름',()=>R());await shot(tag+'.png');
await run('화살표 따라가서 켬',()=>{G.paused=true;let i=0;for(;i<900&&G.track?.aim;i++){if(i%4===0)M.goTo(G.track.aim.x,G.track.aim.z);M.update(.1)}document.querySelector('#auto').click();const r=R();const k=G.s.cnt.kill;st(60);return{초:i/10,...r,처치:G.s.cnt.kill-k,뒤:G.auto}});
await run('첫 임무 마을에서 누름',()=>{G.auto=false;M.go('r0');G.track=null;G.s.q={i:0,c:0};document.querySelector('[data-q=m]')?.click();return R()});
await run('심부름',()=>{hunt('r0');G.time+=700;Object.values(G.s.eq).find(Boolean).du=3;const sp={...G.spot};st(20);return{...R(),자리:D(G.spot||{x:0,z:0},sp)}});
await run('쫓겨 옴',()=>{hunt('r0');G.time+=2000;const sp={...G.spot},e=G.ents.find(e=>e.kind==='mob'&&e.hp>0&&D(e,G.p)<20);e.tgt=G.p;G.p.hp=G.p.maxhp*.1;M.update(.1);M.update(.1);M.update(.1);M.update(.1);const m=[M.inTown(),!!G.back];st(90);return[m,R(),D(G.p,sp)]});
await run('마을 옆 자리 10분',()=>{hunt('r0');const T=G.map.town;let b=G.map.packs.filter(q=>!q.boss).sort((a,b)=>D(a,T)-D(b,T))[0];[G.p.x,G.p.z]=G.map.near(b.x,b.z,2);G.spot=null;const k=G.s.cnt.kill;st(600);return{...R(),무리거리:D(b,T),처치:G.s.cnt.kill-k}});}
