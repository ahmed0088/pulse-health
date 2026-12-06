// Pulse v0.2 - simple Whoop coach. Whoop data -> own local DB (survives Whoop subscription ending). Rules engine + learning from your history.
const VERSION='0.2.0';
const $=s=>document.querySelector(s), app=$('#app');
const DB={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('pulse.'+k))??d}catch{return d}},set:(k,v)=>localStorage.setItem('pulse.'+k,JSON.stringify(v))};
const D0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DEF={name:'Ahmed',wake:'06:30',water:3000,protein:140,ntfy:'',goal:'Lean bulk'};
const P=()=>({...DEF,...DB.get('profile',{})});
let W=null,tab='today',pre=null;
const zone=r=>r==null?'y':r>=67?'g':r>=34?'y':'r';
const zname={g:'Green',y:'Yellow',r:'Red'};
const col=z=>({g:'#34f0a1',y:'#ffc94d',r:'#ff5a6a'}[z]);
// ---------- data ----------
async function load(){
  let fresh=null;try{fresh=await (await fetch('whoop.json?'+Date.now())).json()}catch{}
  const hist=DB.get('hist',{});
  if(fresh){W=fresh;const d=(fresh.updated||'').slice(0,10)||D0();hist[d]={...hist[d],...pick(fresh)};
    (fresh.history||[]).forEach(h=>{hist[h.d]={...hist[h.d],...h}});DB.set('hist',hist)}
  const m=DB.get('manual',null);if(m&&(!W||new Date(m.data.updated)>new Date(W.updated||0))){W={...(W||{}),...m.data,source:'manual'};hist[D0()]={...hist[D0()],...pick(W)};DB.set('hist',hist)}
  if(!W)W=DB.get('lastW',null);else DB.set('lastW',W);
  render();alerts();
}
const pick=w=>({d:(w.updated||D0()).slice(0,10),recovery:w.recovery,strain:w.strain,sleepHours:w.sleepHours,sleepNeededHours:w.sleepNeededHours,sleepPerformance:w.sleepPerformance,hrv:w.hrv,rhr:w.rhr});
// ---------- coach ----------
const SPLIT={1:'Push',2:'Pull',3:'Legs',4:'Push',5:'Pull',6:'Legs',0:'Rest'};
const LIFTS={
 Push:[['Bench press','4 x 6-8'],['Incline dumbbell press','3 x 8-10'],['Overhead press','3 x 8'],['Lateral raises','4 x 12-15'],['Triceps pushdown','3 x 10-12']],
 Pull:[['Pull-ups or lat pulldown','4 x 6-10'],['Barbell row','4 x 8'],['Seated cable row','3 x 10-12'],['Rear delts','3 x 15'],['Biceps curls','3 x 10-12']],
 Legs:[['Squat','4 x 6-8'],['Romanian deadlift','3 x 8-10'],['Leg press','3 x 10-12'],['Leg curl','3 x 12'],['Calf raise','4 x 12-15']]};
