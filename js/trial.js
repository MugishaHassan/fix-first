/* A small fair test. Chance decides who gets the grade and all comments at once (group 0), and who goes through Fix First (group 1).
   Both groups get the same comments, worked answers and practice question. For group 0 the work is a free choice, as it usually is.
   Part two asks the same kinds of question with new numbers. */
(function () {
  'use strict';
  const { $, el, store, tick, cross, gradeCircle, gradeText, fixer, copy } = window.UI;
  const app = $('#app');
  const FIRST = [
    { ask: '2 + 3 \u00d7 4', answer: '14', comment: 'Multiply before you add.', help: '3 \u00d7 4 = 12, then 2 + 12 = 14.', idea: 'you go from left to right', twin: '5 + 2 \u00d7 6', twinAnswer: '17' },
    { ask: '0.3 \u00d7 0.2', answer: '0.06', comment: 'Count the decimal places in both numbers.', help: '3 \u00d7 2 = 6. There are two decimal places, so 0.06.', idea: 'it keeps one decimal place', twin: '0.5 \u00d7 0.3', twinAnswer: '0.15' },
    { ask: 'A price of $100 goes up 10%. Then the new price goes down 10%. What is the price now?', answer: '99', comment: 'The second 10% comes off the new price, not off $100.', help: 'Up 10% is 110. 10% of 110 is 11. 110 \u2212 11 = 99.', idea: 'the two changes cancel out', twin: 'A price of $50 goes up 20%. Then the new price goes down 20%. What is the price now?', twinAnswer: '48' },
    { ask: 'After 50% off, a book costs $30. What did it cost before?', answer: '60', comment: 'The discount was taken from the old price. Work back to that.', help: '30 is 50% of the old price, so 30 \u00f7 0.5 = 60.', idea: 'you add 50% of the new price', twin: 'After 25% off, a shirt costs $60. What did it cost before?', twinAnswer: '80' },
    { ask: 'You walk 6 km at 6 km/h. You walk the same 6 km back at 3 km/h. What is your average speed for the whole walk?', answer: '4', comment: 'Don\u2019t average the two speeds. Use the whole distance and the whole time.', help: '12 km in 1 + 2 = 3 hours. 12 \u00f7 3 = 4 km/h.', idea: 'you add the speeds and halve them', twin: 'You cycle 12 km at 12 km/h. You cycle the same 12 km back at 6 km/h. What is your average speed for the whole ride?', twinAnswer: '8' },
  ];
  const SECOND = [
    { ask: '10 \u2212 2 \u00d7 3', answer: '4' },
    { ask: '0.4 \u00d7 0.2', answer: '0.08' },
    { ask: 'A price of $200 goes up 50%. Then the new price goes down 50%. What is the price now?', answer: '150' },
    { ask: 'After 20% off, a phone costs $80. What did it cost before?', answer: '100' },
    { ask: 'You drive 60 km at 60 km/h. You drive the same 60 km back at 30 km/h. What is your average speed for the whole drive?', answer: '40' },
  ];
  const ID = 'trial', N = FIRST.length;
  const count = (bits) => { let c = 0; for (let i = 0; i < N; i++) if (bits & (1 << i)) c++; return c; };
  const invite = FF.unpackInvite(new URLSearchParams(location.hash.slice(1)).get('i') || '');
  const run = { group: 0, first: 0, second: 0, fixed: 7, tries: 0, help: 0, pace: 0, salt: 0 };
  const sealed = FF.sealTest({ id: ID, title: 'Part one', total: N, questions: FIRST });

  function show(...parts) { app.replaceChildren(...parts.flat().filter(Boolean)); window.scrollTo(0, 0); app.focus({ preventScroll: true }); }

  function intro() {
    show(el('h1', {}, 'Ten short questions'),
      el('p', { class: 'big' }, 'We want to know which way of giving back a test helps people more. Your answers will help us find out.'),
      el('ul', { class: 'plainlist' }, el('li', {}, 'Two parts, five questions each. About five minutes.'), el('li', {}, 'Please don\u2019t use a calculator or search for answers. Paper is fine.'), el('li', {}, 'A guess is better than an empty box.'), el('li', {}, 'For people aged 18 and over. You can stop at any time.')),
      !invite && el('p', { class: 'note' }, 'You have no invitation, so your result won\u2019t be counted. You can still try it.'),
      el('p', {}, el('button', { class: 'btn', type: 'button', onclick: () => quiz(FIRST, 'Part one', afterFirst) }, 'Start')));
  }

  function quiz(list, title, next) {
    const inputs = list.map((q, i) => el('input', { class: 'answer', id: 'a' + i, autocomplete: 'off', inputmode: 'decimal', maxlength: '12' }));
    const said = el('p', { class: 'say-so', role: 'status' });
    const form = el('form', { class: 'sheet' }, el('ol', { class: 'quiz' }, list.map((q, i) => el('li', {}, el('label', { for: 'a' + i, class: 'big' }, (i + 1) + '. ' + q.ask), inputs[i]))),
      el('button', { class: 'btn' }, 'Hand it in'), said);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const empty = inputs.find((x) => !x.value.trim());
      if (empty) { said.textContent = 'One box is still empty. Write your best guess.'; empty.focus(); return; }
      let bits = 0;
      list.forEach((q, i) => { if (FF.isRight(ID, FF.sealAnswers(ID, q.answer), inputs[i].value)) bits |= 1 << i; });
      next(bits);
    });
    show(el('h1', {}, title), form);
  }

  let since = 0;
  /* After part one is handed in, a reload carries on from the same place. Nobody can redo part one after seeing the comments. */
  const keepRun = (stage) => store.set('trialRun', { stage, since, run });
  const partTwo = () => quiz(SECOND, 'Part two', finish);
  function carryOn(saved) {
    Object.assign(run, saved.run); since = saved.since;
    const wrong = FIRST.map((q, i) => i).filter((i) => !(run.first & (1 << i)));
    if (saved.stage === 'second') return partTwo();
    if (saved.stage === 'fix') return fixOne(wrong);
    results(wrong, saved.stage === 'fixed');
  }
  function afterFirst(bits) {
    run.first = bits; since = Date.now();
    // An invitation already has its group, drawn by chance when it was made. Without one, chance decides once, and a reload does not change it.
    let mine = invite ? { group: invite.group, salt: invite.number } : store.get('trialGroup', null);
    if (!mine) { const a = crypto.getRandomValues(new Uint32Array(1)); mine = { group: a[0] & 1, salt: 201 + ((a[0] >>> 1) % 55) }; store.set('trialGroup', mine); }
    run.group = mine.group; run.salt = mine.salt;
    const wrong = FIRST.map((q, i) => i).filter((i) => !(bits & (1 << i)));
    run.fixed = wrong.length ? wrong[0] : 7;
    if (wrong.length && run.group === 1) { keepRun('fix'); fixOne(wrong); } else { keepRun('results'); results(wrong); }
  }

  /* Both groups end up here, with every comment open. */
  function results(wrong, fixedNow) {
    const circle = gradeCircle(''); circle.open(gradeText(count(run.first), N));
    show(el('h1', {}, 'Here is your grade'),
      el('div', { class: 'sheet stack' }, el('div', { class: 'test-head' }, el('p', { class: 'big' }, 'Part one'), circle.box),
        wrong.map((i) => el('div', {}, el('p', { class: 'field' }, fixedNow && i === run.fixed ? tick() : cross(), el('b', {}, (i + 1) + '. ' + FIRST[i].ask)), el('p', { class: 'red' }, FIRST[i].comment), el('p', {}, FIRST[i].help)))),
      wrong.length > 0 && !fixedNow && practice(),
      wrong.length > 0 && el('p', {}, 'Take the time you need. Part two has the same kinds of question.'),
      el('p', {}, el('button', { class: 'btn', type: 'button', onclick: () => { run.pace = Math.min(63, Math.round((Date.now() - since) / 5000)); keepRun('second'); partTwo(); } }, 'Go to part two')));
  }

  function practice() {
    const q = sealed.questions[run.fixed], answer = el('input', { class: 'answer', id: 'more', autocomplete: 'off', maxlength: '20' }), said = el('p', { class: 'say-so', role: 'status' });
    const form = el('form', { class: 'field' }, el('div', {}, el('label', { for: 'more' }, 'Your answer'), answer), el('button', { class: 'btn plain' }, 'Check my answer'));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (!answer.value.trim()) return;
      run.help = 1; run.tries = Math.min(7, run.tries + 1); keepRun('results');
      said.textContent = FF.isRight(ID, q.twinSealed, answer.value) ? 'Right.' : 'Not yet. It works the same way as question ' + (run.fixed + 1) + '.';
    });
    return el('div', { class: 'sheet stack' }, el('p', {}, 'Would you like to practise? Here is one like question ' + (run.fixed + 1) + ':'), el('p', { class: 'big' }, q.twin), form, said);
  }

  function fixOne(wrong) {
    const q = sealed.questions[run.fixed];
    const work = fixer(ID, q, (r) => { run.tries = Math.min(7, r.tries); run.help = r.kind === 'help' ? 1 : 0; keepRun('fixed'); results(wrong, true); }, null, { oneTap: true });
    show(el('h1', {}, 'Fix question ' + (run.fixed + 1) + ' first'), el('p', {}, 'Then your grade opens.'),
      el('div', { class: 'sheet stack' }, el('p', { class: 'field' }, cross(), el('span', { class: 'big' }, el('span', { class: 'todo' }, q.ask))), el('p', { class: 'red' }, q.comment), work.box));
  }

  function finish(bits) {
    run.second = bits;
    const done = { code: FF.packTrial(run), group: run.group, first: count(run.first), second: count(run.second), fixed: run.fixed, invited: Boolean(invite) };
    store.set('trial', done); store.drop('trialRun'); end(done);
  }

  /* The code is sent before the second grade opens, so a low grade is no reason to keep it back. */
  function end(d) {
    const text = 'My Fix First result: ' + d.code;
    const grades = () => [el('p', { class: 'big' }, 'You got ' + d.first + ' of 5 in part one and ' + d.second + ' of 5 in part two.'),
      el('p', {}, d.fixed === 7 ? 'You had nothing to fix, so you saw your grade at once.' : d.group ? 'Chance put you in the group that fixes a mistake before the grade opens. The other half saw their grade at once.' : 'Chance put you in the group that gets the grade and the comments at once. The other half had to fix a mistake first.'),
      el('p', {}, el('a', { href: 'index.html' }, 'See what Fix First is'))];
    if (!d.invited) return show(el('h1', {}, 'That\u2019s all. Thank you.'), grades(), el('p', { class: 'note' }, 'Someone else using this phone? ', el('button', { class: 'btn plain small', type: 'button', onclick: () => { store.drop('trial'); store.drop('trialGroup'); location.replace('test.html'); location.reload(); } }, 'Start again')));
    const later = el('div', { class: 'stack' }, d.sent ? grades() : el('p', {}, 'Your second grade opens when you press one of these buttons.'));
    const sent = () => { store.set('trial', { ...d, sent: true }); later.replaceChildren(...grades()); };
    show(el('h1', {}, 'One last step'),
      el('div', { class: 'sheet stack' }, el('p', {}, 'Send this code back to the person who invited you:'), el('p', { class: 'blue exact' }, d.code),
        el('p', { class: 'actions' }, el('a', { class: 'btn', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener', onclick: sent }, 'Send on WhatsApp'), el('button', { class: 'btn plain', type: 'button', onclick: (e) => { copy(text, e.target); sent(); } }, 'Copy it'))),
      later);
  }

  const before = store.get('trial', null);
  const half = store.get('trialRun', null), mine = half && (invite ? half.run.salt === invite.number : half.run.salt > 200);
  if (before && before.code) end(before); else if (mine) carryOn(half); else intro();
})();
