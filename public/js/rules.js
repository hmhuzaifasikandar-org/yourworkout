// Turns a person's answers into (1) an honest verdict and (2) a training plan.
// Pure functions with no page access, so test/rules.test.js can check them. Weights are always kg here.
(function (root) {
const kgText = (kg, unit) => unit === 'lb' ? Math.round(kg * 2.20462) + ' lb' : (Math.round(kg * 10) / 10) + ' kg';
const half = n => Math.round(n * 2) / 2;
const bmi = (kg, cm) => kg / (cm / 100) ** 2;
const kgAtBmi = (b, cm) => b * (cm / 100) ** 2;
const span = w => w >= 52 && w % 52 === 0 ? (w === 52 ? 'a year' : w / 52 + ' years') : w + ' weeks';

// Weight targets are never set for under-18s or anyone who has struggled with eating.
const weightAllowed = p => p.age >= 18 && !p.eating && !p.pregnant;
const wantsWeight = p => p.goal !== 'fit' && weightAllowed(p) && !!p.target;

const careful = sex => sex === 'female' || sex === 'none';
const PACE = {
  lossMax: kg => Math.min(1, kg * 0.01),        // about 0.5–1 kg a week is the usual public-health advice
  lossGood: kg => Math.min(0.75, kg * 0.0075),
  lossSlow: kg => kg * 0.002,
  // Women usually add fewer kilos of muscle, so they, and anyone who prefers not to say, get the lower limit.
  gainMax: (kg, exp, sex) => kg * { new: 0.005, some: 0.0035, regular: 0.002 }[exp] * (careful(sex) ? 0.7 : 1),
  gainGood: (kg, exp, sex) => kg * { new: 0.0035, some: 0.0025, regular: 0.0015 }[exp] * (careful(sex) ? 0.7 : 1),
  gainSlow: (kg, exp) => kg * { new: 0.001, some: 0.0008, regular: 0.0005 }[exp]};

const ORDER = ['stop', 'unsafe', 'mismatch', 'tight', 'easy', 'ok'];
const HEAD = {
  stop: 'See a professional first', unsafe: 'That goal is not safe', mismatch: 'This doesn’t add up',
  tight: 'Too tight', easy: 'Too easy for you', ok: 'Realistic'};

function assess(p) {
  const out = [], notes = [], say = kg => kgText(kg, p.unit), add = (level, text, fixes = []) => out.push({ level, text, fixes });
  const w = p.weight, t = p.target, n = p.weeks;

  if (p.age < 13) add('stop', 'This app is for people aged 13 and over.');
  if (p.pregnant) add('stop', 'This plan is not designed for pregnancy or the first months after birth. Moving is usually good for you, but ask your midwife or doctor for a plan that fits.');
  if (p.warning && !p.doctorOk) add('stop', 'You ticked a warning sign. Ask a doctor whether exercise is safe for you, then come back. Everything you entered stays here.');

  if (wantsWeight(p)) {
    const floor = kgAtBmi(18.5, p.height), now = bmi(w, p.height);
    if (p.goal === 'fat') {
      if (now < 18.5) add('unsafe', `At ${say(w)} you are already below the healthy range for your height. Losing more could harm you. If your weight is dropping or eating feels hard, please talk to a doctor.`, [['Get fitter instead', { goal: 'fit', target: null }], ['Build muscle instead', { goal: 'muscle', target: null }]]);
      else if (t >= w) add('mismatch', `You want to lose fat, but your goal weight (${say(t)}) is not below your weight now (${say(w)}).`, [['Build muscle instead', { goal: 'muscle' }], ['Train without a weight goal', { goal: 'fit', target: null }]]);
      else if (t < floor) {
        const safe = Math.ceil(floor * 2) / 2;
        add('unsafe', `${say(t)} is below the healthy range for your height, which starts at about ${say(floor)}. I won’t build a plan towards it.`, [...(safe < w - 0.4 ? [[`Aim for ${say(safe)}`, { target: safe }]] : []), ['Train without a weight goal', { goal: 'fit', target: null }]]);
      } else {
        const pace = (w - t) / n, max = PACE.lossMax(w), good = PACE.lossGood(w), need = Math.ceil((w - t) / good);
        if (pace > max) {
          const near = half(w - good * n);
          add('tight', `Losing ${say(w - t)} in ${span(n)} means ${say(pace)} every week. A safe, lasting pace for you is up to about ${say(max)}. At a good pace this takes about ${span(need)}.`,
            [[`Take ${need} weeks`, { weeks: need }], ...(near < w - 0.4 && near > t && near >= floor ? [[`Keep the date, aim for ${say(near)}`, { target: near }]] : [])]);
        } else if (pace < PACE.lossSlow(w)) {
          const quick = Math.max(6, Math.ceil((w - t) / (w * 0.005)));
          add('easy', `${say(w - t)} in ${span(n)} is ${pace < 0.1 ? 'almost nothing each week' : 'only ' + say(pace) + ' a week'}. That is safe, but so slow you may not see it working. You could do it in about ${quick} weeks.`, quick < n ? [[`Do it in ${quick} weeks`, { weeks: quick }]] : []);
        } else add('ok', `Losing ${say(w - t)} in ${span(n)} is about ${say(pace)} a week. That is a healthy pace.`);
        notes.push('Exercise alone rarely changes weight much. Most of this will come from regular meals and slightly smaller portions. The training protects your muscle and your health.');
        if ((w - t) / w > 0.07) notes.push(`First milestone: ${say(half(w * 0.95))}. Losing 5% already helps your health.`);
      }
    } else {
      const top = kgAtBmi(29.9, p.height);
      if (t <= w) add('mismatch', `You want to build muscle, but your goal weight (${say(t)}) is not above your weight now (${say(w)}).`, [['Lose fat instead', { goal: 'fat' }], ['Build muscle, no weight goal', { target: null }]]);
      else if (t > top) add('mismatch', `${say(t)} is above the healthy range for your height, and that much gain would mostly be fat, not muscle.`, [...(half(top) > w + 1 ? [[`Aim for ${say(half(top) - 0.5)}`, { target: half(top) - 0.5 }]] : []), ['Build muscle, no weight goal', { target: null }]]);
      else {
        const pace = (t - w) / n, max = PACE.gainMax(w, p.exp, p.sex), good = PACE.gainGood(w, p.exp, p.sex), need = Math.ceil((t - w) / good);
        if (pace > max) {
          const near = half(w + good * n);
          add('tight', `Gaining ${say(t - w)} in ${span(n)} is faster than your body can build muscle, so much of it would be fat. A good pace for you takes about ${span(need)}.`,
            [[`Take ${need} weeks`, { weeks: need }], ...(near > w + 0.4 && near < t ? [[`Keep the date, aim for ${say(near)}`, { target: near }]] : [])]);
        } else if (pace < PACE.gainSlow(w, p.exp)) {
          const quick = Math.max(8, need);
          add('easy', `Gaining ${say(t - w)} in ${span(n)} leaves a lot of room. With steady training and enough food, about ${quick} weeks is possible.`, quick < n ? [[`Do it in ${quick} weeks`, { weeks: quick }]] : []);
        } else add('ok', `Gaining ${say(t - w)} in ${span(n)} is a pace your body can follow.`);
        notes.push('Muscle needs food as well as training. Eat regular meals with some protein in each.');
      }
    }
  } else if (p.goal !== 'fit' && !weightAllowed(p) && !p.pregnant) {
    notes.push(p.age < 18 ? 'You are still growing, so I don’t set weight goals. Getting stronger and fitter is the aim.' : 'I leave weight and food numbers out of your plan. You will see strength and energy progress instead. If eating feels hard at the moment, a doctor or someone you trust can help.');
  }

  const load = p.days * p.mins;
  if (p.exp === 'new' && (p.days >= 5 || load > 200)) add('tight', `${p.days} days of ${p.mins} minutes is too much for a beginner. Sore, tired people quit. Start with three days and add more once it feels normal.`, [['Start with 3 days', { days: 3, mins: Math.min(45, p.mins) }]]);
  else if (p.exp === 'some' && p.days >= 6) add('tight', 'Six strength days leaves no time to recover, and muscle grows on rest days.', [['Train 4 days', { days: 4 }]]);
  else if (p.days === 1) add(p.goal === 'fit' ? 'easy' : 'mismatch', p.goal === 'fit' ? 'One day a week is better than nothing, but you will improve slowly. Health advice for adults is at least two strength days.' : `One day a week will not ${p.goal === 'fat' ? 'do much for fat loss' : 'build noticeable muscle'}. You need at least two.`, [['Train 2 days', { days: 2 }], ['Train 3 days', { days: 3 }]]);
  else if (load <= 30 || p.exp !== 'new' && load <= 40) add('easy', `${load} minutes of training a week is very little${p.exp !== 'new' ? ' for someone with your experience' : ''}. You can do more than this.`, [['Train 3 × 30 minutes', { days: 3, mins: 30 }]]);
  if (n < 6) add('tight', `${span(n)} is too short to change much. You will feel stronger in about 6 weeks and see it in about 12.`, [['Take 12 weeks', { weeks: 12 }]]);
  if (!out.some(f => f.level !== 'ok')) if (!wantsWeight(p)) add('ok', `${p.days} sessions of ${p.mins} minutes a week for ${span(n)} is enough to feel a real difference.`);

  if (p.sleep < 6) notes.push(`You sleep about ${p.sleep} hours. Most adults need 7–9, and too little slows every goal here. On tired days, tap “Tired” and the session gets shorter.`);
  if (p.goal === 'muscle' && !p.db) notes.push('Without weights you will gain well at first, then slow down. A pair of dumbbells would help after about three months.');
  if (p.pain.length && !p.cleared) notes.push(`Moves that load your ${p.pain.join(' or ')} are swapped for gentler ones until a doctor or physiotherapist clears you.`);
  const level = ORDER.find(l => out.some(f => f.level === l)) || 'ok';
  return { level, title: HEAD[level], findings: out.filter(f => level === 'ok' || f.level !== 'ok').sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level)), notes, canStart: level === 'ok' || level === 'easy' };
}

