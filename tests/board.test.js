// The version without phones: the grade plus the answer goes on the paper. Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const FF = require('../js/core.js');
const Sums = require('../js/sums.js');
const Board = require('../js/board.js');

const plain = ['48 \u2212 19', '503 \u2212 278', '67 + 58', '248 + 375', '7 \u00d7 8', '46 \u00d7 7', '34 \u00d7 26', '3 + 4 \u00d7 5', '(8 + 4) \u00d7 3', '1/2 + 1/4', '2/3 \u2212 1/6', '2/3 \u00d7 3/5', '2.5 + 1.75', 'Solve 3x + 5 = 20', 'Solve 4x = 48'];
const words = [['A $50 bag is 20% off. What do you pay?', '50 \u2212 50 \u00d7 20 \u00f7 100'], ['3 hours at 40 mph. How far?', '3 \u00d7 40'], ['A box holds 12 eggs. How many eggs are in 15 boxes?', '12 \u00d7 15'], ['What is 15% of 60?', '60 \u00d7 15 \u00f7 100'], ['There are 24 boys and 18 girls. How many children?', '24 + 18']];
const asTest = (id, total, turn) => ({ id, title: 'T', total, half: false, turn, questions: [...plain.map((ask) => ({ ask, answer: Sums.equation(ask) || Sums.solve(ask) })), ...words.map(([ask, sum]) => ({ ask, answer: sum }))] });
const lines = (id, total, turn = 0) => { const t = asTest(id, total, turn); return Board.board(t, FF.sealTest(t, Sums), FF, Sums); };
const all = []; for (const total of [10, 20, 100]) for (let i = 0; i < 12; i++) all.push(...lines('class' + i, total, i).map((l) => ({ ...l, total })));

test('almost every calculation gets a line for the board', () => {
  const none = new Set(all.filter((l) => l.why).map((l) => l.n));
  assert.deepEqual([...none], []);
});

test('taking the right answer away always leaves the grade', () => {
  for (const l of all) for (let grade = 0; grade <= l.total; grade++) assert.equal(grade + l.key - l.key, grade);
  for (const l of all.filter((x) => !x.note)) for (const grade of [0, 1, l.total]) assert.equal(Board.open(grade + l.key, String(l.key - l.then), l, l.total), grade);
});

test('a slip of 1 to 8 never shows a grade', () => {
  for (const l of all) for (let by = -8; by <= 8; by++) if (by && l.key + by > 0) assert.notEqual(Board.addUp(l.key + by), l.check, l.ask + ' ' + (l.key + by));
});

test('the usual mistake never shows a grade', () => {
  let seen = 0;
  for (const l of all) for (const w of Board.usual({ ask: l.ask, sum: '' }, Sums).map(Board.digits)) for (let grade = 0; grade <= l.total; grade++) {
    seen++; assert.equal(Board.open(grade + l.key, w, l, l.total), null, l.ask + ' ' + w);
  }
  assert.ok(seen > 1000);
});

test('Amina: the grade is 6, the paper says 62, and an $80 bag at 30% off opens it', () => {
  const t = { ...FF.EXAMPLE, questions: FF.EXAMPLE.questions.map((q) => ({ ...q })) }, b = Board.board(t, FF.sealTest(t, Sums), FF, Sums), three = b[2];
  assert.equal(three.ask, 'An $80 bag is 30% off. What do you pay?');
  assert.deepEqual([three.key, three.check], [56, 11]);
  assert.equal(Board.open(62, '$56', three, 10), 6);
  assert.equal(Board.open(62, '50', three, 10), null);
  assert.equal(b[4].why, 'trap');                                              // 0.3 x 0.2: the usual mistake has the same digits
});

test('the grade can\u2019t be read off the number on the paper', () => {
  for (const l of all) { assert.notEqual(l.key % 10, 0, l.ask); assert.ok(l.key >= 10, l.ask); }
});

test('the same test gives the same board, and other questions when asked', () => {
  assert.deepEqual(lines('class1', 10), lines('class1', 10));
  assert.notDeepEqual(lines('class1', 10), lines('class1', 10, 1));
});

test('the teacher\u2019s own second question works, and a small answer gets a number added, and words are left out', () => {
  const t = { id: 'a', title: '', total: 10, questions: [
    { ask: 'How many sides do 3 hexagons have?', answer: '18', twin: 'How many sides do 5 pentagons have?', twinAnswer: '25' },
    { ask: 'Capital of France?', answer: 'Paris', twin: 'Capital of Kenya?', twinAnswer: 'Nairobi' },
    { ask: 'Sides of a square?', answer: '4', twin: 'Sides of a triangle?', twinAnswer: '3' }] };
  const b = Board.board(t, FF.sealTest(t, Sums), FF, Sums);
  assert.deepEqual([b[0].key, b[0].then, b[0].check, b[1].why], [25, 0, 7, 'words']);
  assert.ok(b[2].then > 12 && b[2].key === 3 + b[2].then);
});
