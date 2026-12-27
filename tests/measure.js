/* Numbers for the write-up that need no people. Run one part:  node tests/measure.js codes | practice | words */
const FF = require('../js/core.js'), Sums = require('../js/sums.js');
const part = process.argv[2];

if (part === 'codes') {                       // copy every code with one wrong sign: does it ever open a wrong grade?
  let tried = 0, wrong = 0, offered = 0, rightHint = 0, swapped = 0, swapWrong = 0;
  for (const card of ['a1', 'b2', 'c3']) for (let mark = 0; mark <= 20; mark++) for (let question = 0; question <= 5; question++) {
    const code = FF.encode(card, { mark, question });
    const look = (text) => { const d = FF.decode(card, text, { total: 20, questions: 5 }); return d.ok ? (d.mark === mark && d.question === question ? 'same' : 'wrong') : d.suggestion ? (d.suggestion === code ? 'hint' : 'offer') : 'no'; };
    for (let i = 0; i < code.length; i++) for (const sign of FF.SIGNS) if (sign !== code[i]) { const r = look(code.slice(0, i) + sign + code.slice(i + 1)); tried++; if (r === 'wrong') wrong++; if (r === 'offer' || r === 'hint') offered++; if (r === 'hint') rightHint++; }
    for (let i = 0; i + 1 < code.length; i++) if (code[i] !== code[i + 1]) { const r = look(code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2)); swapped++; if (r === 'wrong') swapWrong++; }
  }
  console.log({ part, tried, opensWrongGrade: wrong, percent: +(100 * wrong / tried).toFixed(2), didYouMean: offered, andItIsRight: rightHint, swapped, swapWrong });
}

if (part === 'practice') {                    // does the usual wrong way ever give the right answer in a new question?
  const plain = ['48 \u2212 19', '15 + 28', '17 \u00d7 6', '23 \u00d7 45', '3/4 + 1/8', '1/5 + 2/5', '2/3 \u00f7 4/5', '0.3 \u00d7 0.2', '2.5 + 0.13', '2 + 3 \u00d7 4', '(4 + 6) \u00d7 3'];
  const sums = { 'A $60 bag is 20% off. What do you pay?': '60 \u2212 60 \u00d7 20 \u00f7 100', 'A $60 bag is 20% off. How much do you save?': '60 \u00d7 20 \u00f7 100', 'Solve 3x + 5 = 20': '(20 \u2212 5) \u00f7 3', 'A $90 meal, plus 15% tip. What do you pay?': '90 + 90 \u00d7 15 \u00f7 100', 'Solve 4x = 12': '12 \u00f7 4' }, words = Object.keys(sums);
  let made = 0, lucky = 0, none = 0;
  for (let seed = 1; seed <= 400; seed++) for (const ask of [...plain, ...words]) {
    const n = plain.includes(ask) ? Sums.another(ask, seed) : Sums.story(ask, sums[ask], seed);
    if (!n) { none++; continue; }
    const s = Sums.slip(n.ask, n.sum); made++; if (!s || (s.wrong && Number(s.wrong) === Number(n.answer))) lucky++;
  }
  console.log({ part, kinds: plain.length + words.length, made, oldMistakePasses: lucky, couldNotMake: none });
}

