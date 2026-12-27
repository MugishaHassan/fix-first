/* Fix First without phones: the right answer is the key.
   On the paper the teacher writes the grade plus the answer to a new question, like 6 + 56 = 62. The new question is on the board.
   The student takes their answer away from the number, and the grade is left. Nothing here needs a phone, a link or a printer.
   Each question on the board has a check ("the digits add up to 11"), so a small slip doesn't show a wrong grade. */
(function (root) {
  'use strict';
  const LOW = 10, HIGH = 9999, TRIES = 60, SALT = 'door';

  /* Only the digits of an answer: $56 is 56, 3/4 is 34, 2.5 is 25. Null for words and for answers below zero. */
  function digits(answer) {
    const s = String(answer == null ? '' : answer).trim().replace(/^[$\u20ac\u00a3]\s*/, '').replace(/,(?=\d{3}(?!\d))/g, '');
    return /^(\d+(\.\d+)?|\d+\/\d+)$/.test(s) ? s.replace(/\D/g, '') : null;
  }
  const addUp = (n) => String(Number(n)).split('').reduce((sum, c) => sum + Number(c), 0);

  /* Could this wrong answer show a grade? Only if its digits add up to the same, and what is left can be a grade. */
  const slipsBy = (wrong, key, total) => wrong != null && (Number(wrong) === key || (addUp(wrong) === addUp(key) && Math.abs(Number(wrong) - key) <= total));

  /* What a student gets the usual wrong way. 4/10 may stay 4/10 or become 2/5, so both count. */
  function usual(one, Sums) {
    const s = Sums.slip(one.ask, one.sum); if (!s || !s.wrong) return [];
    const f = s.wrong.match(/^(\d+)\/(\d+)$/);
    return f ? [1, 2, 3, 4, 5, 6].map((k) => k * f[1] + '/' + k * f[2]) : [s.wrong];
  }

  /* One question of the test, turned into one line on the board: {ask, then, note, check, key}. Or {why} if it can't be done on paper.
     q is a question from FF.sealTest. own is the teacher's answer to their own second question. */
  function line(q, own, total, seed, Sums) {
    const make = (n) => (q.auto ? Sums.another(q.ask, n) : q.sum ? Sums.story(q.ask, q.sum, n) : null);
    let numbers = false;
    for (let i = 0; i < TRIES; i++) {
      const one = q.twin ? { ask: q.twin, answer: String(own || '').split(/\s*\|\s*|\s+or\s+/i)[0], sum: '' } : make(seed + i * 104729);
      if (!one) return { why: 'second' };
      const d = digits(one.answer), part = one.answer.includes('.'), frac = one.answer.match(/^(\d+)\/(\d+)$/), whole = !part && !frac;
      if (d == null) continue;
      numbers = true;
      if (part && /[$\u20ac\u00a3]/.test(one.ask)) continue;                     // $4.50 or $4.5: two ways to write it, so two keys
      if (frac && Number(frac[1]) > Number(frac[2])) continue;                   // 11/8 or 1 3/8: the same
      // 6 + 150 is 156, and the 6 shows. 6 + 5 is 11, and the check would give the 5 away. So those answers get a number added first.
      const hidden = Number(d) >= LOW && (!whole || Number(d) % 10 !== 0), then = hidden ? 0 : 13 + (seed + i * 31) % 57, key = Number(d) + then;
      if ((!hidden && !whole) || key > HIGH || key % 10 === 0) continue;
      if (usual(one, Sums).some((w) => { const x = digits(w); return x != null && slipsBy(Number(x) + then, key, total); })) continue;
      const eg = String(key) === '25' ? ['3/4 is 34', '3.4 is 34'] : ['2/5 is 25', '2.5 is 25'];
      return { ask: one.ask, then, key, check: addUp(key), note: frac ? 'Top, then bottom: ' + eg[0] + '.' : part ? 'Leave out the point: ' + eg[1] + '.' : '' };
    }
    return { why: numbers ? 'trap' : 'words' };
  }

  /* The whole test. The same test always gives the same board, so the teacher can close the page and come back. */
  function board(t, sealed, FF, Sums) {
    return sealed.questions.map((q, i) => ({ n: i + 1, ...line(q, t.questions[i].twinAnswer, t.total, FF.hash([SALT, t.example ? FF.EXAMPLE.id : t.id, q.ask, t.turn || 0].join('|'), 5)[0], Sums) }));
  }

  /* What the student does on paper. Used by the tests, and it says what the page promises. */
  function open(onPaper, answer, one, total) {
    const d = digits(answer); if (d == null || addUp(Number(d) + one.then) !== one.check) return null;
    const left = onPaper - Number(d) - one.then; return left >= 0 && left <= total ? left : null;
  }

  const Board = { digits, addUp, line, board, open, usual };
  if (typeof module !== 'undefined' && module.exports) module.exports = Board; else root.Board = Board;
})(typeof window !== 'undefined' ? window : globalThis);
