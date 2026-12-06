// Pulse - simple Whoop coach. Whoop data -> own local DB (survives Whoop ending). Rules engine + learns from your history.
const VERSION='0.14.0';
const CHANGELOG=[
 {v:'0.14.0',d:'Dec 7',n:['Protein reminder: when Pulse is open in the afternoon and your protein is under half of your goal, it nudges you once (phone alert and Today tip)']},
 {v:'0.13.3',d:'Dec 7',n:['Coach: quick questions sit in a tidy 2 by 2 grid, shorter chat box']},
 {v:'0.13.2',d:'Dec 7',n:['Fixed the icon overlapping text in the Progress photos and Food insight cards']},
 {v:'0.13.1',d:'Dec 7',n:['Sign in is clearer: email and password is the reliable way inside the Home Screen app','After sign in Pulse tells you your data was restored','Private Whoop data also works from your own account']},
 {v:'0.13.0',d:'Dec 7',n:['Private Whoop data: when you are signed in, Pulse reads your numbers from your private cloud account first (public file is the fallback)']},
 {v:'0.12.0',d:'Dec 7',n:['Coach tab: chat with an AI coach in Egyptian Arabic that sees your recovery, sleep, food and training','Quick questions: train today, what to eat, when to sleep']},
 {v:'0.11.0',d:'Dec 7',n:['Progress photos: add body photos to a private timeline, saved only in your own login (never public, never edited, only resized)','Body check-in: weight, protein, training and recovery between your photos','Portion buttons now fit in one row']},
 {v:'0.10.0',d:'Dec 7',n:['Food system: every meal photo is saved with a thumbnail, verdict and coach comment','Daily food score, protein streak, meal gallery','Portion buttons (half, normal, one and a half) before you add a meal','New insight: how your protein affects tomorrow\'s recovery','Delete a meal with one tap']},
 {v:'0.9.1',d:'Dec 7',n:['Snap meal: fixed the stray file chooser and kept the result inside the Food card']},
 {v:'0.9.0',d:'Dec 7',n:['Snap meal: take a photo of your food and Pulse estimates calories, protein, carbs and fat, then tells you keep, adjust or cut for your lean bulk','One tap adds it to your food log']},
 {v:'0.8.0',d:'Dec 7',n:['Workouts now count by themselves from Whoop, nothing to tick','New: what drives YOUR recovery (sleep, hard days) learned from your own data','Smart flags: hard training on low recovery days, workout streak']},
 {v:'0.7.0',d:'Dec 6',n:['Auto deload: after 3 low-recovery days or a falling HRV, Pulse lowers your training by itself','Auto calorie target that follows your weight gain speed','Bedtime coach: sleep debt this week and tonight bedtime','Nothing to type: it all comes from Whoop and your weight log']},
 {v:'0.6.0',d:'Dec 6',n:['Login and cloud save: sign in once and everything saves by itself, on every device and after reinstalling','Real Whoop data: 14 days of history, HRV and resting HR','Apple Health setup note: allow large data sharing in Settings']},
 {v:'0.5.0',d:'Dec 6',n:['Apple Watch / Apple Health: connect with a free built-in Shortcut (steps, active energy, resting HR, weight), merged with Whoop','Motivation art banner that changes with your recovery color and a new quote each day','Cooler look: glass cards, glow and shine on buttons','Roadmap: meal photo analysis, login and cloud history']},
 {v:'0.4.1',d:'Dec 6',n:['Updates now arrive right away: no more old version stuck on the phone']},
 {v:'0.4.0',d:'Dec 6',n:['Morning check-in (soreness and energy) changes your workout, which Whoop does not do','Meal log with calories and protein for your lean bulk','Body weight trend with a gain-speed check','Weekly report card with a grade','Tomorrow preview and bedtime','Creatude and heat tips for Dubai'.replace('Creatude','Creatine')]},
 {v:'0.3.0',d:'Dec 6',n:['Fixed layout: nothing clipped or overflowing on iPhone','New animated recovery ring, smooth transitions','Workout mode: tap sets, weight steppers, rest timer, overload tips, finish summary','Version check with Update now button and update notes (like HotelOps)','HRV and resting heart rate shown when synced']},
 {v:'0.2.0',d:'Dec 6',n:['Today, Train, Insights, Me screens','Training adjusted to Whoop recovery','History saved in the app']}];
const $=s=>document.querySelector(s),app=$('#app');
const DB={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('pulse.'+k))??d}catch{return d}},set:(k,v)=>localStorage.setItem('pulse.'+k,JSON.stringify(v))};
const D0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DEF={name:'Ahmed',wake:'06:30',water:3000,protein:140,cal:2800,ntfy:'pulse-ahmed-x7q2',goal:'Lean bulk'};
const P=()=>({...DEF,...DB.get('profile',{})});
let W=null,tab='today',remote=null;
const zone=r=>r==null?'y':r>=67?'g':r>=34?'y':'r',zname={g:'Green',y:'Yellow',r:'Red'};
const col=z=>({g:'#34f0a1',y:'#ffc94d',r:'#ff5a6a'}[z]);
// ---------- data ----------
const pick=w=>({d:(w.updated||D0()).slice(0,10),recovery:w.recovery,strain:w.strain,sleepHours:w.sleepHours,sleepNeededHours:w.sleepNeededHours,sleepPerformance:w.sleepPerformance,hrv:w.hrv,rhr:w.rhr});
function ahImport(){try{const q=new URLSearchParams(location.search).get('ah');if(!q)return;const o={};q.split(',').forEach(x=>{const [k,v]=x.split(':');const n=parseFloat(String(v).replace(',','.'));if(k&&!isNaN(n))o[k]=n});const h=DB.get('hist',{}),d=D0();h[d]={...h[d],d,ahSteps:o.steps,ahKcal:o.kcal,ahRhr:o.rhr,ahWt:o.wt,ahAt:Date.now()};DB.set('hist',h);if(o.wt){const w=DB.get('wt',{});w[d]=o.wt;DB.set('wt',w)}history.replaceState(null,'',location.pathname)}catch(e){}}
const QUOTES=['Show up tired. Leave stronger.','Small reps, every day, add up.','Recovery is part of the plan.','Eat, lift, sleep, repeat.','Be 1% better than yesterday.','Discipline beats motivation.','Heavy day or light day, you came.'];
function banner(z){const c=col(z),q=QUOTES[new Date().getDate()%QUOTES.length];return `<div class="card art" style="--acc:${c}"><svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="#06080c" stop-opacity="0"/></linearGradient></defs><circle cx="310" cy="50" r="22" fill="${c}" opacity=".85"/><circle cx="310" cy="50" r="36" fill="none" stroke="${c}" opacity=".3"/><path d="M0 150V105L60 60l40 35 55-65 70 78 45-40 60 52 70-30v55z" fill="url(#ag)"/><path d="M0 150V120l50-30 45 28 60-48 60 58 55-35 60 40 70-20v37z" fill="#0b0f15" opacity=".9"/><g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".92"><path d="M130 42h100"/><path d="M138 28v28M148 32v20M222 28v28M212 32v20"/></g></svg><div class="q">${q}</div></div>`}
function ahCard(){const h=DB.get('hist',{})[D0()]||{};if(h.ahAt==null)return `<div class="card sm mu" onclick="go('me')">Apple Watch not connected. Tap to set it up (free, 2 min).</div>`;const w=W||{};let note='';if(h.ahRhr&&w.rhr)note=Math.abs(h.ahRhr-w.rhr)<=4?'Apple Watch and Whoop agree on resting HR.':'Apple Watch and Whoop differ on resting HR ('+Math.round(h.ahRhr)+' vs '+w.rhr+').';return `<div><h2>Apple Watch</h2><div class="grid2"><div class="stat"><b>${h.ahSteps!=null?Math.round(h.ahSteps).toLocaleString():'--'}</b><span>Steps</span></div><div class="stat"><b>${h.ahKcal!=null?Math.round(h.ahKcal):'--'}</b><span>Active kcal</span></div></div>${note?`<div class="card sm mu">${note}</div>`:''}</div>`}
function ahSteps(){return `<div><h2>Apple Health</h2><div class="card sm"><b>Connect once (free, built in):</b><ol style="padding-left:18px;margin:8px 0;line-height:1.7"><li>Open the <b>Shortcuts</b> app, tap <b>+</b>, name it <b>Pulse</b>.</li><li>Add <b>Find Health Samples</b>: Steps, Start Date is in the last 1 day. Then add <b>Calculate Statistics</b> (Sum).</li><li>Do the same for <b>Active Energy</b> (Sum), <b>Resting Heart Rate</b> (Average) and <b>Weight</b> (Latest).</li><li>Add <b>Text</b> and type: <span style="word-break:break-all">https://ahmed0088.github.io/pulse-health/?ah=steps:</span> then tap the Steps result, then type <b>,kcal:</b> + Energy result, <b>,rhr:</b> + Resting HR result, <b>,wt:</b> + Weight result.</li><li>Add <b>Open URLs</b> and pass it the Text.</li><li>Shortcuts tab <b>Automation</b> > <b>+</b> > Time of Day 8:00 am, Daily > Run Shortcut: Pulse > turn off Ask Before Running. Allow Health access when asked.</li><li>If you see a red note "You can allow this in Settings": Settings > Shortcuts > Advanced > turn on <b>Allow Sharing Large Amounts of Data</b>.</li></ol><div class="mu">Pulse then saves your Apple Watch numbers next to Whoop. Missing metrics are fine.</div></div></div>`}

