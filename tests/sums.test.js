const test = require('node:test');
const assert = require('node:assert/strict');
const Sums = require('../js/sums.js');
const FF = require('../js/core.js');

test('sums are worked out in the right order', () => {
  for (const [ask, answer] of [['2 + 3 \u00d7 4', '14'], ['(2 + 3) x 4 =', '20'], ['0.3 \u00d7 0.2', '0.06'], ['1/2 + 1/3', '5/6'], ['1/2 + 1/4 = ?', '3/4'], ['What is 12 \u00f7 5?', '2.4'], ['10 \u2212 2 \u00d7 3', '4'], ['1,200 + 34', '1234'],
    ['1/2 x 4', '2'], ['7 \u2212 9', '-2'], ['1 \u00f7 3', '1/3'], ['Work out: 100 / 8', '12.5'], ['3/4 \u00f7 1/8', '6']]) assert.equal(Sums.solve(ask), answer, ask);
});

test('things that are not plain sums are left alone', () => {
  for (const no of ['', 'Half of 90', '45', '2x + 3', '5 \u00f7 0', '2 +', '(2 + 3', '3 hours at 40 mph', '2 + + 3', 'x = 4', '4) + 2', '1/0 + 2']) assert.equal(Sums.solve(no), null, no);
});

test('one like it has new numbers, the same kind of answer, and the right answer', () => {
  for (const ask of ['2 + 3 \u00d7 4', '0.3 \u00d7 0.2', '1/2 + 1/3', '1/2 + 1/4', '3/8 + 1/8', '15 + 28', '84 \u00f7 4', '0.1 \u00d7 60', '(4 + 6) \u00d7 3', '500 \u2212 275', '7 \u2212 9', '12 \u00f7 5', '2.5 + 1.75'])
    for (let seed = 1; seed <= 40; seed++) {
      const n = Sums.another(ask, seed);
      assert.ok(n, `${ask} has none for seed ${seed}`);
      assert.notEqual(n.ask, ask); assert.equal(Sums.solve(n.ask), n.answer, n.ask); assert.notEqual(n.answer, Sums.solve(ask));
      if (/^-?\d+$/.test(Sums.solve(ask))) assert.match(n.answer, /^-?\d+$/, `${ask} gave ${n.ask} = ${n.answer}`);
      assert.ok(FF.isRight('t', FF.sealAnswers('t', n.answer), n.answer));
    }
});

test('a story gets new numbers, and its answer matches them', () => {
  const stories = [['A $50 bag is 20% off. What do you pay?', '50 \u2212 50 \u00d7 20 \u00f7 100', (a, b) => a - (a * b) / 100], ['Sam has 3 bags of 12 mangoes. He eats 5. How many are left?', '3 \u00d7 12 \u2212 5', (a, b, c) => a * b - c],
    ['3 hours at 40 mph. How far?', '3 \u00d7 40', (a, b) => a * b], ['Half of 90', '90 \u00f7 2', (a) => a / 2], ['A town has 12,000 people. 3,500 leave. How many stay?', '12000 \u2212 3500', (a, b) => a - b]];
  for (const [text, sum, right] of stories) for (let seed = 1; seed <= 60; seed++) {
    const n = Sums.story(text, sum, seed); assert.ok(n, `${text} has none for ${seed}`);
    const nums = n.ask.match(/\d[\d,]*/g).map((x) => Number(x.replace(/,/g, '')));
    assert.equal(Number(n.answer), right(...nums), `${n.ask} = ${n.answer}`);
    assert.ok(Number(n.answer) > 0 && Number.isInteger(Number(n.answer)), `${n.ask} = ${n.answer}`);
    assert.equal(n.ask.replace(/\d[\d,]*/g, '#').replace(/^An? /, ''), text.replace(/\d[\d,]*/g, '#').replace(/^An? /, ''));
    if (/^An? \$/.test(n.ask)) assert.equal(/^An /.test(n.ask), /^An? \$(8|11$|18$)/.test(n.ask), n.ask);
  }
});

test('a sum that does not match the words makes no story', () => {
  assert.equal(Sums.story('Sam has some mangoes', '3 \u00d7 12', 1), null);
  assert.equal(Sums.story('A $50 bag costs less today', '40 × 0.8', 1), null);
  assert.equal(Sums.story('Capital of Uganda', 'Kampala', 1), null);
  assert.equal(Sums.story('12 boys and 18 girls. What part are boys?', '12 \u00f7 30', 1), null);
  assert.equal(Sums.solve(Sums.story('A square has sides of 6 cm. How far around?', '4 \u00d7 6', 1).ask.match(/\d+/)[0] + ' \u00d7 4'), Sums.story('A square has sides of 6 cm. How far around?', '4 \u00d7 6', 1).answer);
});

test('different students get different numbers', () => {
  const seen = new Set(); for (let s = 1; s <= 40; s++) seen.add(Sums.another('15 + 28', s * 7919).ask);
  assert.ok(seen.size > 30, `${seen.size} different`);
});

