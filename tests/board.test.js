// The version without phones: an answer plus 11 times the grade goes on the paper. Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const FF = require('../js/core.js');
const Sums = require('../js/sums.js');
const Board = require('../js/board.js');

const plain = ['48 \u2212 19', '503 \u2212 278', '67 + 58', '248 + 375', '7 \u00d7 8', '46 \u00d7 7', '34 \u00d7 26', '3 + 4 \u00d7 5', '(8 + 4) \u00d7 3', '1/2 + 1/4', '2/3 \u2212 1/6', '2/3 \u00d7 3/5', '2.5 + 1.75', '0.3 \u00d7 0.2', 'Solve 3x + 5 = 20', 'Solve 4x = 48'];
const words = [['A $50 bag is 20% off. What do you pay?', '50 \u2212 50 \u00d7 20 \u00f7 100'], ['3 hours at 40 mph. How far?', '3 \u00d7 40'], ['A box holds 12 eggs. How many eggs are in 15 boxes?', '12 \u00d7 15'], ['What is 15% of 60?', '60 \u00d7 15 \u00f7 100'], ['There are 24 boys and 18 girls. How many children?', '24 + 18']];
const asTest = (id, total, turn) => ({ id, title: 'T', total, half: false, turn, questions: [...plain.map((ask) => ({ ask, answer: Sums.equation(ask) || Sums.solve(ask) })), ...words.map(([ask, sum]) => ({ ask, answer: sum }))] });
const lines = (id, total, turn = 0) => { const t = asTest(id, total, turn); return Board.board(t, FF.sealTest(t, Sums), FF, Sums); };
const all = []; for (const total of [10, 20, 100]) for (let i = 0; i < 12; i++) all.push(...lines('class' + i, total, i).map((l) => ({ ...l, total })));

const openKey = (number, key, total) => { const left = number - key; return left >= 0 && left % 11 === 0 && left / 11 <= total ? left / 11 : null; };

test('every kind of question gets a line for the board, for tests out of 10, 20 and 100', () => {
  assert.deepEqual([...new Set(all.filter((l) => l.why).map((l) => l.n + ' ' + l.why))], []);
});

test('the right answers always leave the grade', () => {
  for (const l of all) for (let grade = 0; grade <= l.total; grade++) assert.equal(Board.open(Board.onPaper(grade, l), l.answers, l, l.total), grade, l.asks.join(' '));
});

test('one wrong digit, two swapped digits, or a slip of 1 to 10 never shows a grade', () => {
  let seen = 0;
  for (const l of all) {
    const k = String(l.key), wrong = new Set();
    for (let by = -10; by <= 10; by++) if (by && l.key + by > 0) wrong.add(l.key + by);
    for (let i = 0; i < k.length; i++) for (let d = 0; d < 10; d++) if (String(d) !== k[i]) wrong.add(Number(k.slice(0, i) + d + k.slice(i + 1)));
    for (let i = 0; i + 1 < k.length; i++) if (k[i] !== k[i + 1]) wrong.add(Number(k.slice(0, i) + k[i + 1] + k[i] + k.slice(i + 2)));
    for (const w of wrong) for (const grade of [0, 1, Math.floor(l.total / 2), l.total]) { seen++; assert.equal(openKey(Board.onPaper(grade, l), w, l.total), null, l.asks.join(' ') + ' ' + w); }
  }
  assert.ok(seen > 50000);
});

test('the usual mistake never shows a grade, also when only one of two answers is wrong', () => {
  let seen = 0;
  for (const l of all) {
    const each = l.asks.map((ask, i) => [l.answers[i], ...Board.usual({ ask, sum: '' }, Sums)]);
    let mixes = [[]]; for (const e of each) mixes = mixes.flatMap((m) => e.map((x) => [...m, x]));
    for (const m of mixes.slice(1)) for (let grade = 0; grade <= l.total; grade++) { seen++; assert.equal(Board.open(Board.onPaper(grade, l), m, l, l.total), null, l.asks.join(' ') + ' ' + m); }
  }
  assert.ok(seen > 5000);
});