// ---------- cloud (Firebase free tier): login + auto save ----------
const FBC={apiKey:"AIzaSyA6cr6KE0bpeOyW1CPTmE1ow3shqHOr7Ck",authDomain:"video-grabber-studio.firebaseapp.com",projectId:"video-grabber-studio",appId:"1:1198925194:web:c791ad82d8708e7e2e5473"};
const FBV='https://www.gstatic.com/firebasejs/11.0.2/';
let cl=null,cu=null,clOk=false,clT=null,clMsg='';
async function clInit(){if(cl)return cl;const [a,au,fs]=await Promise.all([import(FBV+'firebase-app.js'),import(FBV+'firebase-auth.js'),import(FBV+'firebase-firestore.js')]);const app=a.initializeApp(FBC);cl={au,fs,auth:au.getAuth(app),db:fs.getFirestore(app)};return cl}
function clKeys(){const o=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('pulse.')&&k!=='pulse.seen'&&k!=='pulse.lastW')o.push(k)}return o}
function clRef(){return cl.fs.doc(cl.db,'users',cu.uid,'history','pulse_state')}
async function clPush(){if(!cu||!clOk)return;try{const o={};clKeys().forEach(k=>o[k]=localStorage.getItem(k));await cl.fs.setDoc(clRef(),{kind:'pulse',blob:JSON.stringify(o),updated:Date.now()});clMsg='Saved '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}catch(e){clMsg='Save failed, will retry'}}
function clDirty(){if(!cu||!clOk)return;clearTimeout(clT);clT=setTimeout(clPush,2500)}
function clMerge(a,b){if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){const o={...a};for(const k in b)o[k]=k in a?clMerge(a[k],b[k]):b[k];return o}return b}
async function clPull(){try{const s=await cl.fs.getDoc(clRef());if(s.exists()){const cloud=JSON.parse(s.data().blob||'{}');for(const k in cloud){const lv=localStorage.getItem(k);if(lv==null){localStorage.setItem(k,cloud[k]);continue}try{const m=clMerge(JSON.parse(cloud[k]),JSON.parse(lv));localStorage.setItem(k,JSON.stringify(m))}catch{}}}clOk=true;clMsg=s.exists()?'Your data was restored from the cloud. ':'';await clPush()}catch(e){clMsg='Cloud not reachable'}}
function clStart(){clInit().then(c=>{c.au.onAuthStateChanged(c.auth,u=>{cu=u;clOk=false;if(u)clPull().then(()=>{privWhoop();DB.get('hist',{});render(true)});else render(true)})}).catch(()=>{})}
const _dbset=DB.set;DB.set=(k,v)=>{_dbset(k,v);clDirty()};
function loginSheet(){openSheetHtml(`<h1>Sign in</h1><div class="mu sm" style="margin-bottom:8px">Sign in once inside this app (Home Screen app and Safari are separate, so do it in each). Pulse then saves everything by itself and it follows you to any phone.</div><label>Email</label><input id="ln1" type="email" autocomplete="email" autocapitalize="off"><label>Password (6+ characters)</label><input id="ln2" type="password" autocomplete="current-password"><button onclick="clLogin(0)">Sign in</button><button class="s" onclick="clLogin(1)">Create account</button><button class="s" onclick="clGoogle()">Continue with Google (may not work in the Home Screen app)</button><button class="s" onclick="closeSheet()">Later</button>`)}
async function clLogin(up){const e=document.getElementById('ln1').value.trim(),p=document.getElementById('ln2').value;if(!e||p.length<6){alert('Enter your email and a password of 6+ characters.');return}try{const c=await clInit();await (up?c.au.createUserWithEmailAndPassword(c.auth,e,p):c.au.signInWithEmailAndPassword(c.auth,e,p));closeSheet()}catch(x){alert(({'auth/invalid-credential':'Wrong email or password. If you are new, tap Create account.','auth/email-already-in-use':'This email already has an account. Tap Sign in.','auth/weak-password':'Password is too short.','auth/invalid-email':'That email does not look right.'})[x.code]||('Could not sign in: '+(x.code||x.message)))}}
async function clGoogle(){try{const c=await clInit();await c.au.signInWithPopup(c.auth,new c.au.GoogleAuthProvider());closeSheet()}catch(x){alert('Google sign-in did not work here. Use email and password instead.')}}
async function clOut(){const c=await clInit();await c.au.signOut(c.auth)}
function acctCard(){return cu?`<div><h2>Account</h2><div class="card"><div><b>${cu.email||'Signed in'}</b></div><div class="mu sm" style="margin:4px 0 10px">${clOk?'Auto save is on. '+clMsg:'Connecting...'}</div><button class="s" onclick="clPush().then(()=>render(true))">Save now</button><button class="s" onclick="clOut()">Sign out</button></div></div>`:`<div><h2>Account</h2><div class="card"><div class="mu sm" style="margin-bottom:10px">Not signed in. Your data lives only in this browser. Sign in and it saves itself everywhere.</div><button onclick="loginSheet()">Sign in or create account</button></div></div>`}
function signCard(){return cu?'':`<div class="card sm" onclick="loginSheet()" style="border-color:var(--acc)"><b>Sign in once</b><div class="mu">Then everything saves by itself, on every device. Tap here.</div></div>`}
async function load(){ahImport();
  let fresh=null;try{fresh=await (await fetch('whoop.json?'+Date.now(),{cache:'no-store'})).json()}catch{}
  const hist=DB.get('hist',{});
  if(fresh){W=fresh;const d=(fresh.updated||'').slice(0,10)||D0();hist[d]={...hist[d],...pick(fresh)};(fresh.history||[]).forEach(h=>{hist[h.d]={...hist[h.d],...h}});DB.set('hist',hist)}
  const m=DB.get('manual',null);if(m&&(!W||new Date(m.data.updated)>new Date(W.updated||0))){W={...(W||{}),...m.data,source:'manual'};hist[D0()]={...hist[D0()],...pick(W)};DB.set('hist',hist)}
  if(!W)W=DB.get('lastW',null);else DB.set('lastW',W);
  autoFin();render();alerts();checkVersion();if(!cl)clStart();
}
async function checkVersion(){try{remote=await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json()}catch{return}
  const el=document.getElementById('vchip');if(el&&remote.version!==VERSION){el.className='chip up';el.textContent='Update '+remote.version}}
// ---------- coach ----------
const SPLIT={1:'Push',2:'Pull',3:'Legs',4:'Push',5:'Pull',6:'Legs',0:'Rest'};
const LIFTS={
 Push:[['Bench press','🏋️',4,'6-8','Shoulder blades pinched, bar to lower chest, drive up fast.',20],['Incline dumbbell press','💪',3,'8-10','30 degree bench, full stretch at the bottom.',10],['Overhead press','🔥',3,'8','Squeeze glutes, ribs down, head through at the top.',10],['Lateral raises','⚡',4,'12-15','Lead with elbows, stop at shoulder height.',5],['Triceps pushdown','💥',3,'10-12','Elbows pinned to your sides.',15]],
 Pull:[['Pull-ups or lat pulldown','🦍',4,'6-10','Pull elbows to your back pockets.',0],['Barbell row','🏋️',4,'8','Flat back, pull to the belly button.',30],['Seated cable row','💪',3,'10-12','Pause one second at the chest.',25],['Rear delt fly','⚡',3,'15','Light weight, feel the back of the shoulder.',5],['Biceps curl','🔥',3,'10-12','No swinging, slow lowering.',10]],
 Legs:[['Squat','🦵',4,'6-8','Knees out, hit depth, brace your core.',30],['Romanian deadlift','🏋️',3,'8-10','Hinge at the hips, feel the hamstrings stretch.',30],['Leg press','💪',3,'10-12','Do not lock the knees at the top.',60],['Leg curl','⚡',3,'12','Slow on the way back.',20],['Calf raise','🔥',4,'12-15','Full stretch, pause at the top.',30]]};
const QD=new URLSearchParams(location.search).get('day');

