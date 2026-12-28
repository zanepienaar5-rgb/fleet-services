// ---- the sums. Everything comes from the closing hours on the Fleet Hours board
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),add=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return iso(x)},gap=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5),today=()=>iso(new Date);
const TY=[4000,2000,1000,500],typeOf=(h,iv)=>TY.find(t=>t>=Math.min(iv,250)&&h%t===0&&t>=iv)||iv;
function Sums(D){const S=Object.entries(D.shifts).filter(([,s])=>s.rows?.length).map(([id,s])=>({id,date:id.slice(0,10),...s})).sort((a,b)=>a.id<b.id?-1:1),closed=D.meta.templates?.rep?.closed||[],shut=(m,d)=>closed.find(c=>c.d===m.dept&&d>=c.a&&d<=c.b),dayOnly=m=>/^TSF/.test(m.dept||''),has=new Set(S.map(s=>s.id));
 const cur=m=>{let r=null;for(const s of S)for(const q of s.rows)if(q.m===m.id)r={h:q.c,id:s.id};return r};
 const hrs=(m,id)=>{const s=D.shifts[id];return s?.rows?.length?s.rows.filter(q=>q.m===m.id).reduce((a,q)=>a+Math.max(0,q.c-q.o),0):null},downs=Object.values(D.downs);
 // average of the last 14 days it could work: closed days, off site days and days it stood broken all day do not count
 function avg(m){let d=S.at(-1)?.date,n=0,a=0,b=0,k=0;if(!d)return null;while(k++<75&&n<14){const D1=hrs(m,d+'-D'),N1=hrs(m,d+'-N'),full=has.has(d+'-D')&&(has.has(d+'-N')||dayOnly(m)&&(d<today()||has.has(d+'-N')));if(full&&!shut(m,d)&&D1!=null){const t=(D1||0)+(N1||0),dn=!t&&downs.some(x=>x.machine===m.id&&x.start<d+'T12:00'&&(!x.end||x.end>add(d,1)+'T00:00'));if(!dn){n++;a+=D1||0;b+=N1||0}}d=add(d,-1)}return n?{n,day:a/n,night:b/n,all:(a+b)/n}:null}
 function plan(m,sv={}){const iv=+sv.iv||500,log=[...(sv.log||[])].sort((a,b)=>a.d<b.d?1:-1),last=log[0]||null,c=cur(m),A=avg(m),h=c?.h??0;
  // services fall on fixed marks of the hour meter (500, 1000, 1500 ...). The next one is the last mark within reach of the service before
  // 'a' is the mark that the last service was for. The hour meter at that service is only history
  let nx=sv.nx?.h?+sv.nx.h:last?.a?+last.a+iv:last?.h!=null?Math.floor((+last.h+iv*1.25)/iv)*iv:Math.ceil((h||1)/iv)*iv;if(!sv.nx?.h&&!last?.a&&last?.h!=null&&nx<=+last.h)nx+=iv;
  const ty=+sv.nx?.t||typeOf(nx,iv),left=nx-h,open=downs.some(x=>x.machine===m.id&&!x.end&&!x.done);
  // the day on which r more hours will be worked; '' when that cannot be said
  const live=c&&!m.off&&A?.all>.2,from=c?(c.id.endsWith('N')||dayOnly(m)?add(c.id.slice(0,10),1):c.id.slice(0,10)):'',half=c?.id.endsWith('D')&&!dayOnly(m);
  const when=r=>{if(!live)return'';if(r<=0)return today();let d=from,g=0;while(g++<900){if(!shut(m,d)){r-=g===1&&half?A.night:A.all;if(r<=0)break}d=add(d,1)}return d<today()?today():d};
  // where the hour meter will stand at the end of a day
  const at=day=>{if(!live)return null;let d=from,x=h,g=0;while(d<=day&&g++<900){if(!shut(m,d))x+=g===1&&half?A.night:A.all;d=add(d,1)}return Math.round(x)};
  // the rule: book it 100 hours before, do it from 50 hours before to 50 hours after, never later
  const est=when(left),book=when(left-100),a=when(left-50),z=left<-50?'':when(left+50);
 const bk=sv.book?.d||'',days=est?gap(today(),est):null,st=m.off?'off':left<-50?'late':left<=50?'now':left<=100?'book':'ok';return{m,at,book,a,z,when,sv,iv,last,log,cur:c,avg:A,nx,ty,left,est,bk,st,days,open,shut:shut(m,today()),used:Math.max(0,Math.min(1,1-left/iv))}}
 // all the machines of a department together, day and night, over the last 14 days it was open
 function dept(n,L){const m0={dept:n};let d=S.at(-1)?.date,k=0,t=[];while(d&&k++<75&&t.length<14){if(!shut(m0,d)&&has.has(d+'-D')&&(has.has(d+'-N')||dayOnly(m0)))t.push([L.reduce((a,m)=>a+(hrs(m,d+'-D')||0),0),L.reduce((a,m)=>a+(hrs(m,d+'-N')||0),0),L.filter(m=>(hrs(m,d+'-D')||0)+(hrs(m,d+'-N')||0)>0).length]);d=add(d,-1)}const q=i=>t.length?t.reduce((a,x)=>a+x[i],0)/t.length:0;return{n:t.length,day:q(0),night:q(1),all:q(0)+q(1),work:q(2),shut:shut(m0,today())}}
 return{S,cur,avg,plan,dept,upto:S.at(-1)?.id||''}}
// what the reports say about a service that is not in here yet
function said(D,id,after){const o=[],ok=t=>/\bservice\b/i.test(t)&&/\b(done|finished|completed|klaar|gedoen)\b/i.test(t)&&!/fire|service brake|to be done|not done|spot check/i.test(t);for(const[i,s]of Object.entries(D.shifts))if(i.slice(0,10)>after)for(const l of String(s.priv?.notes?.[id]||'').split('\n'))if(ok(l))o.push({d:i.slice(0,10),t:l.trim()});for(const x of Object.values(D.downs))if(x.machine===id&&x.start.slice(0,10)>after){const t=[x.what,x.work].filter(Boolean).join('. ');if(ok(t)&&/^service|service done/i.test(t))o.push({d:(x.end||x.start).slice(0,10),t})}return o.sort((a,b)=>a.d<b.d?1:-1)[0]||null}

// one day for each service: as close to its mark as possible, inside the 50 hours, and not two machines of one department on a day if there is another day
function schedule(P){const T=today(),busy={},key=(p,d)=>p.m.dept+d,o=[];const L=P.filter(p=>p.st!=='off'&&(p.bk||p.est));for(const p of L)if(p.bk&&p.bk>=T){busy[key(p,p.bk)]=1;o.push({p,d:p.bk,b:1})}
 for(const p of L.filter(p=>!(p.bk&&p.bk>=T)).sort((a,b)=>(a.z||'')<(b.z||'')?-1:1)){if(p.st==='late'){o.push({p,d:T,late:1});continue}const W=[];for(let d=p.a<T?T:p.a;d<=p.z&&W.length<40;d=add(d,1))W.push(d);W.sort((x,y)=>Math.abs(gap(p.est,x))-Math.abs(gap(p.est,y))||(x<y?-1:1));const d=W.find(d=>!busy[key(p,d)])||W[0]||p.est;busy[key(p,d)]=1;o.push({p,d})}
 return o.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.p.left-b.p.left)}
