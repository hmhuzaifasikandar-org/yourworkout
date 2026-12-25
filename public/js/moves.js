// Exercise library: coaching text and the animated demonstration figure.
// MOVES[key] = cue, easier version, default number of dumbbells (undefined = bodyweight), an easier move to swap to.
const MOVES={
sit:{cue:'Feet hip-width. Stand smoothly, sit down slowly.',easy:'Use your hands or a higher seat.'},
wall:{cue:'Body in one line, hands at chest height, chest to wall.',easy:'Step closer to the wall.',swap:['Shoulder-blade squeeze','8–10','squeeze']},
incline:{cue:'Hands on a fixed, sturdy counter. Body straight.',easy:'Go back to the wall.',swap:['Wall push-up','6–8','wall']},
floor:{cue:'Body straight, lower with control.',easy:'Raise your hands onto a sturdy counter.',swap:['Incline push-up','6–10','incline']},
calf:{cue:'Hold a support. Rise up, lower slowly.',easy:'Do fewer and hold on firmly.'},
squeeze:{cue:'Draw shoulder blades back and down. Do not arch.',easy:'Make the movement smaller.'},
bird:{cue:'Hands and knees, trunk still. Reach one arm or slide one leg.',easy:'Move only an arm or only a leg.',swap:['Dead bug','5 each side','dead']},
split:{cue:'Hold a support. Bend both knees a little, stay upright.',easy:'Make it shallower.',load:0,swap:['Chair sit-to-stand','8–10','sit']},
squat:{cue:'Sit back to the chair holding one dumbbell at your chest.',easy:'Drop the dumbbell.',load:1,swap:['Chair sit-to-stand','8–12','sit']},
press:{cue:'Lie with knees bent. Press up, lower until upper arms touch the floor.',easy:'Do one arm at a time.',load:2,swap:['Wall push-up','8–10','wall']},
row:{cue:'Support your free hand or chest. Pull elbow towards your hip.',easy:'Do fewer reps, slowly.',load:1,swap:['Shoulder-blade squeeze','10–12','squeeze']},
curl:{cue:'Sit tall, elbows by your sides.',easy:'One arm at a time.',load:2},
bridge:{cue:'Lie with knees bent. Lift hips without arching.',easy:'Lift less high.',swap:['Dead bug','5 each side','dead']},
dead:{cue:'On your back, move arms or legs slowly, back still.',easy:'Make smaller movements.'},
shoulder:{cue:'Sit supported. Press only in a comfortable range.',easy:'Use one dumbbell or none.',load:1,swap:['Wall push-up','8–10','wall']},
hang:{cue:'Only if the station is confirmed safe. Feet stay on the floor; gently move shoulders down.',easy:'Put more weight on your feet.',swap:['Shoulder-blade squeeze','10–12','squeeze']},
hinge:{cue:'Soft knees, push hips back, back stays neutral. Keep it light.',easy:'Use no weight.',load:1,swap:['Calf raise','12–15','calf']},
plank:{cue:'Elbow and knees, straight line from head to knees.',easy:'Hold for less time.',swap:['Bird dog','5 each side','bird']},
free:{cue:'Feet hip-width. Sit back and down as far as is comfortable, then stand tall.',easy:'Go less deep, or sit down onto a chair.',swap:['Chair sit-to-stand','8–10','sit']},
lunge:{cue:'Step one foot back and lower straight down. Push through the front foot.',easy:'Hold a wall, or keep both feet still.',swap:['Supported split stance','6–8 each side','split']},
plankf:{cue:'Elbows under shoulders, straight line from head to heels. Keep breathing.',easy:'Put your knees down, or stop sooner.',swap:['Dead bug','5–6 each side','dead']},
march:{cue:'Lift your knees in turn and swing your arms. You should breathe harder but still speak.',easy:'Lower knees, slower pace.'},
raise:{cue:'Lift to a comfortable height, no swinging.',easy:'Lift with no weight.',load:0}};