// ---------- auto coach (no input needed) ----------
function recentDays(n){const h=DB.get('hist',{});return Object.keys(h).filter(k=>k<=D0()).sort().slice(-n).map(k=>h[k])}
function deload(){const r=recentDays(3).filter(x=>x.recovery!=null);let why='';
 if(r.length>=3&&r.every(x=>x.recovery<50))why='3 days of low recovery in a row';
 const all=recentDays(10).filter(x=>x.hrv!=null);if(!why&&all.length>=6){const rec=all.slice(-3),old=all.slice(0,-3),a=v=>v.reduce((t,x)=>t+x.hrv,0)/v.length;if(a(rec)<a(old)*0.8)why='HRV is down '+Math.round((1-a(rec)/a(old))*100)+'% vs your usual'}
 return why}
function autoCal(){const p=P(),w=DB.get('wt',{}),ks=Object.keys(w).sort();let cal=+p.cal||2800,why='your goal';
 if(ks.length>=2){const last=ks[ks.length-1],first=ks.find(k=>(new Date(last)-new Date(k))/864e5<=14)||ks[0],days=(new Date(last)-new Date(first))/864e5;if(days>=7){const rate=(w[last]-w[first])/days*7;if(rate<0.1){cal+=150;why='gaining only '+rate.toFixed(2)+' kg/week'}else if(rate>0.4){cal-=150;why='gaining fast ('+rate.toFixed(2)+' kg/week)'}else why='on track ('+rate.toFixed(2)+' kg/week)'}}
 return{cal,why}}
function bedtime(){const p=P(),hs=recentDays(7).filter(x=>x.sleepHours!=null&&x.sleepNeededHours!=null);if(!hs.length)return null;
 const debt=hs.reduce((t,x)=>t+Math.max(0,x.sleepNeededHours-x.sleepHours),0),need=hs[hs.length-1].sleepNeededHours,[wh,wm]=(p.wake||'06:30').split(':').map(Number);
 let m=wh*60+wm-Math.round((need+0.4)*60);m=((m%1440)+1440)%1440;return{debt,bed:String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),n:hs.length}}
function autoCoach(){const d=deload(),a=autoCal(),b=bedtime(),L=[];
 if(d)L.push(['🛑','Auto deload: '+d+'. Training is lowered today.']);
 if(b)L.push(['🌙','Sleep debt '+b.debt.toFixed(1)+' h over '+b.n+' days. Be in bed by '+b.bed+' tonight.']);
 L.push(['🍽️','Calorie target '+a.cal+' kcal ('+a.why+').']);
 return `<div><h2>Auto coach</h2><div class="card">${L.map(x=>`<div class="tip"><i style="flex:none;width:28px;text-align:center">${x[0]}</i><div>${x[1]}</div></div>`).join('')}</div></div>`}

// ---------- v0.8 auto insights ----------
function autoFin(){const h=DB.get('hist',{}),f=DB.get('fin',{});let ch=false;for(const d in h){const ws=h[d].workouts||[];if(ws.some(x=>/strength|weight|lift/i.test(x.type||'')&&(x.durationMin||0)>=20)&&!f[d]){f[d]={sets:0,vol:0,day:'Whoop',auto:true};ch=true}}if(ch)DB.set('fin',f)}
function slope(p){const n=p.length;if(n<6)return null;const mx=p.reduce((t,a)=>t+a[0],0)/n,my=p.reduce((t,a)=>t+a[1],0)/n;let sxx=0,sxy=0,syy=0;p.forEach(a=>{sxx+=(a[0]-mx)**2;sxy+=(a[0]-mx)*(a[1]-my);syy+=(a[1]-my)**2});if(!sxx||!syy)return null;return{m:sxy/sxx,r:sxy/Math.sqrt(sxx*syy)}}
function drivers(){const h=DB.get('hist',{}),ks=Object.keys(h).sort(),o=[];
 const sp=ks.filter(k=>h[k].sleepHours!=null&&h[k].recovery!=null).map(k=>[h[k].sleepHours,h[k].recovery]),a=slope(sp);
 if(a&&a.r>0.3)o.push('Every extra hour of sleep adds about '+Math.round(a.m)+' recovery points for you ('+sp.length+' days of data).');
 const sp2=[];ks.forEach((k,i)=>{if(i&&h[ks[i-1]].strain!=null&&h[k].recovery!=null&&(new Date(k)-new Date(ks[i-1]))/864e5===1)sp2.push([h[ks[i-1]].strain,h[k].recovery])});const b=slope(sp2);
 if(b&&b.r<-0.25)o.push('After a day with strain 14+, your recovery next day is about '+Math.round(Math.abs(b.m)*5)+' points lower than after a light day.');
 const bad=ks.slice(-14).filter(k=>h[k].recovery!=null&&h[k].recovery<45&&(h[k].workouts||[]).some(x=>(x.strain||0)>=8));
 if(bad.length>=2)o.push('You trained hard on '+bad.length+' low-recovery days in the last 2 weeks. Those are the days to go lighter.');
 const f=DB.get('fin',{});let st=0;const d=new Date();for(let i=0;i<60;i++){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(f[k])st++;else if(i>0||false)break;d.setDate(d.getDate()-1)}
 if(st>=3)o.push('Workout streak: '+st+' days in a row. Remember a rest day is part of the plan.');
 return o.length?o:['I need about a week of Whoop data to find what drives your recovery.']}
