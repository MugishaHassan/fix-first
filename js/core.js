/* Fix First: the shared rules. Runs in the browser (window.FF) and in Node (tests).
   Nothing here talks to a server. */
(function (root) {
  'use strict';

  // Signs that are easy to write and read by hand. No vowels, so a code can never spell a word.
  const DIGITS = '23456789', LETTERS = 'BCDFGHJKLMNPQRSTVWXYZ', SIGNS = DIGITS + LETTERS;
  // Signs people mix up in handwriting. Used only to suggest a code, never to accept one silently.
  const LOOKALIKE = {
    2: 'Z', Z: '27', 5: 'S', S: '5', 8: 'B', B: '8', V: 'Y', U: 'V', 6: 'G', G: '6C', 4: '9', A: '4', 9: 'Q4', Q: '9',
    7: 'TZ', T: '7', Y: 'V4', C: 'G', D: 'P', P: 'D', M: 'N', N: 'M', K: 'X', X: 'K', E: '3F', 3: 'B', F: 'P',
    0: 'QD', O: 'QD', 1: 'L7J', I: 'JL7', J: 'L', L: 'CJ',
  };
  const MAX_STEP = 100, MAX_QUESTIONS = 20;                                    // grades 0 to 100, or 0 to 50 in half points

  /* A small, fast text hash (cyrb53). It hides things from curious eyes. It is not bank security. */
  function hash(text, seed) {
    let a = 0xdeadbeef ^ (seed || 0), b = 0x41c6ce57 ^ (seed || 0);
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return [a >>> 0, b >>> 0];
  }

  const keyOf = (cardId) => hash('fix-first:' + cardId, 7)[0];

  /* ---- the code on the paper: 4 signs, always a letter, a number, then two of either, like K7QF ----
     It holds a grade, the question to fix, a spare choice so two students with the same grade can get different codes, and a check. */
  const SIZE = 21 * 8 * 29 * 29, CHECKS = 33, HALF = 511;                       // 101 grades x 21 questions x 2 x 33 fits in SIZE
  const mix = (half, key, step) => hash(half + '.' + step, key)[0] & HALF;
  function turn(n, key, back) {
    let l = n >>> 9, r = n & HALF;
    for (let i = 0; i < 8; i++) {
      if (back) { const t = r ^ mix(l, key, 7 - i); r = l; l = t; } else { const t = l ^ mix(r, key, i); l = r; r = t; }
    }
    return (l << 9) | r;
  }
  function scramble(n, key, back) { do n = turn(n, key, back); while (n >= SIZE); return n; }
  const checkOf = (key, body) => hash('check' + body, key)[1] % CHECKS;

  /* question 0 means "nothing to fix". half says that the card counts in half points. */
  function encode(cardId, { mark, question, second, half }) {
    const step = half ? mark * 2 : mark;
    if (!Number.isInteger(step) || step < 0 || step > MAX_STEP) throw new RangeError('mark');
    if (!Number.isInteger(question) || question < 0 || question > MAX_QUESTIONS) throw new RangeError('question');
    const key = keyOf(cardId), body = (step * 21 + question) * 2 + (second ? 1 : 0);
    const n = scramble(body * CHECKS + checkOf(key, body), key);
    return LETTERS[Math.floor(n / 6728)] + DIGITS[Math.floor(n / 841) % 8] + SIGNS[Math.floor(n / 29) % 29] + SIGNS[n % 29];
  }

  const cleanCode = (text) => String(text || '').toUpperCase().replace(/[^0-9A-Z]/g, '');

  function open(cardId, signs, limits) {
    const at = [LETTERS.indexOf(signs[0]), DIGITS.indexOf(signs[1]), SIGNS.indexOf(signs[2]), SIGNS.indexOf(signs[3])];
    if (at.includes(-1)) return null;
    const key = keyOf(cardId), plain = scramble(((at[0] * 8 + at[1]) * 29 + at[2]) * 29 + at[3], key, true), body = Math.floor(plain / CHECKS);
    if (plain % CHECKS !== checkOf(key, body)) return null;
    const rest = body >> 1, step = Math.floor(rest / 21), question = rest % 21, mark = limits.half ? step / 2 : step;
    return step > MAX_STEP || mark > limits.total || question > limits.questions ? null : { mark, question };
  }

  /* Returns {ok:true, code, mark, question} or {ok:false, why:'short'|'unknown', suggestion?}. */
  function decode(cardId, text, limits) {
    const signs = cleanCode(text);
    if (signs.length !== 4) return { ok: false, why: 'short' };
    const hit = open(cardId, signs, limits);
    if (hit) return { ok: true, code: signs, ...hit };
    const other = open(cardId, signs, { ...limits, questions: MAX_QUESTIONS });
    if (other) return { ok: false, why: 'question', question: other.question };
    // One or two signs may have been read wrongly. Offer a code only if exactly one fits.
    for (const most of [1, 2]) {
      const found = new Set();
      const swap = (str, from, left) => {
        if (str !== signs && open(cardId, str, limits)) found.add(str);
        if (!left) return;
        for (let i = from; i < 4; i++) for (const alt of LOOKALIKE[str[i]] || '')
          swap(str.slice(0, i) + alt + str.slice(i + 1), i + 1, left - 1);
      };
      swap(signs, 0, most);
      if (found.size) return found.size === 1 ? { ok: false, why: 'unknown', suggestion: [...found][0] } : { ok: false, why: 'unknown' };
    }
    // Any other single slip of the pen: one wrong sign, or two neighbours the wrong way round.
    const close = new Set(), test = (str) => { if (str !== signs && open(cardId, str, limits)) close.add(str); };
    for (let i = 0; i < 4; i++) { for (const alt of SIGNS) test(signs.slice(0, i) + alt + signs.slice(i + 1)); if (i < 3) test(signs.slice(0, i) + signs[i + 1] + signs[i] + signs.slice(i + 2)); }
    if (close.size === 1) return { ok: false, why: 'unknown', suggestion: [...close][0] };
    return { ok: false, why: 'unknown' };
  }

  /* ---- comparing answers: 3/4, 6/8, 0.75 and "$40", "40 dollars", "1,200" ---- */
  function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }
  function ratio(p, q) {
    if (!q) return null;
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(Math.abs(p), q) || 1;
    return p / g + '/' + q / g;
  }
  function decimalRatio(text) {
    const [whole, part = ''] = text.split('.');
    return part.length > 9 || whole.length > 12 ? null : ratio(Number(whole + part), 10 ** part.length);
  }
  function forms(text) {
    let s = String(text == null ? '' : text).trim().toLowerCase().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, ' ');
    if (!s) return [];
    s = s.replace(/^(\D*\d+),(\d{1,2})(?!\d)(\D*)$/, '$1.$2$3').replace(/(\d)[ ,](?=\d{3}(?!\d))/g, '$1');                          // 1,200 and 1 200
    const m = s.match(/^(?:[$\u20ac\u00a3\u20a6\u20b9]\s?|[a-z]{2,4}\.? |[a-z] ?= ?)?(-?)(?:(\d+) (\d+) ?\/ ?(\d+)|(\d+) ?\/ ?(\d+)|(\d*\.?\d+)) ?(%?)[^\d]*$/);
    if (m) {
      let r = m[2] ? ratio(Number(m[2]) * Number(m[4]) + Number(m[3]), Number(m[4]))
        : m[5] ? ratio(Number(m[5]), Number(m[6])) : decimalRatio(m[7]);
      if (r) {
        if (m[1] && !r.startsWith('0/')) r = '-' + r;
        if (!m[8]) return [r];
        const [p, q] = r.split('/').map(Number);
        return [r, ratio(p, q * 100)];                                       // "75%" matches 75 and 0.75
      }
    }
    const words = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim()
      .replace(/^(the|a|an) /, '').replace(/\s+/g, ' ');
    return words ? ['=' + words] : [];
  }
  /* A sealed number starts with #, so the page can say "this answer is a number" without knowing which. */
  const seal = (testId, form) => (form[0] === '=' ? '' : '#') + hash(form, keyOf(testId) ^ 0x51f15e).map((n) => n.toString(36)).join('.');
  /* "14/16" for 7/8: right, but it can be simpler. */
  const canSimplify = (text) => { const m = String(text).trim().match(/^(\d+)\s*\/\s*(\d+)$/); return Boolean(m && Number(m[2]) && gcd(Number(m[1]), Number(m[2])) > 1); };
  const wantsNumber = (sealed) => sealed.some((s) => s[0] === '#');
  const isNumber = (text) => forms(text).some((f) => f[0] !== '=');
  /* Hides a sum in the class link, or shows it again. */
  const veil = (cardId, text) => { const key = keyOf(cardId); return Array.from(text, (c, i) => String.fromCharCode(c.charCodeAt(0) ^ (hash('veil' + i, key)[0] & 31))).join(''); };
  /* The right answers are stored sealed, so they cannot be read from the class link. "or" allows several. */
  function sealAnswers(testId, text) {
    const all = String(text || '').split(/\s*\|\s*|\s+or\s+/i).flatMap(forms);
    return [...new Set(all)].map((f) => seal(testId, f));
  }
  const isRight = (testId, sealed, text) => forms(text).some((f) => sealed.includes(seal(testId, f)));

  /* ---- a test, small enough for a link or a QR code ----
     {id, title, total, half, questions:[{ask, sealed[], comment, help, idea, auto, sum, twin, twinSealed[]}]}
     id is the teacher's card. idea is a wrong idea students often have.
     One more like it comes from: auto (the question is a plain sum), sum (the sum behind a story), or twin (written by the teacher). */
  function pack(test, LZ) {
    const rows = test.questions.map((q) => {
      const row = [q.ask, q.sealed, q.comment, q.help, q.idea, q.auto ? 1 : q.sum ? veil(test.id, q.sum) : q.twin || 0, q.twin ? q.twinSealed : 0];
      while (!row[row.length - 1]) row.pop();
      return row;
    });
    return LZ.compressToEncodedURIComponent(JSON.stringify([3, test.id, test.title, test.total, rows, test.half ? 1 : 0]));
  }
  function unpack(text, LZ) {
    try {
      const [v, id, title, total, rows, half] = JSON.parse(LZ.decompressFromEncodedURIComponent(text));
      if (v !== 3 || !id || !Array.isArray(rows) || !rows.length || rows.length > MAX_QUESTIONS || !(total > 0)) return null;
      const questions = rows.map(([ask, sealed, comment, help, idea, more, twinSealed]) => {
        const words = typeof more === 'string' ? more : '';
        return { ask: String(ask), sealed: sealed.map(String), comment: String(comment || ''), help: String(help || ''), idea: String(idea || ''),
          auto: more === 1, sum: words && !twinSealed ? veil(String(id), words) : '', twin: twinSealed ? words : '', twinSealed: (twinSealed || []).map(String) };
      });
      return { id: String(id), title: String(title), total: Number(total), half: half === 1, questions };
    } catch (e) { return null; }
  }
  function newId() {
    const a = new Uint32Array(2); (root.crypto || globalThis.crypto).getRandomValues(a);
    return a[0].toString(36) + a[1].toString(36);
  }
  const limitsOf = (test) => ({ total: test.total, questions: test.questions.length, half: test.half });

  /* ---- the friends' trial: one short result code, no names ---- */
  /* An invitation holds a number and a group, so the sender can see who never came back, in each group. */
  function packInvite(number, group) { const n = number * 2 + group; return packSigns((n ^ 341) * 64 + trialCheck(n ^ 341), 4); }
  function unpackInvite(text) {
    const n = readSigns(text, 4); if (n == null) return null;
    const body = Math.floor(n / 64); if (n % 64 !== trialCheck(body)) return null;
    const v = body ^ 341; return v >> 1 >= 1 && v >> 1 <= 200 ? { number: v >> 1, group: v & 1 } : null;
  }
  function packSigns(n, size) { let out = ''; for (let i = 0; i < size; i++) { out = SIGNS[n % 29] + out; n = Math.floor(n / 29); } return out; }
  function readSigns(text, size) { const signs = cleanCode(text); if (signs.length !== size) return null; let n = 0; for (const s of signs) { const v = SIGNS.indexOf(s); if (v < 0) return null; n = n * 29 + v; } return n; }
  const FIELDS = [['group', 2], ['first', 32], ['second', 32], ['fixed', 8], ['tries', 8], ['help', 2], ['pace', 64], ['salt', 256]];
  const trialCheck = (n) => hash('trial:' + n, 11)[0] & 63;
  function packTrial(r) {
    let n = 0;
    for (const [name, size] of FIELDS) {
      const v = r[name]; if (!Number.isInteger(v) || v < 0 || v >= size) throw new RangeError(name);
      n = n * size + v;
    }
    n = n * 64 + trialCheck(n);
    let out = '';
    for (let i = 0; i < 8; i++) { out = SIGNS[n % 29] + out; n = Math.floor(n / 29); }
    return out.slice(0, 4) + '-' + out.slice(4);
  }
  function unpackTrial(text) {
    const signs = cleanCode(text); if (signs.length !== 8) return null;
    let n = 0;
    for (const s of signs) { const v = SIGNS.indexOf(s); if (v < 0) return null; n = n * 29 + v; }
    const check = n % 64; n = Math.floor(n / 64);
    if (check !== trialCheck(n)) return null;
    const r = {};
    for (const [name, size] of [...FIELDS].reverse()) { r[name] = n % size; n = Math.floor(n / size); }
    return n === 0 ? r : null;
  }

  /* The marked test on the home page. It is also the example on the teacher and student pages.
     Where the answer is a sum, the page works it out and can write the question again with new numbers. */
  const EXAMPLE = {
    id: 'example', title: 'Math test', total: 10, half: false, name: 'Amina', mark: 6, question: 3,   // two wrong, but only one is marked, so the paper doesn't give the grade away
    questions: [
      { ask: 'Solve 3x + 5 = 20', wrote: 'x = 5', right: true, answer: '5', comment: 'Take away the 5 before you divide.' },
      { ask: '3/4 + 1/8', wrote: '7/8', right: true, answer: '7/8', comment: 'Cut both into eighths first.' },
      { ask: 'A $50 bag is 20% off. What do you pay?', wrote: '$30', right: false, answer: '40', sum: '50 \u2212 50 \u00d7 20 \u00f7 100', comment: 'You took off $20. Take off 20%.', idea: '20% off means $20 off', help: '10% of 50 is 5, so 20% is 10. Now take that off $50.' },
      { ask: '3 hours at 40 mph. How far?', wrote: '120 miles', right: true, answer: '120', sum: '3 \u00d7 40', comment: 'Distance is speed times time.' },
      { ask: '0.3 \u00d7 0.2', wrote: '0.6', right: false, answer: '0.06', comment: 'Count the decimal places in both numbers.' },
    ],
  };

  /* The answer box takes an answer, or a sum like 3 \u00d7 12 \u2212 5. "10-12" without spaces stays as it is: it may be a range. */
  function readAnswer(text, Sums) {
    const s = String(text || '').trim(), solved = Sums && !/^\S*\d-\d\S*$/.test(s) ? Sums.solve(s) : null;
    return solved == null ? { answer: s, sum: '' } : { answer: solved, sum: s };
  }
  /* What the teacher typed, turned into what students get. */
  function sealTest(t, Sums) {
    return { id: t.id, title: String(t.title || '').trim() || 'Your test', total: t.total, half: Boolean(t.half), questions: t.questions.map((q) => {
      const ask = q.ask.trim(), a = readAnswer(q.answer, Sums), sealed = sealAnswers(t.id, a.answer), twinSealed = sealAnswers(t.id, q.twinAnswer);
      const own = Boolean((q.twin || '').trim() && twinSealed.length), right = (sum) => { const v = Sums.solve(sum); return v != null && isRight(t.id, sealed, v); };
      const auto = Boolean(!own && Sums && !/%/.test(ask) && right(ask) && Sums.another(ask, 1));
      // the sum behind the words: typed by the teacher, or found in "Solve 3x + 5 = 20" or "What is 15% of 60?"
      const sum = own || auto || !Sums ? '' : [a.sum, q.sum, Sums.equation(ask), ask].find((s) => s && right(s) && Sums.story(ask, s, 1)) || '';
      return { ask, sealed, comment: (q.comment || '').trim(), help: (q.help || '').trim(), idea: (q.idea || '').trim().replace(/^i thought( that)?[\s\u2026.]*/i, ''), auto, sum, twin: own ? q.twin.trim() : '', twinSealed: own ? twinSealed : [] };
    }) };
  }
  /* One more like it, with fresh numbers when the page can make them. Returns {ask, sealed} or null.
     With a pick, the same pick always gives the same question. That is how a star can be checked. */
  function oneMore(cardId, q, Sums, pick) {
    const seed = pick == null ? chance() : hash('pick' + pick, keyOf(cardId))[0];
    const n = Sums && (q.auto ? Sums.another(q.ask, seed, pick != null) : q.sum ? Sums.story(q.ask, q.sum, seed) : null);
    return n ? { ask: n.ask, sealed: sealAnswers(cardId, n.answer), sum: n.sum, answer: n.answer } : q.twin ? { ask: q.twin, sealed: q.twinSealed } : null;
  }

  /* ---- the star on the paper: three signs after it, so a teacher can see that it was earned ----
     They hold which new question the student got, and a check that fits only this code on this test.
     Made-up signs pass about 1 time in 30. A friend with the same code can lend theirs, but then two papers show the same signs. */
  const PICKS = 800, FITS = 30, chance = () => (root.crypto || globalThis.crypto).getRandomValues(new Uint32Array(1))[0];
  const newPick = () => chance() % PICKS;
  const starCheck = (cardId, code, pick) => hash('star' + cleanCode(code) + '.' + pick, keyOf(cardId))[0] % FITS;
  const star = (cardId, code, pick) => packSigns(pick * FITS + starCheck(cardId, code, pick), 3);
  function readStar(cardId, code, text) {
    const n = readSigns(text, 3); if (n == null) return null;
    const pick = Math.floor(n / FITS);
    return pick < PICKS && n % FITS === starCheck(cardId, code, pick) ? pick : null;
  }

  const FF = { SIGNS, LETTERS, DIGITS, MAX_STEP, MAX_QUESTIONS, hash, encode, decode, forms, sealAnswers, isRight, wantsNumber, isNumber, canSimplify, readAnswer, oneMore, pack, unpack, newId, limitsOf, packTrial, unpackTrial, packInvite, unpackInvite, newPick, star, readStar, EXAMPLE, sealTest };
  if (typeof module !== 'undefined' && module.exports) module.exports = FF; else root.FF = FF;
})(typeof window !== 'undefined' ? window : globalThis);