// ---- figure: hip, trunk angle (0 upright, 90 face down to the right), hands and ankles; knees and elbows are solved ----
const CHAIR='<path class="pl" d="M60 78V167M104 130V167"/><rect class="p" x="57" y="125" width="50" height="8" rx="3"/>',
WALL='<rect class="p" x="189" y="0" width="60" height="171"/>',
COUNTER=(x,y)=>`<rect class="p" x="${x}" y="${y}" width="56" height="9" rx="3"/><rect class="p" x="${x+12}" y="${y}" width="38" height="${171-y}"/>`;
const side=(fx,fy,deg)=>{const r=deg*Math.PI/180;return{h:[fx+73*Math.sin(r),fy-73*Math.cos(r)],t:deg,f:[fx,fy]}};
const KN=(x,y)=>({f:[x,y],fa:172});
const FIG={
sit:{bg:CHAIR,p:[{h:[92,117],t:14,f:[122,164],a:[30,20]},{h:[118,91],t:0,f:[122,164],a:[18,34]}]},
squat:{bg:CHAIR,db:1,p:[{h:[92,117],t:14,f:[122,164],a:[17,14]},{h:[118,91],t:0,f:[122,164],a:[17,14]}]},
wall:{bg:WALL,p:[{...side(108,164,14),A:[184,62]},{...side(108,164,27),A:[184,62]}]},
incline:{bg:COUNTER(158,112),p:[{...side(64,162,38),A:[166,108],fa:35},{...side(64,162,50),A:[166,108],fa:45}]},
floor:{p:[{...side(46,158,68),A:[158,167],fa:70},{...side(46,158,83),A:[158,167],fa:75}]},
calf:{bg:COUNTER(136,80),p:[{h:[110,91],t:0,f:[110,164],A:[141,77]},{h:[110,82],t:0,f:[110,155],A:[141,77],fa:62}]},
squeeze:{p:[{h:[110,91],t:0,f:[110,164],a:[42,18]},{h:[110,91],t:-3,f:[110,164],a:[8,26]}]},
bird:{p:[{h:[88,127],t:83,...KN(51,165),a:[0,46],hd:-8},{h:[88,127],t:83,f:[20,121],f2:[51,165],fa:110,fa2:172,a:[0,46],a2:[48,-8],hd:-14}]},
split:{bg:COUNTER(152,90),p:[{h:[106,98],t:0,f:[132,164],f2:[74,158],fa2:60,A:[154,87],a2:[4,46]},{h:[106,124],t:0,f:[132,164],f2:[74,158],fa2:70,A:[154,87],a2:[4,46]}]},
press:{db:2,p:[{h:[126,161],t:-90,f:[166,164],a:[14,-22]},{h:[126,161],t:-90,f:[166,164],a:[1,-49]}]},
row:{bg:'<rect class="p" x="140" y="128" width="62" height="8" rx="3"/><path class="pl" d="M150 134V167M192 134V167"/>',db:1,p:[{h:[86,99],t:70,f:[98,164],a:[2,48],A2:[152,125]},{h:[86,99],t:70,f:[98,164],a:[-14,20],A2:[152,125]}]},
curl:{bg:CHAIR,db:2,p:[{h:[92,117],t:0,f:[122,164],a:[8,47]},{h:[92,117],t:0,f:[122,164],a:[16,6]}]},
bridge:{p:[{h:[118,160],t:-90,f:[160,164],A:[123,165]},{h:[110,135],t:-126,f:[160,164],A:[123,165],hd:32}]},
dead:{p:[{h:[116,161],t:-90,f:[151,124],a:[1,-49]},{h:[116,161],t:-90,f:[186,151],f2:[151,124],a:[1,-49],a2:[-46,-14],fa:-50}]},
shoulder:{bg:CHAIR,db:2,p:[{h:[92,117],t:0,f:[122,164],a:[14,-5]},{h:[92,117],t:0,f:[122,164],a:[3,-49]}]},
hang:{bg:'<path class="pl" d="M80 15H142" style="stroke-width:7"/>',p:[{h:[106,117],t:0,f:[112,164],A:[111,17],sh:-7},{h:[106,110],t:0,f:[112,164],A:[111,17],sh:0}]},
hinge:{db:2,p:[{h:[104,91],t:0,f:[106,164],a:[8,47]},{h:[84,99],t:62,f:[106,164],a:[-2,48]}]},
plank:{slow:1,p:[{h:[96,156],t:68,f:[26,158],fa:172,a:[-32,10],a2:[20,25]},{h:[94,148],t:79,f:[26,158],fa:172,a:[-34,6],a2:[18,25]}]},
raise:{front:1,db:2,p:[{h:[110,91],t:0,f:[118,164],f2:[102,164],fa2:158,a:[14,48],a2:[-14,48]},{h:[110,91],t:0,f:[118,164],f2:[102,164],fa2:158,a:[56,5],a2:[-56,5]}]},
walk:{fast:1,p:[{h:[108,93],t:3,f:[132,162],f2:[82,158],fa2:55,a:[-22,42],a2:[26,38]},{h:[108,93],t:3,f:[82,158],f2:[132,162],fa:55,a:[26,38],a2:[-22,42]}]},
free:{p:[{h:[118,91],t:0,f:[122,164],a:[14,40]},{h:[92,122],t:30,f:[122,164],a:[46,6]}]},
lunge:{p:[{h:[118,91],t:0,f:[120,164],f2:[112,164],a:[8,42]},{h:[108,124],t:3,f:[136,164],f2:[72,157],fa2:68,a:[8,42]}]},
plankf:{slow:1,p:[{...side(44,158,77),A:[182,167],fa:72},{...side(44,158,79),A:[182,167],fa:72}]},
march:{fast:1,p:[{h:[108,91],t:0,f:[122,131],f2:[108,164],a:[-10,40],a2:[24,24]},{h:[108,91],t:0,f:[108,164],f2:[122,131],a:[24,24],a2:[-10,40]}]},
rest:{slow:1,p:[{h:[126,161],t:-90,f:[166,164],a:[46,-5]},{h:[126,159],t:-91,f:[166,164],a:[45,-8]}]}};