function plan(w,date=new Date()){if(QD!==null)date={getDay:()=>+QD};
  let z=zone(w?.recovery);const ci=DB.get('ci',{})[D0()],day=SPLIT[date.getDay()];let adj='';
  if(ci&&(ci.sore>=4||ci.energy<=2)){if(z==='g'){z='y';adj=' Your check-in says sore or tired, so I lowered it one level.'}else if(z==='y'&&ci.sore>=5){z='r';adj=' Very sore, so today is easy.'}}
  else if(ci&&ci.sore<=2&&ci.energy>=4&&z==='y'&&(w?.recovery||0)>=55){z='g';adj=' You feel fresh, so I raised it one level.'}
  const dl=deload();if(dl&&z==='g'){z='y';adj+=' Auto deload ('+dl+'), so I lowered it one level.'}else if(dl&&z==='y')adj+=' Auto deload ('+dl+'): fewer sets today.';
  if(day==='Rest')return{z,day,rest:true,title:'Rest and recover',sub:'No lifting today. Walk 30 min, stretch 10 min.',ex:[]};
  if(z==='r')return{z,day,rest:true,title:'Easy day',sub:'Recovery is low, so skip the planned '+day+' session. Walk 30-40 min, stretch 15 min, early night.'+adj,ex:[]};
  const ex=LIFTS[day].map(([n,i,s,r,c,kg],ix)=>({id:n,ico:i,sets:z==='y'?Math.max(2,s-(dl?2:1)):s,reps:r,cue:c,kg0:kg,ix}));
  return{z,day,title:day+(z==='g'?': go heavy':': controlled'),sub:(z==='g'?'Recovery is high. Push the main lifts hard, last set close to failure.':'Recovery is medium. One less set per lift, leave 2 reps in the tank.')+adj,ex};
}
const bed=w=>{const need=(w?.sleepNeededHours||8)+.25,[h,m]=P().wake.split(':').map(Number);let t=((h*60+m-Math.round(need*60))%1440+1440)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
function baseline(){const hs=Object.values(DB.get('hist',{})).filter(x=>x.recovery!=null);const a=k=>{const l=hs.filter(x=>x[k]!=null);return l.length?l.reduce((s,x)=>s+x[k],0)/l.length:null};return{n:hs.length,rec:a('recovery'),sleep:a('sleepHours'),hrv:a('hrv')}}
function tips(w){const o=[],p=P(),lg=DB.get('log',{})[D0()]||{},h=new Date().getHours();if(!w)return[['ℹ️','Add today\'s reading in Me to get advice.']];
  const gap=(w.sleepNeededHours||8)-(w.sleepHours||0);
  if(gap>1)o.push(['😴',`You are ${gap.toFixed(1)}h short on sleep. Aim to be in bed by ${bed(w)}. No caffeine after 2 PM.`]);
  if(h>=13&&(lg.water||0)<p.water*.5)o.push(['💧','Drink 500 ml now. You are under half your water goal.']);
  if(h>=19&&(lg.protein||0)<p.protein*.7)o.push(['🍗','Protein is low. Add a high-protein meal tonight.']);
  const b=baseline();if(b.n>=5&&w.recovery!=null&&w.recovery<b.rec-15)o.push(['📉',`Recovery is ${Math.round(b.rec-w.recovery)} points under your normal (${Math.round(b.rec)}%). Take it easy and watch for illness.`]);
  if(w.hrv!=null&&b.hrv&&w.hrv<b.hrv*.8)o.push(['❤️','HRV is well below your average. Stress or poor sleep. Keep today light.']);
  if(!o.length)o.push(['✅','All good. Stick to the plan.']);return o}
function learned(){const hs=Object.values(DB.get('hist',{})).sort((a,b)=>a.d<b.d?-1:1),o=[];
  if(hs.length<5)return{n:hs.length,items:[`I have ${hs.length} day${hs.length==1?'':'s'} of your data. I need about 5 to spot patterns and 30 for a solid profile. Keep opening Pulse daily.`]};
  const pr=hs.filter(x=>x.recovery!=null&&x.sleepHours!=null),hi=pr.filter(x=>x.sleepHours>=7.5),lo=pr.filter(x=>x.sleepHours<7),a=l=>Math.round(l.reduce((s,x)=>s+x.recovery,0)/l.length);
  if(hi.length&&lo.length)o.push(`After 7.5h+ sleep your recovery averages ${a(hi)}%. Under 7h it is ${a(lo)}%.`);
  const b=baseline();o.push(`Your normal recovery is ${Math.round(b.rec)}%, average sleep ${b.sleep?.toFixed(1)}h.`);return{n:hs.length,items:o}}
// ---------- alerts ----------
function proteinNudge(){const h=new Date().getHours(),p=P(),lg=DB.get('log',{})[D0()]||{};if(h<16||h>=22||(lg.protein||0)>=p.protein*.5)return;const k=D0()+'p';if(DB.get('palerted')===k)return;DB.set('palerted',k);notify('Pulse: protein','Protein '+(lg.protein||0)+' of '+p.protein+' g. Add a chicken or shake meal.')}
function alerts(){proteinNudge();const w=W;if(!w||w.recovery==null||w.recovery>=34)return;const k=D0()+'r';if(DB.get('alerted')===k)return;DB.set('alerted',k);notify('Pulse: low recovery',`Recovery ${w.recovery}%. Easy day: walk, mobility, early night.`)}
function notify(t,b){const p=P();if('Notification' in window&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification(t,{body:b,icon:'icon.svg'}));
  if(p.ntfy)fetch('https://ntfy.sh/'+encodeURIComponent(p.ntfy),{method:'POST',body:b,headers:{Title:t,Priority:'high'}}).catch(()=>{})}
// ---------- views ----------
function ring(v,z,label){const r=84,c=2*Math.PI*r;return `<div class="ringw" style="--acc:${col(z)}"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="${r}" fill="none" stroke="#1b2430" stroke-width="14"/><circle class="arc" data-c="${c}" data-t="${v==null?0:v/100}" cx="100" cy="100" r="${r}" fill="none" stroke="${col(z)}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}"/></svg><div class="v"><b style="color:${col(z)}" data-n="${v??''}" data-s="%">--</b><span>${label}</span></div></div>`}
const head=(t,s)=>`<div class="top"><div><h1>${t}</h1><div class="mu sm">${s}</div></div><span class="chip" id="vchip" onclick="openSheet()">v${VERSION}</span></div>`;
function vToday(){const w=W||{},p=P(),z=zone(w.recovery),pl=plan(w),lg=DB.get('log',{})[D0()]||{},g=new Date().getHours(),hi=g<12?'Good morning':g<18?'Good afternoon':'Good evening';
 const extra=(w.hrv!=null||w.rhr!=null)?`<div class="grid2" style="margin-top:10px"><div class="stat"><b>${w.hrv??'--'}</b><span>HRV ms</span></div><div class="stat"><b>${w.rhr??'--'}</b><span>Resting HR</span></div></div>`:'';
 return `<div class="view">${head(hi+', '+p.name,new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))}
 ${banner(z)}
 ${signCard()} <div class="card hero"><div class="glow" style="--acc:${col(z)}"></div>${ring(w.recovery,z,'RECOVERY · '+zname[z].toUpperCase())}</div>
 <div class="card do" style="--acc:${col(z)}"><span class="pill">DO THIS TODAY</span><div class="big">${pl.title}</div><div class="mu">${pl.sub}</div><button onclick="go('train')" style="margin-top:12px">${pl.rest?'See plan':'Start workout'}</button></div>
 <div><div class="grid3"><div class="stat"><b data-n="${w.strain??''}" data-d="1">--</b><span>Strain</span></div><div class="stat"><b data-n="${w.sleepHours!=null?w.sleepHours.toFixed(1):''}" data-d="1" data-s="h">--</b><span>Sleep</span></div><div class="stat"><b data-n="${w.sleepPerformance??''}" data-s="%">--</b><span>Sleep score</span></div></div>${extra}${autoCoach()}${ahCard()}</div>
 ${checkinCard()}
 <div><h2>Coach</h2><div class="card">${tips(W).map(t=>`<div class="tip"><i style="flex:none;width:28px;text-align:center">${t[0]}</i><div>${t[1]}</div></div>`).join('')}</div></div>
 <div><h2>Food</h2><div class="card"><div class="sm mu">Calories ${lg.cal||0} / ${autoCal().cal} kcal · Protein ${lg.protein||0} / ${p.protein} g</div><div class="bar"><i style="width:${Math.min(100,(lg.cal||0)/p.cal*100)}%"></i></div><div class="bar"><i style="width:${Math.min(100,(lg.protein||0)/p.protein*100)}%"></i></div>
 <div class="btns">${MEALS.map((m,i)=>`<button class="s" onclick="meal(${i})">${m[0]}<br><span class="sm mu">${m[1]}g · ${m[2]} kcal</span></button>`).join('')}</div>${foodStatus(lg,p)}${snapCard()}${mealList(lg)}</div></div>
 <div><h2>Habits</h2><div class="card"><div class="sm mu">Water ${lg.water||0} / ${p.water} ml</div><div class="bar"><i style="width:${Math.min(100,(lg.water||0)/p.water*100)}%"></i></div>
 <div class="btns"><button class="s" onclick="add('water',250)">+250 ml</button><button class="s" onclick="add('water',500)">+500 ml</button></div>
 <button class="s" onclick="toggle('creatine')" style="margin-top:10px">${lg.creatine?'Creatine taken ✓':'Creatine 5 g (daily)'}</button>
 <div class="sm mu" style="margin-top:6px">${heatTip()}</div></div></div></div>
 <div><h2>Tomorrow</h2><div class="card">${tomorrow()}</div></div>
 <div class="mu sm c">Whoop synced ${w.updated?new Date(w.updated).toLocaleString():'never'}</div></div>`}
function lastKg(id,def){const k=DB.get('kg',{});return k[id]??def}
function vTrain(){const w=W||{},z=zone(w.recovery),pl=plan(w),ses=(DB.get('ses',{})[D0()])||{},fin=DB.get('fin',{})[D0()];
 const days=[1,2,3,4,5,6,0],fd=DB.get('fin',{}),ws=weekDates();
 const wk=days.map((d,i)=>`<div class="${d===new Date().getDay()?'now':''} ${fd[ws[i]]?'dn':''}"><b>${SPLIT[d]}</b>${['Su','Mo','Tu','We','Th','Fr','Sa'][d]}</div>`).join('');
 const exs=pl.ex.map(e=>{const done=ses[e.id]||[],kg=lastKg(e.id,e.kg0),prev=DB.get('prev',{})[e.id],sug=prev&&prev.all&&e.kg0>0?`<div class="sug">Last time you finished all sets. Try ${kg+2.5} kg.</div>`:'';
  return `<div class="ex" style="--acc:${col(z)}"><div class="exh"><div><span class="ico">${e.ico}</span><b>${e.id}</b></div><span class="t">${e.sets} x ${e.reps}</span></div>
  <div class="sets">${Array.from({length:e.sets},(_,i)=>`<a class="${done[i]?'on':''}" onclick="setTap(${e.ix},${i})">${done[i]?'✓':i+1}</a>`).join('')}</div>
  ${e.kg0>0?`<div class="kg"><a onclick="kgStep(${e.ix},-2.5)">−</a><b>${kg} kg</b><a onclick="kgStep(${e.ix},2.5)">+</a></div>${sug}`:''}<div class="cue">${e.cue}</div></div>`}).join('');
 const tot=pl.ex.reduce((s,e)=>s+e.sets,0),dn=pl.ex.reduce((s,e)=>s+(ses[e.id]||[]).filter(Boolean).length,0);
 return `<div class="view">${head('Train',P().goal+' · matched to your recovery')}
 <div class="card do" style="--acc:${col(z)}"><span class="pill">${zname[z].toUpperCase()} · ${pl.day.toUpperCase()}</span><div class="big">${pl.title}</div><div class="mu">${pl.sub}</div>
 ${pl.ex.length?`<div class="bar" style="margin-top:12px"><i style="width:${tot?dn/tot*100:0}%"></i></div><div class="sm mu">${dn} / ${tot} sets</div>`:''}</div>
 ${pl.ex.length?`<div class="card"><b>Warm-up (8 min)</b><div class="mu sm" style="margin-top:4px">5 min easy cardio, arm circles, 2 light sets of your first lift.</div></div>`:''}
 ${exs}
 ${pl.ex.length?`<button onclick="finish()" style="--acc:${col(z)}">${fin?'Workout saved ✓':'Finish workout'}</button>`:`<button onclick="restDone()">${fin?'Done today ✓':'Mark recovery done'}</button>`}
 <h2>Your week</h2><div class="week" style="--acc:${col(z)}">${wk}</div></div>`}
function weekDates(){const d=new Date(),dow=(d.getDay()+6)%7;d.setDate(d.getDate()-dow);return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')})}
function vLearn(){const L=learned(),h=Object.values(DB.get('hist',{})).sort((a,b)=>a.d<b.d?-1:1).slice(-14),fin=DB.get('fin',{}),wk=weekDates().filter(d=>fin[d]).length,vol=Object.values(fin).reduce((s,x)=>s+(x.vol||0),0);
 return `<div class="view">${head('Insights',L.n+' days saved')}
 <div class="grid3"><div class="stat"><b>${wk}</b><span>Workouts this week</span></div><div class="stat"><b>${Object.keys(fin).length}</b><span>Total workouts</span></div><div class="stat"><b>${vol>=1000?(vol/1000).toFixed(1)+'t':vol}</b><span>Lifted (kg)</span></div></div>
 <div><h2>This week</h2>${weekCard()}</div>
 <div><h2>Food and recovery</h2><div class="card"><div class="tip"><i style="flex:none;width:28px;text-align:center">🍽️</i><div>${foodInsights()}</div></div><div style="margin-top:10px">${gallery()}</div></div></div>
 <div><h2>What drives your recovery</h2><div class="card">${drivers().map(t=>`<div class="tip"><i style="flex:none;width:28px;text-align:center">🔎</i><div>${t}</div></div>`).join('')}</div></div>
 <div><h2>Body</h2>${weightCard()}</div>
 <div><h2>Progress photos</h2>${progCard()}</div>
 <div><h2>What I learned about you</h2><div class="card">${L.items.map(t=>`<div class="tip"><i style="flex:none;width:28px;text-align:center">✦</i><div>${t}</div></div>`).join('')}</div></div>
 <div><h2>Recovery, last ${h.length||0} days</h2><div class="card"><div class="spark">${h.map((x,i)=>`<i style="height:${Math.max(5,x.recovery||0)}%;background:${col(zone(x.recovery))};animation-delay:${i*.04}s"></i>`).join('')||'<span class="mu sm">Fills in daily</span>'}</div></div></div>
 <div class="card sm mu">Your history is saved inside this app, so it stays yours even if your Whoop membership ends.</div></div>`}
function vMe(){const p=P(),f=(id,l,v,t='text')=>`<label>${l}</label><input id="${id}" type="${t}" value="${v}">`;
 return `<div class="view">${head('Me','Profile and settings')}
 <div class="card">${f('p1','Name',p.name)}${f('p2','Goal',p.goal)}${f('p3','Wake time',p.wake,'time')}${f('p4','Water goal (ml)',p.water,'number')}${f('p5','Protein goal (g)',p.protein,'number')}${f('p7','Calorie goal (kcal)',p.cal,'number')}${f('p6','Phone alerts topic (ntfy app, free)',p.ntfy)}
 <button onclick="saveP()">Save</button><button class="s" onclick="askN()">Enable notifications</button><button class="s" onclick="notify('Pulse','Alerts work.')">Test alert</button></div>
 ${acctCard()}
 ${ahSteps()}
 <div><h2>Manual Whoop reading</h2><div class="card"><div class="grid2"><div><label>Recovery %</label><input id="m1" type="number"></div><div><label>Strain</label><input id="m2" type="number" step="0.1"></div></div>
 <div class="grid2"><div><label>Sleep h</label><input id="m3" type="number" step="0.1"></div><div><label>Needed h</label><input id="m4" type="number" step="0.1"></div></div><button class="s" onclick="saveM()">Save reading</button></div></div>
 <div><h2>App</h2><div class="card"><button onclick="hard()">Update and restart</button><button class="s" onclick="openSheet()">What's new</button><div class="mu sm c" style="margin-top:6px">Pulse v${VERSION}${remote&&remote.version!==VERSION?' · v'+remote.version+' available':' · up to date'}</div></div></div>
 <div><h2>Your data</h2><div class="card"><button class="s" onclick="exp()">Export backup</button><button class="s" onclick="document.getElementById('imp').click()">Import backup</button><input id="imp" type="file" accept=".json" style="display:none" onchange="imp(this)"></div></div></div>`}
function render(keep){document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));
 document.documentElement.style.setProperty('--acc',col(zone(W?.recovery)));const y=scrollY;app.className=keep?'na':'';
 app.innerHTML=({today:vToday,train:vTrain,learn:vLearn,coach:vCoach,me:vMe})[tab]();keep?scrollTo(0,y):scrollTo(0,0);animate();checkVersionChip()}
