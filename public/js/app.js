'use strict';
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=t=>{const[y,m,d]=t.split('-').map(Number);return new Date(y,m-1,d,12)};
const add=(t,n)=>{const d=parse(t);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const today=()=>iso(new Date()),monday=t=>add(t,-((parse(t).getDay()+6)%7));
const nice=(t,o={weekday:'long',day:'numeric',month:'long'})=>parse(t).toLocaleDateString('en-GB',o);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

// ---------- saved data: one record in this browser, nothing is sent anywhere ----------
// {v,profile,first,days:{date:{s,w,f,p,kg,pu,ss,wm,x}},settings,adjust,draft}
const KEY='yourworkout';let store={v:1,days:{},settings:{}},saveErr=false,docs={},PLAN=null,PHASES=[];
const num=(v,lo,hi,d)=>{v=+v;return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):d},one=(v,list,d)=>list.includes(v)?v:d,isDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&iso(parse(d))===d;
function cleanProfile(p){if(!p||typeof p!=='object')return null;const o={goal:one(p.goal,['fat','muscle','fit'],'fit'),unit:one(p.unit,['kg','lb'],'kg'),hu:one(p.hu,['ft','cm'],'ft'),age:num(p.age,5,100,30),height:num(p.height,100,240,170),weight:num(p.weight,25,350,70),target:p.target?num(p.target,25,350,null):null,weeks:Math.round(num(p.weeks,2,156,12)),exp:one(p.exp,['new','some','regular'],'new'),push:one(p.push,['unsure','none','few','some','many'],'unsure'),sex:one(p.sex,['female','male','none'],''),days:Math.round(num(p.days,1,6,3)),mins:num(p.mins,15,60,30),db:num(p.db,0,60,0),ramadan:!!p.ramadan,pain:(Array.isArray(p.pain)?p.pain:[]).filter(a=>['back','shoulder','knee'].includes(a)),cleared:!!p.cleared,warning:!!p.warning,doctorOk:!!p.doctorOk,pregnant:!!p.pregnant,eating:!!p.eating,sleep:num(p.sleep,3,10,7)};
  o.start=isDate(p.start||'')?p.start:today();o.from=isDate(p.from||'')?p.from:o.start;return o}
function cleanDays(ds){const out={};for(const d in ds||{}){const e=ds[d];if(!isDate(d)||!e||typeof e!=='object')continue;const o={};
  for(const[k,l]of[['s',['A','B','none']],['w',['yes','no']],['f',['g','a','r']],['p',['yes','no']]])if(l.includes(e[k]))o[k]=e[k];
  for(const[k,h]of[['kg',350],['pu',200],['ss',100],['wm',300]])if(Number.isFinite(e[k]))o[k]=num(e[k],0,h,0);
  if(e.x&&Array.isArray(e.x.m)){const m=e.x.m.filter(m=>m&&MOVES[m.c]&&Array.isArray(m.s)&&m.s.length).map(m=>({n:String(m.n).slice(0,80),c:m.c,s:m.s.filter(Array.isArray).map(a=>[num(a[0],0,999,0),num(a[1],0,300,0),one(a[2],['e','r','h'],'')])}));if(m.length){o.x={k:e.x.k==='B'?'B':'A',sec:num(e.x.sec,0,36000,0),m};if(e.x.part)o.x.part=1}}
  if(Object.keys(o).length)out[d]=o}return out}
function cleanStore(o){const s=o.settings||{},a=o.adjust;return{v:1,profile:cleanProfile(o.profile),first:isDate(o.first||'')?o.first:undefined,days:cleanDays(o.days),draft:o.draft&&typeof o.draft==='object'?o.draft:undefined,
  settings:{...(s.rest?{rest:num(s.rest,15,300,60)}:{}),snd:s.snd!==false,voice:!!s.voice},adjust:a&&LV[a.level]?{level:a.level,back:num(a.back,0,2,0),...(isDate(a.until||'')?{until:a.until}:{})}:undefined}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store));saveErr=false}catch(e){saveErr=true}sync()}
function sync(){docs={...store.days,settings:store.settings,adjust:store.adjust};const p=store.profile;PLAN=p?Rules.makePlan(p):null;PHASES=PLAN?PLAN.phases:[]}
const merged=(a={},b={})=>{const o={...a,...b};for(const k in o)if(o[k]===null)delete o[k];return o};
function patch(id,v){if(id==='settings'||id==='adjust')store[id]=merged(store[id],v);else{const e=merged(store.days[id],v);if(Object.keys(e).length)store.days[id]=e;else delete store.days[id]}save();render()}
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue&&!live){try{store=cleanStore(JSON.parse(e.newValue));sync();render()}catch(x){}}});
const P=()=>store.profile,S=()=>({rest:PLAN?.rest||60,snd:true,...store.settings});
const setS=v=>patch('settings',v),W=kg=>Rules.kgText(+kg,P().unit),toUnit=(kg,u=P().unit)=>Math.round((u==='lb'?kg*2.20462:kg)*10)/10,fromUnit=(v,u=P().unit)=>Math.round((u==='lb'?v/2.20462:v)*100)/100;

// ---------- the plan's calendar ----------
const RAMADAN=[['2027-02-08','2027-03-08'],['2028-01-28','2028-02-26'],['2029-01-16','2029-02-13'],['2030-01-06','2030-02-04']];// expected; they depend on the moon
const ram=t=>P().ramadan?RAMADAN.find(([a,b])=>t>=a&&t<=add(b,12)):null,inRam=t=>{const r=ram(t);return!!r&&t<=r[1]},lightTime=t=>!!ram(t);
const start=()=>P().start,first=()=>store.first||start(),END=()=>add(start(),PLAN.weeks*7-1);
const weekNo=t=>Math.floor(diff(start(),t)/7)+1;
const phaseAt=t=>Math.max(0,PHASES.findIndex((p,i)=>i===PHASES.length-1||weekNo(t)<=p.to));
const goalS=mon=>{const late=diff(mon,start());return Math.max(1,inRam(add(mon,3))?Math.min(2,PLAN.days-1):late>0&&late<7?Math.ceil(PLAN.days*(7-late)/7):PLAN.days)},goalW=()=>PLAN.walks;
const lifted=e=>!!e&&(e.s==='A'||e.s==='B');
const dates=()=>Object.keys(store.days).sort();
const inPlan=d=>d>=first();
const weekOf=mon=>{let s=0,w=0;for(let i=0;i<7;i++){const e=docs[add(mon,i)];if(lifted(e))s++;if(e?.w==='yes')w++}return{s,w}};
const LV={rest:'rest, no strength work',minimal:'one set of each exercise',light:'two sets at most',normal:'the normal plan',extra:'one extra set, up to four'};
const adj=()=>{const a=docs.adjust;return a&&LV[a.level]&&!(a.level==='normal'&&!a.back)&&(!a.until||a.until>=today())?a:null};
const describe=a=>LV[a.level]+(a.back?', going back '+plural(+a.back,'stage'):'')+(a.until?(a.until===today()?', today only':', until '+nice(a.until,{day:'numeric',month:'long'})):', until you remove it');
const nextLetter=t=>{const p=dates().filter(d=>inPlan(d)&&d<t&&lifted(docs[d]));return p.length&&docs[p[p.length-1]].s==='A'?'B':'A'};
const range=reps=>{const m=reps.match(/(\d+)(?:–(\d+))?/);return[+m[1],+(m[2]||m[1])]};
function lastOf(name,before='9'){const ds=dates().filter(d=>d<before).reverse();for(const d of ds){const m=docs[d].x?.m?.find(m=>m.n===name&&m.s.length);if(m)return{d,s:m.s}}return null}
function target(name,reps){ // one more than last time, within the range; steady if it was too hard
  const[lo,hi]=range(reps),l=lastOf(name,today());if(!l)return lo;
  const r=Math.min(...l.s.map(s=>+s[0])),hard=l.s.some(s=>s[2]==='h');
  return Math.max(lo,Math.min(hi,hard?r:r+1));
}
function build(t,letter,level,back=0){
  return PHASES[Math.max(0,phaseAt(t)-back)][letter].map(raw=>{const[name,n,rt,c,was]=raw.split('|'),sets=level==='minimal'?1:level==='light'?Math.min(2,+n):level==='extra'?Math.min(4,+n+1):+n;return{n:name,rt,c,was,sets,done:[]}});
}
const minutes=items=>Rules.minutes(items.map(x=>({sets:x.sets,reps:x.rt})),PLAN.warm,+S().rest);
const streak=t=>{let n=0;while(lifted(docs[add(t,-1-n)]))n++;return n};// strength days in a row before t
function plan(){
  const t=today(),e=docs[t]||{},a=adj()||{level:'normal',back:0},before=t<start(),letter=nextLetter(t),mon=monday(t),wk=weekOf(mon),walk=PHASES[Math.max(0,phaseAt(t)-(a.back||0))].walk;
  let level=a.level,why='';
  if(level!=='normal')why=describe(a);
  if(lightTime(t)&&['normal','extra'].includes(level)){level='light';why=inRam(t)?'Two sets at most for Ramadan. Train after iftar.':'Two sets while you ease back after Ramadan.'}
  if(e.f==='a'&&['normal','extra'].includes(level)){level='light';why='Two sets at most, because you feel tired.'}
  const items=build(t,letter,level==='rest'?'minimal':level,a.back||0),base={t,letter,items,level,why,walk,e,before};
  if(t>END())return{...base,type:'walk',title:'Plan complete',over:true,sub:`${PLAN.weeks} weeks done. Time to set the next goal.`};
  if(lifted(e))return{...base,type:'done',title:'Strength done',sub:e.w==='yes'?'Walk done too. Nothing else today.':`Optional: an easy ${walk} minute walk.`};
  if(e.p==='yes')return{...base,type:'pain',title:'No strength today',sub:'Your pain is worse than usual. This never counts against you. If it keeps happening, get it checked.'};
  if(e.f==='r'||level==='rest')return{...base,type:'rest',title:'Rest today',sub:e.f==='r'?'You feel drained, so sleep comes first.':'Your plan is set to rest.'};
  if(!before&&streak(t)>=(PLAN.split?3:1))return{...base,type:'walk',title:e.w==='yes'?'Walk done':'Walk today',sub:e.w==='yes'?'Your muscles rebuild between sessions. See you tomorrow.':`${walk} easy minutes. You should still be able to talk.`};
  if(!before&&wk.s>=goalS(mon))return{...base,type:'walk',title:e.w==='yes'?'Walk done':wk.w>=goalW()?'Week complete':'Walk today',sub:'You have reached this week’s strength goal.'+(e.w==='yes'?'':` An easy ${walk} minute walk is a good choice.`)};
  return{...base,type:'strength',title:(before?'Try Session ':'Session ')+letter,sub:''};
}