// ---------- the plan ----------
// Each slot has four stages, easy to hard. A row is name|sets|reps|move. [with dumbbells, without].
const both = r => [r, r];
const SLOTS = {
squat: [both('Chair sit-to-stand|2|8–10|sit'), both('Bodyweight squat|3|8–12|free'), ['Dumbbell squat to chair|3|8–12|squat', 'Slow squat, 3 seconds down|3|10–15|free'], ['Dumbbell squat, 3 seconds down|3|8–12|squat', 'Slow squat with a pause|3|12–20|free']],
lunge: [both('Supported split stance|2|6–8 each side|split'), both('Supported split squat|2|8–10 each side|split'), both('Supported split squat, slow|3|8–12 each side|split'), both('Reverse lunge|3|8–12 each side|lunge')],
push: [both('Wall push-up|2|6–10|wall'), both('Incline push-up|3|6–12|incline'), ['Floor press|3|8–12|press', 'Low incline push-up|3|8–12|incline'], both('Floor push-up|3|5–12|floor')],
push2: [both('Wall push-up, 3 seconds down|2|6–8|wall'), both('Incline push-up, slow|2|6–10|incline'), ['Seated shoulder press|3|6–10|shoulder', 'Incline push-up, 3 seconds down|3|8–12|incline'], ['Seated shoulder press, slow|3|8–12|shoulder', 'Floor push-up, slow|3|5–10|floor']],
pull: [both('Shoulder-blade squeeze|2|8–12|squeeze'), ['One-arm row|2|8–12 each side|row', 'Shoulder-blade squeeze, slow|3|10–15|squeeze'], ['One-arm row|3|8–12 each side|row', 'Shoulder-blade squeeze, long hold|3|12–15|squeeze'], ['One-arm row, slow|3|10–12 each side|row', 'Shoulder-blade squeeze, long hold|3|15–20|squeeze']],
hinge: [both('Glute bridge|2|8–12|bridge'), both('Glute bridge, pause at top|3|8–12|bridge'), ['Dumbbell hip hinge|3|8–10|hinge', 'Glute bridge, 3 seconds down|3|10–15|bridge'], ['Dumbbell hip hinge, slow|3|8–12|hinge', 'Glute bridge, slow|3|15–20|bridge']],
core: [both('Dead bug|2|5–6 each side|dead'), both('Dead bug, slow|2|6–10 each side|dead'), both('Side plank from knees|2|15–30 seconds each side|plank'), both('Front plank|3|20–45 seconds|plankf')],
core2: [both('Bird dog|2|4–6 each side|bird'), both('Bird dog|2|6–8 each side|bird'), both('Bird dog, long hold|2|8–10 each side|bird'), both('Side plank from knees|2|20–40 seconds each side|plank')],
calf: [both('Calf raise|2|10–12|calf'), both('Calf raise|3|12–15|calf'), both('Calf raise, slow|3|12–15|calf'), both('Calf raise, slow|3|15–20|calf')],
arms: [['Seated curl|2|8–12|curl', ''], ['Seated curl|2|8–12|curl', ''], ['Seated curl|3|8–12|curl', ''], ['Seated curl, slow|3|8–12|curl', '']],
cardio: [both('High-knee march|2|20–30 seconds|march'), both('High-knee march|3|30–40 seconds|march'), both('High-knee march, faster|3|40–50 seconds|march'), both('High-knee march, faster|4|40–60 seconds|march')]};