function checkVersionChip(){const el=document.getElementById('vchip');if(el&&remote&&remote.version!==VERSION){el.className='chip up';el.textContent='Update '+remote.version}}
function animate(){requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelectorAll('.arc').forEach(a=>{a.style.strokeDashoffset=(+a.dataset.c)*(1-(+a.dataset.t))});
 document.querySelectorAll('[data-n]').forEach(el=>{const n=parseFloat(el.dataset.n);if(isNaN(n))return;const dec=el.dataset.d?1:0,s=el.dataset.s||'',t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/900),e=1-Math.pow(1-k,3);el.textContent=(n*e).toFixed(dec)+s;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}))}
const MEALS=[['Chicken + rice',45,650],['Eggs x4 + bread',26,420],['Protein shake',30,200],['Tuna + salad',32,250]];
function checkinCard(){const ci=DB.get('ci',{})[D0()];if(ci)return `<div class="card sm mu">Check-in saved: soreness ${ci.sore}/5, energy ${ci.energy}/5. <a onclick="resetCi()" style="color:var(--acc)">Change</a></div>`;
 const row=(k)=>[1,2,3,4,5].map(n=>`<a class="${(tmpCi[k]===n)?'on':''}" onclick="ciSet('${k}',${n})">${n}</a>`).join('');
 return `<div><h2>Morning check-in</h2><div class="card"><div class="sm mu">How sore are you? (1 fresh, 5 very sore)</div><div class="sets">${row('sore')}</div><div class="sm mu">How is your energy? (1 low, 5 high)</div><div class="sets">${row('energy')}</div><button onclick="ciSave()">Save check-in</button><div class="sm mu">Whoop cannot feel your body. Your answer adjusts today's workout.</div></div></div>`}
let tmpCi={};
function ciSet(k,n){tmpCi[k]=n;render(true)}
function ciSave(){if(!tmpCi.sore||!tmpCi.energy){alert('Pick both: soreness and energy.');return}const c=DB.get('ci',{});c[D0()]={...tmpCi};DB.set('ci',c);tmpCi={};render(true)}
function resetCi(){const c=DB.get('ci',{});delete c[D0()];DB.set('ci',c);render(true)}
function meal(i){const l=DB.get('log',{});l[D0()]=l[D0()]||{};l[D0()].n=(l[D0()].n||0)+1;l[D0()].protein=(l[D0()].protein||0)+MEALS[i][1];l[D0()].cal=(l[D0()].cal||0)+MEALS[i][2];DB.set('log',l);render(true)}
function toggle(k){const l=DB.get('log',{});l[D0()]=l[D0()]||{};l[D0()][k]=!l[D0()][k];DB.set('log',l);render(true)}
function heatTip(){const h=new Date().getHours();return h>=11&&h<=16?'Dubai heat now: train indoors, drink 500 ml before you go out.':'Tip: add a pinch of salt to one water bottle on hot training days.'}
function tomorrow(){const d=new Date();d.setDate(d.getDate()+1);const day=SPLIT[d.getDay()];const w=W||{};return `<div class="tip"><i style="flex:none;width:28px;text-align:center">📅</i><div><b>${day==='Rest'?'Rest day':day+' day'}</b><div class="mu sm">${day==='Rest'?'Walk and stretch. Eat at maintenance plus protein.':'Plan will adapt to tomorrow\'s recovery.'} Bed by ${bed(w)} to start green.</div></div></div>`}
function weekCard(){const ws=weekDates(),hs=DB.get('hist',{}),fin=DB.get('fin',{}),log=DB.get('log',{}),p=P();const wk=ws.filter(d=>fin[d]).length,rc=ws.map(d=>hs[d]?.recovery).filter(x=>x!=null),sl=ws.map(d=>hs[d]?.sleepHours).filter(x=>x!=null),pr=ws.filter(d=>(log[d]?.protein||0)>=p.protein*.9).length;
 const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;const sc=Math.min(100,wk*14+(avg(sl)?Math.min(30,(avg(sl)/8)*30):0)+pr*4),g=sc>=85?'A':sc>=70?'B':sc>=50?'C':'D';
 return `<div class="card"><div class="top"><div><b>Week report</b><div class="mu sm">${wk} workouts · sleep ${avg(sl)?avg(sl).toFixed(1)+'h':'--'} · recovery ${avg(rc)?Math.round(avg(rc))+'%':'--'} · protein goal ${pr}/7 days</div></div><div style="font-size:42px;font-weight:800;color:var(--acc)">${g}</div></div></div>`}
