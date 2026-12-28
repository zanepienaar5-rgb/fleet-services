importScripts('calc.js');
const nf=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'\u00a0'),MN='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),sd=d=>d===today()?'today':d===add(today(),1)?'tomorrow':`${+d.slice(8)} ${MN[+d.slice(5,7)-1]}`;
const lim=(p,t)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(Error('slow')),t))]);
async function ask(c,f,a){const r=await fetch(c.url.replace(/\/$/,'')+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:c.key,'Content-Type':'application/json'},body:JSON.stringify({k:c.k,...a})});if(!r.ok)throw Error(r.status);return r.json()}
// the words with the dates, worked out with the same sums as in the app
function words(D,x,Sm,Pl,Sc){const p=Pl.find(p=>p.m.id===x.m);if(!p||!p.cur)return x;const bk=p.bk&&p.bk>=today(),d=Sc.find(y=>y.p===p)?.d||p.est;return{...x,body:`Stands on ${nf(p.cur.h)}. ${nf(p.ty)} hour service at ${nf(p.nx)}. `+(bk?`Booked for ${sd(p.bk)}.`:p.left<-50?'It must go for service as soon as possible.':p.est?`Estimated day ${sd(d)}, last day ${sd(p.z)}.${p.left>50?' Book it now.':''}`:'Book it now.')}}
async function told(){let L=[],due;try{const c=await(await(await caches.open('svkey')).match('./svkey')).json(),r=await lim(ask(c,'mh_push_new',{ep:c.ep}),12000);L=r.msgs;due=r.due;
  if(L.some(x=>x.m))try{const b=await lim(ask(c,'mh_board',{have:0}),10000),D={machines:{},shifts:{},downs:{},meta:{}};for(const d of b.docs)if(D[d.kind]&&d.data)D[d.kind][d.id]=d.data;const S=Sums(D),P=Object.entries(D.machines).map(([id,m])=>S.plan({...m,id},D.meta['sv-'+id])),C=schedule(P);L=L.map(x=>x.m?words(D,x,S,P,C):x)}catch{}}catch{}
 if(!L.length)L=[{title:'Fleet Services',body:'Open the app to see which machines must go for service.'}];
 if(L.length>4)L=[{title:`${L.length} machines need a service`,body:L.map(x=>x.title).join('\n')}];
 for(const x of L)await self.registration.showNotification(x.title,{body:x.body,icon:'icon-192.png',badge:'icon-192.png',tag:'sv-'+(x.m||'all'),data:{m:x.m||''}});
 if(due!=null)try{await self.navigator.setAppBadge?.(due)}catch{}}
self.addEventListener('push',e=>e.waitUntil(told()));
self.addEventListener('notificationclick',e=>{e.notification.close();const m=e.notification.data?.m||'';e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const c=l.find(c=>c.url.startsWith(self.registration.scope));if(c){await c.focus();c.postMessage({m})}else await clients.openWindow('./'+(m?'?m='+m:''))}))});
const N='services-5',F=["./", "calc.js", "app.webmanifest", "icon-192.png", "config.js", "zp.png", "zp-night.webp", "zp-tr.webp", "zp-ex.webp", "zp-sy.webp", "zp-ex25.webp", "zp-ex18.webp", "zp-v01.webp", "zp-v02.webp", "zp-v04.webp", "zp-v08.webp", "zp-v09.webp", "zp-v11.webp", "zp-v12.webp", "zp-v54.webp", "zp-v55.webp", "zp-v58.webp", "zp-v85.webp", "zp-v86.webp", "zp-v104.webp", "zp-v105.webp", "zp-v109.webp"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(N).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==N&&x.startsWith('services-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(N).then(x=>x.put(u.pathname.endsWith('/')?'./':e.request,c))}return r}).catch(()=>caches.open(N).then(c=>c.match(e.request).then(r=>r||c.match('./')))))});