// ---------- painting ----------
const html={};
function put(id,h){if(html[id]===h)return;html[id]=h;const n=$(id),f=n.contains(document.activeElement)?document.activeElement:null,key=f&&[f.dataset.do,f.dataset.v];
  n.innerHTML=h;paintFigures(n);if(key){const b=[...n.querySelectorAll('[data-do]')].find(b=>b.dataset.do===key[0]&&b.dataset.v===key[1]);b?.focus({preventScroll:true})}}
const btn=(d,label,c='',v='')=>`<button type="button" class="btn ${c}" data-do="${d}" data-v="${esc(v)}">${label}</button>`;
const CLOSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const seg=(d,opts,cur)=>`<div class="seg">${opts.map(([v,l])=>`<button type="button" data-do="${d}" data-v="${v}" aria-pressed="${cur===v.split(':').pop()}">${l}</button>`).join('')}</div>`;
const moveList=(items,big)=>`<ul class="moves">${items.map(x=>`<li><button type="button" data-do="info" data-v="${esc([x.c,x.n,x.rt,x.was||''].join('|'))}"><span class="thumb">${figure(x.c,{still:1,label:' '})}</span><span><b>${esc(x.n)}</b><small>${x.was?'Stands in for '+esc(x.was.toLowerCase()):x.hint||'See how'}</small></span><span class="big">${x.sets} × ${esc(x.rt.replace(/ each.*| seconds.*/,''))}${/each/.test(x.rt)?'<small style="display:block;font:14px/1.1 Sofia Sans,sans-serif">each side</small>':''}</span></button></li>`).join('')}</ul>`;
const saveText=()=>saveErr?'<b>Not saved: this browser is blocking storage</b>':'Saved on this device';
function dayBtn(d,future){const e=docs[d]||{},t=today();return`<button type="button" class="day ${lifted(e)?'s':e.w==='yes'||e.x?'w':future||''} ${d===t?'t':''}" data-do="day" data-v="${d}" ${d>t?'disabled':''} aria-label="${nice(d)}: ${lifted(e)?'Session '+e.s:e.x?'part session':'no strength'}${e.w==='yes'?', walked':''}">${parse(d).getDate()}<small>${(lifted(e)?e.s:e.x?'part':'')+(e.w==='yes'?(lifted(e)||e.x?' + ':'')+'W':'')}</small></button>`}
let tab='today',live=null;
function render(){
  if(!P()||!$('onb').hidden)return;const p=plan(),t=p.t,e=p.e,wk=weekNo(t),d2=diff(t,start()),mon=monday(t),got=weekOf(mon),gs=goalS(mon);
  const sets=p.items.reduce((a,x)=>a+x.sets,0),kit=p.items.some(x=>FIG[x.c].db)?' · dumbbells':'';
  const line=`${plural(p.items.length,'move')} · ${plural(sets,'set')} · about ${minutes(p.items)} min${kit}`;
  let acts='';
  if(live)acts=btn('resume','Resume workout','go xl');
  else if(p.type==='strength')acts=btn('start','Start workout','go xl')+(e.w==='yes'?'':btn('walk','I walked today','clear'));
  else if(p.over)acts=btn('redo','Plan my next goal','go xl')+btn('start','Train with the last stage','clear');
  else if(p.type==='pain')acts=btn('urgent','When to get urgent help','go')+(e.w==='yes'?'':btn('walk','I walked today','clear'));
  else if(p.type==='done')acts=(e.w==='yes'?'':btn('walk','I walked today','go xl'))+(e.x?btn('summary','See today’s session','clear',t):'');
  else acts=(e.w==='yes'?'':btn('walk','I walked today','go xl'))+btn(p.type==='rest'?'gentle':'start',p.type==='rest'?'Do one gentle set of each instead':'Do strength anyway','clear');
  const fig=live?live.items[live.i]?.c||'walk':p.type==='strength'?p.items[0].c:p.type==='walk'&&e.w!=='yes'?'walk':p.type==='done'?'march':'rest';
  put('hero',`<div class="bar"><p>${nice(t)}<span role="status">${saveText()}</span></p></div>
  <div class="lead"><div><h1>${live?'Session '+live.letter+', paused':p.title}</h1><p class="sub">${live?plural(doneSets(live),'set')+' of '+allSets(live)+' done.':p.type==='strength'?line:p.sub}</p>${!live&&p.type==='strength'&&p.why?`<p class="sub">${['light','minimal'].includes(p.level)?'<b>Lighter today.</b> ':''}${esc(p.why)}</p>`:''}</div>${figure(fig,{label:'Animated figure showing the movement'})}<div class="acts">${acts}</div></div>`);

  const gap=(()=>{const ds=dates().filter(d=>inPlan(d)&&d<=t&&(lifted(docs[d])||docs[d].w==='yes'||docs[d].x));return diff(ds.pop()||start(),t)})();
  const yday=docs[add(t,-1)]||{};
  const needs=p.items.some(x=>x.was),lastKg=dates().filter(d=>docs[d].kg!==undefined).pop();
  put('todayL',`${weighing()&&!p.before&&diff(lastKg&&lastKg>P().from?lastKg:P().from,t)>=7?`<section class="sec"><h2>Weekly weigh-in</h2><p style="margin:4px 0 10px"><small>Optional. Same time of day each week works best.</small></p><form class="weigh" data-form="weigh"><input type="number" step="0.1" min="20" max="800" inputmode="decimal" id="kgnow" aria-label="Weight in ${P().unit}" placeholder="${P().unit}"><button class="btn go">Save</button></form></section>`:''}${adj()?`<div class="note"><p><b>Your change:</b> ${esc(describe(adj()))}.</p>${btn('unadjust','Go back to the normal plan')}</div>`:!p.before&&gap>=14&&t<=END()?`<div class="note"><h3>Welcome back</h3><p>Nothing is lost. Start with a week of two easy sets${phaseAt(t)?', one step back in the plan':''}, then carry on.</p>${btn('comeback','Use an easier week','go',gap>=42?2:1)}</div>`:''}
  <section class="sec"><h2>How are you today?</h2>
  <div class="q" role="group" aria-label="How you feel">${seg('feel',[['f:g','Good'],['f:a','Tired'],['f:r','Drained']],e.f)}</div>
  <div class="q" role="group" aria-labelledby="painq"><p id="painq" style="font-weight:600;margin-bottom:6px">Is any pain worse than usual?${yday.p==='yes'&&!e.p?' You said yes yesterday.':''}</p>${seg('feel',[['p:no','No'],['p:yes','Yes']],e.p)}</div></section>
  ${['strength','walk','rest'].includes(p.type)?`<section class="sec"><h2>${p.type==='strength'?'In this session':'Next: Session '+p.letter}</h2>${needs?'<p style="margin-top:6px"><small>Some moves have gentler stand-ins until a doctor or physiotherapist clears you.</small></p>':''}${moveList(p.items)}</section>`:''}`);
  const left=[];let planS=Math.max(0,gs-got.s);
  for(let i=0;i<7;i++){const d=add(mon,i);let f='';if(d>=t&&d>=start()&&planS&&!lifted(docs[d])&&(PLAN.split||!lifted(docs[add(d,-1)])&&left[i-1]!=='plan')&&!(d===t&&p.type!=='strength')){f='plan';planS--}left.push(f)}
  const run=weeksRun();
  put('todayR',`<section class="sec"><h2>${p.before?'Before you start':'This week'}</h2>
  ${p.before?`<p style="margin-top:6px">The plan begins ${nice(start())}, in ${plural(d2,'day')}. Practice is optional and does not change your first session.</p>`:`<div class="goals"><div><span class="big">${got.s} of ${gs}</span><div class="pips">${pips(got.s,gs)}</div>Strength</div><div><span class="big">${got.w} of ${goalW()}</span><div class="pips">${pips(got.w,goalW())}</div>Walks</div></div>`}
  <div class="days" style="margin-top:14px">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<span>${x}</span>`).join('')}${left.map((f,i)=>dayBtn(add(mon,i),f)).join('')}</div>
  <p style="margin-top:12px"><small>${p.before?'Tap a day to add or change what you did.':`Dashed days are a suggestion; any day works. ${run>1?plural(run,'active week')+' so far, and one quiet week does not end the run.':'Every Monday is a fresh start: missed sessions are never owed.'} Tap a day to change it.`}</small></p></section>
  <section class="sec"><h2>${wk<1?PLAN.weeks+' weeks ahead':wk>PLAN.weeks?PLAN.weeks+' weeks done':'Week '+wk+' of '+PLAN.weeks}</h2><p style="margin-top:6px">${esc(PHASES[phaseAt(t)].name)}. ${inRam(t)?'Ramadan: hold your progress with short, easy sessions.':PHASES[phaseAt(t)].note}</p><p style="margin-top:12px" class="row">${btn('tab','See the plan','','plan')}${btn('adjust','Adjust it')}</p></section>`);
  if(tab==='plan')renderPlan();if(tab==='progress')renderProgress();if(tab==='you')renderYou();
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
}
const pips=(n,g)=>Array.from({length:g},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');
const activeWeek=m=>{const w=weekOf(m);return w.s+w.w>0};
function weeksRun(){let n=0,w=monday(today()),miss=0;if(!activeWeek(w))w=add(w,-7);while(w>=monday(first())){if(activeWeek(w)){n++;miss=0}else if(++miss>1)break;w=add(w,-7)}return n}
const clearNote=()=>P().pain.length?`<div class="note"><p><b>${P().cleared?'Cleared by a professional.':'Get your '+P().pain.join(' and ')+' checked.'}</b> ${P().cleared?'All moves are in your sessions.':'Until a doctor or physiotherapist clears you, moves that load it have gentler stand-ins.'}</p><label class="check"><input type="checkbox" id="c1" data-clear ${P().cleared?'checked':''}>A doctor or physiotherapist cleared me</label></div>`:'';
function renderPlan(){
  const t=today(),cur=phaseAt(t),stages=PHASES.map((ph,n)=>`<details class="phase" ${n===cur?'open':''}><summary>${ph.name}<small>Weeks ${ph.from}–${ph.to} · ${nice(add(start(),(ph.from-1)*7),{day:'numeric',month:'short'})} to ${nice(add(start(),ph.to*7-1),{day:'numeric',month:'short'})} · walks of ${ph.walk} min</small></summary><div class="grid">${['A','B'].map(k=>`<div style="padding-bottom:16px"><h3>Session ${k}${PLAN.split?k==='A'?', legs':', upper body':''}</h3>${moveList(ph[k].map(r=>{const q=r.split('|');return{n:q[0],sets:q[1],rt:q[2],c:q[3],was:q[4]}}))}</div>`).join('')}</div></details>`).join('');
  put('planbody',`<p style="margin-top:6px">${plural(PLAN.days,'strength session')} and ${plural(PLAN.walks,'walk')} a week, for ${PLAN.weeks} weeks. Sessions A and B take turns.</p>${clearNote()}
  <p class="row" style="margin:16px 0 10px">${btn('adjust','Adjust my plan')}${btn('redo','Change my goal or answers')}</p>${stages}
  <div class="grid"><section class="sec"><h2>Getting harder</h2><ul class="txt"><li>The app suggests one more rep than last time, up to the top of the range.</li><li>At the top, change one thing: go slower, or use a harder version or more weight.</li><li>Stop each set with about three good reps left.</li></ul></section>
  ${P().ramadan?`<section class="sec"><h2>Ramadan</h2><ul class="txt"><li>Sessions drop to two sets during Ramadan and for 12 days after. Expected dates are used; they depend on the moon.</li><li>Train after iftar and walk gently.</li><li>Don’t train hard while fasting.</li></ul></section>`:''}
  <section class="sec"><h2>Sleep</h2><ul class="txt"><li>Most adults need 7–9 hours.</li><li>Go to bed 15–30 minutes earlier each week until you get there.</li><li>Put the phone away before sleep.</li></ul></section>
  <section class="sec"><h2>Food</h2><ul class="txt"><li>Eat regular meals with some protein in each: eggs, lentils, beans, chicken, fish or yoghurt.</li><li>Keep something easy ready for busy days.</li><li>After a big meal, just eat your next one as normal.</li><li>If eating feels out of control, talk to a doctor.</li></ul></section>
  <section class="sec"><h2>Stay safe</h2><ul class="txt"><li>Stop if pain builds.</li><li>Use a chair and counter that cannot slide.</li><li>Move for a few minutes every 30–45 minutes of sitting.</li></ul><p style="margin-top:12px">${btn('urgent','When to get urgent help')}</p></section></div>`);
}
const weighing=()=>Rules.wantsWeight(P());
function goalChart(p,from,pts,wide){ // the planned line from today's weight to the goal, plus real weigh-ins
  const X=Math.max(280,Math.min(wide||innerWidth-40,600)),H=200,l=6,rr=X-6,end=add(from,p.weeks*7),all=[p.weight,p.target,...pts.map(q=>q[1])],lo=Math.min(...all),hi=Math.max(...all),k=hi-lo||1,x=d=>l+Math.max(0,Math.min(1,diff(from,d)/(p.weeks*7)))*(rr-l),y=v=>40+(hi-v)/k*(H-90),T=v=>esc(Rules.kgText(v,p.unit)),down=p.target<p.weight;
  return`<svg class="chart" viewBox="0 0 ${X} ${H}" height="${H}" role="img" aria-label="Planned line from ${T(p.weight)} to ${T(p.target)}"><path d="M${l} ${y(p.weight)}L${rr} ${y(p.target)}" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>${pts.length?`<path d="${pts.map((q,i)=>(i?'L':'M')+x(q[0]).toFixed(1)+' '+y(q[1]).toFixed(1)).join('')}" fill="none" stroke="var(--go)" stroke-width="4" stroke-linejoin="round"/>${pts.map(q=>`<circle cx="${x(q[0]).toFixed(1)}" cy="${y(q[1]).toFixed(1)}" r="5" fill="var(--go)"/>`).join('')}`:`<circle cx="${l+2}" cy="${y(p.weight)}" r="7" fill="var(--go)"/>`}<circle cx="${rr-2}" cy="${y(p.target)}" r="7" fill="currentColor"/>
  <text x="${l}" y="${y(p.weight)+(down?-16:28)}">Start ${T(p.weight)}</text><text x="${rr}" y="${y(p.target)+(down?28:-16)}" text-anchor="end">Goal ${T(p.target)}</text><text x="${rr}" y="${H-4}" text-anchor="end">${nice(end,{day:'numeric',month:'short',year:'numeric'})}</text></svg>`}
function renderProgress(){
  const t=today(),wk=Math.max(0,Math.min(PLAN.weeks,weekNo(t))),mon=monday(t),cur=phaseAt(t),ds=dates().filter(inPlan);
  const lane=(i)=>{const ph=PHASES[i],len=ph.to-ph.from+1,on=Math.max(0,Math.min(len,wk-ph.from+1)),o=i*17,x=22+o,y=16+o,w=476-2*o,h=228-2*o,r=h/2,sx=250;
    const d=`M${sx} ${y+h}H${x+w-r}A${r} ${r} 0 0 0 ${x+w-r} ${y}H${x+r}A${r} ${r} 0 0 0 ${x+r} ${y+h}Z`;
    return`<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="13"/>${on?`<path d="${d}" fill="none" stroke="${i===cur?'#ffd23f':'#fff'}" stroke-width="13" pathLength="${len}" stroke-dasharray="${on} ${len}"/>`:''}`};
  put('season',`<svg viewBox="0 0 520 260" role="img" aria-label="${wk?'Week '+wk+' of '+PLAN.weeks:'Not started'}. Each lane of the track is one stage of the plan.">${PHASES.map((_,i)=>lane(i)).join('')}<path d="M250 174V254" stroke="#fff" stroke-width="4"/><text x="260" y="${wk?132:128}" font-size="${wk?62:44}">${wk?'Week '+wk:'Ready'}</text><text x="260" y="156" font-size="22">${wk?'of '+PLAN.weeks:'starts '+nice(start(),{day:'numeric',month:'short'})}</text></svg>
  <ol>${PHASES.map((p,i)=>`<li ${i===cur&&wk?'aria-current="step"':''}><span>${p.name}</span><span>${wk>=p.to&&t>add(start(),p.to*7-1)?'Done':`Weeks ${p.from}–${p.to}`}</span></li>`).join('')}</ol>`);
  const first=add(mon,-28),n=ds.filter(d=>lifted(docs[d])).length,w=ds.filter(d=>docs[d].w==='yes').length;
  const by={};for(const d of ds)for(const m of docs[d].x?.m||[])if(m.s.length)(by[m.n]??=[]).push([d,Math.max(...m.s.map(s=>+s[0])),Math.max(...m.s.map(s=>+s[1]||0)),m.c]);
  const lifts=Object.entries(by).sort((a,b)=>b[1].length-a[1].length).map(([name,v])=>{const ys=v.map(x=>x[1]),lo=Math.min(...ys),hi=Math.max(...ys),k=hi-lo||1,pts=ys.map((y,i)=>`${ys.length>1?i/(ys.length-1)*100:50},${30-(y-lo)/k*26}`).join(' '),l=v[v.length-1],u=TIMED.includes(l[3])?' s':'';
    return`<div class="lift"><span><b>${esc(name)}</b><br><small>${v.length>1?`first ${ys[0]}${u}, best ${hi}${u}`:'first result'}${l[2]?` · ${W(l[2])}`:''}</small></span>${ys.length>1?`<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`:'<span></span>'}<span class="big">${l[1]}${u}</span></div>`}).join('');
  const ws=dates().filter(d=>docs[d].kg!==undefined&&d>=P().from).map(d=>[d,docs[d].kg]),fast=(()=>{if(ws.length<3)return'';const[a,b]=[ws[Math.max(0,ws.length-4)],ws[ws.length-1]],wks=diff(a[0],b[0])/7;return wks>=2&&(a[1]-b[1])/wks>Rules.PACE.lossMax(a[1])?'You are losing weight faster than is healthy. Eat a little more, and see a doctor if you are not trying to lose this fast.':Rules.bmi(b[1],P().height)<18.5?'Your weight is below the healthy range for your height. Stop aiming lower, and talk to a doctor.':''})();
  put('progbody',`${weighing()?`<section class="sec"><h2>Weight</h2>${fast?`<div class="note"><p><b>${fast}</b></p></div>`:''}<div style="color:var(--hot);--go:var(--ink);margin:10px 0">${goalChart(P(),P().from,ws)}</div><form class="weigh" data-form="weigh" style="max-width:420px"><input type="number" step="0.1" min="20" max="800" inputmode="decimal" id="kgprog" aria-label="Weight today in ${P().unit}" placeholder="Today, in ${P().unit}"><button class="btn">Add</button></form><p style="margin-top:10px"><small>Weight jumps from day to day. Look at the direction over a month. The dashed line is your plan.</small></p></section>`:''}<section class="sec stats"><div><span class="big">${n}</span>${n===1?'session':'sessions'}</div><div><span class="big">${w}</span>${w===1?'walk':'walks'}</div><div><span class="big">${weeksRun()}</span>active weeks in a row</div></section>
  <div class="grid"><section class="sec"><h2>Last 5 weeks</h2><div class="days" style="margin-top:12px">${['M','T','W','T','F','S','S'].map(x=>`<span aria-hidden="true">${x}</span>`).join('')}${Array.from({length:35},(_,i)=>dayBtn(add(first,i))).join('')}</div><p style="margin-top:10px"><small>Letters are strength sessions, W is a walk. Tap a day to change it.</small></p></section>
  <section class="sec"><h2>Best set by move</h2>${lifts||'<p style="margin-top:8px">Your reps appear here after your first guided session, so you can see each move improve.</p>'}</section></div>`);
  const tests=dates().filter(d=>['pu','ss','wm'].some(k=>docs[d][k]!==undefined)),lt=tests[tests.length-1],due=lt?add(lt,28):null;
  put('testdue',due&&due>t?`Next one from ${nice(due,{day:'numeric',month:'long'})}. Do it on a good day, and stop with good form and no pain.`:'Once every 4 weeks, on a good day. Stop with good form and no pain.');
  put('results',[['pu','Push-ups'],['ss','Sit-to-stands'],['wm','Walk minutes']].map(([k,l])=>{const v=tests.filter(d=>docs[d][k]!==undefined);if(!v.length)return'';const a=+docs[v[0]][k],b=+docs[v[v.length-1]][k];return`<div class="lift"><b>${l}</b><small>${v.length>1?'from '+a:'first result'}</small><span class="big">${b}${v.length>1?` (${b-a>=0?'+':''}${b-a})`:''}</span></div>`}).join('')||'<p style="margin-top:8px">No results yet. Your first test is the line you measure from.</p>');
}

// ---------- sheets ----------
const dlg=$('dlg');
function sheet(title,body){$('sheet').innerHTML=`<div class="hd"><h2 id="dlgh" tabindex="-1">${title}</h2><button type="button" class="icon" data-do="close" aria-label="Close">${CLOSE}</button></div>${body}`;paintFigures($('sheet'));if(!dlg.open)dlg.showModal();$('dlgh').focus();dlg.scrollTop=0}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
let toastT;function toast(text,undo){clearTimeout(toastT);const n=$('toast');n.replaceChildren(document.createTextNode(text));if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{n.hidden=true;undo()};n.append(b)}n.hidden=false;toastT=setTimeout(()=>n.hidden=true,6000)}
const URGENT=`<ul class="txt"><li>Chest pain, fainting or unusual breathlessness.</li><li>Numbness around the groin, genitals or anus.</li><li>New weakness or numbness in one or both legs.</li><li>Trouble passing urine, or losing control of bladder or bowel.</li><li>Severe back pain, especially with fever or after an injury.</li></ul>`;
const urgentLine='<p><b>Get urgent care now.</b> Call your local emergency number, such as 112, 911 or 999, or go to a hospital.</p>';
function daySheet(d){const e=docs[d]||{};
  sheet(nice(d),`${[['s','Strength',[['A','Did A'],['B','Did B'],['none','None']]],['w','Walk',[['yes','Walked'],['no','No walk']]],['f','How you felt',[['g','Good'],['a','Tired'],['r','Drained']]],['p','Pain worse than usual?',[['no','No'],['yes','Yes']]]].map(([k,l,o])=>`<div role="group" aria-label="${l}"><p style="font-weight:600;margin-bottom:6px">${l}</p>${seg('dayset',o.map(([v,x])=>[d+':'+k+':'+v,x]),e[k])}</div>`).join('')}${e.x?btn('summary','See the sets you logged','',d):''}<small>Tap a chosen answer again to clear it. Changes save by themselves.</small>`)}
function toggle(d,k,v){const old=docs[d]?.[k];patch(d,{[k]:old===v?null:v});return old}
function setAdj(level,scope,back){const t=today();if(level==='extra')scope='day';patch('adjust',{level,back:[1,2].includes(+back)?+back:0,until:scope==='day'?t:scope==='week'?add(t,6):null})}
let choice={level:'light',scope:'week',back:0};
const adjustSheet=()=>sheet('Adjust my plan',`<p>Choose what fits. You can undo it any time.</p>
<p style="font-weight:600">How much</p>${[['rest','Rest from strength'],['minimal','One set of each move'],['light','Two sets at most'],['extra','One extra set, today only']].map(([v,l])=>`<label class="check"><input type="radio" name="lv" id="lv-${v}" value="${v}" ${choice.level===v?'checked':''}>${l}</label>`).join('')}
<label class="field">For how long<select id="asc"><option value="day">Today</option><option value="week" selected>The next 7 days</option><option value="ongoing">Until I change it</option></select></label>
<label class="field">Which stage<select id="abk"><option value="0">The current stage</option><option value="1">One stage easier</option><option value="2">Two stages easier</option></select></label>${btn('applyadj','Use this change','go')}`);
document.addEventListener('change',e=>{const n=e.target;if('clear'in n.dataset){store.profile.cleared=n.checked;save();render();toast(n.checked?'All moves are back in your sessions.':'Gentler stand-ins are back.');return}
  const k=n.dataset.set;if(k)setS({[k]:n.type==='checkbox'?n.checked:+n.value})});
document.addEventListener('submit',e=>{if(e.target.dataset.form!=='weigh')return;e.preventDefault();const n=e.target.querySelector('input'),v=fromUnit(+n.value);if(!(v>=25&&v<=350))return toast('Enter your weight in '+P().unit+'.');const d=today(),old=docs[d]?.kg??null;n.value='';n.blur();patch(d,{kg:v});toast(W(v)+' saved.',()=>patch(d,{kg:old}))});
function renderYou(){const p=P(),v=Rules.assess(p),s=S(),g={fat:'Lose fat',muscle:'Build muscle',fit:'Get fitter'}[p.goal];
  put('youbody',`<section class="sec"><h2>${g}${weighing()?': '+W(p.weight)+' to '+W(p.target):''}</h2><p style="margin-top:6px">${PLAN.weeks} weeks to ${nice(END(),{day:'numeric',month:'long',year:'numeric'})}. ${p.days} days a week, ${p.mins} minutes, ${p.db?'dumbbells of '+W(p.db)+' each':'no equipment'}.</p><p style="margin-top:8px"><b>${v.title}.</b> ${esc(v.findings[0]?.text||'')}</p><p class="row" style="margin-top:14px">${btn('redo','Change my goal or answers','go')}</p>${clearNote()}</section>
  <section class="sec"><h2>Settings</h2><label class="field">Rest between sets<select id="s-rest" data-set="rest">${[...new Set([30,45,60,90,120,150,+s.rest])].sort((a,b)=>a-b).map(x=>`<option value="${x}" ${+s.rest===x?'selected':''}>${x} seconds</option>`).join('')}</select></label>
  <label class="check"><input type="checkbox" id="s-snd" data-set="snd" ${s.snd?'checked':''}>Beep when a timer ends</label><label class="check"><input type="checkbox" id="s-voice" data-set="voice" ${s.voice?'checked':''}>Read steps aloud</label></section>
  <section class="sec"><h2>Keep your progress safe</h2><p style="margin:6px 0 12px">Everything is stored only in this browser, on this device. Clearing browser data deletes it, and Safari can delete it if you don’t visit for a week. Add the app to your Home Screen and save a backup now and then.</p><div class="row">${btn('backup','Save a backup')}${btn('restore','Restore a backup')}${btn('install','Add to Home Screen')}</div></section>
  <section class="sec"><h2>Privacy and safety</h2><ul class="txt"><li>No account, ads or tracking. Your answers and log are never sent anywhere.</li><li>Anyone who can open this browser can see them. A backup file is readable too, so keep it somewhere private.</li><li>This app gives general fitness guidance. It is not medical advice and cannot tell you whether an ache is safe to train with.</li></ul><p class="row" style="margin-top:12px">${btn('urgent','When to get urgent help')}${btn('wipe','Delete everything')}</p></section>`)}
function restoreFile(){const n=document.createElement('input');n.type='file';n.accept='.json,application/json';n.onchange=async()=>{try{const f=n.files[0];if(!f||f.size>2e7)throw 0;const o=JSON.parse(await f.text());if(o.app!=='yourworkout'||!o.data?.profile)throw 0;const next=cleanStore(o.data),swap=()=>{store=next;live=null;ls('live',null);save();openApp();toast('Backup restored.')};
  if(P()&&dates().length){pendingRestore=swap;sheet('Replace your current log?',`<p>This device has ${plural(dates().length,'logged day')}. The backup has ${plural(Object.keys(next.days).length,'logged day')}. Restoring replaces what is here.</p>${btn('dorestore','Replace it','go')}${btn('close','Keep what I have')}`)}else swap()}catch(e){toast('That is not a Your workout backup file.')}};n.click()}
let pendingRestore=null;

// ---------- the live workout ----------
// live = {date,letter,items,i,mode:'warm'|'set'|'hold'|'rest'|'cool'|'sum',end,left,sec,reps,kg}
const hist=[];let guard=0,audio=null,lock=null,lastTick=0,beeped=0;
const doneSets=L=>L.items.reduce((a,x)=>a+x.done.length,0),allSets=L=>L.items.reduce((a,x)=>a+(x.skip?x.done.length:x.sets),0),planned=L=>L.items.reduce((a,x)=>a+(x.hurt?x.done.length:x.sets),0);
const keep=()=>ls('live',live);
function speak(t){if(S().voice&&window.speechSynthesis)try{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}catch(e){}}
function beep(f=880,len=.16){if(!S().snd||!audio)return;try{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(.25,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+len)}catch(e){}}
const wakeAudio=()=>{try{audio??=new AudioContext();audio.resume()}catch(e){}};
async function awake(){try{if(live&&!$('live').hidden)lock=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){awake();render()}});
const setClock=s=>{live.end=Date.now()+s*1000;live.left=null;beeped=0};
const secs=()=>live.left??Math.max(0,Math.ceil((live.end-Date.now())/1000));
const TIMED=['plank','plankf','march'],timed=x=>/seconds/.test(x.rt)&&TIMED.includes(x.c);
const cur=()=>live.items[live.i];
function prep(){const x=cur(),d=x.done[x.done.length-1];live.reps=d?timed(x)?Math.max(d[0],range(x.rt)[0]):d[0]:target(x.n,x.rt);const l=lastOf(x.n,live.date);live.kg=d?d[1]:l?+l.s[0][1]||0:(MOVES[x.c].load||0)*P().db}
const remember=()=>{hist.push(JSON.stringify(live));if(hist.length>40)hist.shift()};
function begin(gentle){
  const p=plan();if(p.e.p==='yes')return sheet('No strength today','<p>You marked worse pain today, so strength work waits. Rest, and get it checked if it continues.</p>'+btn('urgent','When to get urgent help'));
  const items=gentle?p.items.map(x=>({...x,sets:1})):p.items;
  live={date:p.t,letter:p.letter,items:items.map(x=>({...x,done:[]})),i:0,mode:'warm',sec:0};hist.length=0;prep();setClock(PLAN.warm[0]);open_('Warm up at an easy pace.');
}
function open_(t){wakeAudio();$('live').hidden=false;$('app').inert=true;document.querySelector('nav').hidden=true;document.body.style.overflow='hidden';lastTick=Date.now();keep();renderLive(t);awake()}
function shut(){$('live').hidden=true;$('app').inert=false;document.querySelector('nav').hidden=false;document.body.style.overflow='';try{lock?.release()}catch(e){}lock=null;if(window.speechSynthesis)speechSynthesis.cancel();render();window.scrollTo(0,0);document.querySelector('#hero .btn')?.focus({preventScroll:true})}
function forward(rest){
  while(cur()&&(cur().skip||cur().done.length>=cur().sets))live.i++;
  if(!cur()){live.mode='cool';setClock(PLAN.warm[1])}
  else{prep();if(rest){live.mode='rest';setClock(+S().rest)}else live.mode='set'}
}
const sayset=()=>{const x=cur();return`${x.n}. Set ${x.done.length+1} of ${x.sets}. ${x.rt}.`};
function best(name,kg){let b=0;for(const d of dates())if(d<live.date)for(const m of docs[d].x?.m||[])if(m.n===name)for(const s of m.s)if((+s[1]||0)>=kg)b=Math.max(b,+s[0]);return b}
function logSet(r){remember();const x=cur(),b=best(x.n,live.kg),prev=Math.max(0,...x.done.map(d=>d[0]));x.done.push([r,live.kg,'']);live.last=[live.i,x.done.length-1];live.pb=b&&r>Math.max(b,prev)?`New best: ${r} ${timed(x)?'seconds':'reps'}`:'';live.hold=null;
  forward(true);renderLive(live.mode==='rest'?(live.pb||'Good set.')+' Rest and breathe.':'')}
const T=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function renderLive(speech){
  const L=live;if(!L)return;keep();guard=Date.now();
  const x=cur(),M=x&&MOVES[x.c],n=doneSets(L);
  const head=(m,db)=>`<div class="stage track"><div class="bar"><button type="button" class="icon" data-do="askend" aria-label="End workout">${CLOSE}</button><p style="text-align:center">Session ${L.letter}<span>${n} of ${plural(allSets(L),'set')}</span></p>${hist.length?`<button type="button" class="btn clear" style="color:#fff;min-height:46px" data-do="back">Undo</button>`:'<span style="width:46px"></span>'}</div>
  <div class="segs" aria-hidden="true">${L.items.map(y=>`<i><b style="width:${y.skip?100:y.done.length/y.sets*100}%${y.skip?';opacity:.4':''}"></b></i>`).join('')}</div>${figure(m,{db})}</div>`;
  const clock=`<div class="big clock" id="clock" role="timer">${T(secs())}</div>`,pause=btn('pause',L.left!=null?'Continue':'Pause');
  const weighted=x&&M.load!==undefined&&P().db>0&&(P().cleared||!P().pain.length||FIG[x.c].db),bells=x&&FIG[x.c].db!==undefined?P().db?Math.min(2,Math.round(L.kg/P().db)):0:undefined;
  let h='';
  if(L.mode==='warm')h=head('march')+`<div class="panel"><h2 tabindex="-1">Warm up</h2><p>March or walk, easy arm circles, a few easy sit-to-stands.</p>${clock}${btn('next','Start first set','go xl')}<div class="row">${pause}</div></div>`;
  else if(L.mode==='cool')h=head('walk')+`<div class="panel"><h2 tabindex="-1">Cool down</h2><p>Walk gently until your breathing settles.</p>${clock}${btn('finish','Finish session','go xl')}<div class="row">${pause}</div></div>`;
  else if(L.mode==='rest'){const[li,lk]=L.last,f=L.items[li].done[lk]?.[2];
    h=head(x.c,bells)+`<div class="panel">${L.pb?`<p class="pb">${esc(L.pb)}</p>`:''}<h2 tabindex="-1">Rest</h2>${clock}<div class="row tight">${btn('rest','−15 s','',-15)}${pause}${btn('rest','+15 s','',15)}</div><div role="group" aria-label="How was that set?"><p style="font-weight:600;margin-bottom:6px">How was that set?</p>${seg('effort',[['e','Easy'],['r','About right'],['h','Too hard']],f)}</div><p><b>Next: ${esc(x.n)}</b><br><small>Set ${x.done.length+1} of ${x.sets} · ${esc(x.rt)}${/\d$/.test(x.rt)?' reps':''}</small></p>${btn('next','Skip rest','go xl')}<div class="tools"><button type="button" data-do="hurt">It hurts</button></div></div>`}
  else if(L.mode==='sum')h=summaryView(L);
  else{const l=lastOf(x.n,L.date),hold=timed(x),holding=L.mode==='hold',u=hold?' s':'';
    h=head(x.c,bells)+`<div class="panel"><div><h2 tabindex="-1">${esc(x.n)}</h2><p><b>Set ${x.done.length+1} of ${x.sets}</b> · goal ${esc(x.rt)}${/\d$/.test(x.rt)?' reps':''}</p><p>${esc(M.cue)}</p></div>
    ${holding?clock:`<div class="step">${btn('reps','−','',hold?-5:-1).replace('type=','aria-label="Fewer" type=')}<div><span class="big" id="reps" aria-live="polite">${L.reps}</span><br>${hold?'seconds':'reps'}${/each/.test(x.rt)?' each side':''}</div>${btn('reps','+','',hold?5:1).replace('type=','aria-label="More" type=')}</div>`}
    ${l&&!holding?`<p style="text-align:center"><small>Last time: ${l.s.map(s=>+s[0]+u).join(', ')}${+l.s[0][1]?` with ${W(l.s[0][1])}`:''}</small></p>`:''}
    ${weighted&&!holding?`<div role="group" aria-label="Weight">${seg('kg',[['0','No weight'],[String(P().db),W(P().db)],...(FIG[x.c].db===1?[]:[[String(P().db*2),'2 × '+W(P().db)]])],String(L.kg))}</div>`:''}
    ${hold?holding?btn('stophold','Stop and log','go xl'):btn('hold',x.c==='march'?'Start the timer':'Start the hold','go xl'):btn('set','Set done','go xl')}
    <div class="tools"><button type="button" data-do="easier">Make it easier</button><button type="button" data-do="skip">Skip move</button><button type="button" data-do="hurt">It hurts</button></div></div>`}
  $('live').innerHTML=h;paintFigures($('live'));$('live').querySelector('h2')?.focus({preventScroll:true});$('live').scrollTop=0;
  if(speech===undefined&&L.mode==='set')speech=sayset();if(speech)speak(speech);
}
setInterval(()=>{
  if(!live||$('live').hidden)return;const now=Date.now();if(live.left==null&&live.mode!=='sum'&&now-lastTick<9e5)live.sec+=(now-lastTick)/1000;lastTick=now;
  const c=$('clock');if(!c)return;
  const s=secs();c.textContent=T(s);
  if(live.left!=null)return;
  if(s<=3&&s>0&&beeped!==s&&live.mode!=='warm'){beeped=s;beep(620,.09)}
  if(s===0&&beeped!==-1){beeped=-1;beep(980,.4);try{navigator.vibrate?.(200)}catch(e){}
    if(live.mode==='rest'){live.mode='set';live.pb='';renderLive()}
    else if(live.mode==='hold')logSet(live.reps);
    else speak(live.mode==='warm'?'Warm-up done. Start when you are ready.':'Done. Finish when you are ready.')}
},200);
function record(L){return{k:L.letter,sec:Math.round(L.sec),m:L.items.filter(x=>x.done.length).map(x=>({n:x.n,c:x.c,s:x.done}))}}
function finish(){
  const L=live,n=doneSets(L),full=n>0&&n>=planned(L)/2,v={};
  if(n){v.x=record(L);if(!full)v.x.part=1;else v.s=L.letter}
  if(L.items.some(x=>x.hurt))v.p='yes';
  if(Object.keys(v).length)patch(L.date,v);
  ls('live',null);
  if(!n){live=null;shut();toast('Ended. No sets to save.');return}
  live={mode:'sum',date:L.date,items:[],i:0};hist.length=0;renderLive(full?'Well done for showing up.':'Saved. Some is better than none.');ls('live',null);
}
function facts(d){const x=docs[d].x,all=x.m.flatMap(m=>m.s);return`<div class="stats"><div><span class="big">${all.length}</span>${all.length===1?'set':'sets'}</div><div><span class="big">${x.m.filter(m=>!TIMED.includes(m.c)).flatMap(m=>m.s).reduce((a,s)=>a+ +s[0],0)}</span>reps</div><div><span class="big">${Math.max(1,Math.round(x.sec/60))}</span>minutes</div></div>${x.m.map(m=>{const before=lastOf(m.n,d),a=before?Math.max(...before.s.map(s=>+s[0])):0,b=Math.max(...m.s.map(s=>+s[0]));return`<div class="lift"><b>${esc(m.n)}</b><small>${before?b>a?'up from '+a:b===a?'same as last':'last time '+a:'first time'}</small><span class="big">${m.s.map(s=>+s[0]).join(' · ')}</span></div>`}).join('')}`}
function summaryView(L){const e=docs[L.date],x=e.x,n=dates().filter(d=>inPlan(d)&&lifted(docs[d])).length,hard=x.m.flatMap(m=>m.s).filter(s=>s[2]==='h').length,pract=L.date<start();
  return`<div class="stage track" style="flex:0 1 240px"><div class="bar"></div>${figure('march')}</div><div class="panel" style="flex:1"><h2 tabindex="-1">${x.part?'Part session saved':pract?'Practice done':'Session '+x.k+' done'}</h2><p>${x.part?'You did less than half, so Session '+x.k+' will be waiting next time. Every set still counts as progress.':pract?'Your plan still starts with Session A.':'That is session number '+n+'. '+(hard?'Next time stays at the same reps for the sets that felt too hard.':'Next time I will suggest one more rep where there is room.')}</p>${facts(L.date)}${btn('closesum','Done','go xl')}</div>`}


// ---------- onboarding ----------
const DEF={goal:'',unit:'kg',hu:'ft',ft:'',inch:'',age:'',height:'',weight:'',target:'',weeks:12,exp:'new',push:'unsure',sex:'none',days:3,mins:30,hasdb:false,db:'',ramadan:false,pain:[],cleared:false,warning:false,doctorOk:false,pregnant:false,eating:false,sleep:7};
let a={...DEF},step=0,redoing=false,err='';
const STEPS=()=>['hello','goal','body','health',...(a.goal!=='fit'&&+a.age>=18&&!a.eating&&!a.pregnant?['target']:['time']),'training','kit','verdict'];
const ONBSTEP=()=>STEPS()[step];
const pick=(k,list)=>`<div class="pick" role="group">${list.map(([v,l,s])=>`<button type="button" data-do="pick" data-v="${k}:${v}" aria-pressed="${String(a[k])===String(v)}"><span>${l}${s?`<small>${s}</small>`:''}</span></button>`).join('')}</div>`;
const segs=(k,list)=>`<div class="seg segw ${k}" role="group">${list.map(([v,l])=>`<button type="button" data-do="pick" data-v="${k}:${v}" aria-pressed="${String(a[k])===String(v)}">${l}</button>`).join('')}</div>`;
const tickb=(k,l,v='')=>`<label class="tick"><span>${l}</span><input type="checkbox" id="o-${k}${v}" data-tick="${k}" ${v?`value="${v}"`:''} ${v?a.pain.includes(v)?'checked':'':a[k]?'checked':''}></label>`;
const inp=(k,l,extra='')=>`<label class="field">${l}<input type="number" id="o-${k}" data-in="${k}" value="${esc(a[k])}" inputmode="decimal" ${extra}></label>`;
const profileOf=()=>cleanProfile({...a,sex:a.goal==='muscle'&&STEPS().includes('target')&&a.target!==''?a.sex:'',db:a.hasdb?fromUnit(+a.db||0,a.unit):0,weight:fromUnit(+a.weight,a.unit),target:STEPS().includes('target')&&a.target!==''?fromUnit(+a.target,a.unit):null,height:a.hu==='ft'?(+a.ft*12+(+a.inch||0))*2.54:+a.height,start:a.start,from:a.from});
const weekOpts=[[8,'8 weeks'],[12,'12 weeks'],[16,'16 weeks'],[26,'6 months'],[39,'9 months'],[52,'1 year']];
const VIEW={
hello:()=>[`A plan that tells you the truth`,`Say what you want and by when. I’ll tell you if it is realistic, then build your home training plan and guide every session.`,`<ul class="txt" style="margin:0"><li>About two minutes of questions.</li><li>No account. Your answers stay on this device.</li><li>No equipment needed.</li></ul>`,'Build my plan'],
goal:()=>['What do you want most?','Pick one. You can change it later.',pick('goal',[['fat','Lose fat','Get leaner and keep your muscle'],['muscle','Build muscle','Get stronger and bigger'],['fit','Get fitter','More energy and strength, no weight goal']])],
body:()=>['About your body','This sets a safe pace for you.',`<div class="grp"><p>Units</p><div class="seg segw units" role="group">${[['kg-ft','kg and feet'],['kg-cm','kg and cm'],['lb-ft','lb and feet']].map(([v,l])=>`<button type="button" data-do="pick" data-v="units:${v}" aria-pressed="${a.unit+'-'+a.hu===v}">${l}</button>`).join('')}</div></div>${inp('age','Age','min="5" max="100"')}${a.hu==='ft'?`<div class="two">${inp('ft','Height, feet','min="3" max="7"')}${inp('inch','Inches','min="0" max="11"')}</div>`:inp('height','Height, in cm','min="100" max="240"')}${inp('weight','Weight now, in '+a.unit,'min="25" max="800" step="0.1"')}`],
health:()=>['Your health','Answer honestly. It changes the plan, and it stays on this device.',`<div class="grp"><p>Do any of these hurt when you move?</p><div class="pick">${tickb('pain','Back','back')}${tickb('pain','Shoulder','shoulder')}${tickb('pain','Knee','knee')}</div></div>
  ${a.pain.length?`<div class="grp"><p>Has a professional looked at it?</p><div class="pick">${tickb('cleared','A doctor or physiotherapist cleared me to train it')}</div></div>`:''}
  <div class="grp"><p>Do any of these apply?</p><div class="pick">${tickb('warning','<span>Heart condition, chest pain, fainting, or a doctor told me to limit exercise</span>')}${a.warning?tickb('doctorOk','A doctor has since told me exercise is safe'):''}${tickb('pregnant','I am pregnant or gave birth in the last 3 months')}${tickb('eating','I have struggled with an eating disorder or my relationship with food')}</div></div>
  <div class="grp"><p>How many hours do you usually sleep?</p>${segs('sleep',[[4,'4'],[5,'5'],[6,'6'],[7,'7'],[8,'8+']])}</div>`],
target:()=>['Your goal and deadline','Be as ambitious as you like. I’ll check it.',`${inp('target',`Goal weight, in ${a.unit}`,'min="25" max="800" step="0.1"')}<small style="margin-top:-12px">You are ${esc(a.weight)} ${a.unit} now. Leave it empty to train without a weight goal.</small>${a.goal==='muscle'?`<div class="grp"><p>Sex</p>${segs('sex',[['female','Female'],['male','Male'],['none','Prefer not to say']])}<small>Only used to judge how fast you can gain muscle. “Prefer not to say” uses the more careful pace.</small></div>`:''}${timePick()}`],
time:()=>['Your deadline','How long will you give this?',timePick()],
training:()=>['Your training','Pick what you can keep up on a normal week, not your best week.',`<div class="grp"><p>How used to strength training are you?</p>${pick('exp',[['new','New to it','Never, or not for a long time'],['some','Some experience','On and off for a few months'],['regular','Regular','Most weeks for a year or more']])}</div><div class="grp"><p>How many full push-ups can you do in a row?</p>${segs('push',[['none','None yet'],['few','1–5'],['some','6–15'],['many','16+'],['unsure','Not sure']])}<small>On the floor, body straight. A guess is fine. Don’t test it if something hurts.</small></div><div class="grp"><p>Strength days a week</p>${segs('days',[1,2,3,4,5,6].map(x=>[x,x]))}</div><div class="grp"><p>Minutes per session</p>${segs('mins',[15,20,30,45,60].map(x=>[x,x]))}</div>`],
kit:()=>['What do you have?','A chair, a wall and a sturdy counter are enough.',`<div class="pick">${tickb('hasdb','A pair of dumbbells')}</div>${a.hasdb?inp('db',`Weight of each dumbbell, in ${a.unit}`,'min="1" max="130" step="0.5"'):''}<div class="pick">${tickb('ramadan','I fast in Ramadan, so make sessions lighter then')}</div>`]};
const timePick=()=>`<div class="grp"><p>Time</p>${segs('weeks',weekOpts.concat(weekOpts.some(o=>o[0]===+a.weeks)?[]:[[a.weeks,a.weeks+' weeks']]))}</div><label class="field">Or pick a date<input type="date" id="o-by" data-by min="${add(today(),14)}" max="${add(today(),1092)}" value="${add(today(),a.weeks*7)}"></label>`;
function check(){const s=ONBSTEP(),n=(k,lo,hi)=>a[k]!==''&&+a[k]>=lo&&+a[k]<=hi;
  if(s==='goal'&&!a.goal)return'Pick a goal to go on.';
  if(s==='body'){if(!n('age',5,100))return'Enter your age.';if(a.hu==='ft'?!n('ft',3,7)||+(a.inch||0)>11||+(a.inch||0)<0:!n('height',100,240))return'Check your height.';const w=fromUnit(+a.weight,a.unit);if(!(w>=25&&w<=350))return'Check your weight.'}
  if(s==='target'&&a.target!==''){const w=fromUnit(+a.target,a.unit);if(!(w>=25&&w<=350))return'Check your goal weight.'}
  if(s==='kit'&&a.hasdb){const w=fromUnit(+a.db,a.unit);if(!(w>=.5&&w<=60))return'Enter the weight of one dumbbell.'}
  return''}
function drawOnb(focus=true){
  const st=STEPS();step=Math.min(step,st.length-1);const s=st[step];
  store.draft={a,step};save();
  if(s==='verdict')return verdict(focus);
  const[t,sub,body,go]=VIEW[s]();
  $('onb').innerHTML=`<div class="track"><div class="wrap ohead"><div class="bar">${step||redoing?`<button type="button" class="btn clear" style="color:#fff" data-do="oback">${step?'Back':'Cancel'}</button>`:'<b>Your workout</b>'}${step?`<div class="oseg" role="img" aria-label="Step ${step} of ${st.length-1}">${st.slice(1).map((_,i)=>`<i class="${i<step?'on':''}"></i>`).join('')}</div>`:''}</div>${s==='hello'?figure('floor'):''}<h1 tabindex="-1" id="oh">${t}</h1><p>${sub}</p></div></div>
  <form class="wrap obody" id="oform" novalidate>${body}<p class="err" id="oerr" role="alert">${err}</p></form><div class="ofoot"><div class="wrap">${btn('onext',go||(st[step+1]==='verdict'?'Check my plan':'Next'),'go xl')}${s==='hello'?btn('restore','I have a backup file','clear'):''}</div></div>`;
  paintFigures($('onb'));if(focus){scrollTo(0,0);$('oh').focus({preventScroll:true})}
}
function verdict(focus){
  const p=profileOf(),v=Rules.assess(p),plan=v.level==='stop'?null:Rules.makePlan(p),same=redoing&&P()&&p.goal===P().goal&&p.target===P().target&&p.weeks===P().weeks;
  const fix=v.findings.map((f,i)=>`<div class="finding"><p style="font-size:18px">${esc(f.text)}</p>${f.fixes.map(([l],j)=>btn('ofix',esc(l),j===0&&!v.canStart&&i===0?'go':'',i+':'+j)).join('')}</div>`).join('');
  $('onb').innerHTML=`<div class="track"><div class="wrap ohead"><div class="bar"><button type="button" class="btn clear" style="color:#fff" data-do="oback">Back</button></div><h1 tabindex="-1" id="oh">${v.title}</h1>${Rules.wantsWeight(p)&&!['stop','unsafe','mismatch'].includes(v.level)?goalChart(p,today(),[]):figure(v.level==='stop'?'rest':v.level==='easy'?'walk':v.level==='ok'?'march':'sit')}</div></div>
  <div class="wrap obody"><div>${fix}</div>${v.notes.length?`<div class="note"><h3>Worth knowing</h3>${v.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div>`:''}
  ${plan&&v.canStart?`<section><h2>Your plan</h2><p style="margin:6px 0">${plural(plan.days,'strength session')} of up to ${p.mins} minutes and ${plural(plan.walks,'walk')} a week${p.weeks>plan.weeks?`. It covers the first ${plan.weeks} weeks, then you check in and plan the rest`:''}.</p>${plan.phases.map(ph=>`<div class="lift" style="grid-template-columns:1fr auto"><span><b>${ph.name}</b><br><small>${ph.note}</small></span><small>Weeks ${ph.from}–${ph.to}</small></div>`).join('')}</section>`:''}</div>
  <div class="ofoot"><div class="wrap">${v.canStart?(same?btn('ogo','Update my plan, keep my week','go xl','keep'):'')+`<div class="row">${btn('ogo','Start today',same?'':'go','today')}${btn('ogo','Start Monday','','monday')}</div>`:btn('oedit','Change my answers','xl')}</div></div>`;
  paintFigures($('onb'));if(focus!==false){scrollTo(0,0);$('oh').focus({preventScroll:true})}
}
function openOnb(redo){
  redoing=!!redo&&!!P();err='';
  if(redoing){const p=P(),kg=dates().filter(d=>docs[d].kg!==undefined&&d>=p.from).map(d=>docs[d].kg).pop()||p.weight,ins=Math.round(p.height/2.54);a={...DEF,...p,sex:p.sex||'none',weight:toUnit(kg),target:p.target?toUnit(p.target):'',hasdb:p.db>0,db:p.db?toUnit(p.db):'',ft:Math.floor(ins/12),inch:ins%12,height:Math.round(p.height),sleep:Math.round(p.sleep)};step=1}
  else if(store.draft?.a){a={...DEF,...store.draft.a};if(!store.draft.a.hu)a.hu=a.unit==='lb'?'ft':'cm';if(!Array.isArray(a.pain))a.pain=[];step=Math.max(0,Math.min(7,+store.draft.step||0))}else{a={...DEF,pain:[]};step=0}
  $('app').hidden=true;document.querySelector('nav').hidden=true;$('onb').hidden=false;drawOnb();
}
$('onb').addEventListener('input',e=>{const n=e.target;if(n.dataset.in){a[n.dataset.in]=n.value;err='';$('oerr').textContent='';store.draft={a,step};save()}if('by'in n.dataset&&isDate(n.value)){a.weeks=Math.max(2,Math.min(156,Math.round(diff(today(),n.value)/7)));document.querySelectorAll('#onb [data-v^="weeks:"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='weeks:'+a.weeks))}});
$('onb').addEventListener('change',e=>{const n=e.target,k=n.dataset.tick;if(!k)return;if(k==='pain')a.pain=n.checked?[...a.pain,n.value]:a.pain.filter(x=>x!==n.value);else a[k]=n.checked;if(!a.pain.length)a.cleared=false;if(!a.warning)a.doctorOk=false;const y=scrollY,id=n.id;drawOnb(false);scrollTo(0,y);$(id)?.focus({preventScroll:true})});
$('onb').addEventListener('submit',e=>{e.preventDefault();ONB.onext()});
const ONB={
onext:()=>{err=check();if(err){$('oerr').textContent=err;$('oerr').scrollIntoView({block:'center'});return}step++;drawOnb()},
oback:()=>{err='';if(step>(redoing?1:0)){step--;drawOnb()}else if(redoing){delete store.draft;save();openApp()}},
oedit:()=>{const v=Rules.assess(profileOf()).level,s=STEPS();step=v==='stop'?s.indexOf('health'):Math.max(1,s.findIndex(x=>x==='target'||x==='time'));drawOnb()},
pick:v=>{const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1),y=scrollY;if(k==='units'){const[u,hu]=x.split('-');
    if(u!==a.unit)for(const q of['weight','target','db'])if(a[q]!=='')a[q]=u==='lb'?toUnit(+a[q],'lb'):Math.round(+a[q]/2.20462*10)/10;
    if(hu!==a.hu){if(hu==='ft'&&a.height){const n=Math.round(a.height/2.54);a.ft=Math.floor(n/12);a.inch=n%12}else if(hu==='cm'&&a.ft)a.height=Math.round((+a.ft*12+(+a.inch||0))*2.54)}
    a.unit=u;a.hu=hu}
  else a[k]=['days','mins','weeks','sleep'].includes(k)?+x:x;err='';drawOnb(false);scrollTo(0,y);[...$('onb').querySelectorAll('[data-do=pick]')].find(b=>b.dataset.v===v)?.focus({preventScroll:true})},
ofix:v=>{const[i,j]=v.split(':'),f=Rules.assess(profileOf()).findings[i].fixes[j][1];for(const k in f)a[k]=k==='target'?f[k]===null?'':toUnit(f[k],a.unit):f[k];step=STEPS().length-1;drawOnb();toast('Updated. Checked again.')},
ogo:v=>{const p=profileOf(),t=today();if(!Rules.assess(p).canStart)return;const old=P();
  if(v==='keep'){p.start=old.start;p.from=old.from;p.weight=old.weight}else{p.start=v==='monday'&&monday(t)!==t?add(monday(t),7):t;p.from=p.start;store.adjust=undefined;if(live){live=null;ls('live',null)}}
  store.profile=p;if(!store.first||p.start<store.first)store.first=p.start;delete store.draft;redoing=false;save();navigator.storage?.persist?.().catch(()=>{});openApp()}};

// ---------- actions ----------
const A={
tab:v=>{tab=v;if(dlg.open)dlg.close();document.querySelectorAll('#app>section').forEach(s=>s.hidden=s.id!=='t-'+v);render();window.scrollTo(0,0)},
close:()=>dlg.close(),adjust:adjustSheet,redo:()=>openOnb(true),restore:restoreFile,dorestore:()=>{dlg.close();pendingRestore?.();pendingRestore=null},
urgent:()=>sheet('When to get urgent help',URGENT+urgentLine),
info:v=>{const[c,n,rt,was]=v.split('|');sheet(esc(n),`<div class="track">${figure(c)}</div><p><b>${esc(rt)}${/\d$/.test(rt)?' reps':''}</b></p><p>${esc(MOVES[c].cue)}</p><p><b>Easier:</b> ${esc(MOVES[c].easy)}</p>${was?`<p>This stands in for ${esc(was.toLowerCase())} until it is cleared.</p>`:''}`)},
walk:()=>{const d=today(),old=docs[d]?.w??null;patch(d,{w:'yes'});toast('Walk logged.',()=>patch(d,{w:old}))},
feel:v=>{const[k,x]=v.split(':');toggle(today(),k,x);if(k==='p'&&docs[today()]?.p==='yes')A.urgentcheck()},
urgentcheck:()=>sheet('Check these first',`<p>If any of these is true, this is urgent:</p>${URGENT}${urgentLine}${btn('close','None of these','go')}`),
day:v=>daySheet(v),dayset:v=>{const[d,k,x]=v.split(':');toggle(d,k,x);daySheet(d)},
applyadj:()=>{choice.level=document.querySelector('[name=lv]:checked')?.value||'light';setAdj(choice.level,$('asc').value,$('abk').value);dlg.close();A.tab('today');toast('Plan changed.',()=>A.unadjust())},
unadjust:()=>patch('adjust',{level:'normal',back:0,until:today()}),
comeback:v=>{setAdj('light','week',v);toast('Easier week set.',()=>A.unadjust())},
start:()=>begin(),gentle:()=>begin(true),resume:()=>{if(live.left==null&&live.end&&live.end<Date.now()&&live.mode==='rest'){live.mode='set'}open_()},
back:()=>{if(!hist.length)return;live=JSON.parse(hist.pop());if(live.mode==='rest'||live.mode==='hold')live.mode='set';if(['warm','cool'].includes(live.mode)&&live.left==null&&live.end<Date.now())setClock(0);renderLive('')},
pause:()=>{if(live.left!=null)setClock(live.left);else live.left=secs();renderLive('')},
rest:v=>{if(live.left!=null)live.left=Math.max(0,live.left+ +v);else live.end=Math.max(Date.now(),live.end+v*1000);beeped=0;keep();$('clock').textContent=T(secs())},
next:()=>{if(Date.now()-guard<500)return;if(live.mode==='warm')remember();live.mode='set';live.left=null;live.pb='';renderLive()},
effort:v=>{const[i,k]=live.last,d=live.items[i].done[k];d[2]=d[2]===v?'':v;keep();$('live').querySelectorAll('[data-do=effort]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===d[2]));if(v==='h'&&d[2]&&cur().n===live.items[i].n){live.reps=Math.max(1,d[0]-(timed(cur())?5:2));keep()}},
reps:v=>{live.reps=Math.max(0,Math.min(300,live.reps+ +v));$('reps').textContent=live.reps;keep()},
kg:v=>{live.kg=+v;renderLive('')},
set:()=>{if(Date.now()-guard<500)return;if(!live.reps)return A.skip();logSet(live.reps)},
hold:()=>{live.mode='hold';live.h0=Date.now();setClock(live.reps);renderLive(cur().c==='march'?'Go.':'Hold.')},
stophold:()=>{if(Date.now()-guard<500)return;logSet(Math.max(1,Math.round((Date.now()-live.h0)/1000)))},
easier:()=>{const x=cur(),M=MOVES[x.c];sheet('Make it easier',`<p>${esc(M.easy)}</p>${M.swap?`<div class="track">${figure(M.swap[2])}</div>${btn('swap','Swap to '+esc(M.swap[0].toLowerCase()),'go')}`:''}${btn('close','Keep this move')}`)},
swap:()=>{remember();const x=cur(),s=MOVES[x.c].swap,y={n:s[0],rt:s[1],c:s[2],sets:x.sets-x.done.length,done:[]};dlg.close();if(x.done.length){x.sets=x.done.length;live.items.splice(++live.i,0,y)}else live.items[live.i]=y;live.mode='set';prep();renderLive()},
skip:()=>{remember();cur().skip=true;forward(false);renderLive()},
hurt:()=>sheet('Stop this move',`<p>Pain means stop. Which fits best?</p>${btn('hurtskip','Leave this move out and go on','go')}${btn('hurtend','End the workout')}<p><b>Urgent signs</b></p>${URGENT}${urgentLine}`),
hurtskip:()=>{dlg.close();remember();const x=live.mode==='rest'?live.items[live.last[0]]:cur();x.hurt=x.skip=true;live.left=null;forward(live.mode==='rest');renderLive('Move removed. If pain is still there or getting worse, end the workout.')},
hurtend:()=>{dlg.close();const x=live.mode==='rest'?live.items[live.last[0]]:cur();if(x)x.hurt=x.skip=true;live.items.forEach(y=>{if(!y.done.length)y.hurt=true});finish()},
askend:()=>{const n=doneSets(live),need=Math.ceil(planned(live)/2);sheet('End workout?',`<p>${n?`${plural(n,'set')} done. ${n>=need?'That counts as your session.':`It will be saved as a part session. From ${plural(need,'set')} it counts as a full one.`}`:'No sets done yet.'}</p>${btn('close','Keep going','go')}${n?btn('endsave','Save and end'):''}${btn('leave','Pause and come back later')}${btn('discard',n?'Throw this workout away':'End without saving','clear')}`)},
endsave:()=>{dlg.close();finish()},leave:()=>{dlg.close();if(live.left==null&&live.mode!=='set'&&live.mode!=='hold')live.left=secs();if(live.mode==='hold')live.mode='set';keep();shut()},
discard:()=>{dlg.close();const old=live;live=null;ls('live',null);shut();toast('Workout ended.',()=>{live=old;keep();render()})},
finish:()=>{if(Date.now()-guard<500)return;finish()},closesum:()=>{live=null;shut()},
backup:()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({app:'yourworkout',saved:new Date().toISOString(),data:store},null,1)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='your-workout-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Backup file saved.')},
install:()=>{if(installer){installer.prompt();installer=null}else sheet('Add to Home Screen','<p><b>iPhone or iPad:</b> open this page in Safari, tap Share, then “Add to Home Screen”.</p><p><b>Android:</b> open the browser menu, then “Install app” or “Add to Home screen”.</p><p>On iPhone, the Home Screen app keeps its own separate log. Save a backup first, then restore it inside the Home Screen app.</p>'+(P()?btn('backup','Save a backup','go'):''))},
wipe:()=>sheet('Delete everything?',`<p>This removes your answers, plan and all ${plural(dates().length,'logged day')} from this device. It cannot be undone.</p>${btn('close','Keep it','go')}${btn('backup','Save a backup first')}${btn('dowipe','Delete everything','clear')}`),
dowipe:()=>{dlg.close();try{localStorage.removeItem(KEY)}catch(e){}ls('live',null);live=null;store={v:1,days:{},settings:{}};sync();openOnb()},
summary:d=>sheet('Session '+esc(docs[d].x.k)+', '+nice(d,{day:'numeric',month:'long'}),facts(d)),
...ONB};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled&&A[b.dataset.do])A[b.dataset.do](b.dataset.v,b)});
$('test').onsubmit=e=>{e.preventDefault();const v={};for(const k of['pu','ss','wm'])if($(k).value!==''){v[k]=Math.max(0,Math.round(+$(k).value));$(k).value=''}if(!Object.keys(v).length)return toast('Fill in at least one result first.');const d=today();patch(d,v);toast('Test saved.',()=>patch(d,Object.fromEntries(Object.keys(v).map(k=>[k,null]))))};

// ---------- start ----------
let installer=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
function openApp(){$('onb').hidden=true;$('app').hidden=false;document.querySelector('nav').hidden=false;for(const k in html)delete html[k];A.tab('today')}
{const raw=ls(KEY);if(raw&&typeof raw==='object')store=cleanStore(raw);sync();
  const L=ls('live');if(P()&&L?.items?.length&&L.items.every(x=>MOVES[x.c])&&L.items[Math.min(L.i,L.items.length-1)])live=L;
  if(P())openApp();else openOnb()}
let shownDay=today();setInterval(()=>{if(today()!==shownDay){shownDay=today();render()}},30000);
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{render();if(!$('onb').hidden&&ONBSTEP()==='verdict')drawOnb(false)},200)});
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('/sw.js').catch(()=>{});
}
