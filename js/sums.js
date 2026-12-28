/* Sums the page can work out by itself: "0.3 × 0.2", "1/2 + 1/3", "(4 + 6) × 3".
   It finds the answer, and writes one like it with new numbers, so the teacher doesn't have to.
   It does the same for a question in words, if the teacher types the sum behind it. */
(function (root) {
  'use strict';
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const R = (p, q) => { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q); return { p: p / g, q: q / g }; };
  const OPS = {
    '+': (a, b) => R(a.p * b.q + b.p * a.q, a.q * b.q), '-': (a, b) => R(a.p * b.q - b.p * a.q, a.q * b.q),
    '*': (a, b) => R(a.p * b.p, a.q * b.q), '/': (a, b) => (b.p === 0 ? null : R(a.p * b.q, a.q * b.p)),
  };
  const RANK = { '+': 1, '-': 1, '*': 2, '/': 2 };

  /* Text to pieces. Returns null for anything that is not a plain sum. */
  function read(text) {
    const s = String(text || '').trim().replace(/^(work out|calculate|what is|find)\s*:?\s+/i, '').replace(/\s*(=\s*\??|\?)\s*$/, '')
      .replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[$\u20ac\u00a3](?=\d)/g, '')
      .replace(/(\d*\.?\d+)\s*%\s*of\s+/gi, '($1 \u00f7 100) \u00d7 ').replace(/(\d*\.?\d+)\s*%/g, '($1 \u00f7 100)');
    if (s.length > 80) return null;
    const bits = [], re = /\s*(?:(\d+)\/(\d+)(?![\d./])|(\d*\.\d+|\d+)|([+\-\u2212\u2013*\u00d7xX\u00b7\/\u00f7])|([()]))\s*/y;
    let m, end = 0;
    while (end < s.length && (re.lastIndex = end, m = re.exec(s))) {
      end = re.lastIndex;
      if (m[1]) bits.push({ kind: 'num', frac: true, a: +m[1], b: +m[2] });
      else if (m[3]) { const part = (m[3].split('.')[1] || '').length; bits.push({ kind: 'num', whole: Math.round(+m[3] * 10 ** part), part }); }
      else if (m[4]) bits.push({ kind: 'op', op: '+' === m[4] ? '+' : /[-\u2212\u2013]/.test(m[4]) ? '-' : /[\/\u00f7]/.test(m[4]) ? '/' : '*' });
      else bits.push({ kind: m[5] });
    }
    return end === s.length && bits.some((b) => b.kind === 'op') ? bits : null;
  }
  const valueOf = (n) => (n.frac ? (n.b ? R(n.a, n.b) : null) : R(n.whole, 10 ** n.part));

  function work(bits) {
    const out = [], ops = [];
    const apply = () => { const op = ops.pop(), b = out.pop(), a = out.pop(); const r = a && b ? OPS[op](a, b) : null; out.push(r); return r; };
    let wantNumber = true;
    for (const b of bits) {
      if (b.kind === 'num') { if (!wantNumber) return null; const v = valueOf(b); if (!v) return null; out.push(v); wantNumber = false; }
      else if (b.kind === '(') { if (!wantNumber) return null; ops.push('('); }
      else if (b.kind === ')') {
        if (wantNumber) return null;
        while (ops.length && ops[ops.length - 1] !== '(') if (!apply()) return null;
        if (ops.pop() !== '(') return null;
      } else {
        if (wantNumber) return null;
        while (ops.length && ops[ops.length - 1] !== '(' && RANK[ops[ops.length - 1]] >= RANK[b.op]) if (!apply()) return null;
        ops.push(b.op); wantNumber = true;
      }
    }
    if (wantNumber) return null;
    while (ops.length) { if (ops[ops.length - 1] === '(') return null; if (!apply()) return null; }
    return out.length === 1 ? out[0] : null;
  }

  /* How many decimal places a value needs, or -1 if it never ends. */
  function places(r) {
    let q = r.q, two = 0, five = 0;
    while (q % 2 === 0) { q /= 2; two++; } while (q % 5 === 0) { q /= 5; five++; }
    return q === 1 ? Math.max(two, five) : -1;
  }
  const say = (r, frac) => { const d = places(r); return frac && r.q !== 1 || d < 0 || d > 6 ? r.p + '/' + r.q : (r.p / r.q).toFixed(d); };
  const SIGN = { '+': ' + ', '-': ' \u2212 ', '*': ' \u00d7 ', '/': ' \u00f7 ' };
  const write = (bits) => bits.map((b) => b.kind === 'op' ? SIGN[b.op] : b.kind !== 'num' ? b.kind : b.frac ? b.a + '/' + b.b : (b.whole / 10 ** b.part).toFixed(b.part)).join('');

  function solve(text) {
    const bits = read(text), r = bits && work(bits);
    return r ? say(r, bits.some((b) => b.frac)) : null;
  }

  function dice(seed) {
    let s = seed >>> 0;
    return (low, high) => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return low + ((t ^ (t >>> 14)) >>> 0) % (high - low + 1); };
  }
  const isTen = (n) => /^10*$/.test(String(n)) || n === 0;                    // 1, 10, 100 and 0 stay as they are: they are the point of the question

  /* The hard part of a sum: borrowing in 48 \u2212 19, carrying in 15 + 28 or 17 \u00d7 6. A new sum must keep it. */
  function hardPart(bits) {
    let out = '';
    for (let i = 1; i < bits.length - 1; i++) {
      const a = bits[i - 1], o = bits[i], b = bits[i + 1];
      if (o.kind !== 'op' || a.kind !== 'num' || b.kind !== 'num' || a.frac || b.frac) continue;
      const p = Math.max(a.part, b.part); let x = a.whole * 10 ** (p - a.part), y = b.whole * 10 ** (p - b.part), columns = '';
      if (o.op === '/') continue;
      if (o.op === '*') columns = (a.whole % 10) * (b.whole % 10) > 9 ? '1' : '';
      else while (x > 0 && y > 0) { columns += (o.op === '-' ? x % 10 < y % 10 : (x % 10) + (y % 10) > 9) ? 1 : 0; x = Math.floor(x / 10); y = Math.floor(y / 10); }
      out += o.op + columns.replace(/0+$/, '');                                 // which columns are hard, from the right
    }
    return out;
  }

  /* The usual wrong way to do a sum: what a student would say, what a teacher might write, and the answer it gives.
     It saves the teacher typing, and a new question is only used if the usual wrong way really comes out wrong. */
  const COLUMN = ['ones', 'tens', 'hundreds', 'thousands'];
  const EQUATION = /^(?:solve|find x)?\s*:?\s*(?:for x\s*:?\s*)?(\d*)\s*[xyn]\s*(?:([+-])\s*(\d+))?\s*=\s*(\d+)\s*[.?]?$/i;
  const percentIn = (text) => {
    const s = String(text || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1'), all = s.match(/\d*\.\d+|\d+/g) || [], m = s.match(/(\d*\.?\d+)\s*%\s*(\w+)/);
    const price = m && all.length === 2 ? Number(all.find((x) => x !== m[1])) : NaN, way = m ? m[2].toLowerCase() : '';
    if (!(price > 0)) return null;
    return { n: Number(m[1]), price, sign: (s.match(/[$\u20ac\u00a3]/) || [''])[0], way: /^(off|less|discount|cheaper)$/.test(way) ? 'off' : /^(more|extra|dearer|tax|tip|raise|increase)$/.test(way) ? 'up' : way === 'of' ? 'of' : '' };
  };
  function slip(ask, sum) {
    const make = (kind, idea, comment, wrong) => ({ kind, idea, comment, wrong: wrong == null ? '' : String(wrong) });
    const e = String(ask || '').trim().replace(/[\u2212\u2013]/g, '-').match(EQUATION);
    if (e && e[3]) { const b = +e[3], top = +e[4] + (e[2] === '+' ? b : -b), by = +(e[1] || 1); return make('undo', e[2] === '+' ? `I added the ${b} instead of taking it away` : `I took away the ${b} instead of adding it`, `What is the opposite of ${e[2] === '+' ? '+' : '\u2212'} ${b}? Do that first.`, say(R(top, by), true)); }
    if (e && e[1]) return make('undo', `I took away the ${e[1]} instead of dividing`, `${e[1]}x means ${e[1]} times x. What undoes that?`, +e[4] - +e[1]);
    const p = percentIn(ask), value = solve(sum) || solve(ask) || (/^\d*\.?\d+$/.test(String(sum || '').trim().replace(/^[$\u20ac\u00a3]/, '')) ? String(sum).trim().replace(/^[$\u20ac\u00a3]/, '') : null), near = (a, b) => Math.abs(a - b) < 1e-9, tidy = (v) => String(Math.round(v * 1e6) / 1e6);
    if (p && p.way && value) {
      const part = p.price * p.n / 100, right = p.way === 'off' ? p.price - part : p.way === 'up' ? p.price + part : part;
      const wrong = p.way === 'off' ? p.price - p.n : p.way === 'up' ? p.price + p.n : p.price / p.n;
      if (p.way !== 'of' && near(part, Number(value)) && !near(part, p.n)) return make('part', `I thought ${p.n}% means ${p.sign}${p.n}`, `${p.n}% means ${p.n} out of every 100. What is ${p.n}% of ${p.sign}${p.price}?`, tidy(p.n));
      if (!near(right, Number(value)) || near(wrong, right)) return null;
      if (p.way === 'of') return make('of', `I divided by ${p.n}`, p.n % 5 ? `1% is one hundredth. Build ${p.n}% from that.` : `10% is one tenth. Build ${p.n}% from that.`, tidy(wrong));
      return make(p.way, `I ${p.way === 'off' ? 'took off' : 'added'} ${p.sign}${p.n}, not ${p.n}%`, `${p.n}% means ${p.n} out of every 100. What is ${p.n}% of ${p.sign}${p.price}?`, tidy(wrong));
    }
    const bits = read(ask), right = bits && work(bits); if (!right) return null;
    const ops = bits.filter((b) => b.kind === 'op').map((b) => b.op), frac = bits.some((b) => b.frac), [a, o, b] = bits;
    const differs = (r) => r && (r.p !== right.p || r.q !== right.q);
    if (bits.some((x) => x.kind === '(')) {
      const flat = work(bits.filter((x) => x.kind !== '(' && x.kind !== ')'));
      return read(ask) && differs(flat) ? make('brackets', 'I didn\u2019t do the brackets first', 'Brackets first. Then the rest.', say(flat, frac)) : null;
    }
    if (ops.length > 1) {
      let r = valueOf(bits[0]); for (let i = 1; r && i < bits.length; i += 2) r = OPS[bits[i].op](r, valueOf(bits[i + 1]));
      const low = ops.find((x) => RANK[x] === 1), high = ops.find((x) => RANK[x] === 2);
      return read(ask) && low && high && differs(r) ? make('order', 'I went from left to right', `Which comes first, the ${SIGN[low].trim()} or the ${SIGN[high].trim()}?`, say(r, frac)) : null;
    }
    if (bits.length !== 3 || !a.frac !== !b.frac) return null;
    if (a.frac) {
      const same = a.b === b.b;
      if (o.op === '+') return make('bottoms', 'I added the tops and the bottoms', same ? 'The pieces are the same size. Does the bottom number change?' : 'The pieces are different sizes. Make the bottoms match first.', say(R(a.a + b.a, a.b + b.b), true));
      if (o.op === '-') return make('bottoms', 'I took away the tops and the bottoms', same ? 'The pieces are the same size. Does the bottom number change?' : 'The pieces are different sizes. Make the bottoms match first.', a.b > b.b && a.a > b.a ? say(R(a.a - b.a, a.b - b.b), true) : null);
      if (o.op === '/') { const r = R(a.a * b.a, a.b * b.b); return differs(r) ? make('flip', 'I forgot to flip the second fraction', 'Flip the second fraction, then multiply.', say(r, true)) : null; }
      return same ? make('bottoms', 'I kept the bottom number the same', 'When you multiply, multiply the bottoms too.', say(R(a.a * b.a, a.b), true)) : null;
    }
    const places2 = Math.max(a.part, b.part), dec = (whole) => (whole / 10 ** places2).toFixed(places2);
    if (o.op === '*') {
      if (a.part && b.part) return make('point', 'I put the decimal point in the wrong place', 'Count the decimal places in both numbers.', dec(a.whole * b.whole));
      if (a.part || b.part) return null;
      const [big, small] = a.whole >= b.whole ? [a.whole, b.whole] : [b.whole, a.whole];
      if (small < 10 && big > 9) {
        let left = big, place = 1, r = 0; while (left > 0) { const d = (left % 10) * small; r += (left < 10 ? d : d % 10) * place; left = Math.floor(left / 10); place *= 10; }
        return r !== big * small ? make('carry', 'I forgot to add what I carried', 'Did you add the number you carried?', r) : null;
      }
      if (big < 100 && small > 10 && big % 10 && small % 10) return make('parts', 'I only did tens times tens and ones times ones', 'Multiply every part by every part. Two parts are missing.', (big - big % 10) * (small - small % 10) + (big % 10) * (small % 10));
      return null;
    }
    if (o.op === '/') return null;
    if (a.part !== b.part) { const w = o.op === '+' ? a.whole + b.whole : a.whole - b.whole; return w > 0 ? make('points', 'I lined up the last digits, not the points', 'Line up the decimal points first.', dec(w)) : null; }
    let x = a.whole, y = b.whole, place = 1, r = 0, first = -1; if (o.op === '-' && x < y) return null;
    for (let i = 0; x > 0 || y > 0; i++) {
      const c = x % 10, d = y % 10, hard = o.op === '-' ? c < d : c + d > 9; if (hard && first < 0) first = i;
      r += (o.op === '-' ? Math.abs(c - d) : (c + d) % 10) * place; x = Math.floor(x / 10); y = Math.floor(y / 10); place *= 10;
    }
    if (first < 0) return null;
    const at = 10 ** first, name = a.part ? 'column on the right' : COLUMN[first] || 'columns', c = Math.floor(a.whole / at) % 10, d = Math.floor(b.whole / at) % 10;
    return o.op === '-' ? make('borrow', 'I took the small digit from the big one', `Look at the ${name}. Can you take ${d} from ${c}? Borrow first.`, dec(r))
      : make('carry', 'I forgot to carry', `Add the ${name} again. What do you do when they pass 9?`, dec(r));
  }
  /* The sum behind a question in words. The teacher types the answer, and the page tries the numbers in the words until a sum fits.
     "A rope is 12 m long. You cut off 5 pieces of 1.5 m. How much is left?" with 4.5 gives 12 \u2212 5 \u00d7 1.5.
     Returns up to three different sums. The teacher chooses, because only the teacher knows what the words mean. */
  const IN_TEXT = /\d{1,3}(?:,\d{3})+(?!\d)|\d+\/\d+|\d*\.\d+|\d+/g;
  const OTHER = [[7, 13], [11, 29], [17, 5], [23, 19], [31, 37], [41, 3]];
  const toValue = (s) => { const [a, b] = s.split('/'), part = (a.split('.')[1] || '').length; return b === undefined ? R(Math.round(Number(a) * 10 ** part), 10 ** part) : Number(b) ? R(+a, +b) : null; };
  function find(ask, answer) {
    const goal = String(answer || '').match(IN_TEXT), text = String(ask || ''), names = [], pieces = [];
    const target = goal && goal.length === 1 ? toValue(goal[0].replace(/,/g, '')) : null; if (!target) return [];
    for (const m of text.matchAll(IN_TEXT)) {
      const name = m[0].replace(/,/g, ''), v = toValue(name); if (!v) return [];
      if (!names.includes(name)) names.push(name);
      const o = OTHER[names.indexOf(name) % OTHER.length], fixed = !name.includes('/') && !name.includes('.') && isTen(Number(name));
      const others = fixed ? [v, v] : name.includes('/') ? [R(o[0], o[1]), R(o[1], o[0] + 2)] : o.map((x) => R(x, 10 ** (name.split('.')[1] || '').length));
      const at = m.index, all = [v, ...others], hundred = R(100, 1), one = R(1, 1);
      if (/^\s*(%|per ?cent)/i.test(text.slice(at + m[0].length))) {
        const share = all.map((x) => OPS['/'](x, hundred));
        pieces.push([{ v: share, text: name + ' \u00f7 100', rank: 2, at: [at] }, { v: share.map((x) => OPS['-'](one, x)), text: '1 \u2212 ' + name + ' \u00f7 100', rank: 1, at: [at] }, { v: share.map((x) => OPS['+'](one, x)), text: '1 + ' + name + ' \u00f7 100', rank: 1, at: [at] }]);
      } else pieces.push([{ v: all, text: name, rank: 3, at: [at] }]);
    }
    if (pieces.length < 1 || pieces.length > 4) return [];
    const best = new Map();
    const join = (a, op, b) => {
      if ((op === '-' || op === '/') && a.v.every((x, i) => x.p === b.v[i].p && x.q === b.v[i].q)) return null;     // 8 \u00f7 8 is never the point
      const v = a.v.map((x, i) => OPS[op](x, b.v[i])); if (v.some((x) => !x) || v[0].p < 0) return null;
      const back = op === '-' || op === '/', wrap = (x, on) => (on ? '(' + x.text + ')' : x.text);
      return { v, text: wrap(a, a.rank < RANK[op]) + SIGN[op] + wrap(b, b.rank < RANK[op] || (back && b.rank === RANK[op])), rank: RANK[op], at: [...a.at, ...b.at] };
    };
    const search = (nodes, level) => {
      if (nodes.length === 1) {
        const n = nodes[0]; if (n.v[0].p !== target.p || n.v[0].q !== target.q) return;
        const same = n.v.slice(1).map((x) => x.p + '/' + x.q).join(), brackets = (n.text.match(/\(/g) || []).length, jumps = n.at.filter((x, i) => i && x < n.at[i - 1]).length;
        const cost = (n.at.length - 1) * 12 + brackets * 6 + jumps + level * 4, old = best.get(same);   // the simplest sum first
        if (!old || cost < old.cost) best.set(same, { text: n.text, cost });
        return;
      }
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const rest = nodes.filter((x, k) => k !== i && k !== j), [a, b] = nodes[i].at[0] <= nodes[j].at[0] ? [nodes[i], nodes[j]] : [nodes[j], nodes[i]];
        for (const n of [join(a, '+', b), join(a, '*', b), join(a, '-', b), join(b, '-', a), join(a, '/', b), join(b, '/', a)]) if (n) search([...rest, n], level);
      }
    };
    const each = (list, level) => { const go = (i, chosen) => (i === list.length ? search(chosen, level) : list[i].forEach((x) => go(i + 1, [...chosen, x]))); if (list.length > 1) go(0, []); };
    const known = [[/\b(half|halve[ds]?|twice|doubled?|doubles)\b/i, 2], [/\bdozens?\b/i, 12], [/\bhours?\b[\s\S]*\bminutes?\b|\bminutes?\b[\s\S]*\bhours?\b/i, 60]].filter(([re, n]) => re.test(text) && !names.includes(String(n)))
      .map(([, n]) => [{ v: [R(n, 1), R(n, 1), R(n, 1)], text: String(n), rank: 3, at: [text.length] }]);
    each(pieces, 0);
    if (pieces.length < 4) for (const k of known) each([...pieces, k], 1);
    if (/\b(average|mean)\b/i.test(text) && pieces.length > 1 && pieces.every((p) => p.length === 1)) {
      const total = pieces.map((p) => p[0]).reduce((a, b) => join(a, '+', b)), n = R(pieces.length, 1); search([join(total, '/', { v: [n, n, n], text: String(pieces.length), rank: 3, at: [text.length] })], 0);
    }
    if (pieces.length > 2) pieces.forEach((x, i) => each(pieces.filter((y, k) => k !== i), 2));       // one number may just be part of the story
    if (pieces.length > 3) pieces.forEach((x, i) => pieces.forEach((y, j) => { if (i < j) each(pieces.filter((z, k) => k !== i && k !== j), 3); }));
    if (!best.size && pieces.length < 4) pieces.forEach((x) => each([...pieces, x], 3));              // "how many more than Ben?" can use one number twice
    return [...best.values()].sort((a, b) => a.cost - b.cost)
      .map((x) => x.text.replace(/^([\d.]+) \u00d7 \(1 ([\u2212+]) ([\d.]+) \u00f7 100\)$/, '$1 $2 $1 \u00d7 $3 \u00f7 100')).filter((sum) => story(ask, sum, 1)).slice(0, 3);
  }

  /* near keeps a number in a story believable: 12 eggs in a box may become 8 or 20, not 57. */
  function newNumber(b, roll, near) {
    if (near && !b.frac && !isTen(b.whole)) {
      const step = b.whole % 10 === 0 ? 10 : 1, low = Math.max(2, Math.ceil(b.whole * 0.5 / step) * step), high = Math.floor(b.whole * 1.9 / step) * step;
      return { ...b, whole: roll(Math.ceil(low / step), Math.max(Math.ceil(low / step), Math.floor(high / step))) * step };
    }
    if (b.frac) {
      const top = Math.max(b.b, 6), bottom = roll(2, Math.min(top + 2, 12));
      return { ...b, b: bottom, a: b.a < b.b ? roll(1, bottom - 1) : roll(bottom + 1, bottom * 2) };
    }
    if (isTen(b.whole)) return b;
    const size = String(b.whole).length, step = b.whole % 10 === 0 ? 10 : 1;
    const low = size === 1 ? 2 : 10 ** (size - 1), high = 10 ** size - 1;
    return { ...b, whole: roll(Math.ceil(low / step), Math.floor(high / step)) * step };
  }
  /* 1/2 + 1/4 is easier than 1/2 + 1/3. Keep that the same. */
  function family(bits) {
    const f = bits.filter((b) => b.frac).map((b) => b.b);
    return f.length < 2 ? '' : f[0] === f[1] ? 'same' : f[0] % f[1] === 0 || f[1] % f[0] === 0 ? 'fits' : 'apart';
  }

  const nameOf = (b) => (b.frac ? b.a + '/' + b.b : String(b.whole / 10 ** b.part));

  /* New numbers for a sum, with an answer of the same kind. A number used twice changes the same way both times. */
  function shuffle(bits, seed, keep, near, loose) {
    const was = work(bits); if (!was) return null;
    const roll = dice(seed), frac = bits.some((b) => b.frac), d = places(was), kin = family(bits), hard = hardPart(bits), old = write(bits);
    for (let tries = 0; tries < 4000; tries++) {
      const swaps = new Map();
      const next = bits.map((b) => {
        if (b.kind !== 'num') return b;
        const name = nameOf(b); if (!swaps.has(name)) swaps.set(name, keep && keep.has(name) ? b : newNumber(b, roll, near));
        return swaps.get(name);
      });
      // Every number changes, so a hint for the old question can't give this one away.
      if (!loose && tries < 3000 && [...swaps].some(([name, b]) => nameOf(b) === name && !(keep && keep.has(name)) && (b.frac || !isTen(b.whole)))) continue;
      const r = work(next);
      if (!r || Math.sign(r.p) !== Math.sign(was.p) || (r.p === was.p && r.q === was.q)) continue;
      if (next.some((b) => b.frac && gcd(b.a, b.b) !== 1) || family(next) !== kin || hardPart(next) !== hard) continue;
      const twins = new Set([...swaps.values()].map(nameOf)).size !== swaps.size;
      if (twins && (!loose || next.some((b) => b.kind === 'op' && (b.op === '/' || b.op === '-')))) continue;   // 0.4 \u00f7 0.4 is no practice
      if (frac ? r.q > 60 || (was.q !== 1) !== (r.q !== 1) : places(r) < 0 || places(r) > d) continue;
      if (!frac && was.q === 1 && Math.abs(r.p) > Math.max(20, Math.abs(was.p) * 3)) continue;
      if (!frac && r.q === 1 && was.q === 1 && String(Math.abs(r.p)).length < String(Math.abs(was.p)).length) continue;   // 17 \u00d7 6 must not turn into 23 \u00d7 3
      if (write(next) !== old) return { bits: next, swaps, answer: say(r, frac) };
    }
    return null;
  }

  /* One like it, for a plain sum. Returns {ask, answer} or null. */
  const trapOf = (ask, sum) => { const s = slip(ask, sum); return s ? s.kind : ''; };
  /* 0.3 \u00d7 0.2 has almost no new version if both numbers must change. wide lets one stay, but only for sums like that. */
  const scarce = new Map();
  function isScarce(text) {
    if (!scarce.has(text)) { const seen = new Set(); for (let i = 1; i <= 24; i++) seen.add((another(text, i * 104729) || {}).ask); scarce.set(text, seen.size < 4); }
    return scarce.get(text);
  }
  function another(text, seed, wide) {
    const bits = read(text), trap = bits && trapOf(text), loose = Boolean(wide && bits && isScarce(text));
    for (let go = 0; bits && go < 40; go++) {
      const n = shuffle(bits, seed + go * 7919, null, false, loose); if (!n) return null;
      const ask = write(n.bits); if (trapOf(ask) === trap) return { ask, answer: n.answer, sum: '' };
    }
    return null;
  }

  /* One like it, for a question in words, when the teacher gave the sum behind it:
     "A $50 bag is 20% off." with 50 − 50 × 20 ÷ 100 becomes "An $80 bag is 30% off." */
  function story(text, sum, seed) {
    const trap = trapOf(text, sum);
    for (let go = 0; go < 40; go++) { const n = tell(text, sum, seed + go * 7919); if (!n) return null; if (trapOf(n.ask, n.sum) === trap) return n; }
    return null;
  }
  function tell(text, sum, seed) {
    let bits = read(sum); if (!bits) return null;
    const inText = /\d{1,3}(?:,\d{3})+(?!\d)|\d+\/\d+|\d*\.\d+|\d+/g, found = new Set((String(text).match(inText) || []).map((x) => (x.includes('/') ? x : String(Number(x.replace(/,/g, ''))))));
    // "60 \u00d7 0.85" for "15% off": the 0.85 comes from the 15, so write it that way. The same for 15/100.
    const percents = (String(text).match(/\d*\.?\d+(?=\s*%)/g) || []).map(Number);
    const num = (whole) => ({ kind: 'num', whole, part: 0 }), op = (o) => ({ kind: 'op', op: o }), per = (p) => { const part = (String(p).split('.')[1] || '').length; return [{ kind: 'num', whole: Math.round(p * 10 ** part), part }, op('/'), num(100)]; };
    bits = bits.flatMap((b) => {
      if (b.kind !== 'num' || found.has(nameOf(b))) return [b];
      if (b.frac) return [{ kind: '(' }, num(b.a), op('/'), num(b.b), { kind: ')' }];
      const v = b.whole / 10 ** b.part, near = (x) => Math.abs(x - v) < 1e-9;
      for (const p of percents) {
        if (near(p / 100)) return [{ kind: '(' }, ...per(p), { kind: ')' }];
        if (near(1 - p / 100)) return [{ kind: '(' }, num(1), op('-'), ...per(p), { kind: ')' }];
        if (near(1 + p / 100)) return [{ kind: '(' }, num(1), op('+'), ...per(p), { kind: ')' }];
      }
      return [b];
    });
    const names = bits.filter((b) => b.kind === 'num').map(nameOf), change = bits.filter((b) => b.kind === 'num' && (b.frac || !isTen(b.whole))).map(nameOf);
    const missing = new Set(change.filter((n) => !found.has(n))), unused = [...found].some((n) => !names.includes(n));
    // "Half of 90" with 90 \u00f7 2 is fine: the 2 stays. But if the words also have a number the sum doesn't use, one may come from the other.
    if (change.every((n) => missing.has(n)) || (missing.size && unused)) return null;
    const n = shuffle(bits, seed, missing, true); if (!n) return null;
    const ask = String(text).replace(inText, (x) => {
      const b = n.swaps.get(x.includes('/') ? x : String(Number(x.replace(/,/g, ''))));
      if (!b) return x;
      const shown = b.frac ? b.a + '/' + b.b : (b.whole / 10 ** b.part).toFixed(b.part);
      return x.includes(',') ? shown.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : shown;
    }).replace(/\b([Aa])n? (?=([$\u20ac\u00a3]?)(\d[\d,]*))/g, (m, a, sign, num) => a + (/^8|^1[18]($|,)/.test(num) ? 'n ' : ' '));
    return ask === text ? null : { ask, answer: n.answer, sum: write(n.bits) };
  }
  /* "Solve 3x + 5 = 20" gives the sum (20 \u2212 5) \u00f7 3. Only the simplest kind of equation. */
  function equation(text) {
    const m = String(text).trim().replace(/[\u2212\u2013]/g, '-').match(EQUATION);
    if (!m || (!m[1] && !m[3])) return null;
    const top = m[3] ? '(' + m[4] + (m[2] === '+' ? ' \u2212 ' : ' + ') + m[3] + ')' : m[4];
    return m[1] ? top + ' \u00f7 ' + m[1] : top;
  }
  /* The steps behind a sum, in words, as a hint that gives no numbers away: "This takes two steps: first divide, then subtract." */
  const DO = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide' };
  function inOrder(bits, onNumber, onStep) {
    const wait = [], top = () => wait[wait.length - 1];
    for (const b of bits) {
      if (b.kind === 'num') onNumber(b);
      else if (b.kind === '(') wait.push('(');
      else if (b.kind === ')') { while (wait.length && top() !== '(') onStep(wait.pop()); wait.pop(); }
      else { while (wait.length && top() !== '(' && RANK[top()] >= RANK[b.op]) onStep(wait.pop()); wait.push(b.op); }
    }
    while (wait.length) onStep(wait.pop());
  }
  function steps(text) {
    const bits = read(text), todo = []; if (!bits) return '';
    inOrder(bits, () => {}, (op) => todo.push(DO[op]));
    return todo.length === 1 ? 'Read it again. Here you need to ' + todo[0] + '.' : 'This takes ' + (['', '', 'two', 'three'][todo.length] || todo.length) + ' steps: first ' + todo.join(', then ') + '.';
  }
  /* A way into a sum with one step: 503 \u2212 278 starts with 503 \u2212 200 = 303. */
  function wayIn([a, sign, b]) {
    const op = sign.op, top = (n) => +(String(n)[0] + '0'.repeat(String(n).length - 1)), line = (x, y, r) => x + SIGN[op] + y + ' = ' + r;
    if (a.frac || b.frac) {
      const [x, y] = [a, b].map((n) => (n.frac ? n : n.part ? null : { a: n.whole, b: 1 })); if (!x || !y) return '';
      if (op === '*') return line(x.a, y.a, x.a * y.a) + ' goes on top';
      const same = x.b * y.b / gcd(x.b, y.b);
      return op === '/' || x.b === y.b ? '' : [[a, x], [b, y]].filter(([, n]) => n.b !== same).map(([n, f]) => nameOf(n) + ' = ' + f.a * same / f.b + '/' + same).join(' and ');
    }
    if (op === '*' && (a.part || b.part)) return line(a.whole, b.whole, a.whole * b.whole) + '. Then put the decimal point back';
    if (a.part || b.part) return '';
    const x = a.whole, y = b.whole;
    if (op === '*') { const big = Math.max(x, y), small = Math.min(x, y), t = top(big); return t === big || small < 2 ? '' : line(t, small, t * small); }
    if (op === '/') return x > 10 * y && y > 1 ? line(10 * y, y, 10) : '';
    if (op === '-' && y < 10) return y > x % 10 && x % 10 && x > y ? line(x, x % 10, x - x % 10) : '';
    const t = top(y); return y < 10 || t === y || (op === '-' && y > x) ? '' : line(x, t, op === '-' ? x - t : x + t);
  }

  /* The results on the way: 50 \u2212 50 \u00d7 20 \u00f7 100 goes through 1000 and 10. A student who writes 10 stopped too early. */
  function onTheWay(text) {
    const bits = read(text), nums = [], all = []; if (!bits) return [];
    const frac = bits.some((b) => b.frac);
    inOrder(bits, (b) => nums.push(valueOf(b)), (op) => { const b = nums.pop(), a = nums.pop(), r = a && b ? OPS[op](a, b) : null; nums.push(r); all.push(r ? say(r, frac) : ''); });
    const last = all.pop(); return all.filter((x) => x && x !== last);
  }

  /* The first step, worked out: "7 \u00d7 8 = 56". It helps a stuck student, and never gives the answer. */
  function firstStep(text) {
    const part = String(text).trim().match(/^(?:(?:what is|work out|calculate|find)\s+)?(\d*\.?\d+)\s*%\s*of\s+([$\u20ac\u00a3]?)(\d*\.?\d+)\s*\??$/i);
    if (part && +part[1] !== 10) return '10% of ' + part[2] + part[3] + ' = ' + part[2] + solve('10% of ' + part[3]);
    const bits = read(text); if (!bits) return '';
    if (bits.length === 3 && bits[1].kind === 'op') return wayIn(bits);
    const nums = [], frac = bits.some((b) => b.frac); let first = '';
    inOrder(bits, (b) => nums.push(valueOf(b)), (op) => {
      const b = nums.pop(), a = nums.pop(), r = a && b ? OPS[op](a, b) : null;
      if (!first && r) first = say(a, frac) + SIGN[op] + say(b, frac) + ' = ' + say(r, frac);
      nums.push(r);
    });
    return first;
  }

  const api = { steps, firstStep, onTheWay, solve, another, story, equation, slip, find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sums = api;
})(typeof window !== 'undefined' ? window : globalThis);