function weightCard(){const w=DB.get('wt',{}),ks=Object.keys(w).sort(),last=ks.length?w[ks[ks.length-1]]:null;let note='Log your weight a few mornings a week.';
 if(ks.length>=2){const first=ks.find(k=>(new Date(ks[ks.length-1])-new Date(k))/864e5<=14)||ks[0],days=Math.max(1,(new Date(ks[ks.length-1])-new Date(first))/864e5),rate=(last-w[first])/days*7;note=`${rate>=0?'+':''}${rate.toFixed(2)} kg per week. Lean bulk target: +0.15 to +0.35. ${rate<0.1?'Eat 200 kcal more.':rate>0.4?'Too fast, cut 150 kcal.':'On track.'}`}
 return `<div class="card"><b>Body weight</b> <span class="mu sm">${last?last+' kg':'no data'}</span><div class="mu sm" style="margin:6px 0">${note}</div><div class="grid2"><input id="wtin" type="number" step="0.1" placeholder="Today (kg)"><button onclick="saveWt()" style="margin:4px 0 12px">Save</button></div></div>`}
function saveWt(){const v=parseFloat(document.getElementById('wtin').value);if(isNaN(v))return;const w=DB.get('wt',{});w[D0()]=v;DB.set('wt',w);render(true)}
// ---------- actions ----------
function go(t){tab=t;render()}
function add(k,n){const l=DB.get('log',{});l[D0()]=l[D0()]||{};l[D0()][k]=(l[D0()][k]||0)+n;DB.set('log',l);render(true)}
function exAt(ix){return plan(W).ex[ix]}
function setTap(ix,i){const e=exAt(ix),s=DB.get('ses',{});s[D0()]=s[D0()]||{};const a=s[D0()][e.id]=s[D0()][e.id]||[];a[i]=!a[i];DB.set('ses',s);if(a[i])startRest(90);render(true)}
function kgStep(ix,d){const e=exAt(ix),k=DB.get('kg',{});k[e.id]=Math.max(0,lastKg(e.id,e.kg0)+d);DB.set('kg',k);render(true)}
function finish(){const pl=plan(W),ses=DB.get('ses',{})[D0()]||{},prev=DB.get('prev',{});let sets=0,vol=0;
 pl.ex.forEach(e=>{const d=(ses[e.id]||[]).filter(Boolean).length;sets+=d;vol+=d*lastKg(e.id,e.kg0)*parseInt(e.reps);prev[e.id]={all:d>=e.sets}});
 if(!sets){alert('Tap at least one set first.');return}
 DB.set('prev',prev);const f=DB.get('fin',{});f[D0()]={sets,vol:Math.round(vol),day:pl.day};DB.set('fin',f);stopRest();
 openSheetHtml(`<h1>Nice work 💪</h1><div class="grid2" style="margin:14px 0"><div class="stat"><b>${sets}</b><span>Sets done</span></div><div class="stat"><b>${Math.round(vol)}</b><span>kg lifted (est.)</span></div></div><div class="mu">Sleep well tonight, your body builds while you rest. Bed by ${bed(W)}.</div><button onclick="closeSheet()" style="margin-top:14px">Close</button>`);render(true)}
function restDone(){const f=DB.get('fin',{});f[D0()]=f[D0()]?undefined:{sets:0,vol:0,day:'Rest'};if(!f[D0()])delete f[D0()];DB.set('fin',f);render(true)}
let rt=null,rEnd=0;
function startRest(s){rEnd=Date.now()+s*1000;clearInterval(rt);const el=$('#rt');el.classList.add('on');const tick=()=>{const l=Math.ceil((rEnd-Date.now())/1000);if(l<=0){el.textContent='Rest over. Next set 💥';navigator.vibrate?.(200);clearInterval(rt);setTimeout(()=>el.classList.remove('on'),2500);return}el.textContent='Rest '+Math.floor(l/60)+':'+String(l%60).padStart(2,'0')+'  ·  tap to skip'};tick();rt=setInterval(tick,250)}
function stopRest(){clearInterval(rt);$('#rt').classList.remove('on')}
function saveP(){const g=i=>document.getElementById(i).value;DB.set('profile',{name:g('p1'),goal:g('p2'),wake:g('p3'),water:+g('p4'),protein:+g('p5'),cal:+g('p7'),ntfy:g('p6').trim()});go('today')}
function saveM(){const g=i=>{const v=parseFloat(document.getElementById(i).value);return isNaN(v)?undefined:v};const d={recovery:g('m1'),strain:g('m2'),sleepHours:g('m3'),sleepNeededHours:g('m4'),updated:new Date().toISOString()};Object.keys(d).forEach(k=>d[k]===undefined&&delete d[k]);DB.set('manual',{data:d});load().then(()=>go('today'))}
function askN(){Notification.requestPermission().then(r=>alert(r==='granted'?'Notifications on.':'On iPhone: add Pulse to the Home Screen first, then try again.'))}
function exp(){const o={};for(const k in localStorage)if(k.startsWith('pulse.'))o[k]=localStorage[k];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='pulse-backup-'+D0()+'.json';a.click()}
function imp(i){const f=i.files[0];if(!f)return;f.text().then(t=>{const o=JSON.parse(t);for(const k in o)if(k.startsWith('pulse.'))localStorage[k]=o[k];load().then(()=>alert('Imported.'))})}
async function hard(){DB.set('seen',remote?.version||VERSION);(await caches.keys()).forEach(k=>caches.delete(k));(await navigator.serviceWorker.getRegistrations()).forEach(r=>r.unregister());location.href=location.pathname+'?u='+Date.now()}
function openSheetHtml(h){$('#sheetc').innerHTML=h;$('#sheet').classList.add('on')}
function closeSheet(){$('#sheet').classList.remove('on');DB.set('seen',VERSION)}
function openSheet(){const upd=remote&&remote.version!==VERSION;openSheetHtml(`<h1>${upd?'Update '+remote.version+' ready':'What\'s new'}</h1><div class="mu sm">You are on v${VERSION}</div>${upd?'<button onclick="hard()" style="margin-top:12px">Update now</button>':''}${CHANGELOG.map(c=>`<div class="ver"><b>v${c.v}</b> <span class="mu sm">${c.d}</span><ul>${c.n.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}<button class="s" onclick="closeSheet()">Close</button>`)}
document.querySelectorAll('#nav a').forEach(a=>a.onclick=()=>go(a.dataset.t));
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});let had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)location.reload();had=true})}
setInterval(load,10*60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()});
load().then(()=>{if(DB.get('seen')!==VERSION&&DB.get('seen')){openSheet()}else if(!DB.get('seen'))DB.set('seen',VERSION)});

// ---------- Snap meal (photo -> macros via free Gemini proxy) ----------
const SNAP_URL='https://pulse-meal.onrender.com';
let snapSt=null;
function snapCard(){const b=`<input id="snapIn" type="file" accept="image/*" capture="environment" style="display:none" onchange="snapGo(this)"><button class="s" style="width:100%;margin-top:10px" onclick="document.getElementById('snapIn').click()">📸 Snap meal</button>`;
 if(!snapSt)return b;
 if(snapSt.busy)return b+`<div class="sm mu" style="margin-top:8px">Reading your meal... the first photo can take up to a minute.</div>`;
 if(snapSt.err)return b+`<div class="sm" style="margin-top:8px;color:#ff5a6a">${snapSt.err}</div>`;
 const r=snapScaled(),k=snapSt.k||1,c={keep:'#34f0a1',adjust:'#ffc94d',cut:'#ff5a6a'}[r.verdict]||'#ffc94d';
 return b+`<div class="card sm" style="margin-top:10px;border-color:${c}"><b style="color:${c}">${String(r.verdict).toUpperCase()}</b> · ${Math.round(r.kcal)} kcal · P ${Math.round(r.protein)} · C ${Math.round(r.carbs)} · F ${Math.round(r.fat)}<div class="mu" style="margin:6px 0">${(snapSt.r.items||[]).map(i=>i.name).join(', ')}</div><div>${r.advice||''}</div><div style="margin-top:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${[[.5,'Half'],[1,'Normal'],[1.5,'1.5x']].map(x=>`<button class="s" style="${k===x[0]?'border-color:#34f0a1':''}" onclick="snapK(${x[0]})">${x[1]}</button>`).join('')}</div>${snapSt.added?'<div class="mu" style="margin-top:6px">Added to your log</div>':'<button class="s" style="width:100%;margin-top:8px" onclick="snapAdd()">Add to my log</button>'}</div>`}
function snapImg(f){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const k=Math.min(1,800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);const q=document.createElement('canvas');q.width=96;q.height=Math.round(96*c.height/c.width);q.getContext('2d').drawImage(c,0,0,q.width,q.height);ok({b:c.toDataURL('image/jpeg',.7).split(',')[1],th:q.toDataURL('image/jpeg',.5)})};im.onerror=no;im.src=u})}
async function snapGo(el){const f=el.files&&el.files[0];if(!f)return;snapSt={busy:1};render(true);
 try{const sm=await snapImg(f),image=sm.b,ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),100000);
  const r=await fetch(SNAP_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({image,mime:'image/jpeg'}),signal:ctl.signal});clearTimeout(t);
  const j=await r.json();if(!r.ok||j.error)throw new Error('x');snapSt={r:j,th:sm.th,k:1}}catch(e){snapSt={err:'Could not read the photo. Try again in a minute.'}}
 render(true)}