function plan(w,date=new Date()){
  const z=zone(w?.recovery),day=SPLIT[date.getDay()];
  if(day==='Rest')return{z,title:'Rest and recover',sub:'Walk 30 min, stretch 10 min.',list:[['Walk','30 min'],['Mobility','10 min']],day};
  if(z==='r')return{z,title:'Easy day',sub:'Recovery is low. Skip the planned '+day+' session.',list:[['Walk','30-40 min'],['Mobility / stretching','15 min'],['Early night','in bed by '+bed(w)]],day};
  const L=LIFTS[day].map(([n,s])=>{if(z==='y'){const m=s.match(/^(\d) x (.*)$/);return[n,(Math.max(2,+m[1]-1))+' x '+m[2]]}return[n,s]});
  return{z,day,title:day+' day'+(z==='g'?': go heavy':': keep it controlled'),sub:z==='g'?'Recovery is high. Push the main lifts, last set close to failure.':'Recovery is medium. One less set per lift, leave 2 reps in the tank.',list:L};
}
function bed(w){const need=(w?.sleepNeededHours||8)+0.25,[h,m]=P().wake.split(':').map(Number);let t=((h*60+m-Math.round(need*60))%1440+1440)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function tips(w){
  const o=[],p=P(),lg=(DB.get('log',{})[D0()])||{},h=new Date().getHours();if(!w)return[['i','Add today\'s reading in Me to get advice.']];
  const gap=(w.sleepNeededHours||8)-(w.sleepHours||0);
  if(gap>1)o.push(['😴',`You are ${gap.toFixed(1)}h short on sleep. Bed by ${bed(w)} tonight. No caffeine after 2 PM.`,gap>2?'bad':'']);
  if(h>=13&&(lg.water||0)<p.water*.5)o.push(['💧','Drink 500 ml now. You are under half of your water goal.','']);
  if(h>=19&&(lg.protein||0)<p.protein*.7)o.push(['🍗','Protein is low. Add a high-protein meal tonight.','']);
  const base=baseline();if(base.n>=5&&w.recovery!=null&&w.recovery<base.rec-15)o.push(['📉',`Recovery is ${Math.round(base.rec-w.recovery)} points under your normal (${Math.round(base.rec)}%). Take it easy and watch for illness.`,'bad']);
  if(!o.length)o.push(['✅','All good. Stick to the plan.','']);return o;
}
function baseline(){const hs=Object.values(DB.get('hist',{})).filter(x=>x.recovery!=null);const n=hs.length;
  const avg=k=>{const a=hs.filter(x=>x[k]!=null);return a.length?a.reduce((s,x)=>s+x[k],0)/a.length:null};return{n,rec:avg('recovery'),sleep:avg('sleepHours'),strain:avg('strain')}}
function learned(){
  const hs=Object.values(DB.get('hist',{})).sort((a,b)=>a.d<b.d?-1:1),o=[];
  if(hs.length<5)return{n:hs.length,items:[`I have ${hs.length} day${hs.length==1?'':'s'} of your data. I need about 5 to start spotting your patterns, 30 for a solid profile.`]};
  const pairs=hs.filter(x=>x.recovery!=null&&x.sleepHours!=null);
  if(pairs.length>=5){const hi=pairs.filter(x=>x.sleepHours>=7.5),lo=pairs.filter(x=>x.sleepHours<7);const a=l=>l.length?Math.round(l.reduce((s,x)=>s+x.recovery,0)/l.length):null;
    if(hi.length&&lo.length)o.push(`On nights with 7.5h+ your recovery averages ${a(hi)}%. Under 7h it is ${a(lo)}%.`)}
  const b=baseline();o.push(`Your normal recovery is ${Math.round(b.rec)}%, average sleep ${b.sleep?.toFixed(1)}h.`);
  const t=DB.get('trained',{});const tr=hs.filter(x=>t[x.d]);if(tr.length>=3){const al=Math.round(tr.reduce((s,x)=>s+(x.recovery||0),0)/tr.length);o.push(`Recovery on training days averages ${al}%.`)}
  return{n:hs.length,items:o};
}
// ---------- alerts ----------
function alerts(){const p=P(),w=W;if(!w||w.recovery==null||w.recovery>=34)return;const k=D0()+'r';if(DB.get('alerted')===k)return;DB.set('alerted',k);
  notify('Pulse: low recovery',`Recovery ${w.recovery}%. Easy day today: walk and mobility, early night.`)}
function notify(t,b){const p=P();if('Notification' in window&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification(t,{body:b,icon:'icon.svg'}));
  if(p.ntfy)fetch('https://ntfy.sh/'+encodeURIComponent(p.ntfy),{method:'POST',body:b,headers:{Title:t,Priority:'high'}}).catch(()=>{})}
// ---------- views ----------
function ring(v,z,label){const r=84,c=2*Math.PI*r,f=v==null?0:Math.max(0,Math.min(100,v))/100;
 return `<div class="ringw"><svg width="200" height="200"><circle cx="100" cy="100" r="${r}" fill="none" stroke="#1a222d" stroke-width="14"/><circle cx="100" cy="100" r="${r}" fill="none" stroke="${col(z)}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c*f} ${c}" style="filter:drop-shadow(0 0 8px ${col(z)}88)"/></svg><div class="v"><b style="color:${col(z)}">${v==null?'--':v+'%'}</b><span>${label}</span></div></div>`}
function vToday(){const w=W||{},p=P(),z=zone(w.recovery),pl=plan(w),lg=(DB.get('log',{})[D0()])||{},g=new Date().getHours();
 const hi=g<12?'Good morning':g<18?'Good afternoon':'Good evening';
 return `<h1>${hi}, ${p.name}</h1><div class="mu sm">${new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</div>
 <div class="card hero">${ring(w.recovery,z,'RECOVERY · '+zname[z].toUpperCase())}</div>
 <div class="card do" style="--acc:${col(z)}"><span class="pill">DO THIS TODAY</span><div class="big">${pl.title}</div><div class="mu">${pl.sub}</div><button onclick="go('train')" style="margin-top:12px">See plan</button></div>
 <div class="row"><div class="stat"><b>${w.strain??'--'}</b><span>Strain</span></div><div class="stat"><b>${w.sleepHours!=null?w.sleepHours.toFixed(1)+'h':'--'}</b><span>Sleep</span></div><div class="stat"><b>${w.sleepPerformance!=null?w.sleepPerformance+'%':'--'}</b><span>Sleep score</span></div></div>
 <h2>Coach</h2><div class="card">${tips(W).map(t=>`<div class="tip"><i>${t[0]}</i><div>${t[1]}</div></div>`).join('')}</div>
 <h2>Habits</h2><div class="card"><div class="sm mu">Water ${lg.water||0} / ${p.water} ml</div><div class="bar"><i style="width:${Math.min(100,(lg.water||0)/p.water*100)}%"></i></div>
 <div class="row"><button class="s in" onclick="add('water',250)">+250</button><button class="s in" onclick="add('water',500)">+500</button></div>
 <div class="sm mu" style="margin-top:8px">Protein ${lg.protein||0} / ${p.protein} g</div><div class="bar"><i style="width:${Math.min(100,(lg.protein||0)/p.protein*100)}%"></i></div>
 <div class="row"><button class="s in" onclick="add('protein',25)">+25</button><button class="s in" onclick="add('protein',40)">+40</button></div></div>
 <div class="mu sm" style="text-align:center">Whoop synced ${w.updated?new Date(w.updated).toLocaleString():'never'}</div>`}
function vTrain(){const w=W||{},z=zone(w.recovery),pl=plan(w),tr=DB.get('trained',{})[D0()];
 const wk=[1,2,3,4,5,6,0].map(d=>`<div class="stat" style="${d===new Date().getDay()?'border-color:var(--g)':''}"><b style="font-size:13px">${SPLIT[d]}</b><span>${['Su','Mo','Tu','We','Th','Fr','Sa'][d]}</span></div>`).join('');
 return `<h1>Train</h1><div class="mu sm">${P().goal} · adjusted to your recovery</div>
 <div class="card do" style="--acc:${col(z)}"><span class="pill">${zname[z].toUpperCase()}</span><div class="big">${pl.title}</div><div class="mu">${pl.sub}</div></div>
 <div class="card">${pl.list.map(x=>`<div class="ex"><b>${x[0]}</b><span class="mu">${x[1]}</span></div>`).join('')}</div>
 <button onclick="done()">${tr?'Done today ✓':'Mark workout done'}</button>
 <h2>Your week</h2><div class="row" style="gap:6px">${wk}</div>`}
function vLearn(){const L=learned(),h=Object.values(DB.get('hist',{})).sort((a,b)=>a.d<b.d?-1:1).slice(-14);
 return `<h1>Insights</h1><div class="mu sm">What I learned about you · ${L.n} days saved</div>
 <div class="card">${L.items.map(t=>`<div class="tip"><i>✦</i><div>${t}</div></div>`).join('')}</div>
 <h2>Recovery, last ${h.length} days</h2><div class="card"><div class="spark">${h.map(x=>`<i style="height:${Math.max(4,x.recovery||0)}%;background:${col(zone(x.recovery))}"></i>`).join('')||'<span class="mu sm">Fills in daily</span>'}</div></div>
 <div class="card sm mu">Your history is saved inside this app, so it stays yours even if your Whoop membership ends.</div>`}
function vMe(){const p=P();const f=(id,l,v,t='text')=>`<label>${l}</label><input id="${id}" type="${t}" value="${v}">`;
 return `<h1>Me</h1><div class="card">${f('p1','Name',p.name)}${f('p2','Goal',p.goal)}${f('p3','Wake time',p.wake,'time')}${f('p4','Water goal (ml)',p.water,'number')}${f('p5','Protein goal (g)',p.protein,'number')}
 ${f('p6','Phone alerts topic (ntfy app, free)',p.ntfy)}<button onclick="saveP()">Save</button><button class="s" onclick="askN()">Enable notifications</button><button class="s" onclick="notify('Pulse','Alerts work.')">Test alert</button></div>
 <h2>Manual Whoop reading</h2><div class="card"><div class="row"><div><label>Recovery %</label><input id="m1" type="number"></div><div><label>Strain</label><input id="m2" type="number" step="0.1"></div></div>
 <div class="row"><div><label>Sleep h</label><input id="m3" type="number" step="0.1"></div><div><label>Needed h</label><input id="m4" type="number" step="0.1"></div></div><button class="s" onclick="saveM()">Save reading</button></div>
 <h2>Your data</h2><div class="card"><button class="s" onclick="exp()">Export backup</button><button class="s" onclick="document.getElementById('imp').click()">Import backup</button><input id="imp" type="file" accept=".json" style="display:none" onchange="imp(this)"></div>
 <div class="mu sm" style="text-align:center">Pulse v${VERSION}</div><button class="s" onclick="hard()">Hard restart</button>`}
function render(){document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));
 document.documentElement.style.setProperty('--acc',col(zone(W?.recovery)));app.innerHTML=({today:vToday,train:vTrain,learn:vLearn,me:vMe})[tab]();scrollTo(0,0)}