const lerp=(a,b,u)=>a+(b-a)*u,mix=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)];
function limb(a,b,l,s){ // two equal bones; s picks which way the joint bends
  let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||.01;dx/=d;dy/=d;
  if(d>2*l){d=2*l;b=[a[0]+dx*d,a[1]+dy*d]}
  const k=Math.sqrt(Math.max(0,l*l-d*d/4))*s;
  return[a,[a[0]+dx*d/2+dy*k,a[1]+dy*d/2-dx*k],b];
}
const P2=q=>q.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
function pose(m,u){
  const F=FIG[m]||FIG.walk,[p,q]=F.p,far=o=>o.f2||[o.f[0]-(F.front?0:5),o.f[1]];
  const h=mix(p.h,q.h,u),t=lerp(p.t,q.t,u)*Math.PI/180,sh=lerp(p.sh||0,q.sh||0,u);
  const S=[h[0]+44*Math.sin(t),h[1]-44*Math.cos(t)],R=[S[0],S[1]+sh];
  const hand=(x,X,o)=>{const abs=p[X]||p[x]===undefined&&p[o];if(abs)return mix(p[X]||p[o],q[X]||q[o],u);const v=mix(p[x]||p.a,q[x]||q.a,u);return[R[0]+v[0],R[1]+v[1]]};
  const ha=hand('a','A','A'),hb=p.a2||q.a2?hand('a2','A2','A2'):hand('a2','A2','A');
  const off=F.front?8:0,hd=lerp(p.hd||0,q.hd||0,u)*Math.PI/180;
  const foot=(e,ang)=>{const r=(22+ang)*Math.PI/180;return[e,[e[0]+13*Math.cos(r),e[1]+13*Math.sin(r)]]};
  const lf=limb(h,mix(p.f,q.f,u),37,1),lb=limb(h,mix(far(p),far(q),u),37,F.front?-1:1);
  const at=(k)=>lerp(p[k]||0,q[k]||0,u);
  return{lf,lb,af:limb([R[0]+off,R[1]],ha,25,-1),ab:limb([R[0]-off,R[1]],hb,25,F.front?1:-1),h,S,
    head:[S[0]+20*Math.sin(t+hd),S[1]-20*Math.cos(t+hd)],ff:foot(lf[2],at('fa')),fb:foot(lb[2],p.fa2||q.fa2?at('fa2'):far===0?0:p.f2||q.f2?0:at('fa'))};
}
function figure(m,o={}){
  const F=FIG[m]||FIG.walk,db=o.db===undefined?F.db||0:o.db,bell=(k)=>`<g class="d" data-k="${k}"><rect x="-13" y="-3" width="26" height="6" rx="2"/><rect x="-15" y="-8" width="8" height="16" rx="3"/><rect x="7" y="-8" width="8" height="16" rx="3"/></g>`;
  return`<svg class="fig" viewBox="0 -6 240 186" data-m="${m}" ${o.still?'data-still="1"':''} role="img" aria-label="${o.label||'Demonstration of the movement'}"><path class="pl" d="M8 172H232" style="stroke-width:3"/>${F.bg||''}
<path class="l b" data-k="ab" stroke-width="9"/>${db>1?bell('db'):''}<path class="l b" data-k="lb" stroke-width="12"/><path class="l b" data-k="fb" stroke-width="8"/>
<path class="l" data-k="tr" stroke-width="21"/><path class="l" data-k="lf" stroke-width="13"/><path class="l" data-k="ff" stroke-width="8"/><path class="l s" data-k="st" stroke-width="16"/><circle data-k="hd" r="11" fill="#fff"/>
${db?bell('df'):''}<path class="l o" data-k="ao" stroke-width="14"/><path class="l" data-k="af" stroke-width="9.5"/></svg>`;
}
function draw(svg,u){
  const g=pose(svg.dataset.m,u),k=svg._k||(svg._k=Object.fromEntries([...svg.querySelectorAll('[data-k]')].map(e=>[e.dataset.k,e])));
  for(const n of['ab','lb','fb','lf','ff','af'])k[n].setAttribute('d',P2(g[n]));
  k.ao.setAttribute('d',P2(g.af));
  k.tr.setAttribute('d',P2([mix(g.S,g.h,.1),g.h]));
  k.st.setAttribute('d',P2([mix(g.h,g.S,.08),g.h,mix(g.h,g.lf[1],.5)]));
  k.hd.setAttribute('cx',g.head[0]);k.hd.setAttribute('cy',g.head[1]);
  for(const[a,b]of[['df','af'],['db','ab']])if(k[a])k[a].setAttribute('transform',`translate(${g[b][2][0].toFixed(1)} ${g[b][2][1].toFixed(1)})`);
}
const calm=matchMedia('(prefers-reduced-motion:reduce)');
function paintFigures(root=document){root.querySelectorAll('svg[data-m]').forEach(s=>draw(s,/^(sit|squat)$/.test(s.dataset.m)&&s.dataset.still?.3:s.dataset.still||calm.matches?1:0))}
{ let last=0;
  const loop=ts=>{requestAnimationFrame(loop);if(ts-last<30||calm.matches)return;last=ts;
    document.querySelectorAll('svg[data-m]:not([data-still])').forEach(s=>{if(!s.getClientRects().length)return;
      const F=FIG[s.dataset.m]||{},T=F.fast?1300:F.slow?5200:3400,x=(ts%T)/T;
      // hold briefly at each end so the two positions can be read
      const y=x<.5?Math.min(1,x/.38):Math.max(0,1-(x-.5)/.38);draw(s,F.fast?.5-.5*Math.cos(x*2*Math.PI):y*y*(3-2*y))})};
  requestAnimationFrame(loop)}