function snapScaled(){const r=snapSt.r,k=snapSt.k||1;return{...r,kcal:r.kcal*k,protein:r.protein*k,carbs:r.carbs*k,fat:r.fat*k}}
function snapK(k){if(snapSt&&snapSt.r&&!snapSt.added){snapSt.k=k;render(true)}}
function coachMeal(r,lg,p){const t=autoCal().cal,left=t-(lg.cal||0),pl=p.protein-(lg.protein||0);let m=r.advice||'';if(r.protein>=35)m+=' Strong protein hit.';if(pl>0&&left>0)m+=' Left today: '+Math.round(left)+' kcal and '+Math.round(pl)+' g protein.';return m.trim()}
function snapAdd(){if(!snapSt||!snapSt.r||snapSt.added)return;const r=snapScaled(),p=P(),l=DB.get('log',{});const lg=l[D0()]=l[D0()]||{};lg.protein=(lg.protein||0)+Math.round(r.protein);lg.cal=(lg.cal||0)+Math.round(r.kcal);lg.n=(lg.n||0)+1;
 (lg.meals=lg.meals||[]).push({id:Date.now(),t:new Date().toTimeString().slice(0,5),name:(snapSt.r.items||[]).map(i=>i.name).slice(0,3).join(', ')||'Meal',cal:Math.round(r.kcal),p:Math.round(r.protein),c:Math.round(r.carbs),f:Math.round(r.fat),v:r.verdict,a:coachMeal(r,lg,p),th:snapSt.th});
 Object.keys(l).forEach(d=>{if((Date.now()-new Date(d+'T12:00:00'))/864e5>21&&l[d].meals)l[d].meals.forEach(m=>delete m.th)});
 DB.set('log',l);snapSt.added=1;render(true)}
