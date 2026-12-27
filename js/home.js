/* The marked test on the home page: correct question 3, say what went wrong, do one like it, see the grade. */
(function () {
  'use strict';
  const { $, el, tick, cross, gradeCircle, gradeText, fixer, paperLine } = window.UI;
  const ex = FF.EXAMPLE, sealed = FF.sealTest(ex, Sums);
  const code = FF.encode(ex.id, ex), grade = gradeText(ex.mark, ex.total);
  const sheet = $('#demo');

  function draw() {
    const circle = gradeCircle(code), list = el('ol', { class: 'qs' });
    ex.questions.forEach((q, i) => {
      if (i !== ex.question - 1) return list.append(el('li', {}, el('span', {}, q.ask), el('span', { class: 'blue wrote' }, q.wrote), el('span', {})));   // no ticks: students could count them
      const wrote = el('span', { class: 'blue wrote' }, q.wrote);
      const fix = fixer(ex.id, sealed.questions[i], (r) => {
        wrote.classList.add('old');
        circle.open(grade);
        fix.box.append(
          el('p', { role: 'status' }, 'Amina got ' + grade + '. Beside question 3 she writes:'),
          el('p', { class: 'blue' }, paperLine(r)),
          el('p', {}, r.kind === 'done' ? 'A filled star means fixed, and her teacher can read what she was thinking.' : 'An open star means she is still working on it, so her teacher knows to help.'),
          el('p', {}, 'She lost points somewhere else too. Can you find the other mistake?'),
          el('button', { class: 'btn plain small', type: 'button', onclick: draw }, 'Start again'));
        if (circle.box.getBoundingClientRect().top < 0) sheet.scrollIntoView({ block: 'start' });
      });
      fix.box.prepend(el('p', { class: 'red' }, q.comment));
      list.append(el('li', {}, el('span', {}, el('span', { class: 'todo' }, q.ask)), wrote, cross(), fix.box));
    });
    sheet.replaceChildren(el('div', { class: 'test-head' }, el('div', {}, el('p', {}, ex.title), el('p', { class: 'blue' }, ex.name)), circle.box), list);
  }
  draw();
  document.querySelectorAll('.example-code').forEach((n) => { n.textContent = code; });
})();