// ---------- actions ----------
function go(t){tab=t;render()}
function add(k,n){const l=DB.get('log',{});l[D0()]=l[D0()]||{};l[D0()][k]=(l[D0()][k]||0)+n;DB.set('log',l);const y=scrollY;render();scrollTo(0,y)}
function done(){const t=DB.get('trained',{});t[D0()]=!t[D0()];DB.set('trained',t);render()}
function saveP(){const g=i=>document.getElementById(i).value;DB.set('profile',{name:g('p1'),goal:g('p2'),wake:g('p3'),water:+g('p4'),protein:+g('p5'),ntfy:g('p6').trim()});go('today')}
function saveM(){const g=i=>{const v=parseFloat(document.getElementById(i).value);return isNaN(v)?undefined:v};const d={recovery:g('m1'),strain:g('m2'),sleepHours:g('m3'),sleepNeededHours:g('m4'),updated:new Date().toISOString()};Object.keys(d).forEach(k=>d[k]===undefined&&delete d[k]);DB.set('manual',{data:d});load().then(()=>go('today'))}
function askN(){Notification.requestPermission().then(r=>alert(r==='granted'?'Notifications on.':'On iPhone: add Pulse to the Home Screen first, then try again.'))}
function exp(){const o={};for(const k in localStorage)if(k.startsWith('pulse.'))o[k]=localStorage[k];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='pulse-backup-'+D0()+'.json';a.click()}
function imp(i){const f=i.files[0];if(!f)return;f.text().then(t=>{const o=JSON.parse(t);for(const k in o)if(k.startsWith('pulse.'))localStorage[k]=o[k];load().then(()=>alert('Imported.'))})}
async function hard(){(await caches.keys()).forEach(k=>caches.delete(k));(await navigator.serviceWorker.getRegistrations()).forEach(r=>r.unregister());location.reload()}
document.querySelectorAll('#nav a').forEach(a=>a.onclick=()=>go(a.dataset.t));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
setInterval(load,10*60*1000);load();