function delMeal(id){const l=DB.get('log',{}),lg=l[D0()];if(!lg||!lg.meals)return;const m=lg.meals.find(x=>x.id===id);if(!m)return;lg.meals=lg.meals.filter(x=>x.id!==id);lg.cal=Math.max(0,(lg.cal||0)-m.cal);lg.protein=Math.max(0,(lg.protein||0)-m.p);lg.n=Math.max(0,(lg.n||1)-1);DB.set('log',l);render(true)}
const VC={keep:'#34f0a1',adjust:'#ffc94d',cut:'#ff5a6a'};
function mealList(lg){const ms=lg.meals||[];if(!ms.length)return '';return `<div style="margin-top:12px">${ms.slice().reverse().map(m=>`<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #1b2430">${m.th?`<img src="${m.th}" alt="" style="width:48px;height:48px;border-radius:10px;object-fit:cover;flex:none">`:'<div style="width:48px;height:48px;border-radius:10px;background:#1b2430;flex:none"></div>'}<div style="min-width:0;flex:1"><div class="sm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b style="color:${VC[m.v]||'#ffc94d'}">${m.t}</b> ${m.name}</div><div class="mu sm">${m.cal} kcal · P ${m.p} · C ${m.c} · F ${m.f}</div><div class="mu sm">${m.a||''}</div></div><button class="s" style="width:36px;flex:none;padding:6px" onclick="delMeal(${m.id})">×</button></div>`).join('')}</div>`}
function foodScore(lg,p){if(!lg||!(lg.cal||lg.protein))return null;const t=autoCal().cal,ratio=(lg.cal||0)/t;return Math.round(Math.min(1,(lg.protein||0)/p.protein)*50+30*(1-Math.min(1,Math.abs(1-ratio)/0.4))+20*Math.min(1,(lg.water||0)/p.water))}
function proteinStreak(){const L=DB.get('log',{}),p=P();let n=0,d=new Date();if(!((L[D0()]||{}).protein>=p.protein*.9))d.setDate(d.getDate()-1);for(let i=0;i<60;i++){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if((L[k]||{}).protein>=p.protein*.9){n++;d.setDate(d.getDate()-1)}else break}return n}
function foodStatus(lg,p){const sc=foodScore(lg,p),st=proteinStreak();return `<div class="sm" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><span class="chip" style="color:${sc==null?'#8a97a8':sc>=80?'#34f0a1':sc>=55?'#ffc94d':'#ff5a6a'}">Food score ${sc==null?'--':sc}</span><span class="chip">🔥 Protein streak ${st} day${st==1?'':'s'}</span></div>`}
function foodInsights(){const L=DB.get('log',{}),H=DB.get('hist',{}),p=P(),a=[],b=[];Object.keys(L).forEach(d=>{if(L[d].protein==null)return;const nx=new Date(d+'T12:00:00');nx.setDate(nx.getDate()+1);const k=nx.getFullYear()+'-'+String(nx.getMonth()+1).padStart(2,'0')+'-'+String(nx.getDate()).padStart(2,'0'),r=H[k]&&H[k].recovery;if(r==null)return;(L[d].protein>=p.protein*.9?a:b).push(r)});const av=x=>Math.round(x.reduce((s,y)=>s+y,0)/x.length);
 if(a.length>=3&&b.length>=3)return `On days you hit your protein, next-day recovery averages ${av(a)}%. On other days it is ${av(b)}%.`;return 'Log protein for a few more days. Pulse will then show how food changes your next-day recovery.'}
function gallery(){const L=DB.get('log',{}),o=[];Object.keys(L).sort().reverse().forEach(d=>(L[d].meals||[]).slice().reverse().forEach(m=>{if(m.th&&o.length<18)o.push([d,m])}));if(!o.length)return '<div class="mu sm">Your meal photos will show here after you snap a meal.</div>';return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${o.map(x=>`<div style="position:relative"><img src="${x[1].th}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;border:2px solid ${VC[x[1].v]||'#ffc94d'}"><div class="sm mu" style="text-align:center">${x[0].slice(5)} · ${x[1].cal}</div></div>`).join('')}</div>`}

// ---------- Progress photos: private, Firestore under your own login only ----------
let prog={list:null,busy:0,msg:''};
function progCol(){return cl.fs.collection(cl.db,'users',cu.uid,'history')}
async function progLoad(){if(!cu||!clOk||prog.list||prog.busy)return;prog.busy=1;try{const q=cl.fs.query(progCol(),cl.fs.where('kind','==','progth'));const r=await cl.fs.getDocs(q);prog.list=r.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.ts-a.ts)}catch(e){prog.list=[];prog.msg='Could not load photos.'}prog.busy=0;if(tab==='learn')render(true)}
function progImg(f,mx,q){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const k=Math.min(1,mx/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};im.onerror=no;im.src=u})}
function progCtx(){const lg=DB.get('log',{})[D0()]||{},wt=DB.get('wt',{}),ks=Object.keys(wt).sort(),w=W||{};return{rec:w.recovery??null,kg:ks.length?wt[ks[ks.length-1]]:null,cal:lg.cal||0,protein:lg.protein||0}}
async function progAdd(el){const f=el.files&&el.files[0];if(!f||!cu||!clOk)return;prog.busy=1;prog.msg='Saving privately...';render(true);
 try{const [img,th]=await Promise.all([progImg(f,1000,.72),progImg(f,220,.6)]),id=String(Date.now()),ts=Date.now(),date=D0(),ctx=progCtx();
  await cl.fs.setDoc(cl.fs.doc(cl.db,'users',cu.uid,'history','pf_'+id),{kind:'progfull',ts,date,img});
  await cl.fs.setDoc(cl.fs.doc(cl.db,'users',cu.uid,'history','pt_'+id),{kind:'progth',ts,date,th,ctx});
  prog.list=null;prog.msg='Saved to your private account.'}catch(e){prog.msg='Could not save. Try again.'}
 prog.busy=0;await progLoad();render(true)}
async function progOpen(id){const o=document.createElement('div');o.id='pov';o.style.cssText='position:fixed;inset:0;z-index:99;background:#05080cf2;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:12px';o.innerHTML='<div class="mu sm">Loading...</div>';document.body.appendChild(o);
 try{const d=await cl.fs.getDoc(cl.fs.doc(cl.db,'users',cu.uid,'history','pf_'+id.slice(3)));o.innerHTML=`<img src="${d.data().img}" alt="" style="max-width:100%;max-height:72vh;border-radius:14px"><div class="mu sm">${d.data().date}</div><div style="display:flex;gap:10px;width:100%"><button class="s" style="flex:1" onclick="document.getElementById('pov').remove()">Close</button><button class="s" style="flex:1;color:#ff5a6a" onclick="progDel('${id}')">Delete</button></div>`}catch(e){o.innerHTML='<div class="sm">Could not open.</div><button class="s" onclick="document.getElementById(\'pov\').remove()">Close</button>'}}
async function progDel(id){if(!confirm('Delete this photo for good?'))return;try{await cl.fs.deleteDoc(cl.fs.doc(cl.db,'users',cu.uid,'history',id));await cl.fs.deleteDoc(cl.fs.doc(cl.db,'users',cu.uid,'history','pf_'+id.slice(3)))}catch(e){}document.getElementById('pov')?.remove();prog.list=null;await progLoad();render(true)}
function progCheck(L){if(!L||L.length<2)return 'Add a photo every 1 to 2 weeks, same light and pose. Pulse then compares your weight, food and training between photos.';
 const a=L[L.length-1],b=L[0],days=Math.max(1,Math.round((b.ts-a.ts)/864e5)),lg=DB.get('log',{}),H=DB.get('hist',{}),fin=DB.get('fin',{}),ds=Object.keys(lg).filter(d=>d>=a.date&&d<=b.date),pp=ds.map(d=>lg[d].protein).filter(x=>x>0),av=x=>x.length?Math.round(x.reduce((s,y)=>s+y,0)/x.length):null,rc=Object.keys(H).filter(d=>d>=a.date&&d<=b.date).map(d=>H[d].recovery).filter(x=>x!=null),wk=Object.keys(fin).filter(d=>d>=a.date&&d<=b.date).length,o=[];
 o.push(`${days} days between your first and latest photo.`);
 if(a.ctx&&b.ctx&&a.ctx.kg&&b.ctx.kg){const d=b.ctx.kg-a.ctx.kg,r=d/days*7;o.push(`Weight ${d>=0?'+':''}${d.toFixed(1)} kg (${r>=0?'+':''}${r.toFixed(2)} kg per week). Lean bulk target is +0.25 to +0.5 kg per week.`)}
 if(pp.length)o.push(`Protein averaged ${av(pp)} g on logged days (goal ${P().protein}).`);if(wk)o.push(`${wk} workouts counted.`);if(rc.length)o.push(`Average recovery ${av(rc)}%.`);return o.join(' ')}
function progCard(){if(!cu)return `<div class="card sm mu">Progress photos are private. Sign in on the Me tab first. Photos live only in your own login, never in the repo, never public.</div>`;
 progLoad();const L=prog.list;
 return `<div class="card"><input id="progIn" type="file" accept="image/*" style="display:none" onchange="progAdd(this)"><button class="s" style="width:100%" ${prog.busy?'disabled':''} onclick="document.getElementById('progIn').click()">📷 Add progress photo</button>
 <div class="mu sm" style="margin:8px 0">${prog.msg||'Private. Only resized, never edited or shared.'}</div>
 ${L&&L.length?`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${L.slice(0,30).map(x=>`<div onclick="progOpen('${x.id}')"><img src="${x.th}" alt="" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><div class="sm mu" style="text-align:center">${x.date.slice(5)}${x.ctx&&x.ctx.kg?' · '+x.ctx.kg+'kg':''}</div></div>`).join('')}</div>`:(L?'':'<div class="mu sm">Loading...</div>')}
 <div class="tip" style="margin-top:10px"><i style="flex:none;width:28px;text-align:center">🧭</i><div>${progCheck(L)}</div></div></div>`}

// ---------- Coach chat (Gemini via the Render proxy, key stays server-side) ----------
let coach={busy:0};
function coachCtx(){const w=W||{},p=P(),lg=DB.get('log',{})[D0()]||{},pl=plan(w),fin=DB.get('fin',{}),wk=weekDates().filter(d=>fin[d]).length,wt=DB.get('wt',{}),ks=Object.keys(wt).sort(),a=autoCal();
 return{time:new Date().toTimeString().slice(0,5),recovery:w.recovery??null,hrv:w.hrv??null,rhr:w.rhr??null,sleepHours:w.sleepHours??null,sleepNeeded:w.sleepNeededHours??null,strain:w.strain??null,todayPlan:pl.title,caloriesToday:lg.cal||0,calorieTarget:a.cal,proteinToday:lg.protein||0,proteinGoal:p.protein,waterMl:lg.water||0,mealsToday:(lg.meals||[]).map(m=>m.name+' '+m.cal+'kcal').slice(-6),workoutsThisWeek:wk,weightKg:ks.length?wt[ks[ks.length-1]]:null,goal:p.goal}}
function coachMsgs(){return DB.get('coach',[])}
function vCoach(){const ms=coachMsgs(),q=['أتمرن النهاردة؟','آكل إيه دلوقتي؟','أنام امتى؟','قيّم يومي'];
 return `<div class="view">${head('Coach','Ask anything. Short and honest.')}
 <div class="card" style="min-height:26vh">${ms.length?ms.map(m=>`<div style="display:flex;justify-content:${m.r==='u'?'flex-end':'flex-start'};margin:6px 0"><div class="sm" dir="auto" style="max-width:86%;padding:9px 12px;border-radius:14px;background:${m.r==='u'?'var(--c3)':'#0f1620'};border:1px solid var(--ln);line-height:1.5;white-space:pre-wrap">${String(m.t).replace(/</g,'&lt;')}</div></div>`).join(''):'<div class="mu sm" dir="auto">أهلاً يا أحمد. أنا الكوتش. بشوف الريكفري والنوم والأكل والتمرين بتوعك، اسألني أي حاجة.</div>'}
 ${coach.busy?'<div class="mu sm" style="margin:6px 0">Coach is typing... the first reply can take up to a minute.</div>':''}</div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${q.map(t=>`<button class="s" style="padding:10px 8px;margin:0" dir="auto" onclick="coachSend('${t}')">${t}</button>`).join('')}</div>
 <div style="display:flex;gap:8px"><input id="cin" dir="auto" placeholder="اكتب رسالتك" style="flex:1;min-width:0;margin:0" onkeydown="if(event.key==='Enter')coachSend()"><button style="width:auto;padding:0 18px" onclick="coachSend()">Send</button></div>
 ${ms.length?'<button class="s" onclick="DB.set(\'coach\',[]);render(true)">Clear chat</button>':''}</div>`}
async function coachSend(t){const el=document.getElementById('cin');t=(t||(el&&el.value)||'').trim();if(!t||coach.busy)return;const ms=coachMsgs();ms.push({r:'u',t});DB.set('coach',ms.slice(-40));coach.busy=1;render(true);scrollTo(0,document.body.scrollHeight);
 try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),100000),r=await fetch(SNAP_URL+'/chat',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({messages:coachMsgs().slice(-12),ctx:coachCtx()}),signal:ctl.signal});clearTimeout(to);const j=await r.json();if(!r.ok||!j.reply)throw 0;const m=coachMsgs();m.push({r:'m',t:j.reply});DB.set('coach',m.slice(-40))}
 catch(e){const m=coachMsgs();m.push({r:'m',t:'مش قادر أرد دلوقتي. جرب كمان دقيقة.'});DB.set('coach',m.slice(-40))}
 coach.busy=0;render(true);scrollTo(0,document.body.scrollHeight)}
(function(){const n=document.getElementById('nav'),me=n&&n.querySelector('[data-t=me]');if(n&&me&&!n.querySelector('[data-t=coach]')){const a=document.createElement('a');a.dataset.t='coach';a.innerHTML='<b>💬</b>Coach';a.onclick=()=>go('coach');n.insertBefore(a,me)}})();

// ---------- Private Whoop data (Firestore, readable only when signed in) ----------
const SYNC_UID='jonII668jJYgUKp47E6CwFKXdIO2';
async function privWhoop(){try{const d=await cl.fs.getDoc(cl.fs.doc(cl.db,'users',cu.uid,'history','whoop_latest'));let dd0=d;if(!d.exists()){dd0=await cl.fs.getDoc(cl.fs.doc(cl.db,'users',SYNC_UID,'history','whoop_latest'))}if(!dd0.exists())return;const p=JSON.parse(dd0.data().data||'{}');if(!p||p.recovery==null&&!(p.history||[]).length)return;
 if(W&&W.updated&&p.updated&&new Date(W.updated)>new Date(p.updated))return;
 const hist=DB.get('hist',{}),dd=(p.updated||'').slice(0,10)||D0();W=p;hist[dd]={...hist[dd],...pick(p)};(p.history||[]).forEach(h=>{hist[h.d]={...hist[h.d],...h}});DB.set('hist',hist);DB.set('lastW',W);render(true)}catch(e){}}
