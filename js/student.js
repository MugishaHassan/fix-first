/* Student page: type the code, correct one mistake, see the grade. The only thing remembered is a question they ask to see again. */
(function () {
  'use strict';
  const { $, el, store, tick, cross, gradeCircle, gradeText, fixer, paperLine } = window.UI;
  const app = $('#app');
  let test, isExample, brokenLink;

  /* A reload in the middle keeps the student's place. Only in this tab, and gone when the grade opens or the next student starts. */
  const PLACE = 'fix-first-place', testKey = () => [test.id, test.title, ...test.questions.map((q) => q.ask)].join('|');
  const keepPlace = (code, past) => { try { sessionStorage.setItem(PLACE, JSON.stringify({ test: testKey(), code, past })); } catch (e) { /* no storage: a reload starts again */ } };
  const leavePlace = () => { try { sessionStorage.removeItem(PLACE); } catch (e) { /* nothing kept */ } };
  const lastPlace = () => { try { const p = JSON.parse(sessionStorage.getItem(PLACE)); return p && p.test === testKey() ? p : null; } catch (e) { return null; } };

  function load() {
    const packed = new URLSearchParams(location.hash.slice(1)).get('t');
    const fromLink = packed ? FF.unpack(packed, LZString) : null;
    brokenLink = Boolean(packed && !fromLink);
    if (fromLink) store.set('test', fromLink);
    test = fromLink || store.get('test', null);
    isExample = !test || test.id === 'example';
    if (!test) test = FF.sealTest(FF.EXAMPLE, Sums);
    const was = brokenLink ? null : lastPlace(), d = was && FF.decode(test.id, was.code, FF.limitsOf(test));
    if (d && d.ok && d.question) fix(d, was.past); else askCode();
  }

  function show(...parts) {
    app.replaceChildren(...parts.filter(Boolean));
    window.scrollTo(0, 0);
  }

  function askCode() {
    leavePlace();
    if (brokenLink) return show(el('h1', {}, 'This link is not complete'), el('p', {}, 'Part of the class link is missing. Ask your teacher to send it again, or scan it from the board.'));
    const input = el('input', { class: 'code-in', id: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '6', enterkeyhint: 'go' });
    const said = el('div', { class: 'say-so', role: 'status' });
    const form = el('form', { class: 'field' }, el('div', {}, el('label', { for: 'code' }, 'Your code'), input), el('button', { class: 'btn' }, 'Open'));
    const example = FF.encode('example', FF.EXAMPLE);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = FF.decode(test.id, input.value, FF.limitsOf(test));
      if (d.ok) return fromLastTime(() => (d.question ? fix(d) : reveal(d)));
      if (d.why === 'short') {
        const n = input.value.replace(/[^0-9a-z]/gi, '').length;
        said.textContent = 'A code has four signs, like ' + example + '. You typed ' + n + '.';
      } else if (d.why === 'question') {
        said.textContent = 'This code is for question ' + d.question + ', but this test has ' + test.questions.length + '. Show your teacher, or open the link for the right test.';
      } else if (d.suggestion) {
        said.replaceChildren('That code doesn\u2019t open. Did you mean ', el('button', { class: 'btn plain small', type: 'button', onclick: () => { input.value = d.suggestion; form.requestSubmit(); } }, d.suggestion), ' ?');
      } else {
        said.textContent = 'That code doesn\u2019t open this test. Check each sign. A code looks like ' + example + ': a letter, a number, then two more. If it still doesn\u2019t open, open your teacher\u2019s link for this test again.';
      }
      input.select();
    });
    show(
      el('h1', {}, 'Type the code on your paper'),
      test.title !== 'Your test' && el('p', {}, 'Test: ', el('b', {}, test.title)),
      el('div', { class: 'sheet stack' }, form, said),
      isExample && el('p', {}, 'No code yet? This is our example test. Amina\u2019s code is ', el('b', {}, example), '. ',
        el('button', { class: 'btn plain small', type: 'button', onclick: () => { input.value = example; input.focus(); } }, 'Use it')));
    input.focus({ preventScroll: true });
  }

  function fix(d, past = {}) {
    if (past.line) return onPaper(d, past.line);
    keepPlace(d.code, past);
    const q = test.questions[d.question - 1], pick = FF.newPick();
    const work = fixer(test.id, q, (r) => onPaper(d, r.kind === 'help' ? r : { ...r, star: FF.star(test.id, d.code, pick) }), { past, save: (p) => keepPlace(d.code, p) }, { asks: true, pick });
    show(
      el('h1', {}, 'Fix question ' + d.question + ' first'),
      el('p', {}, 'Then your grade opens.'),
      el('div', { class: 'sheet stack' },
        el('p', { class: 'field' }, cross(), el('span', { class: 'big' }, el('span', { class: 'todo' }, q.ask))),
        work.box),
      el('p', { class: 'note' }, 'Stuck? Ask a friend or your teacher to explain it.'),
      el('p', {}, el('button', { class: 'btn plain small', type: 'button', onclick: askCode }, 'Type a different code')));
    if (work.first) work.first.focus({ preventScroll: true });
  }

  /* The line goes on the paper while the grade is still closed. Once the grade is open, it's easy to forget. */
  function onPaper(d, r) {
    keepPlace(d.code, { line: r });
    const go = el('button', { class: 'btn', type: 'button', onclick: () => reveal(d, r) }, 'It\u2019s on my paper. Open my grade');
    show(
      el('h1', {}, r.kind === 'help' ? 'Write this on your paper' : 'Right. Write this on your paper'),
      el('div', { class: 'sheet stack' },
        el('p', {}, 'Beside question ' + d.question + ':'),
        el('p', { class: 'blue', style: 'font-size:2rem' }, paperLine(r)),
        el('p', {}, r.kind === 'help' ? 'An open star means you\u2019re still working on it. Your two tries show your teacher where it goes wrong.'
          : r.kind === 'done' ? 'A filled star means you fixed it and got another one right. Your teacher can check its three signs.' : 'The tick means you fixed it. Your teacher can check its three signs.'),
        el('p', {}, go)));
    go.focus({ preventScroll: true });
  }

  /* ---- one from last time: only on the student's own phone, and only if they asked for it ---- */
  const kept = () => store.get('again', []);
  function keep(q, button) {
    store.set('again', [{ id: test.id, title: test.title, when: Date.now(), q }, ...kept().filter((k) => k.q.ask !== q.ask)].slice(0, 5));
    button.replaceWith(el('p', { class: 'note' }, 'Saved on this phone. Before your next grade opens, you\u2019ll get one more like it.'));
  }
  function fromLastTime(next) {
    const old = kept().find((k) => k.title !== test.title || Date.now() - k.when > 12 * 3600 * 1000), one = old && FF.oneMore(old.id, old.q, Sums);
    if (!one) return next();
    const answer = el('input', { class: 'answer', id: 'again', autocomplete: 'off', maxlength: '40' }), said = el('p', { class: 'say-so', role: 'status' });
    const go = el('button', { class: 'btn plain small', type: 'button', onclick: next }, 'Skip this');
    const form = el('form', { class: 'field' }, el('div', {}, el('label', { for: 'again' }, 'Your answer'), answer), el('button', { class: 'btn' }, 'Check my answer'));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (!answer.value.trim()) return answer.focus();
      const right = FF.isRight(old.id, one.sealed, answer.value);
      store.set('again', right ? kept().filter((k) => k.q.ask !== old.q.ask) : kept().map((k) => (k.q.ask === old.q.ask ? { ...k, when: Date.now(), title: test.title } : k)));
      form.replaceWith(el('p', { class: 'field' }, el('span', { class: 'blue' }, answer.value.trim()), right ? tick(true) : cross()));
      said.textContent = right ? 'It stuck. You won\u2019t see this one again.' : 'Not this time, and that\u2019s normal. ' + (old.q.help || (old.q.sum ? 'For ' + old.q.ask + ' the calculation was ' + old.q.sum + '.' : old.q.comment)) + ' It will come back once more.';
      go.textContent = 'Go on to my test'; go.focus({ preventScroll: true });
    });
    show(el('h1', {}, 'First, one from last time'), el('p', {}, 'You fixed this kind of question before. Is it still there?'),
      el('div', { class: 'sheet stack' }, el('p', { class: 'big' }, el('span', { class: 'todo' }, one.ask)), form, said), el('p', {}, go));
    answer.focus({ preventScroll: true });
  }

  /* ---- the other mistakes: the teacher marks one, and the student finds the rest. Nothing here is saved or sent. ---- */
  function others(rest) {
    const said = el('p', { class: 'say-so', role: 'status' }), check = el('button', { class: 'btn' }, 'Check them');
    const rows = rest.map(({ q, n }) => {
      const input = el('input', { class: 'answer', id: 'other-' + n, autocomplete: 'off', maxlength: '40' }), mark = el('span', {}), work = el('div', { class: 'stack work' });
      return { q, n, input, mark, work, state: '', row: el('li', {}, el('label', { for: 'other-' + n }, el('b', {}, n + '. '), q.ask), input, mark, work) };
    });
    const names = (list) => (list.length === 1 ? 'question ' : 'questions ') + list.map((x) => x.n).join(', ').replace(/, (\d+)$/, ' and $1');
    function fixToo(x) {
      const { box, first } = fixer(test.id, x.q, (r) => {
        x.work.replaceChildren(el('p', {}, 'Write this on your paper, beside question ' + x.n + ':'), el('p', { class: 'blue' }, paperLine(r)));
        x.state = 'done'; if (r.kind !== 'help') { x.input.classList.add('old'); x.mark.replaceChildren(tick(true)); }
        const open = rows.filter((y) => y.state === 'wrong');
        said.textContent = open.length ? 'Still to fix: ' + names(open) + '.' : rows.every((y) => y.state) ? 'That was the last one.' : '';
      }, { past: { wrote: x.input.value.trim() }, save() { /* only on this page */ } }, { asks: true, unmarked: true });
      x.work.replaceChildren(box); if (first) first.focus({ preventScroll: true });
    }
    const form = el('form', { class: 'stack more' }, el('p', {}, 'Type what you wrote on your paper.'), el('ol', { class: 'others' }, rows.map((x) => x.row)), said, el('p', {}, check));
    form.addEventListener('submit', (e) => {
      if (e.target !== form) return;                                           // the correction inside has its own form
      e.preventDefault();
      const typed = rows.filter((x) => !x.state && x.input.value.trim());
      if (!typed.length) { said.textContent = 'Type at least one of your answers.'; return; }
      for (const x of typed) {
        const right = FF.isRight(test.id, x.q.sealed, x.input.value);
        x.state = right ? 'right' : 'wrong'; x.input.readOnly = true; x.mark.replaceChildren(right ? tick(true) : cross());
        if (!right) x.work.replaceChildren(el('p', {}, el('button', { class: 'btn small', type: 'button', onclick: () => fixToo(x) }, 'Fix question ' + x.n)));
      }
      const wrong = typed.filter((x) => x.state === 'wrong'), left = rows.filter((x) => !x.state);
      said.textContent = wrong.length ? 'Found: ' + names(wrong) + '.' : left.length ? 'Right so far. Now ' + names(left) + '.' : 'All of these are right. Ask your teacher where the points went.';
      check.hidden = !left.length;
    });
    setTimeout(() => rows[0].input.focus({ preventScroll: true }), 0);
    return form;
  }

  /* r is missing when there was nothing to fix. */
  function reveal(d, r) {
    leavePlace();
    const circle = gradeCircle(d.code), help = r && r.kind === 'help', lost = test.total - d.mark;
    const rest = test.questions.map((q, i) => ({ q, n: i + 1 })).filter((x) => x.n !== d.question && x.q.sealed.length);
    const search = !help && lost > 0 && rest.length > 0;                        // then that is the big button, not "Next student"
    const more = el('div', { class: 'stack more' }, el('p', {}, (lost === 1 ? '1 point is' : lost + ' points are') + ' missing' + (r ? ', and your teacher marked one mistake' : '') + '. Are there more?'),
      el('p', {}, el('button', { class: 'btn', type: 'button', onclick: () => more.replaceWith(others(rest)) }, 'Find my other mistakes')));
    show(
      el('h1', {}, !r ? (d.mark === test.total ? 'Nothing to fix. Here is your grade.' : 'Here is your grade') : help ? 'Here is your grade' : 'Fixed. Here is your grade.'),
      el('div', { class: 'sheet stack' },
        el('div', { class: 'test-head' }, el('p', { class: 'big' }, test.title), circle.box),
        r ? el('p', {}, 'On your paper: ', el('span', { class: 'blue' }, paperLine(r))) : '',
        help ? el('p', {}, 'You can type your code again and have another go.') : '',
        search ? more : ''),
      el('p', { class: 'actions' }, el('button', { class: search ? 'btn plain' : 'btn', type: 'button', onclick: askCode }, 'Next student'),
        r && FF.oneMore(test.id, test.questions[d.question - 1], Sums) ? el('button', { class: 'btn plain', type: 'button', onclick: (e) => keep(test.questions[d.question - 1], e.target) }, 'This is my phone. Test me on this next time') : ''));
    circle.open(gradeText(d.mark, test.total));
    app.focus({ preventScroll: true });
  }

  addEventListener('hashchange', load);
  load();
})();
