// 창 두 개 시험: node tools/test/play.mjs 390 800 1 windows1 x
const src=p=>p.url().includes('github.io')?'/wuxia/src':'/src';
const nw=async(c,u)=>{const p=await c.newPage();p.on('pageerror',e=>console.log('ERR2',e.stack.slice(0,300)));await p.goto(u);await p.waitForFunction("window.__ok",null,{timeout:40000});return p};
const mk=(p,name,ev)=>p.evaluate(([name,ev])=>{document.querySelector('[data-new]').click();const n=document.querySelector('#nm');n.value=name;n.dispatchEvent(new Event('input',{bubbles:true}));const h=document.querySelector('[data-h]');if((h.getAttribute('aria-checked')==='true')!==ev)h.click();document.querySelector('[data-make]').click()},[name,ev]);
const S=(p,i=0)=>p.evaluate(i=>{const s=JSON.parse(localStorage.getItem('wuxia.v1.slot'+i));return s&&[s.name,s.gold,s.lv]},i);
const go=(p,i=0)=>p.evaluate(i=>document.querySelector(`[data-go="${i}"]`).click(),i);
const V=p=>p.evaluate(()=>[!!document.querySelector('#stale'),G.paused,!!G.noSave]);
const ok=(n,c,x)=>console.log(c?'통과':'!!실패',n,JSON.stringify(x));
export default async(a,shot,[tag])=>{const c=a.context(),u=a.url();const sv=p=>p.evaluate(async s=>{(await import(s+'/game/save.js')).save()},src(p));
await a.waitForFunction("window.__ok",null,{timeout:40000});await mk(a,'가나',false);await a.evaluate(()=>{G.s.gold=1111});
const b=await nw(c,u);await b.waitForTimeout(400);let s=await S(b);ok('새 창을 열면 먼저 창이 즉시 저장',s[1]>=1111,s);
await go(b);await a.waitForTimeout(500);ok('먼저 연 창 멈춤',(await V(a)).join()==='true,true,true',await V(a));ok('나중 창 정상',(await V(b)).join()==='false,false,false',await V(b));
await a.bringToFront();await shot(tag+'.png');
await b.evaluate(()=>{G.s.gold=9999;G.s.lv=7});await sv(b);
await a.evaluate(()=>{G.s.gold=5});await sv(a);await a.evaluate(()=>{dispatchEvent(new Event('pagehide'));document.dispatchEvent(new Event('visibilitychange'))});s=await S(a);ok('먼저 창이 덮어쓰지 못함',s[1]>=9999&&s[2]===7,s);
await a.evaluate(async s=>{const m=await import(s+'/game/player.js');G.p.dead=false;m.die(null)},src(a));s=await S(a);const n=await a.evaluate(()=>(localStorage.getItem('wuxia.v1.corpses')||'[]'));ok('먼저 창에서 죽어도 기록 유지',!!s&&n==='[]',[s,n]);
await b.evaluate(()=>{const s=JSON.parse(localStorage.getItem('wuxia.v1.slot0'));s.gold=3;window.__x=JSON.stringify(s)});
await a.evaluate(()=>{const s=JSON.parse(localStorage.getItem('wuxia.v1.slot0'));s.gold=3;localStorage.setItem('wuxia.v1.slot0',JSON.stringify(s))});await b.waitForTimeout(400);s=await S(b);ok('옛 판 창이 덮어써도 복구',s[1]>=9999,s);
await a.locator('#stale button').click();await a.waitForTimeout(500);await a.waitForFunction("window.__ok",null,{timeout:40000});await go(a);await a.waitForTimeout(500);ok('먼저 창으로 되돌아오기',!(await V(a))[0]&&(await V(b))[0]&&await a.evaluate(()=>G.s.gold>=9999&&G.s.lv===7),[await V(a),await V(b)]);
const d=await nw(c,u);await d.waitForTimeout(300);
const e=await nw(c,u);await d.evaluate(()=>{document.querySelector('[data-new]').click()});await mk(e,'다라',true);await e.waitForTimeout(500);ok('다른 인물은 함께 가능',!(await V(a))[0]&&!(await V(e))[0],[await V(a),await V(e)]);
await d.evaluate(()=>{const n=document.querySelector('#nm');n.value='마바';n.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-make]').click()});await d.waitForTimeout(300);s=await S(d,1);ok('같은 빈 자리에 만들어도 안 덮음',s[0]==='다라',s);
await d.evaluate(()=>{document.querySelector('[data-del="0"]').click();document.querySelector('[data-dely]').click()});await a.waitForTimeout(900);await a.waitForFunction("window.__ok",null,{timeout:40000});ok('지운 인물 되살아나지 않음',await S(d,0)===null,await S(d,0));
await e.evaluate(()=>{G.s.gold=777});await e.reload();await e.waitForFunction("window.__ok",null,{timeout:40000});s=await S(e,1);ok('혼자 새로고침해도 저장',s[1]>=777,s);await go(e,1);await e.waitForTimeout(400);await e.evaluate(async s=>{G.s.hard=true;(await import(s+'/game/player.js')).die(null)},src(e));ok('정상 죽음은 기록 삭제',await S(e,1)===null,await S(e,1));}
