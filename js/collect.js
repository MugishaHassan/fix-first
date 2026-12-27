(function () {
  'use strict';
  const { $, el, store, copy } = window.UI;
  const paste = $('#paste'), out = $('#out');

  /* Groups are drawn in blocks of four, two of each, so they stay the same size. */
  let plan = store.get('plan', null);
  if (!plan) {
    const roll = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n, groups = [];
    while (groups.length < 200) { const block = [0, 0, 1, 1]; while (block.length) groups.push(block.splice(roll(block.length), 1)[0]); }
    plan = { groups, sent: 0 }; store.set('plan', plan);
  }
  const link = (n) => new URL('test.html', location.href).href.split('#')[0] + '#i=' + FF.packInvite(n, plan.groups[n - 1]) + '&v=1';
  function invites() { $('#invite-said').textContent = plan.sent ? plan.sent + (plan.sent === 1 ? ' invitation' : ' invitations') + ' sent.' : 'No invitations sent yet.'; $('#undo-invite').hidden = !plan.sent; store.set('plan', plan); draw(); }
  $('#next-invite').addEventListener('click', async (e) => {
    if (plan.sent >= 200) return;
    await copy('Hi! Could you take this short test for me? It takes about five minutes and doesn\u2019t ask your name. At the end, please send me the code it shows. ' + link(plan.sent + 1), e.target);
    plan.sent++; invites();
  });
  $('#undo-invite').addEventListener('click', () => { plan.sent--; invites(); });

  function draw() {
    store.set('collect', paste.value);
    const found = [...new Set((paste.value.toUpperCase().match(/\b[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}\b/g) || []))];
    const good = found.map(FF.unpackTrial).filter(Boolean), bad = found.length - good.length;
    if (!found.length) { out.replaceChildren(el('p', {}, 'No codes yet. A result code looks like ABCD-2345.')); return; }
    // Only invited people count, once each: the first code that came back for each number.
    const seen = new Set(), from = good.filter((r) => r.salt <= plan.sent && r.group === plan.groups[r.salt - 1] && !seen.has(r.salt) && seen.add(r.salt)), left = good.length - from.length;
    const s = FFStats.addUp(from), a = s.gradeFirst, b = s.fixFirst;
    const share = (x, n) => (n ? x + ' of ' + n + ' (' + Math.round((100 * x) / n) + '%)' : 'nobody yet');
    const mean = (x) => (x.people ? (x.change / x.people >= 0 ? '+' : '') + (x.change / x.people).toFixed(1) : 'nobody yet');
    const time = (x) => (x.people ? Math.round(x.seconds / x.people) + ' seconds' : 'nobody yet');
    const sent = (g) => plan.groups.slice(0, plan.sent).filter((x) => x === g).length;
    const back = (g) => (plan.sent ? from.filter((r) => r.group === g).length + ' of ' + sent(g) : 'no invitations');
    const rows = [
      ['Invitations that came back', back(0), back(1)],
      ['People with a mistake to fix', a.people, b.people],
      ['Got that kind of question right the second time', share(a.again, a.people), share(b.again, b.people)],
      ['All part one mistakes that were right in part two', share(a.wrongFixed, a.wrong), share(b.wrongFixed, b.wrong)],
      ['Did the practice question', share(a.practised, a.people), share(b.practised, b.people)],
      ['Average change in score, out of 5', mean(a), mean(b)],
      ['Average time between the two parts', time(a), time(b)],
    ];
    const luck = s.luck == null ? 'Both groups need at least one person before they can be compared.'
      : 'If the two ways worked equally well, luck alone would give a gap this big about ' + Math.max(1, Math.round(s.luck * 100)) + ' times in 100.' + (s.luck > 0.05 ? ' So this does not prove a difference yet.' : '');
    const words = rows.map((r) => r[0] + ': grade first ' + r[1] + ', fix first ' + r[2] + '.').concat(s.perfect + ' people had no mistakes and are not counted.', luck).join('\n');
    out.replaceChildren(
      el('h2', {}, from.length + (from.length === 1 ? ' result' : ' results')),
      left ? el('p', {}, left + (left === 1 ? ' code is' : ' codes are') + ' not counted: no invitation, or the same invitation twice.') : '',
      bad ? el('p', {}, bad + ' code' + (bad === 1 ? ' was' : 's were') + ' damaged and left out.') : '',
      el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, 'Grade first'), el('th', { scope: 'col' }, 'Fix first'))),
        el('tbody', {}, rows.map((r) => el('tr', {}, el('th', { scope: 'row' }, r[0]), el('td', {}, String(r[1])), el('td', {}, String(r[2]))))))),
      s.perfect ? el('p', {}, s.perfect + (s.perfect === 1 ? ' person' : ' people') + ' had no mistakes, so they are not counted.') : '',
      el('p', {}, luck),
      el('p', {}, el('button', { class: 'btn plain', type: 'button', onclick: (e) => copy(words, e.target) }, 'Copy these results')));
  }
  paste.value = store.get('collect', '');
  paste.addEventListener('input', draw);
  invites();
})();
