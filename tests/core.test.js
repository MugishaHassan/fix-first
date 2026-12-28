// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const FF = require('../js/core.js');
const Sums = require('../js/sums.js');
const LZ = require('../vendor/lz-string.min.js');

const limits = { total: 20, questions: 10 };

const cards = [{ top: 20, half: false }, { top: 20, half: true }, { top: 100, half: false }];

test('every grade and question on the card comes back unchanged, both codes', () => {
  for (const { top, half } of cards) for (let mark = 0; mark <= top; mark += half ? 0.5 : 1) for (let question = 0; question <= 10; question++) for (const second of [false, true]) {
    const code = FF.encode('t1', { mark, question, second, half }), d = FF.decode('t1', code, { total: top, questions: 10, half });
    assert.deepEqual([d.ok, d.mark, d.question], [true, mark, question]);
  }
});

test('codes always look like K7QF and can never spell a word', () => {
  for (const id of ['t1', 'example', 'other']) for (let mark = 0; mark <= 100; mark++) for (let question = 0; question <= 20; question++)
    assert.match(FF.encode(id, { mark, question }), /^[B-DF-HJ-NP-TV-Z][2-9][2-9B-DF-HJ-NP-TV-Z]{2}$/);
});

test('no two boxes on a card share a code', () => {
  const all = new Set(); let n = 0;
  for (let mark = 0; mark <= 100; mark++) for (let question = 0; question <= 20; question++) for (const second of [false, true]) { all.add(FF.encode('t1', { mark, question, second })); n++; }
  assert.equal(all.size, n);
});

test('a code from another card almost never opens', () => {
  let opened = 0, tried = 0;
  for (let mark = 0; mark <= 20; mark++) for (let question = 0; question <= 10; question++) { tried++; if (FF.decode('other', FF.encode('t1', { mark, question }), limits).ok) opened++; }
  assert.ok(opened / tried < 0.02, `${opened} of ${tried} opened`);
});

test('one wrong sign is caught', () => {
  let tried = 0, slipped = 0;
  for (let mark = 0; mark <= 20; mark++) for (let question = 0; question <= 10; question++) {
    const code = FF.encode('t1', { mark, question });
    for (let i = 0; i < 4; i++) for (const s of FF.SIGNS) if (s !== code[i]) { tried++; if (FF.decode('t1', code.slice(0, i) + s + code.slice(i + 1), limits).ok) slipped++; }
  }
  assert.ok(slipped / tried < 0.006, `${slipped} of ${tried} slipped through`);
});

test('a sign misread in handwriting gets a helpful suggestion', () => {
  let asked = 0, helped = 0, misled = 0;
  for (let mark = 0; mark <= 20; mark++) for (let question = 0; question <= 10; question++) {
    const real = FF.encode('t1', { mark, question });
    for (const [from, to] of [['5', 'S'], ['S', '5'], ['2', 'Z'], ['Z', '2'], ['8', 'B'], ['B', '8'], ['V', 'U'], ['6', 'G'], ['Q', '9']]) {
      const i = real.indexOf(from); if (i < 0) continue;
      const d = FF.decode('t1', real.slice(0, i) + to + real.slice(i + 1), limits);
      asked++; if (d.suggestion === real) helped++; else if (d.ok || d.suggestion) misled++;
    }
  }
  assert.ok(helped / asked > 0.93, `${helped} of ${asked} helped`);
  assert.ok(misled / asked < 0.02, `${misled} of ${asked} misled`);
});

test('short or empty codes are explained, not accepted', () => {
  assert.deepEqual(FF.decode('t1', FF.encode('t1', { mark: 6, question: 4 }), { total: 10, questions: 2 }), { ok: false, why: 'question', question: 4 });
  assert.equal(FF.decode('t1', '', limits).why, 'short');
  assert.equal(FF.decode('t1', 'K7Q', limits).why, 'short');
});

test('impossible grades are refused', () => {
  for (const bad of [{ mark: -1, question: 1 }, { mark: 200, question: 1 }, { mark: 7.3, question: 1 }, { mark: 1, question: 21 }, { mark: 60, question: 1, half: true }]) assert.throws(() => FF.encode('t1', bad), RangeError);
});

test('the same answer written in different ways is accepted', () => {
  const same = [['3/4', ['0.75', '6/8', '.75', ' 3 / 4 ']], ['25.5', ['25,5', '$25,50']], ['$40', ['40', '40.00', '$ 40', '40 dollars', 'usd 40', '40$']], ['1 1/2', ['1.5', '3/2', '1.50']],
    ['1,200', ['1200', '1 200', '1200 km']], ['75%', ['75', '75 %', '0.75']], ['120 km', ['120', '120km', '120 kilometres']], ['0.06', ['.06', '6/100']], ['-5', ['\u22125', '- 5'.replace(' ', '')]],
    ['photosynthesis', ['Photosynthesis', 'photosynthesis.', 'the photosynthesis']], ['x = 4', ['4', 'x=4']], ['H2O', ['h2o', 'H2O.']], ['Kampala or Entebbe', ['kampala', 'Entebbe']]];
  for (const [right, list] of same) for (const typed of list)
    assert.ok(FF.isRight('t1', FF.sealAnswers('t1', right), typed), `${typed} should match ${right}`);
});