test('a right fraction that isn\u2019t simplified doesn\u2019t show a wrong grade', () => {
  let seen = 0;
  for (const l of all.filter((x) => x.asks.length === 1 && x.answers[0].includes('/'))) for (let k = 2; k <= 6; k++) for (let grade = 0; grade <= l.total; grade++) {
    const [a, b] = l.answers[0].split('/'); seen++; assert.equal(Board.open(Board.onPaper(grade, l), k * a + '/' + k * b, l, l.total), null);
  }
  assert.ok(seen > 100);
});

test('the number alone doesn\u2019t give the grade away', () => {
  for (const l of all) assert.notEqual(l.key % 100 % 11, 0, l.asks.join(' '));     // 200 + 66 would show the 66
  for (const l of all) for (let grade = 0; grade < l.total; grade++) {       // full marks have nothing to fix
    const could = Board.couldBe(Board.onPaper(grade, l), String(l.key).length, l.total);
    assert.ok(could.includes(grade)); assert.ok(could.length >= (l.total === 10 ? 4 : l.total / 3), l.asks.join(' ') + ' grade ' + grade + ': ' + could);
  }
});

test('Amina: the grade is 6, the paper says 122, and an $80 bag at 30% off leaves 66', () => {
  const t = { ...FF.EXAMPLE, questions: FF.EXAMPLE.questions.map((q) => ({ ...q })) }, b = Board.board(t, FF.sealTest(t, Sums), FF, Sums), three = b[2];
  assert.deepEqual([three.asks, three.key, Board.onPaper(6, three)], [['An $80 bag is 30% off. What do you pay?'], 56, 122]);
  assert.equal(Board.open(122, '$56', three, 10), 6);
  assert.equal(Board.open(122, '50', three, 10), null);
  assert.deepEqual(Board.couldBe(122, 2, 10), [3, 4, 5, 6, 7, 8, 9]);
  assert.ok(b.every((l) => l.key));
});

test('decimals: 0.54 opens it, and 5.4 does not', () => {
  const five = lines('class1', 10).find((l) => /^0\.\d \u00d7 0\.\d$/.test(l.asks[0])), right = five.answers[0];
  assert.match(five.note, /by 100/);
  assert.equal(Board.open(Board.onPaper(7, five), right, five, 10), 7);
  assert.equal(Board.open(Board.onPaper(7, five), String(Number((right * 10).toFixed(2))), five, 10), null);
  assert.deepEqual([Board.read('$4.5', 2), Board.read('$4.50', 2), Board.read('1,250', 0), Board.read('0.125', 2), Board.read('Paris', 0)], ['450', '450', '1250', null, null]);
});

test('the same test gives the same board, and other questions when asked', () => {
  assert.deepEqual(lines('class1', 10), lines('class1', 10));
  assert.notDeepEqual(lines('class1', 10), lines('class1', 10, 1));
});

test('the teacher\u2019s own second question works, and words and short answers are left out', () => {
  const t = { id: 'a', title: '', total: 10, questions: [
    { ask: 'How many sides do 3 hexagons have?', answer: '18', twin: 'How many sides do 9 hexagons have?', twinAnswer: '54' },
    { ask: 'Capital of France?', answer: 'Paris', twin: 'Capital of Kenya?', twinAnswer: 'Nairobi' },
    { ask: 'Sides of a square?', answer: '4', twin: 'Sides of a triangle?', twinAnswer: '3' }] };
  const b = Board.board(t, FF.sealTest(t, Sums), FF, Sums);
  assert.deepEqual([b[0].key, b[0].asks, b[1].why, b[2].why], [54, ['How many sides do 9 hexagons have?'], 'words', 'short']);
});

test('half points work too', () => {
  for (const l of all.filter((x) => x.total === 10)) for (let grade = 0; grade <= 10; grade += 0.5) {
    assert.equal(Board.open(Board.onPaper(grade, l), l.answers, l, 10, true), grade);
    for (let by = -10; by <= 10; by++) if (by && l.asks.length === 1 && !l.places && !l.answers[0].includes('/')) assert.equal(Board.open(Board.onPaper(grade, l), String(l.key + by), l, 10, true), null);
  }
});