if (part === 'words') (async () => {          // word questions other people wrote: SVAMP, 1,000 questions, MIT licence, github.com/arkilpatel/SVAMP
  const get = async (split, offset) => (await (await fetch(`https://datasets-server.huggingface.co/rows?dataset=ChilleD%2FSVAMP&config=default&split=${split}&offset=${offset}&length=100`)).json()).rows.map((r) => r.row);
  // I chose the order of the suggestions on the 700 training questions. The number in the write-up comes from the other 300.
  const split = process.argv[3] === 'train' ? 'train' : 'test', jobs = []; for (let i = 0; i < (split === 'train' ? 700 : 300); i += 100) jobs.push(get(split, i));
  const all = (await Promise.all(jobs)).flat(), tidy = (n) => String(Number(n)), odd = (x) => Number(x) * 1.37 + 2.11;
  // two sums are the same if they still agree when every number is changed in the same way
  const value = (sum) => Function('return ' + sum.replace(/\d*\.?\d+/g, (x) => odd(x)).replace(/\u00d7/g, '*').replace(/\u00f7/g, '/').replace(/\u2212/g, '-'))();
  const n = { questions: all.length, right: 0, rightFirst: 0, onlyOne: 0, onlyWrong: 0, nothing: 0 }, bad = [];
  for (const r of all) {
    const ask = (r.Body.replace(/[.,\s]*$/, '. ') + r.Question), found = Sums.find(ask, tidy(r.Answer)), real = value(r.Equation), hits = found.map((f) => Math.abs(value(f) - real) < 1e-6);
    if (!found.length) n.nothing++; else if (!hits.includes(true)) { n.onlyWrong++; bad.push([r.Equation, found.join(' | ')]); } else { n.right++; if (hits[0]) n.rightFirst++; if (found.length === 1) n.onlyOne++; }
  }
  console.log({ part, split, ...n }); if (process.argv[4]) console.log(bad.slice(0, 12), all.filter((r) => !Sums.find(r.Body.replace(/[.,\s]*$/, '. ') + r.Question, tidy(r.Answer)).length).slice(0, 8).map((r) => [r.Body + ' ' + r.Question, r.Equation, r.Answer]));
})();

/* The board, for classes without phones: node tests/measure.js board
   For many tests, does the usual mistake, or a slip of up to 8, ever leave something that can be a grade? */
if (process.argv[2] === 'board') {
  const Board = require('../js/board.js'), FF = require('../js/core.js'), Sums = require('../js/sums.js');
  const plain = ['48 \u2212 19', '503 \u2212 278', '67 + 58', '248 + 375', '7 \u00d7 8', '46 \u00d7 7', '34 \u00d7 26', '3 + 4 \u00d7 5', '(8 + 4) \u00d7 3', '1/2 + 1/4', '2/3 \u2212 1/6', '2/3 \u00d7 3/5', '2.5 + 1.75', 'Solve 3x + 5 = 20', 'Solve 4x = 48'];
  const words = [['A $50 bag is 20% off. What do you pay?', '50 \u2212 50 \u00d7 20 \u00f7 100'], ['3 hours at 40 mph. How far?', '3 \u00d7 40'], ['A box holds 12 eggs. How many eggs are in 15 boxes?', '12 \u00d7 15'], ['What is 15% of 60?', '60 \u00d7 15 \u00f7 100'], ['There are 24 boys and 18 girls. How many children?', '24 + 18']];
  let made = 0, missing = 0, usual = 0, slips = 0, shown = 0;
  for (const total of [10, 20, 50, 100]) for (let c = 0; c < 80; c++) {
    const t = { id: 'class' + c, title: '', total, questions: [...plain.map((ask) => ({ ask, answer: Sums.equation(ask) || Sums.solve(ask) })), ...words.map(([ask, answer]) => ({ ask, answer }))] };
    for (const l of Board.board(t, FF.sealTest(t, Sums), FF, Sums)) {
      if (l.why) { missing++; continue; }
      made++;
      const opens = (w) => { if (Board.addUp(w) !== l.check) return false; return Math.abs(w - l.key) <= total; };
      for (const w of Board.usual({ ask: l.ask, sum: '' }, Sums).map(Board.digits).filter(Boolean)) { usual++; if (opens(Number(w) + l.then)) shown++; }
      for (let by = -8; by <= 8; by++) if (by) { slips++; if (opens(l.key + by)) shown++; }
    }
  }
  console.log(`${made} questions for the board, ${missing} left out. ${usual} usual mistakes and ${slips} small slips tried. ${shown} of them showed a grade.`);
}
