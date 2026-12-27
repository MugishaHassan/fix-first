/* Fix First without phones: a blackboard is enough.
   Where the grade goes, the teacher writes the answer to a new question plus 11 times the grade, like 56 + 66 = 122. The question is on the board.
   The student takes the answer away and 66 is left: two matching digits, so the grade is 6. A wrong answer leaves something else: 122 - 50 = 72.
   Steps of 11 notice every single wrong digit, every swapped pair and every slip of 1 to 10. So the board needs no clue, and a clue could give the grade away. */
(function (root) {
  'use strict';
  const STEP = 11, HIGH = 999999, TRIES = 60, MOST = 3, SALT = 'door';

  /* An answer as one whole number: $56 is 56, 3/4 is 34, and with 2 places 0.6 is 60. Null for words, for answers below zero, and when it isn't whole. */
  function read(answer, places) {
    const s = String(answer == null ? '' : answer).trim().replace(/^[$\u20ac\u00a3]\s*/, '').replace(/,(?=\d{3}(?!\d))/g, '');
    const f = s.match(/^(\d+)\/(\d+)$/); if (f) return places ? null : f[1] + f[2];
    const n = s.match(/^(\d+)(?:\.(\d+))?$/); if (!n) return null;
    const after = (n[2] || '').replace(/0+$/, '');
    return after.length > places ? null : String(Number(n[1] + after.padEnd(places, '0')));
  }

  /* What a student gets the usual wrong way. 4/10 may stay 4/10 or become 2/5, so both count. */
  const times = (f) => [1, 2, 3, 4, 5, 6].map((k) => k * f[1] + '/' + k * f[2]);
  function usual(one, Sums) {
    const s = Sums.slip(one.ask, one.sum); if (!s || !s.wrong) return [];
    const f = s.wrong.match(/^(\d+)\/(\d+)$/); return f ? times(f) : [s.wrong];
  }

  /* One new question: its number, and the numbers that the usual mistakes give. A right fraction that isn't simplified counts as wrong here too. */
  function part(one, Sums) {
    const frac = one.answer.match(/^(\d+)\/(\d+)$/), after = (one.answer.match(/\.(\d+)/) || ['', ''])[1].length;
    const places = frac || !(after || /\d\.\d/.test(one.ask)) ? 0 : Math.max(2, after), key = read(one.answer, places); if (key == null) return null;
    const wrong = [...usual(one, Sums), ...(frac ? times(frac).slice(1) : [])].map((w) => read(w, places)).filter((w) => w != null);
    return { ask: one.ask, answer: one.answer, key, wrong, places, frac: !!frac, fits: Number(key) > 0 && !(frac && Number(frac[1]) >= Number(frac[2])) };
  }

  /* Someone sees only the number on the paper, and knows how many digits the answer has. Which grades are still possible?
     A paper with a marked mistake never has full marks. */
  function couldBe(onPaper, digits, total) {
    const low = 10 ** (digits - 1), high = 10 ** digits - 1, out = [];
    for (let g = 0; g < total; g++) if (onPaper - STEP * g >= low && onPaper - STEP * g <= high) out.push(g);
    return out;
  }
  const enough = (total) => (total <= 10 ? Math.min(4, total) : Math.ceil(total / 3));
  /* 200 + 66 is 266, and the 66 shows. 55 + 22 is 77, which looks like a 7. So an answer never ends in 00, 11, 22 and so on. */
  const hides = (key, total) => Number(key) % 100 % STEP !== 0 && [0, total - 1].every((g) => couldBe(Number(key) + STEP * g, key.length, total).length >= enough(total));

  /* Would this wrong answer leave something that looks like a grade? */
  const shows = (wrong, key, total) => { const d = Number(wrong) - Number(key); return d % STEP === 0 && Math.abs(d) / STEP <= total; };
  function caught(parts, key, total) {
    let mixes = [['', true]];                                                    // every mix of right answers and usual mistakes
    for (const p of parts) mixes = mixes.flatMap(([s, right]) => [[s + p.key, right], ...p.wrong.map((w) => [s + w, false])]);
    return mixes.every(([s, right]) => right || !shows(s, key, total));
  }

  function note(parts, key) {
    const p = parts[0], n = parts.length, out = [];
    if (p.frac) out.push('Simplify it, then write the top and the bottom: ' + (key.includes('34') ? '2/5 is 25.' : '3/4 is 34.'));
    if (p.places) out.push('Multiply ' + (n > 1 ? 'each answer' : 'your answer') + ' by ' + 10 ** p.places + ' first.');
    if (n > 1) out.push('Write your answers side by side: ' + (n === 2 ? (key === '37' ? '4 and 9 make 49.' : '3 and 7 make 37.') : '3, 7 and 2 make 372.'));
    return out.join(' ');
  }

  /* Two kinds of questions need new numbers of their own on the board. 0.3 × 0.2 always has a short answer, so it becomes one like 0.6 × 0.9.
     67 + 58 carries twice, and a student who forgets both is 110 off, which is 10 steps of 11. So it becomes one that carries once. */
  function sister(ask, Sums) {
    const plus = ask.match(/^(\d{2,4}) \+ (\d{2,4})$/), solved = (one) => (one === ask ? null : { ask: one, answer: String(Sums.solve(one)), sum: '' });
    if (/^0\.\d × 0\.\d$/.test(ask)) return (n) => solved('0.' + (3 + n % 7) + ' × 0.' + (3 + Math.floor(n / 7) % 7));
    if (!plus) return null;
    return (n) => {
      let r = n >>> 0; const pick = (low, high) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return low + (r >>> 16) % (high - low + 1); };
      const x = pick(2, 9), y = pick(Math.max(2, 11 - x), 9), two = ['' + x, '' + y];      // the last digits carry, the others don't
      for (let i = 2; i <= Math.max(plus[1].length, plus[2].length); i++) {
        const top = i <= plus[1].length, low = i <= plus[2].length, d = pick(1, low ? 7 : 8), e = pick(1, top ? 8 - d : 8);
        if (top) two[0] = d + two[0]; if (low) two[1] = e + two[1];
      }
      return solved(two.join(' + '));
    };
  }

  /* One question of the test, turned into one line on the board: {asks, answers, key, note}. Or {why} if it can't be done on paper.
     A short answer can't hide a grade, so then the line has two or three new questions.
     q is a question from FF.sealTest. own is the teacher's answer to their own second question. */
  function line(q, own, total, seed, Sums) {
    const twin = q.twin && { ask: q.twin, answer: String(own || '').split(/\s*\|\s*|\s+or\s+/i)[0].trim(), sum: '' };
    const makers = twin ? [() => twin] : q.auto ? [(n) => Sums.another(q.ask, n), sister(q.ask, Sums)] : q.sum ? [(n) => Sums.story(q.ask, q.sum, n)] : [];
    let why = makers.length ? 'words' : 'second';
    for (const make of makers) for (let count = 1; make && count <= (twin ? 1 : MOST); count++) for (let i = 0; i < (twin ? 1 : TRIES); i++) {
      const made = Array.from({ length: count }, (_, k) => make(seed + (i + k * TRIES) * 104729)); if (made.includes(null)) continue;
      const parts = made.map((one) => part(one, Sums)); if (parts.includes(null)) continue;
      if (why === 'words') why = 'short';
      const key = parts.map((p) => p.key).join(''), alike = parts.every((p) => p.fits && p.places === parts[0].places && p.frac === parts[0].frac);
      if (!alike || new Set(parts.map((p) => p.answer)).size < count || Number(key) > HIGH || !hides(key, total)) continue;
      if (!caught(parts, key, total)) { why = 'trap'; continue; }
      return { asks: parts.map((p) => p.ask), answers: parts.map((p) => p.answer), key: Number(key), places: parts[0].places, note: note(parts, key) };
    }
    return { why };
  }

  /* The whole test. The same test always gives the same board, so the teacher can close the page and come back. */
  function board(t, sealed, FF, Sums) {
    return sealed.questions.map((q, i) => ({ n: i + 1, ...line(q, t.questions[i].twinAnswer, t.total, FF.hash([SALT, t.example ? FF.EXAMPLE.id : t.id, q.ask, t.turn || 0].join('|'), 5)[0], Sums) }));
  }

  /* What the teacher writes, and what the student does with it. */
  const onPaper = (grade, l) => l.key + STEP * grade;
  function open(number, answers, l, total, half) {
    const all = [].concat(answers).map((a) => read(a, l.places)); if (all.includes(null)) return null;
    const left = number - Number(all.join('')), step = half ? STEP / 2 : STEP; return left >= 0 && left % step === 0 && left / STEP <= total ? left / STEP : null;
  }

  const Board = { read, usual, line, board, onPaper, open, couldBe, enough };
  if (typeof module !== 'undefined' && module.exports) module.exports = Board; else root.Board = Board;
})(typeof window !== 'undefined' ? window : globalThis);