test('practice keeps the hard part, and stories stay believable', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const [a, b] = Sums.another('48 \u2212 19', seed).ask.split(' \u2212 ').map(Number); assert.ok(a % 10 < b % 10, `${a} - ${b} needs no borrowing`);
    const [c, d] = Sums.another('15 + 28', seed).ask.split(' + ').map(Number); assert.ok((c % 10) + (d % 10) > 9, `${c} + ${d}`);
    const eggs = Sums.story('Sam has 5 boxes of 12 eggs and breaks 7. How many are left?', '5 \u00d7 12 \u2212 7', seed).ask.match(/\d+/g).map(Number); assert.ok(eggs[1] >= 6 && eggs[1] <= 23, eggs.join());
  }
});

test('the page knows the usual wrong way, and what it gives', () => {
  const cases = [['48 \u2212 19', '31', 'borrow'], ['15 + 28', '33', 'carry'], ['17 \u00d7 6', '62', 'carry'], ['23 \u00d7 45', '815', 'parts'], ['3/4 + 1/8', '1/3', 'bottoms'], ['1/5 + 2/5', '3/10', 'bottoms'],
    ['2/3 \u00f7 4/5', '8/15', 'flip'], ['0.3 \u00d7 0.2', '0.6', 'point'], ['2.5 + 0.13', '0.38', 'points'], ['2 + 3 \u00d7 4', '20', 'order'], ['(4 + 6) \u00d7 3', '22', 'brackets'], ['Solve 3x + 5 = 20', '25/3', 'undo'], ['Solve 4x = 12', '8', 'undo'], ['What is 15% of 60?', '4', 'of']];
  for (const [ask, wrong, kind] of cases) { const s = Sums.slip(ask); assert.ok(s, 'none for ' + ask); assert.deepEqual([ask, s.wrong, s.kind], [ask, wrong, kind]); assert.match(s.idea, /^I /); assert.ok(s.comment.length < 80); }
  const bag = 'A $50 bag is 20% off. What do you pay?';
  assert.equal(Sums.slip(bag, '40').wrong, '30'); assert.equal(Sums.slip(bag, '40').idea, 'I took off $20, not 20%');
  const save = Sums.slip('A $50 bag is 20% off. How much money do you save?', '10'); assert.equal(save.idea, 'I thought 20% means $20'); assert.equal(save.wrong, '20');
  assert.equal(Sums.slip('48 \u2212 15'), null); assert.equal(Sums.slip('A $100 bag is 20% off.', '80'), null); assert.equal(Sums.slip(bag, ''), null, 'never guess without the teacher\u2019s answer');
});
test('the old mistake can never pass in the new question', () => {
  for (let seed = 1; seed <= 80; seed++) {
    for (const ask of ['48 \u2212 19', '15 + 28', '17 \u00d7 6', '3/4 + 1/8', '0.3 \u00d7 0.2', '2 + 3 \u00d7 4']) { const n = Sums.another(ask, seed), s = n && Sums.slip(n.ask); assert.ok(s, `${ask} gave ${n && n.ask}`); assert.notEqual(s.wrong, n.answer, n.ask); }
    for (const ask of ['A $60 bag is 20% off. What do you pay?', 'Solve 3x + 5 = 20', 'A $90 meal, plus 15% tip. What do you pay?']) { const n = Sums.story(ask, Sums.equation(ask) || Sums.find(ask, ask.includes('$60') ? '48' : '103.5')[0], seed), s = n && Sums.slip(n.ask, n.sum); assert.ok(s, `${ask} gave ${n && n.ask}`); assert.notEqual(Number(s.wrong), Number(n.answer), n.ask); }
  }
});

test('the page finds the sum behind a question in words, from the answer', () => {
  const cases = [['A rope is 12 m long. You cut off 5 pieces of 1.5 m. How many metres are left?', '4.5', '12 \u2212 5 \u00d7 1.5'], ['A $50 bag is 20% off. What do you pay?', '$40', '50 \u2212 50 \u00d7 20 \u00f7 100'],
    ['A $50 bag is 20% off. How much money do you save?', '10', '50 \u00d7 20 \u00f7 100'], ['3 hours at 40 mph. How far?', '120 miles', '3 \u00d7 40'], ['Sam has 5 boxes of 12 eggs and breaks 7. How many are left?', '53', '5 \u00d7 12 \u2212 7'],
    ['Three shirts, 3 in all, cost $20 each, with 10% off. What do you pay?', '54', '3 \u00d7 20 \u00d7 (1 \u2212 10 \u00f7 100)'], ['What is half of 90?', '45', ''], ['The marks were 4, 6 and 11. What is the average?', '7', '(4 + 6 + 11) \u00f7 3']];
  for (const [ask, answer, sum] of cases) { const f = Sums.find(ask, answer); if (sum) assert.ok(f.includes(sum), ask + ' gave ' + JSON.stringify(f)); for (const x of f) assert.equal(Number(Sums.solve(x)), Number(answer.replace(/[^\d.]/g, '')), x); }
  assert.deepEqual(Sums.find('Name a prime number between 8 and 12', '11'), []);
  assert.deepEqual(Sums.find('Name a prime number between 8 and 12', 'eleven'), []); assert.deepEqual(Sums.find('No numbers here', '5'), []);
});

