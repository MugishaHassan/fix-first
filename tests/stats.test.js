const test = require('node:test');
const assert = require('node:assert/strict');
const { addUp, luck } = require('../js/stats.js');

test('the luck number matches known answers', () => {
  // Fisher's tea tasting: 3 of 4 against 1 of 4 gives 0.4857
  assert.ok(Math.abs(luck(3, 4, 1, 4) - 0.4857) < 0.0005);
  // 1 of 10 against 9 of 10 gives 0.0011
  assert.ok(Math.abs(luck(1, 10, 9, 10) - 0.0011) < 0.0002);
  assert.ok(Math.abs(luck(2, 5, 2, 5) - 1) < 1e-9);
});

test('people are counted in the right group and perfect scores are left out', () => {
  const s = addUp([
    { group: 0, first: 0b11110, second: 0b11111, fixed: 0, pace: 6 },   // got question 1 right the second time
    { group: 0, first: 0b11100, second: 0b11100, fixed: 0, pace: 10 },
    { group: 1, first: 0b10111, second: 0b11111, fixed: 3, pace: 6 },
    { group: 1, first: 0b11111, second: 0b11111, fixed: 7, pace: 6 },   // nothing to fix
  ]);
  assert.deepEqual([s.gradeFirst.people, s.gradeFirst.again, s.gradeFirst.wrong, s.gradeFirst.wrongFixed, s.gradeFirst.seconds, s.gradeFirst.change], [2, 1, 3, 1, 80, 1]);
  assert.deepEqual([s.fixFirst.people, s.fixFirst.again, s.perfect], [1, 1, 1]);
});

test('nothing is compared until both groups have someone', () => {
  assert.equal(addUp([{ group: 0, first: 0, second: 0, fixed: 0, pace: 6 }]).luck, null);
});