// The push-up answer sets where pushing moves start, instead of guessing. 'unsure' uses the slots above.
const PUSH = {
none: { push: [both('Wall push-up|2|6–10|wall'), both('Incline push-up|3|5–10|incline'), ['Floor press|3|8–12|press', 'Incline push-up|3|8–12|incline'], both('Low incline push-up|3|6–12|incline')],
  push2: [both('Wall push-up, 3 seconds down|2|6–8|wall'), both('Wall push-up, slow|2|8–12|wall'), ['Seated shoulder press|3|6–10|shoulder', 'Wall push-up, 3 seconds down|3|10–15|wall'], ['Seated shoulder press, slow|3|8–12|shoulder', 'Wall push-up, 3 seconds down|3|12–20|wall']] },
few: { push: [both('Incline push-up|2|6–10|incline'), both('Low incline push-up|3|6–12|incline'), ['Floor press|3|8–12|press', 'Low incline push-up, slow|3|8–12|incline'], both('Floor push-up|3|3–8|floor')],
  push2: [both('Wall push-up, 3 seconds down|2|8–12|wall'), both('Wall push-up, 3 seconds down|3|10–15|wall'), ['Seated shoulder press|3|6–10|shoulder', 'Wall push-up, 3 seconds down|3|12–20|wall'], ['Seated shoulder press, slow|3|8–12|shoulder', 'Incline push-up, 3 seconds down|3|8–12|incline']] },
some: { push: [both('Floor push-up|2|4–8|floor'), both('Floor push-up|3|5–10|floor'), both('Floor push-up|3|8–12|floor'), both('Floor push-up, 3 seconds down|3|6–12|floor')],
  push2: [both('Incline push-up, slow|2|8–12|incline'), both('Incline push-up, 3 seconds down|3|8–12|incline'), ['Seated shoulder press|3|6–10|shoulder', 'Low incline push-up, 3 seconds down|3|8–15|incline'], ['Seated shoulder press, slow|3|8–12|shoulder', 'Low incline push-up, 3 seconds down|3|10–15|incline']] },
many: { push: [both('Floor push-up|2|8–12|floor'), both('Floor push-up|3|10–15|floor'), both('Floor push-up, 3 seconds down|3|8–12|floor'), both('Floor push-up, pause at the bottom|3|8–15|floor')],
  push2: [both('Incline push-up, 3 seconds down|2|10–15|incline'), both('Low incline push-up, 3 seconds down|3|10–15|incline'), ['Seated shoulder press|3|8–12|shoulder', 'Low incline push-up, 3 seconds down|3|12–20|incline'], ['Seated shoulder press, slow|3|8–12|shoulder', 'Low incline push-up, 3 seconds down|3|12–20|incline']] }};

