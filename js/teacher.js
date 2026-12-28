/* Teacher page: a card of codes and a link for each test. Saved on this device only. */
(function () {
  'use strict';
  const { $, el, store, copy } = window.UI;
  const ex = FF.EXAMPLE;
  const emptyQuestion = () => ({ ask: '', answer: '', comment: '', idea: '', help: '', twin: '', twinAnswer: '', sum: '', alone: '' });
  const pickFields = (q) => Object.fromEntries(Object.keys(emptyQuestion()).map((k) => [k, String(q[k] || '')]));
  /* Only the questions are an example. The card is the teacher's own from the first second, so a printed card never dies. */
  const example = () => ({ id: FF.newId(), example: true, printed: false, top: ex.total, cols: ex.questions.length, half: false, pairs: false, title: ex.title, total: ex.total, questions: ex.questions.map(pickFields) });

  function fromPrivateLink() {
    const packed = new URLSearchParams(location.hash.slice(1)).get('mine');
    if (!packed) return null;
    history.replaceState(null, '', location.pathname);
    try {
      const d = JSON.parse(LZString.decompressFromEncodedURIComponent(packed));
      return d.id && Array.isArray(d.questions) && d.questions.length ? d : null;
    } catch (e) { return null; }
  }
  const old = fromPrivateLink() || store.get('teacher3', null);
  let t = old && old.id !== ex.id ? { ...example(), example: false, ...old } : example();
  const cardName = () => 'Card ' + (FF.hash('card ' + t.id, 3)[0] % 900 + 100) + (t.title.trim() && !t.keep ? ' for \u201c' + t.title.trim() + '\u201d' : '');
  function nameCard() {
    document.querySelectorAll('.card-name').forEach((x) => { x.textContent = cardName(); });
    $('#card-next').textContent = t.keep ? 'Make all your tests on this device, so they match this card.' : 'The next test gets a new card, so students can\u2019t learn what a code means.';
  }
  t.questions = t.questions.map(pickFields);
  let shareUrl = '';
  const save = () => { store.set('teacher3', t); $('#example-text').hidden = !t.example; $('#start-new').textContent = t.example ? 'Start my own test' : 'Start the next test'; };

  /* ---- the card ---- */
  const most = () => (t.half ? FF.MAX_STEP / 2 : FF.MAX_STEP);
  const marks = () => Array.from({ length: t.half ? t.top * 2 + 1 : t.top + 1 }, (_, i) => (t.half ? i / 2 : i));
  function drawCard() {
    const columns = Array.from({ length: t.cols }, (_, i) => i + 1).concat(0);
    $('#card-head').replaceChildren(el('tr', {}, el('th', { scope: 'col' }, 'Grade'), columns.map((c) => el('th', { scope: 'col', class: c > t.questions.length ? 'spare' : null }, c ? 'Fix ' + c : 'Just the grade'))));
    $('#card-body').replaceChildren(...marks().map((mark) => el('tr', {}, el('th', { scope: 'row' }, String(mark)),
      columns.map((question) => el('td', { class: question > t.questions.length ? 'spare' : null }, FF.encode(t.id, { mark, question, half: t.half }), t.pairs ? [el('br', {}), FF.encode(t.id, { mark, question, half: t.half, second: true })] : null)))));
    const pick = $('#look-q'), old = pick.value;
    pick.replaceChildren(...columns.filter((c) => c <= t.questions.length).map((c) => el('option', { value: String(c) }, c ? 'Question ' + c : 'Just the grade')));
    pick.value = old !== '' && Number(old) <= t.questions.length ? old : '1';
    $('#look-mark').max = t.top; $('#look-mark').step = t.half ? '0.5' : '1';
    const last = t.questions.length;
    $('#pile').placeholder = [Math.max(0, t.top - 4) + ' ' + Math.min(3, last), 'Aisha ' + Math.max(0, t.top - 2) + ' 1', t.top].join('\n');
    nameCard();
    $('#top').value = t.top; $('#cols').value = t.cols; $('#half').checked = t.half; $('#pairs').checked = t.pairs; $('#keep').checked = !!t.keep; $('#top').max = $('#total').max = most();
    look(); drawLabels();
  }
  function look() {
    const raw = $('#look-mark').value, mark = Number(raw);
    const fine = raw !== '' && mark >= 0 && mark <= t.top && Number.isInteger(mark * (t.half ? 2 : 1));
    $('#look-code').textContent = fine ? FF.encode(t.id, { mark, question: Number($('#look-q').value), half: t.half, second: t.pairs && Math.random() < 0.5 }) : '\u2013';
  }

  /* ---- labels, one for each paper in the pile ---- */
  function readPile() {
    const lines = $('#pile').value.split('\n').map((l) => l.trim().replace(/(\d)\u00bd/g, '$1.5')).filter(Boolean), step = t.half ? 2 : 1;
    return lines.map((line, i) => {
      // The grade, then the question to fix. A name can go before or after.
      const after = line.match(/^(\d+(?:\.\d+)?)(?:[\s,;]+(\d+))?[\s,;:]+(\p{L}.*)$/u);
      const found = after ? [line, after[3], after[1], after[2]] : line.match(/^(?:(.*\p{L}\D*?)[\s,;:]+)?(\d+(?:\.\d+)?)(?:[\s,;]+(\d+))?$/u);
      if (!found) return { n: i + 1, bad: line, many: true };
      const mark = Number(found[2]), question = Number(found[3] || 0);
      const fine = mark <= t.top && Number.isInteger(mark * step) && question <= t.questions.length;
      return fine ? { n: i + 1, name: (found[1] || '').slice(0, 16), code: FF.encode(t.id, { mark, question, half: t.half, second: i % 2 === 1 }) } : { n: i + 1, bad: line };
    });
  }
  function drawLabels() {
    const pile = readPile(), bad = pile.filter((p) => p.bad);
    const at = bad.map((p) => p.n), where = at.length > 1 ? 'lines ' + at.slice(0, -1).join(', ') + ' and ' + at[at.length - 1] : 'line ' + at[0];
    $('#pile-said').textContent = !pile.length ? '' : bad.length ? 'Check ' + where + '. One paper on each line: the grade (up to ' + t.top + '), then the question (up to ' + t.questions.length + '), like ' + Math.max(0, t.top - 2) + ' 1. A name can go before or after.' : pile.length + (pile.length === 1 ? ' label' : ' labels') + ' ready. The small number is the place in your pile.';
    $('#labels').replaceChildren(...(bad.length ? [] : pile.map((p) => el('div', {}, el('small', {}, p.name || String(p.n)), el('b', {}, p.code)))));
    return pile.length > 0 && !bad.length;
  }

  /* ---- the questions ---- */
  /* What the page can fill in by itself: the answer to a plain sum or equation, and a comment about the usual wrong way.
     It never guesses the answer to a question in words. The teacher types that, and the page looks for the sum behind it. */
  const guess = (q) => Sums.equation(q.ask) || Sums.solve(q.ask) || '';
  const hint = (q) => (q.sum && q.sum !== 'none' ? Sums.steps(q.sum) : '');
  const settled = (s, q) => Boolean(s.auto || s.sum || s.twin || q.alone);
  const tips = (q) => { const s = Sums.slip(q.ask, q.answer); const way = Sums.steps(q.ask); return { comment: s ? s.comment : /steps:/.test(way) ? way : '', idea: s ? s.idea : '' }; };
  function drawQuestions() {
    $('#questions').replaceChildren(...t.questions.map((q, i) => {
      const note = el('p', { class: 'note', style: 'margin-top:.5rem' });
      const inputs = {}, put = (k, v) => { q[k] = v; inputs[k].value = v; };
      const tell = () => {
        const s = FF.sealTest({ ...t, questions: [q] }, Sums).questions[0], a = FF.readAnswer(q.answer, Sums);
        const like = s.auto ? Sums.another(q.ask, 7) : s.sum ? Sums.story(q.ask, s.sum, 7) : null, trap = like && Sums.slip(like.ask, like.sum);
        const done = s.ask && s.sealed.length, found = done && !settled(s, q) && q.sum !== 'none' ? Sums.find(q.ask, a.answer) : [];
        const pick = (sum) => {
          const was = hint(q); q.sum = sum;                                     // a first comment, made from the steps. The teacher can change it
          if (!q.comment.trim() || q.comment === was) put('comment', hint(q));
          tell(); save(); share();
        }, button = (text, sum) => el('button', { class: 'btn plain small', type: 'button', onclick: () => pick(sum) }, text);
        note.className = done && !settled(s, q) ? 'todo-note' : 'note';
        if (!done) return note.replaceChildren(s.ask && !guess(q) ? 'Type the right answer. The page then looks for the calculation behind your question.' : '');
        if (like) return note.replaceChildren(q.sum && s.sum === q.sum ? 'The calculation behind it: ' + s.sum + '. ' : a.sum ? 'Your calculation gives ' + a.answer + '. ' : '',
          'Each student then gets one like it with their own numbers, such as: \u201c' + like.ask + '\u201d Answer ' + like.answer + '.' + (trap && trap.wrong ? ' The usual mistake there gives ' + trap.wrong + ', so it can\u2019t pass by luck.' : '') + ' If that looks wrong, write your own below. ', q.sum ? button('Choose again', '') : '');
        if (s.twin) return note.replaceChildren('Students get your own second question.');
        if (found.length) return note.replaceChildren(found.length === 1 ? 'Is this the calculation behind it? ' : 'Which calculation is behind it? ', ...found.map((x) => button(x, x)), button('None of these', 'none'));
        more.open = true;
        const only = el('input', { type: 'checkbox' }); only.checked = Boolean(q.alone); only.addEventListener('change', () => { q.alone = only.checked ? 'yes' : ''; tell(); save(); share(); });
        note.replaceChildren(q.alone ? 'Students only correct this one, so a friend can pass on the answer. ' : 'Write your own question like it below. Without a second question, a friend can just pass on the answer. ', el('label', { class: 'check' }, only, ' No second question'), q.sum === 'none' ? button('Choose a sum', '') : '');
      };
      const box = (key, label, example, long) => {
        const id = 'q' + i + key, input = el(long ? 'textarea' : 'input', { id, maxlength: long || key === 'ask' || key === 'twin' ? '400' : '120', autocomplete: 'off', placeholder: example || null });
        input.value = q[key];
        input.addEventListener('input', () => {
          const was = guess(q), before = tips(q);
          q[key] = input.value;
          if (key === 'ask' || key === 'answer') { const made = hint(q); if (made && q.comment === made) put('comment', ''); q.sum = q.alone = ''; }
          if (key === 'ask' && q.answer === was) put('answer', guess(q));       // a plain sum answers itself
          const now = tips(q);                                                  // and never writes over the teacher's own words
          for (const k of ['comment', 'idea']) if (k !== key && q[k] === before[k] && now[k] !== before[k]) put(k, now[k]);
          tell(); save(); share();
        });
        inputs[key] = input;
        return el('div', {}, el('label', { for: id }, label), input);
      };
      const fields = el('div', { class: 'grid' }, box('ask', 'Question'), box('answer', 'Right answer, or the calculation', '31, or 3 \u00d7 12 \u2212 5'), box('comment', 'Your comment for the usual mistake', '', true), box('idea', 'The wrong idea behind it, as a student would say it', 'I thought\u2026 20% off means $20 off', true));
      const more = el('details', {}, el('summary', {}, 'More, if you want'), el('div', { class: 'grid' },
        box('help', 'How to do it, shown after two tries'), el('div', {}), box('twin', 'Your own question like it'), box('twinAnswer', 'Its right answer')));
      tell();
      return el('fieldset', { class: 'qedit' }, el('legend', {}, 'Question ' + (i + 1)), fields, note, more,
        t.questions.length > 1 && el('p', { style: 'margin-top:.5rem' }, el('button', { class: 'btn plain small', type: 'button', onclick: () => { t.questions.splice(i, 1); save(); drawCard(); drawQuestions(); share(); } }, 'Remove question ' + (i + 1))));
    }));
    $('#add-question').hidden = t.questions.length >= FF.MAX_QUESTIONS;
  }

  function share() {
    const sealed = FF.sealTest(t, Sums), open = sealed.questions.map((s, i) => (s.ask && s.sealed.length && !settled(s, t.questions[i]) ? i + 1 : 0)).filter(Boolean);
    const full = sealed.questions.every((q) => q.ask && q.sealed.length), ok = full && !open.length;
    drawBoard();
    $('#share').hidden = !ok;
    $('#share-said').textContent = ok ? '' : full ? 'Question ' + open.join(', ') + ': choose the calculation, or write a second question. Then the class link appears here.' : 'Give every question a text and a right answer. Then the class link appears here.';
    if (!ok) return;
    shareUrl = new URL('student.html', location.href).href.split('#')[0] + '#t=' + FF.pack(sealed, LZString) + '&v=3';
    $('#open-link').href = shareUrl;
    const holder = $('#qr');
    try {
      const code = qrcode(0, 'L'); code.addData(shareUrl); code.make();
      holder.innerHTML = code.createSvgTag({ cellSize: 4, margin: 4, scalable: true });   // made by the library from our own link
      holder.firstChild.setAttribute('role', 'img'); holder.firstChild.setAttribute('aria-label', 'Square code for the class link');
    } catch (e) { holder.textContent = 'This test is too long for a square code. Send the link instead.'; }
  }

  /* ---- is this star real? The paper has the code and three signs, and that is all it takes. ---- */
  function checkStar() {
    const signs = $('#star').value.toUpperCase().replace(/[^0-9A-Z]/g, ''), said = $('#star-said');
    if (signs.length !== 7) { said.textContent = 'Type the four signs from the circle, then the three after the star. That\u2019s seven, and you typed ' + signs.length + '.'; return; }
    const code = signs.slice(0, 4), mine = { test: FF.sealTest(t, Sums), raw: t.questions }, theirs = { test: FF.sealTest(ex, Sums), raw: ex.questions, amina: true };
    // Amina's code from the home page works here too, as long as it isn't a code of the teacher's own card.
    const from = [mine, theirs].map((x) => ({ ...x, d: FF.decode(x.test.id, code, FF.limitsOf(x.test)) })).find((x) => x.d.ok);
    if (!from) { said.textContent = code + ' is not a code for this test. Check the four signs, and that this is the right test.'; return; }
    if (!from.d.question) { said.textContent = 'There was nothing to fix on this paper, so it needs no star.'; return; }
    const pick = FF.readStar(from.test.id, code, signs.slice(4)), q = from.test.questions[from.d.question - 1];
    if (pick == null) { said.textContent = 'These three signs don\u2019t belong to this code. Check them once more. If they\u2019re right, ask the student to show you the new question.'; return; }
    const one = FF.oneMore(from.test.id, q, Sums, pick), answer = one && (one.answer || from.raw[from.d.question - 1].twinAnswer);
    said.replaceChildren(el('b', {}, 'This star is real. '), (from.amina ? 'Amina' : 'The student') + ' fixed question ' + from.d.question + (one ? ' and then got this one right: ' : '. It had no second question.'), one ? el('span', { class: 'todo' }, one.ask) : '', one ? ' (' + answer + ')' : '');
  }

  /* ---- the board: for classes without phones ---- */
  const WHY = { words: 'its answer is in words', second: 'it has no second question', trap: 'the usual mistake could still show a grade', short: 'its answer is too short to hide a grade' };
  function drawBoard() {
    const lines = Board.board(t, FF.sealTest(t, Sums), FF, Sums).filter((l, i) => t.questions[i].ask.trim() && t.questions[i].answer.trim()), on = lines.filter((l) => l.key), off = lines.filter((l) => !l.key);
    $('#board-both').hidden = $('#board-do').hidden = !on.length;
    $('#board-said').textContent = on.length ? '' : 'Your new questions appear here when the test above has questions with answers.';
    if (!on.length) return;
    const twice = t.total <= 10 && !t.half, eg = t.total > 7 ? 7 : Math.max(1, t.total - 1), grades = []; for (let g = 0; g <= t.total; g += t.half ? 0.5 : 1) grades.push(g);
    $('#board-title').textContent = t.title.trim() || 'Your test';
    $('#board-take').textContent = 'On your paper, take your answer away from the red number' + (twice ? '. Two matching digits are your grade: ' + eg * 11 + ' means ' + eg + (t.total === 10 ? ', and 110 means 10.' : '.') : ', and divide what\u2019s left by 11. That\u2019s your grade.');
    $('#board-else').textContent = (twice ? 'Something else is left?' : t.half ? 'Not a whole or a half number?' : 'It doesn\u2019t divide evenly?') + ' Then your answer isn\u2019t right yet. Look again.';
    $('#board-lines').replaceChildren(...on.map((l) => el('li', { value: String(l.n) }, l.asks.map((ask) => el('b', {}, ask)), l.note ? el('span', { class: 'check-line' }, l.note) : null)));
    $('#board-head').replaceChildren(el('tr', {}, el('th', { scope: 'col' }, 'Grade'), on.map((l) => el('th', { scope: 'col' }, 'Fix ' + l.n))));
    $('#board-keys').replaceChildren(...grades.map((g) => el('tr', {}, el('th', { scope: 'row' }, String(g)), on.map((l) => el('td', {}, String(Board.onPaper(g, l)))))),
      el('tr', { class: 'end' }, el('th', { scope: 'row' }, 'Answer'), on.map((l) => el('td', {}, l.answers.join(' and ')))));
    $('#board-off').textContent = off.length ? 'Not on the board: ' + off.map((l) => 'question ' + l.n + ' (' + WHY[l.why] + ')').join(', ') + '. You can write your own second question for ' + (off.length > 1 ? 'them' : 'it') + ' above.' : '';
  }

  function drawAll() { $('#title').value = t.title; $('#total').value = t.total; save(); drawCard(); drawQuestions(); share(); }
  const whole = (e, low, high) => { const n = Number(e.target.value); return Number.isInteger(n) && n >= low && n <= high ? n : null; };

  $('#add-many').addEventListener('click', () => {
    const lines = $('#many').value.split('\n').map((x) => x.replace(/^\s*(?:q(?:uestion)?\s*)?\d{1,2}\s*[.):]\s+/i, '').trim().slice(0, 400)).filter(Boolean);
    const old = t.questions.filter((q) => q.ask.trim()), fresh = lines.slice(0, FF.MAX_QUESTIONS - old.length).map((ask) => { const q = { ...emptyQuestion(), ask }; q.answer = guess(q); return Object.assign(q, tips(q)); });
    if (!fresh.length) { $('#many-said').textContent = lines.length ? 'A test can have ' + FF.MAX_QUESTIONS + ' questions at most.' : 'Paste your questions first, one on each line.'; return; }
    t.questions = [...old, ...fresh]; t.cols = Math.max(t.cols, t.questions.length); $('#many').value = '';
    save(); drawCard(); drawQuestions(); share();
    const left = t.questions.map((q, i) => (q.answer.trim() ? 0 : i + 1)).filter(Boolean);
    $('#many-said').textContent = 'Added ' + fresh.length + '. ' + (left.length ? 'Now type the right answer for question ' + left.join(', ') + '.' : 'Every answer is filled in. Check them before you send the link.');
  });
  $('#lookup').addEventListener('input', look);
  $('#lookup').addEventListener('submit', (e) => e.preventDefault());
  $('#top').addEventListener('change', (e) => { const n = whole(e, 1, most()); if (n) { t.top = Math.max(n, t.total); t.ownTop = true; } save(); drawCard(); });
  $('#cols').addEventListener('change', (e) => { const n = whole(e, 1, FF.MAX_QUESTIONS); if (n) t.cols = Math.max(n, t.questions.length); save(); drawCard(); });
  $('#half').addEventListener('change', (e) => { if (t.printed && !window.confirm('Codes on the card you printed will stop matching. Change it anyway?')) { e.target.checked = t.half; return; } t.printed = false; t.half = e.target.checked; t.top = Math.min(t.top, most()); t.total = Math.min(t.total, most()); $('#total').value = t.total; save(); drawCard(); share(); });
  $('#pairs').addEventListener('change', (e) => { t.pairs = e.target.checked; save(); drawCard(); });
  $('#keep').addEventListener('change', (e) => { t.keep = e.target.checked; save(); nameCard(); });
  $('#new-card').addEventListener('click', () => {
    if (!window.confirm('Make a new card? Codes from the old card, and links you already sent, will stop matching.')) return;
    t.id = FF.newId(); t.printed = false; drawAll();
  });
  $('#print').addEventListener('click', () => { t.printed = true; save(); document.body.classList.remove('only-labels', 'only-board'); window.print(); });
  $('#print-board').addEventListener('click', () => { document.body.classList.remove('only-labels'); document.body.classList.add('only-board'); window.print(); });
  $('#board-again').addEventListener('click', () => {
    if (!t.example && !window.confirm('Change the new questions? Numbers you already wrote on papers will stop matching.')) return;
    t.turn = (t.turn || 0) + 1; save(); drawBoard();
  });
  $('#pile').addEventListener('input', drawLabels);
  $('#print-labels').addEventListener('click', () => { if (!drawLabels()) return $('#pile').focus(); document.body.classList.remove('only-board'); document.body.classList.add('only-labels'); window.print(); });
  addEventListener('afterprint', () => document.body.classList.remove('only-labels', 'only-board'));
  $('#title').addEventListener('input', (e) => { t.title = e.target.value; save(); nameCard(); share(); });
  $('#total').addEventListener('input', (e) => { const n = whole(e, 1, most()); if (!n) return; t.total = n; if (n > t.top || !t.ownTop) { t.top = n; drawCard(); } save(); share(); });
  $('#add-question').addEventListener('click', () => {
    t.questions.push(emptyQuestion());
    t.cols = Math.max(t.cols, t.questions.length); drawCard();
    save(); drawQuestions(); share(); $('#q' + (t.questions.length - 1) + 'ask').focus();
  });
  $('#start-new').addEventListener('click', () => {
    if (!t.example && t.questions.some((q) => q.ask.trim()) && !window.confirm('Clear these questions and start the next test? ' + (t.keep ? 'Your card stays the same, and links you already sent keep working.' : 'It gets a new card. The card and the link for this test keep working.'))) return;
    // Codes nobody has seen yet can stay. After that, a new test means new codes.
    const same = t.keep || t.example;
    t = { ...t, id: same ? t.id : FF.newId(), printed: same && t.printed, cols: t.keep ? t.cols : 1, example: false, title: '', total: t.top, turn: 0, questions: [emptyQuestion()] };
    $('#many-said').textContent = ''; drawAll(); $('#title').focus();
  });
  $('#copy-link').addEventListener('click', (e) => copy(shareUrl, e.target));
  $('#copy-mine').addEventListener('click', (e) => copy(location.href.split('#')[0] + '#mine=' + LZString.compressToEncodedURIComponent(JSON.stringify(t)) + '&v=2', e.target));

  $('#look-mark').value = ex.mark;
  drawAll();
  if (t.example) { $('#look-q').value = String(ex.question); look(); }
  $('#star-form').addEventListener('submit', (e) => { e.preventDefault(); checkStar(); });
  function fromHome() {                                                         // a link like #star=N8H87LM, from Amina's test
    const shown = (location.hash.match(/^#star=(\w{7})$/) || [])[1]; if (!shown) return;
    $('#star').value = shown.slice(0, 4) + ' ' + shown.slice(4); checkStar(); $('#star-check').scrollIntoView({ behavior: 'instant' });
  }
  addEventListener('hashchange', fromHome); fromHome();
})();
