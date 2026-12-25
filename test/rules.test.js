const test = require('node:test'), assert = require('node:assert/strict');
const R = require('../public/js/rules.js');
const P = o => ({ goal: 'fat', age: 30, height: 170, weight: 90, target: 80, weeks: 20, exp: 'new', days: 3, mins: 30, db: 0, pain: [], cleared: false, warning: false, doctorOk: false, pregnant: false, eating: false, sleep: 7, unit: 'kg', ...o });
const level = o => R.assess(P(o)).level;

test('a sensible goal is realistic', () => assert.equal(level({}), 'ok'));
test('10 kg in 6 weeks is too tight, and the suggested fix works', () => {
  const p = P({ weeks: 6 }), v = R.assess(p); assert.equal(v.level, 'tight'); assert.equal(v.canStart, false);
  for (const [, patch] of v.findings[0].fixes) assert.equal(R.assess({ ...p, ...patch }).level, 'ok');
});
test('a very slow goal is too easy but can start', () => { const v = R.assess(P({ target: 87, weeks: 52 })); assert.equal(v.level, 'easy'); assert.ok(v.canStart) });
test('goals below a healthy weight are refused', () => {
  assert.equal(level({ weight: 60, target: 50 }), 'unsafe'); assert.equal(level({ weight: 50, target: 48 }), 'unsafe'); assert.equal(R.assess(P({ weight: 60, target: 50 })).canStart, false) });
test('contradictions are named', () => { assert.equal(level({ target: 95 }), 'mismatch'); assert.equal(level({ goal: 'muscle', target: 85 }), 'mismatch'); assert.equal(level({ days: 1 }), 'mismatch') });
test('muscle gain limits depend on experience', () => {
  const g = { goal: 'muscle', weight: 65, target: 69, weeks: 20 };
  assert.equal(level(g), 'ok'); assert.equal(level({ ...g, exp: 'regular' }), 'tight'); assert.equal(level({ ...g, weeks: 8 }), 'tight') });
test('sex only changes the muscle-gain pace, and not saying uses the careful limit', () => {
  const g = { goal: 'muscle', weight: 65, target: 70, weeks: 17 };
  assert.equal(level({ ...g, sex: 'male' }), 'ok'); assert.equal(level({ ...g, sex: 'female' }), 'tight'); assert.equal(level({ ...g, sex: 'none' }), 'tight');
  for (const goal of ['fat', 'fit']) assert.deepEqual(R.assess(P({ goal, sex: 'female' })), R.assess(P({ goal, sex: 'male' })));
  assert.deepEqual(R.makePlan(P({ ...g, sex: 'female' })), R.makePlan(P({ ...g, sex: 'male' }))) });
test('push-up answer sets the starting level', () => {
  const at = (push, i, o = {}) => R.makePlan(P({ push, weeks: 26, mins: 45, ...o })).phases[i].A.find(r => /push-up|press/i.test(r));
  assert.match(at('none', 0), /^Wall/); assert.match(at('few', 0), /^Incline/); assert.match(at('some', 0), /^Floor push-up\|2\|4/); assert.match(at('many', 0), /8–12/);
  assert.doesNotMatch(at('none', 3), /floor$|\|floor\|/); assert.match(at('many', 0, { pain: ['shoulder'] }), /^Wall/);
  assert.deepEqual(R.makePlan(P({ push: 'unsure' })), R.makePlan(P({}))) });
test('beginners are stopped from doing too much', () => assert.equal(level({ days: 6, mins: 60 }), 'tight'));
test('experienced people are told when it is too little', () => assert.equal(level({ exp: 'regular', days: 2, mins: 20 }), 'easy'));
test('medical stops', () => { assert.equal(level({ pregnant: true }), 'stop'); assert.equal(level({ warning: true }), 'stop'); assert.equal(level({ warning: true, doctorOk: true }), 'ok'); assert.equal(level({ age: 11 }), 'stop') });
test('no weight talk for under-18s or past eating problems', () => {
  for (const o of [{ age: 16 }, { eating: true }]) { const v = R.assess(P({ ...o, target: 40, weeks: 12 })); assert.equal(v.level, 'ok'); assert.doesNotMatch(JSON.stringify(v), /\d kg|lose|smaller portions/i) } });

test('every fix button leads somewhere no worse, and repeated fixing always ends in a startable plan', () => {
  const order = ['stop', 'unsafe', 'mismatch', 'tight', 'easy', 'ok']; let n = 0;
  for (const goal of ['fat', 'muscle', 'fit']) for (const height of [150, 170, 195]) for (const weight of [42, 60, 90, 150]) for (const target of [38, 55, 70, 100, 160]) for (const weeks of [4, 12, 39, 104]) for (const sex of ['male', 'none']) for (const exp of ['new', 'some', 'regular']) for (const [days, mins] of [[1, 15], [2, 20], [3, 45], [6, 60]]) {
    let p = P({ goal, height, weight, target, weeks, exp, days, mins, sex }), v = R.assess(p), hops = 0;
    while (!v.canStart) {
      const fix = v.findings.flatMap(f => f.fixes); assert.ok(fix.length, 'no way out: ' + JSON.stringify(p));
      p = { ...p, ...fix[0][1] }; v = R.assess(p); assert.ok(++hops < 8, 'loops: ' + JSON.stringify(p));
    } n++; assert.ok(order.includes(v.level));
  } assert.ok(n > 1000) });

test('plans: complete, in time, varied and safe for sore areas', () => {
  for (const goal of ['fat', 'muscle', 'fit']) for (const weeks of [4, 8, 12, 26, 52, 104]) for (const exp of ['new', 'some', 'regular']) for (const days of [1, 2, 3, 4, 6]) for (const mins of [15, 20, 30, 45, 60]) for (const db of [0, 7]) for (const push of ['none', 'few', 'some', 'many', 'unsure']) for (const pain of [[], ['back'], ['shoulder'], ['knee'], ['back', 'shoulder', 'knee']]) {
    const p = P({ goal, weeks, exp, days, mins, db, pain, push }), plan = R.makePlan(p), tag = JSON.stringify({ goal, weeks, exp, days, mins, db, pain, push });
    assert.equal(plan.phases[0].from, 1); assert.equal(plan.phases.at(-1).to, plan.weeks);
    plan.phases.forEach((ph, i) => { assert.ok(ph.to >= ph.from, tag); if (i) assert.equal(ph.from, plan.phases[i - 1].to + 1);
      for (const k of 'AB') { const rows = ph[k].map(r => { const [name, sets, reps, cue] = r.split('|'); return { name, sets: +sets, reps, cue } });
        assert.ok(rows.length >= 3, tag + k); assert.equal(new Set(rows.map(r => r.cue)).size, rows.length);
        assert.ok(R.minutes(rows, plan.warm, plan.rest) <= mins + 2, tag + k + R.minutes(rows, plan.warm, plan.rest));
        for (const r of rows) { assert.ok(r.sets >= 1 && r.sets <= 4); for (const a of pain) assert.equal(R.SWAP[a][r.cue], undefined, tag + r.cue); if (!db) assert.ok(!['squat', 'press', 'row', 'curl', 'shoulder', 'hinge'].includes(r.cue)) } } }) } });