test('wrong answers stay wrong', () => {
  const wrong = [['$40', ['$30', '4', '400', '', 'forty-one']], ['3/4', ['2/6', '4/3', '34']], ['0.06', ['0.6', '6']], ['H2O', ['2', 'h2', 'o']], ['-5', ['5']], ['14', ['20', '1 4']], ['photosynthesis', ['respiration']], ['1.5', ['1 5', '15']], ['25.5', ['255', '25,']]];
  for (const [right, list] of wrong) for (const typed of list)
    assert.ok(!FF.isRight('t1', FF.sealAnswers('t1', right), typed), `${typed} should not match ${right}`);
});

test('a test survives the class link, and the link does not show the answers or the sums', () => {
  const t = FF.sealTest(FF.EXAMPLE, Sums), link = FF.pack(t, LZ);
  assert.deepEqual(FF.unpack(link, LZ), t);
  const raw = LZ.decompressFromEncodedURIComponent(link);
  for (const secret of ['"40"', '\u00d7 20', '20 \u2212 5', '"7/8"']) assert.ok(!raw.includes(secret), secret);
  assert.ok(link.length < 1100, `link is ${link.length} long`);
  for (const bad of ['', 'abc', link.slice(0, 40)]) assert.equal(FF.unpack(bad, LZ), null);
});

test('every example question gets one more like it, made by the page', () => {
  const t = FF.sealTest(FF.EXAMPLE, Sums);
  assert.deepEqual(t.questions.map((x) => [x.auto, Boolean(x.sum)]), [[false, true], [true, false], [false, true], [false, true], [true, false]]);
  for (const q of t.questions) { const m = FF.oneMore(t.id, q, Sums); assert.ok(m && m.ask !== q.ask && m.sealed.length, q.ask); }
});

test('a teacher can type an answer, a sum, or their own second question', () => {
  const seal = (q) => FF.sealTest({ id: 'x', title: '', total: 5, questions: [q] }, Sums).questions[0];
  assert.equal(seal({ ask: '2 + 3', answer: '6' }).auto, false);                    // the page doesn't argue with the teacher
  const mango = seal({ ask: 'Sam has 3 bags of 12 mangoes. He eats 5. How many are left?', answer: '3 \u00d7 12 \u2212 5' });
  assert.ok(FF.isRight('x', mango.sealed, '31')); assert.ok(mango.sum);
  assert.equal(seal({ ask: 'Name the capital of Uganda', answer: 'Kampala' }).sum, '');
  assert.ok(FF.isRight('x', seal({ ask: 'Which ages?', answer: '10-12' }).sealed, '10-12'));
  const own = seal({ ask: 'A', answer: '1', twin: 'B', twinAnswer: '2' }); assert.ok(own.twin === 'B' && FF.isRight('x', own.twinSealed, '2'));
});

test('ways teachers really type sums all give a second question', () => {
  const seal = (ask, answer) => FF.sealTest({ id: 'x', title: '', total: 5, questions: [{ ask, answer }] }, Sums).questions[0];
  const coat = 'A $60 coat is 15% off. What do you pay?';
  for (const a of ['60 \u00d7 0.85', '60 - 60 \u00d7 0.15', '60 - 60 \u00d7 15/100', '60 \u2212 15% of 60', '$60 \u00d7 0.85', '60 \u00d7 (100 \u2212 15) / 100']) {
    const q = seal(coat, a); assert.ok(FF.isRight('x', q.sealed, '$51.00'), a); assert.ok(q.sum, a);
    for (let s = 1; s < 25; s++) { const n = Sums.story(coat, q.sum, s), [p, off] = n.ask.match(/\d+/g).map(Number); assert.equal(Number(n.answer), p - (p * off) / 100, n.ask); }
  }
  for (const [ask, answer] of [['Solve 3x + 5 = 20', 'x = 5'], ['Solve 3x + 5 = 20', '5'], ['x \u2212 4 = 9', '13'], ['What is 15% of 60?', '9'], ['4n = 28', '7']]) assert.ok(seal(ask, answer).sum, ask);
  assert.equal(seal('Solve 3x + 5 = 20', '6').sum, '');
  const e = Sums.story('Solve 3x + 5 = 20', '(20 \u2212 5) \u00f7 3', 3), [a, b, c] = e.ask.match(/\d+/g).map(Number); assert.equal(a * Number(e.answer) + b, c);
});

