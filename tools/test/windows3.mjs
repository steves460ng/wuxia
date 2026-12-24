// 창 두 개 시험: node tools/test/play.mjs 390 800 1 windows1 x
const src=p=>p.url().includes('github.io')?'/wuxia/src':'/src';
const nw=async(c,u)=>{const p=await c.newPage();p.on('pageerror',e=>console.log('ERR2',e.stack.slice(0,300)));await p.goto(u);await p.waitForFunction("window.__ok",null,{timeout:40000});await p.evaluate(()=>{G.gfx.update=()=>{}});return p};
const mk=(p,name,ev)=>p.evaluate(([name,ev])=>{document.querySelector('[data-new]').click();const n=document.querySelector('#nm');n.value=name;n.dispatchEvent(new Event('input',{bubbles:true}));const h=document.querySelector('[data-h]');if((h.getAttribute('aria-checked')==='true')!==ev)h.click();document.querySelector('[data-make]').click()},[name,ev]);
const S=(p,i=0)=>p.evaluate(i=>{const s=JSON.parse(localStorage.getItem('wuxia.v1.slot'+i));return s&&[s.name,s.gold,s.lv]},i);
const go=(p,i=0)=>p.evaluate(i=>document.querySelector(`[data-go="${i}"]`).click(),i);
const V=p=>p.evaluate(()=>[!!document.querySelector('#stale'),G.paused,!!G.noSave]);
const ok=(n,c,x)=>console.log(c?'통과':'!!실패',n,JSON.stringify(x));
export default async(a,shot)=>{const c=a.context(),u=a.url();let s;await a.waitForFunction("window.__ok",null,{timeout:40000});await a.evaluate(()=>{G.gfx.update=()=>{}});const e=a;await mk(e,'다라',true);await e.waitForTimeout(300);
await e.evaluate(()=>{G.s.gold=777});await e.reload();await e.waitForFunction("window.__ok",null,{timeout:40000});s=await S(e,0);ok('혼자 새로고침해도 저장',s[1]>=777,s);await go(e,0);await e.waitForTimeout(400);await e.evaluate(async s=>{G.s.hard=true;(await import(s+'/game/player.js')).die(null)},src(e));ok('정상 죽음은 기록 삭제',await S(e,0)===null,await S(e,0));}