test('the steps behind a sum, in words and in the right order', () => {
  assert.equal(Sums.steps('48 \u00f7 6 \u2212 3'), 'This takes two steps: first divide, then subtract.');
  assert.equal(Sums.steps('12 \u2212 5 \u00d7 1.5'), 'This takes two steps: first multiply, then subtract.');
  assert.equal(Sums.steps('(48 \u2212 6) \u00f7 3'), 'This takes two steps: first subtract, then divide.');
  assert.equal(Sums.steps('48 \u00f7 6'), 'Read it again. Here you need to divide.');
  assert.equal(Sums.steps('hello'), '');
});

test('the first step is worked out, but never the whole answer', () => {
  assert.equal(Sums.firstStep('7 \u00d7 8 \u2212 9'), '7 \u00d7 8 = 56');
  assert.equal(Sums.firstStep('20 \u2212 (3 + 4) \u00d7 2'), '3 + 4 = 7');
  assert.equal(Sums.firstStep('7 \u00d7 8'), '');
});

test('every number changes in a new question', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const a = Sums.story('A $50 bag is 20% off. What do you pay?', '50 \u2212 50 \u00d7 20 \u00f7 100', seed).ask.match(/\d+/g), b = Sums.story('3 hours at 40 mph. How far?', '3 \u00d7 40', seed).ask.match(/\d+/g);
    assert.ok(a[0] !== '50' && a[1] !== '20', a.join(' ')); assert.ok(b[0] !== '3' && b[1] !== '40', b.join(' '));
  }
});

test('a sum with one step gets a way in, and it never gives the answer', () => {
  const want = { '503 \u2212 278': '503 \u2212 200 = 303', '23 \u2212 8': '23 \u2212 3 = 20', '48 + 37': '48 + 30 = 78', '17 \u00d7 6': '10 \u00d7 6 = 60', '84 \u00f7 7': '70 \u00f7 7 = 10',
    '2/3 + 1/4': '2/3 = 8/12 and 1/4 = 3/12', '1/2 + 1/4': '1/2 = 2/4', '3 \u2212 1/4': '3 = 12/4', '2/3 \u00d7 1/5': '2 \u00d7 1 = 2 goes on top',
    '0.3 \u00d7 0.2': '3 \u00d7 2 = 6. Then put the decimal point back', '15% of 40': '10% of 40 = 4', '20% of $60': '10% of $60 = $6', '7 \u00d7 8': '', '40 + 30': '', '2/7 + 3/7': '' };
  for (const [ask, first] of Object.entries(want)) assert.equal(Sums.firstStep(ask), first, ask);
  let seen = 0;
  for (const ask of ['503 \u2212 278', '23 \u2212 8', '48 + 37', '17 \u00d7 6', '84 \u00f7 7', '2/3 + 1/4', '3/4 \u2212 1/2', '0.3 \u00d7 0.2', '12 \u2212 4 \u00d7 2']) for (let seed = 1; seed <= 150; seed++) {
    const next = Sums.another(ask, seed); if (!next) continue; seen++;
    assert.ok(!Sums.firstStep(next.ask).endsWith('= ' + next.answer), next.ask + ' gave ' + Sums.firstStep(next.ask));
  }
  assert.ok(seen > 1000, 'only ' + seen);
});

test('a sum with few new versions gets a wider choice, but only where a star can be checked', () => {
  for (const ask of ['0.3 \u00d7 0.2', '0.6 \u00f7 0.2']) {
    const strict = new Set(), wide = new Set(), old = Sums.solve(ask);
    for (let i = 0; i < 200; i++) { strict.add(Sums.another(ask, i * 7907).ask); const n = Sums.another(ask, i * 7907, true); wide.add(n.ask); assert.notEqual(n.ask, ask); assert.notEqual(n.answer, old); const s = Sums.slip(n.ask); if (s) assert.notEqual(s.wrong, n.answer); }
    assert.equal(strict.size, 1); assert.ok(wide.size >= 4, ask + ' has ' + [...wide]);
  }
  for (let i = 0; i < 50; i++) assert.deepEqual(Sums.another('48 \u2212 19', i, true), Sums.another('48 \u2212 19', i));
});
test('results on the way to the answer are known, and the answer is not one of them', () => {
  assert.deepEqual(Sums.onTheWay('50 \u2212 50 \u00d7 20 \u00f7 100'), ['1000', '10']);
  assert.deepEqual(Sums.onTheWay('48 \u2212 19'), []);
  assert.deepEqual(Sums.onTheWay('not a sum'), []);
});
