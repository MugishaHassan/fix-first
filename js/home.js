/* The home page. First an ordinary marked test, for three seconds, so the visitor meets the problem before the idea.
   Then Amina's test: correct question 3, say what went wrong, do one like it, see the grade.
   index.html#demo goes straight to Amina's test. Nothing is stored or sent. */
(function () {
  'use strict';
  const { $, el, tick, cross, gradeCircle, gradeText, fixer, paperLine, copy } = window.UI;
  const ex = FF.EXAMPLE, sealed = FF.sealTest(ex, Sums);
  const code = FF.encode(ex.id, ex), grade = gradeText(ex.mark, ex.total);
  const sheet = $('#demo'), page = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const head = (title, name, circle) => el('div', { class: 'test-head' }, el('div', {}, el('p', {}, title), el('p', { class: 'blue' }, name)), circle);
  const button = (text, onclick, kind = '') => el('button', { class: 'btn' + kind, type: 'button', onclick }, text);

  /* ---- three seconds with an ordinary test ---- */
  const LOOK = {
    grade: '8/10', grades: ['6/10', '8/10', '9/10', 'I didn\u2019t see it'],
    comment: 'Venus is the hottest. Which one is closest?', comments: ['Venus is second. Which one is first?', 'Venus is the hottest. Which one is closest?', 'Count the planets from the Sun.', 'I didn\u2019t read it'],
    questions: [['Which gas do plants take in?', 'carbon dioxide'], ['What force pulls things down?', 'gravity'], ['Which planet is closest to the Sun?', 'Venus'], ['How many legs does a spider have?', '8'], ['What is frozen water called?', 'ice']],
  };

  function put(facedown, ...what) {
    sheet.classList.toggle('facedown', facedown);
    sheet.classList.remove('turned');
    sheet.replaceChildren(...what.filter(Boolean));
  }
  const turn = () => { void sheet.offsetWidth; sheet.classList.add('turned'); };
  const speak = () => sheet.querySelector('.big').focus({ preventScroll: true });
  const big = (text) => el('p', { class: 'big', tabIndex: -1 }, text);

  function faceDown() {
    const ring = gradeCircle('').box;   // the teacher's red ring shows through the paper
    ring.classList.add('through'); ring.setAttribute('aria-hidden', 'true');
    put(true, ring, el('div', { class: 'stack' }, big('Your science test is back. It\u2019s face down on your desk.'),
      el('p', { class: 'actions' }, button('Turn it over for 3 seconds', threeSeconds), button('Skip this', amina, ' plain'))));
  }
  function threeSeconds() {
    const circle = gradeCircle(''), note = el('p', { class: 'red fix' }, LOOK.comment);
    circle.box.classList.add('still'); circle.open(LOOK.grade);   // no moving ink here: it would pull the eye to the grade
    put(false, head('Science test', 'You', circle.box), el('ol', { class: 'qs' }, LOOK.questions.map(([ask, wrote], i) =>
      el('li', {}, el('span', {}, ask), el('span', { class: 'blue wrote' }, wrote), i === 2 ? cross() : tick(), i === 2 && note))));
    if (sheet.getBoundingClientRect().top < 0 || note.getBoundingClientRect().bottom > innerHeight) sheet.scrollIntoView({ block: 'start', behavior: 'instant' });
    turn();
    setTimeout(() => { ask('What grade did you get?', LOOK.grades, (g) => ask('And what did your teacher write?', LOOK.comments, (c) => outcome(g === LOOK.grade, c === LOOK.comment))); turn(); }, calm ? 3000 : 3300);
  }
  function ask(question, options, next) {
    put(true, big(question), el('div', { class: 'options' }, options.map((text) => button(text, () => next(text), ' plain'))));
    speak();
  }
  function outcome(sawGrade, readIt) {
    const star = (yes) => (yes ? '\u2605' : '\u2606');
    const says = sawGrade && readIt ? 'You caught both, and that was quick. A grade takes a glance, but a comment takes reading.'
      : sawGrade ? 'The grade got through. The comment didn\u2019t. It said:'
        : readIt ? 'You read the comment and missed the grade. That\u2019s the look a teacher hopes for.'
          : 'Three seconds is short, and both got away. The comment said:';
    const line = 'My three-second look: ' + star(sawGrade) + star(readIt) + ' What\u2019s yours? https://mugishahassan.github.io/fix-first/';
    const send = button('Send my result', async () => {
      try { if (!navigator.share) throw 0; await navigator.share({ text: line }); } catch (e) { if (!e || e.name !== 'AbortError') copy(line, send); }
    }, ' plain');
    put(true, big(star(sawGrade) + ' grade \u2003' + star(readIt) + ' comment'), el('p', {}, says), !readIt && el('p', { class: 'red' }, LOOK.comment), !readIt && el('p', {}, 'That was the part that could help you.'),
      el('p', {}, 'Amina\u2019s teacher does it another way. There\u2019s a code where the grade goes, and it opens when Amina corrects question 3.'),
      el('p', { class: 'actions' }, button('Try Amina\u2019s test', amina), send));
    speak();
  }

  /* ---- Amina's test ---- */
  function amina() {
    const before = sheet.getBoundingClientRect().top;
    page.classList.remove('look');   // the words beside the paper change with it
    put(false); draw();
    scrollBy({ top: sheet.getBoundingClientRect().top - Math.max(0, before), behavior: 'instant' });   // the paper stays where it was
    turn();
  }
  /* Two answers on Amina's test are wrong, and only one was marked. The visitor finds the other, as she would. */
  function hunt(rows) {
    const said = el('p', { role: 'status' }), pick = (x) => el('button', { class: 'btn plain small', type: 'button', onclick: (e) => {
      x.mark.replaceChildren(x.q.right ? tick(true) : cross());
      if (x.q.right) { e.target.disabled = true; said.textContent = 'Question ' + x.n + ' is right. Look again.'; return; }
      x.wrote.classList.add('old');
      box.replaceChildren(el('p', { role: 'status' }, 'Found it: ' + x.q.ask + ' is ' + x.q.answer + '. Amina looks for it the same way. She types her other answers, and the page shows which one isn\u2019t right.'));
    } }, String(x.n));
    const box = el('div', { class: 'stack' }, el('p', {}, 'One more answer on this test is wrong. Which one?'), el('p', { class: 'actions' }, rows.map(pick)), said);
    return box;
  }
  function draw() {
    const circle = gradeCircle(code), list = el('ol', { class: 'qs' }), rows = [];
    ex.questions.forEach((q, i) => {
      if (i !== ex.question - 1) {                                              // no ticks: students could count them
        const wrote = el('span', { class: 'blue wrote' }, q.wrote), mark = el('span', {});
        rows.push({ q, n: i + 1, wrote, mark });
        return list.append(el('li', {}, el('span', {}, q.ask), wrote, mark));
      }
      const wrote = el('span', { class: 'blue wrote' }, q.wrote);
      const pick = FF.newPick(), fix = fixer(ex.id, sealed.questions[i], (r) => {
        const done = r.kind !== 'help', star = done && FF.star(ex.id, code, pick);
        const open = button('Now open her grade', () => {
          circle.open(grade); open.remove();
          fix.box.append(...[
            el('p', { role: 'status' }, 'Amina got ' + grade + '.'),
            done && el('p', {}, 'Is the star real? Her teacher can ', el('a', { href: 'teacher.html#star=' + code + star }, 'check the three signs'), '.'),
            hunt(rows),
            button('Start again', draw, ' plain small')].filter(Boolean));
          if (circle.box.getBoundingClientRect().top < 0) sheet.scrollIntoView({ block: 'start' });
        });
        wrote.classList.add('old');
        fix.box.append(
          el('p', { role: 'status' }, 'First she writes this on her paper:'),
          el('p', { class: 'blue' }, paperLine({ ...r, star })),
          el('p', {}, done ? 'A filled star means fixed, and her teacher can read what she was thinking.' : 'An open star means she is still working on it, so her teacher knows to help.'),
          open);
        open.focus({ preventScroll: true });
      }, null, { pick });
      fix.box.prepend(el('p', { class: 'red' }, q.comment));
      list.append(el('li', {}, el('span', {}, el('span', { class: 'todo' }, q.ask)), wrote, cross(), fix.box));
    });
    sheet.replaceChildren(head(ex.title, ex.name, circle.box), list);
  }

  if (page.classList.contains('look')) faceDown(); else draw();
  document.querySelectorAll('.example-code').forEach((n) => { n.textContent = code; });
})();
