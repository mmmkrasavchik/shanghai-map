(()=>{
const el=document.getElementById('off');
const say=(t,ok)=>{el.textContent=t;el.classList.toggle('ok',!!ok)};
if(!('serviceWorker' in navigator)||!window.caches){say('Офлайн недоступен в этом браузере');return}
const base=new URL('./',location.href).href,abs=p=>new URL(p,base).href,ACTIVE=abs('__active');
const get=async(u,ms)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),ms);
 try{const r=await fetch(u,{cache:'no-store',signal:a.signal});if(!r.ok)throw Error(r.status);return await r.blob()}finally{clearTimeout(t)}};
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',jpg:'image/jpeg',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'};
let busy=false,last=0;
const V=window.MAPV||0,READY='✓ Офлайн · v'+V;
const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,12);
const ready=n=>{if(n&&n!==V){say('Готова v'+n+' · нажмите, чтобы открыть');el.onclick=()=>location.reload()}else say(READY,true)};
async function sync(){
 if(busy)return;busy=true;last=Date.now();el.onclick=null;
 let c,old=null;
 try{
  c=await caches.open('sh-map');
  const a=await c.match(ACTIVE);old=a?await a.json():null;
  // телефон мог удалить часть файлов — проверяем, что всё на месте
  if(old){const have=new Set((await c.keys()).map(r=>r.url));
   if(Object.entries(old.files).some(([p,f])=>!have.has(abs(p+'?h='+f[0]))))old=null}
  if(old)ready(old.n);else say('Сохраняю для офлайна…');
  await navigator.serviceWorker.register('sw.js');
  let m;
  try{m=JSON.parse(await(await get(abs('files.json?dl=1'),15000)).text())}
  catch(e){if(old)return;throw e}
  if(old&&old.version===m.version)return;
  const have=new Set((await c.keys()).map(r=>r.url));
  const all=Object.entries(m.files),todo=all.filter(([p,f])=>!have.has(abs(p+'?h='+f[0])));
  const total=all.reduce((s,x)=>s+x[1][1],0);let done=total-todo.reduce((s,x)=>s+x[1][1],0);
  const word=old?'Обновляю до v'+m.n:'Сохраняю для офлайна';
  const show=()=>say(word+': '+Math.min(99,Math.floor(done/total*100))+'%');show();
  let i=0,failed=0;
  await Promise.all([0,1,2,3].map(async()=>{while(i<todo.length){const [p,f]=todo[i++];let ok=false;
   for(let n=0;n<3&&!ok;n++){try{
    const b=await get(abs(p+'?dl='+f[0]),60000);if(b.size!==f[1]||await hash(b)!==f[0])throw Error('stale');
    await c.put(abs(p+'?h='+f[0]),new Response(b,{headers:{'Content-Type':TYPES[p.split('.').pop()]||'application/octet-stream'}}));ok=true}catch(e){if(e.name==='QuotaExceededError')break}}
   if(ok){done+=f[1];show()}else failed++}}));
  if(failed)throw Error('failed '+failed);
  await c.put(ACTIVE,new Response(JSON.stringify(m)));
  const keep=new Set(all.map(([p,f])=>abs(p+'?h='+f[0])).concat(ACTIVE));
  for(const r of await c.keys())if(!keep.has(r.url))await c.delete(r);
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  ready(m.n);
 }catch(e){
  if(old)ready(old.n);
  else{say('Не сохранено · нажмите, чтобы повторить');el.onclick=sync}
 }finally{busy=false}
}
sync();addEventListener('online',sync);
// карту вернули на экран из фона — проверяем обновления, но не чаще раза в минуту
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>60000)sync()});
})();