test('14/16 can be simpler, 7/8 cannot', () => { assert.ok(FF.canSimplify('14/16')); assert.ok(!FF.canSimplify('7/8')); assert.ok(!FF.canSimplify('0.875')); });

test('invitations hold a number and a group, and damaged ones are refused', () => {
  const all = new Set();
  for (let n = 1; n <= 200; n++) for (const g of [0, 1]) { const c = FF.packInvite(n, g); all.add(c); assert.deepEqual(FF.unpackInvite(c), { number: n, group: g }); }
  assert.equal(all.size, 400); assert.equal(FF.unpackInvite('ZZZZ'), null); assert.equal(FF.unpackInvite(''), null);
});

test('the page knows when an answer should be a number', () => {
  assert.ok(FF.wantsNumber(FF.sealAnswers('x', '$40'))); assert.ok(!FF.wantsNumber(FF.sealAnswers('x', 'Kampala')));
  assert.ok(FF.isNumber('40 dollars') && !FF.isNumber('banana'));
});

test('the example on the home page is consistent', () => {
  const e = FF.EXAMPLE, t = FF.sealTest(e, Sums), lost = e.questions.filter((q) => !q.right).length * (e.total / e.questions.length);
  assert.equal(e.mark, e.total - lost);
  e.questions.forEach((q, i) => { assert.equal(FF.isRight(t.id, t.questions[i].sealed, q.wrote), q.right, q.ask); });
  assert.equal(e.questions[e.question - 1].right, false);
});

test('trial results survive the result code and damaged codes are refused', () => {
  const r = { group: 1, first: 21, second: 31, fixed: 2, tries: 3, help: 1, pace: 40, salt: 177 };
  const code = FF.packTrial(r); assert.deepEqual(FF.unpackTrial(code), r);
  assert.deepEqual(FF.unpackTrial(FF.packTrial({ group: 0, first: 0, second: 0, fixed: 0, tries: 0, help: 0, pace: 0, salt: 0 })), { group: 0, first: 0, second: 0, fixed: 0, tries: 0, help: 0, pace: 0, salt: 0 });
  let slipped = 0, tried = 0; const raw = code.replace('-', '');
  for (let i = 0; i < 8; i++) for (const s of FF.SIGNS) if (s !== raw[i]) { tried++; if (FF.unpackTrial(raw.slice(0, i) + s + raw.slice(i + 1))) slipped++; }
  assert.ok(slipped / tried < 0.05, `${slipped} of ${tried}`);
});

test('one wrong sign, or two swapped signs, gets a "Did you mean"', () => {
  let right = 0, all = 0;
  for (let mark = 0; mark <= 10; mark++) for (let question = 0; question <= 3; question++) {
    const code = FF.encode('t9', { mark, question }), limits = { total: 10, questions: 3 };
    for (let i = 0; i < 4; i++) for (const sign of 'ACFHKMPRTWXY34679') if (sign !== code[i]) { const d = FF.decode('t9', code.slice(0, i) + sign + code.slice(i + 1), limits); all++; if (d.suggestion === code) right++; }
  }
  assert.ok(right / all > 0.9, `${right} of ${all}`);
});

test('a star can be checked: it fits its own code, and shows the question the student got', () => {
  const t = FF.sealTest(FF.EXAMPLE, Sums), code = FF.encode(t.id, FF.EXAMPLE), other = FF.encode(t.id, { mark: 7, question: 3 });
  let lent = 0;
  for (let pick = 0; pick < 800; pick++) {
    const s = FF.star(t.id, code, pick);
    assert.match(s, /^[2-9B-DF-HJ-NP-TV-Z]{3}$/);
    assert.equal(FF.readStar(t.id, code, s), pick);
    assert.equal(FF.readStar(t.id, code.toLowerCase(), ' ' + s.toLowerCase()), pick);
    if (FF.readStar(t.id, other, s) != null) lent++;
  }
  assert.ok(lent < 60, lent + ' of 800 stars also fit a friend with another grade');
  const q = t.questions[2], again = FF.unpack(FF.pack(t, LZ), LZ).questions[2];                 // the teacher's copy and the student's copy
  for (const pick of [0, 17, 400, 799]) assert.deepEqual(FF.oneMore(t.id, q, Sums, pick), FF.oneMore(t.id, again, Sums, pick));
  assert.ok(FF.newPick() >= 0 && FF.newPick() < 800);
});
test('made-up signs after a star almost never pass', () => {
  const S = FF.SIGNS; let pass = 0;
  for (const a of S) for (const b of S) for (const c of S) if (FF.readStar('example', 'N8H8', a + b + c) != null) pass++;
  assert.equal(pass, 800);                                                                        // of 24,389, so about 1 in 30
  assert.equal(FF.readStar('example', 'N8H8', '7K'), null);
  assert.equal(FF.readStar('example', 'N8H8', ''), null);
});