// Until a sore area is cleared: move -> gentler row ('' = leave it out).
const DEADBUG = 'Dead bug|2|5–6 each side|dead', SQUEEZE = 'Shoulder-blade squeeze|2|10–12|squeeze', WALL = 'Wall push-up, slow|2|8–10|wall', SIT = 'Chair sit-to-stand|3|8–10|sit', CALF = 'Calf raise|2|12–15|calf';
const SWAP = {
back: { squat: SIT, free: SIT, lunge: 'Supported split stance|2|6–8 each side|split', hinge: CALF, row: SQUEEZE, bridge: DEADBUG, plank: 'Bird dog|2|4–6 each side|bird', plankf: DEADBUG, floor: 'Incline push-up|3|6–12|incline', shoulder: WALL, press: WALL, curl: '', march: '' },
shoulder: { press: WALL, floor: WALL, incline: WALL, shoulder: SQUEEZE, row: SQUEEZE, plank: 'Dead bug|2|5–6 each side|dead', plankf: DEADBUG, bird: DEADBUG, curl: '' },
knee: { free: SIT, squat: SIT, split: 'Glute bridge|2|8–12|bridge', lunge: 'Glute bridge|2|8–12|bridge', bird: DEADBUG, plank: DEADBUG, march: '' }};

const each = r => /each/.test(r) ? 75 : 40;
const warm = mins => mins <= 20 ? [120, 60] : mins <= 30 ? [180, 120] : [300, 180];
const restFor = p => p.mins <= 20 ? 45 : p.goal === 'muscle' ? 90 : 60;
function minutes(rows, warmup, rest) { // rows: [{sets, reps}]
  const sets = rows.reduce((a, r) => a + r.sets, 0);
  return Math.round((warmup[0] + warmup[1] + rows.reduce((a, r) => a + r.sets * each(r.reps), 0) + Math.max(0, sets - 1) * rest) / 60);
}
function makePlan(p) {
  const n = Math.min(52, Math.max(4, p.weeks)), split = p.days >= 4, kit = p.db ? 0 : 1;
  const learn = { new: 3, some: 2, regular: 1 }[p.exp];
  const cuts = n < 8 ? [Math.min(2, learn), n] : n < 14 ? [learn, Math.round(n * 0.55), n] : [learn, Math.round(n * 0.33), Math.round(n * 0.67), n];
  const names = ['Learn the moves', 'Build the habit', 'Build strength', 'Push further'], notes = ['Get each move right and leave with energy to spare.', 'Make training a normal part of the week.', 'Harder moves, one small step at a time.', 'Slower, stronger and more controlled.'];
  const extra = p.goal === 'muscle' && p.db ? 'arms' : 'cardio';
  const order = split ? { A: ['squat', 'hinge', 'lunge', 'core', 'calf', 'cardio'], B: ['push', 'pull', 'push2', 'core2', 'arms', extra] }
                      : { A: ['squat', 'push', 'hinge', 'pull', 'core', extra], B: ['lunge', 'push2', 'pull', 'core2', 'calf', 'cardio'] };
  const areas = p.cleared ? [] : p.pain, w = warm(p.mins), rest = restFor(p);
  let from = 1;
  const phases = cuts.map((to, i) => {
    const session = k => {
      let rows = [];
      for (const slot of order[k]) {
        let raw = ((PUSH[p.push] || SLOTS)[slot] || SLOTS[slot])[i][kit], was = '';
        for (let hop = 0; hop < 3 && raw; hop++) { // a stand-in must itself suit every sore area
          const cue = raw.split('|')[3], area = areas.find(a => SWAP[a][cue] !== undefined);
          if (!area) break;
          was = was || raw.split('|')[0]; raw = SWAP[area][cue];
        }
        if (!raw) continue;
        const [name, sets, reps, cue] = raw.split('|');
        if (rows.some(r => r.cue === cue)) continue;
        rows.push({ name, sets: +sets, reps, cue, was: name === was ? '' : was });
      }
      for (const spare of [CALF, SQUEEZE, DEADBUG]) if (rows.length < 3) { const [name, sets, reps, cue] = spare.split('|'); if (!rows.some(r => r.cue === cue)) rows.push({ name, sets: +sets, reps, cue, was: '' }) }
      const over = () => minutes(rows, w, rest) > p.mins + 1;
      while (over() && rows.length > 4) rows.pop();
      while (over() && rows.some(r => r.sets > 2)) rows.filter(r => r.sets > 2).pop().sets--;
      while (over() && rows.length > 3) rows.pop();
      while (over() && rows.some(r => r.sets > 1)) rows.filter(r => r.sets > 1).pop().sets--;
      if (i) for (const r of rows) if (r.sets < 4) { r.sets++; if (minutes(rows, w, rest) > p.mins) r.sets-- }
      return rows.map(r => [r.name, r.sets, r.reps, r.cue, r.was].join('|'));
    };
    const ph = { name: names[i], note: notes[i], from, to, walk: ['15–20', '20–30', '30–40', '40–45'][i], A: session('A'), B: session('B') };
    from = to + 1; return ph;
  });
  return { weeks: n, phases, split, days: p.days, walks: { fat: 3, fit: 2, muscle: 1 }[p.goal], warm: w, rest };
}
const api = { assess, makePlan, minutes, bmi, kgAtBmi, kgText, weightAllowed, wantsWeight, PACE, SWAP, span };
if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
