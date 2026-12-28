/* Small helpers shared by every page. Text from a class link is always set as text, never as HTML. */
(function () {
  'use strict';
  const $ = (sel, from) => (from || document).querySelector(sel);

  function el(tag, props, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k in node && k !== 'list' && typeof v !== 'string') node[k] = v;
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...kids.flat().filter((k) => k != null && k !== false));
    return node;
  }

  const store = {
    get(key, otherwise) { try { const v = localStorage.getItem('fixfirst.' + key); return v == null ? otherwise : JSON.parse(v); } catch (e) { return otherwise; } },
    set(key, value) { try { localStorage.setItem('fixfirst.' + key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    drop(key) { try { localStorage.removeItem('fixfirst.' + key); } catch (e) { /* nothing saved */ } },
  };

  function svg(cls, box, d, stretch) {
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    s.setAttribute('class', cls); s.setAttribute('viewBox', box); s.setAttribute('aria-hidden', 'true');
    if (stretch) s.setAttribute('preserveAspectRatio', 'none');
    p.setAttribute('d', d); if (stretch) p.setAttribute('vector-effect', 'non-scaling-stroke');
    s.append(p); return s;
  }
  const tick = (drawn) => svg('pen' + (drawn ? ' draw' : ''), '0 0 40 32', 'M3 17 L14 28 L37 3');
  const cross = () => svg('pen', '0 0 40 32', 'M6 4 L33 28 M32 3 L7 29');
  const ring = () => svg('ring', '0 0 220 110', 'M46 22 C88 0 186 2 209 44 C230 88 132 108 70 103 C6 96 -8 52 34 26 C46 18 62 14 78 12', true);

  /* The circle on a test: it shows a code, and later the grade. */
  function gradeCircle(code) {
    const score = el('span', { class: 'red score' }), hidden = el('span', { class: 'red code' }, code);
    const box = el('div', { class: 'grade' }, ring(), hidden, score);
    return { box, open(text) { score.textContent = text; box.classList.add('open'); } };
  }

  const gradeText = (mark, total) => String(mark).replace('.5', '\u00bd').replace(/^0\u00bd/, '\u00bd') + '/' + total;

  /* The heart of it: correct one mistake, say what went wrong, do one like it.
     Calls finish({kind, why, tries}). kind is 'done', 'fixed' if there was no second question, or 'help' if it stays hard. Nobody is ever locked out. */
  let serial = 0;
  /* how.asks: the student first says what they wrote, so the comment fits. how.oneTap: ready sentences at once, as in the friends' test.
     how.unmarked: a mistake the student found after the grade opened, so there is no red comment on the paper.
     how.pick: which new question to ask, so the signs after the star can be checked later. */
  function fixer(cardId, q, finish, memo, how = {}) {
    const box = el('div', { class: 'fix' });
    const twin = FF.oneMore(cardId, q, window.Sums, how.pick);
    let why = '', tries = 0, wrote, red = Boolean(q.comment) && !how.unmarked;
    const tidy = (text) => String(text || '').toLowerCase().replace(/[\s$\u20ac\u00a3]/g, '');
    // $30 on the paper and 30 on the phone are the same answer, so that is no new try.
    const asBefore = (text) => !!wrote && (tidy(text) === tidy(wrote) || FF.isRight(cardId, FF.sealAnswers(cardId, wrote), text));
    const past = (memo && memo.past) || {}, remember = (more) => { if (memo) memo.save(Object.assign(past, more)); };

    /* If the answer is what the usual wrong way gives, say so: "It looks like you took off $20, not 20%." */
    function oldWay(second, text) {
      const s = window.Sums && (second ? twin.sum !== undefined && Sums.slip(twin.ask, twin.sum) : Sums.slip(q.ask, q.sum));
      // A long wrong answer such as 2.666667 may be typed as 2.67 or 2.6.
      const typed = text.trim().replace(/^[$\u20ac\u00a3]\s*/, ''), places = (typed.split('.')[1] || '').length;
      const rounded = s && places && /\.\d{4}/.test(s.wrong) && Math.abs(s.wrong - typed) < 10 ** -places;
      return s && s.wrong && (rounded || FF.isRight(cardId, FF.sealAnswers(cardId, s.wrong), text)) ? 'It looks like you ' + s.idea.slice(2).replace(/\bI\b/g, 'you') + '. ' : '';
    }

    /* 10 for the $50 bag: that is what comes off, so the student stopped one step too early. */
    const halfway = (second, text) => how.pick != null && window.Sums && Sums.onTheWay(second ? twin.sum || twin.ask : q.sum || q.ask).some((m) => FF.isRight(cardId, FF.sealAnswers(cardId, m), text))
      ? 'That\u2019s one step on the way. What does the question ask for? ' : '';

    function answerBox(second) {
      const id = 'answer-' + (++serial);
      const answer = el('input', { class: 'answer', id, autocomplete: 'off', enterkeyhint: 'done', maxlength: '40' });
      const said = el('p', { class: 'say-so', role: 'status' });
      const form = el('form', { class: 'field' }, el('div', {}, el('label', { for: id }, second ? 'Your answer' : 'Try again'), answer), el('button', { class: 'btn' }, 'Check my answer'));
      const settle = (mark) => { form.replaceWith(el('p', { class: 'field' }, el('span', { class: 'blue' }, answer.value.trim()), mark)); said.remove(); };
      const part = second ? 'b' : 'a', tried = new Set(past[part] || []); let here = tried.size, nudged = false;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!answer.value.trim()) { said.textContent = 'Write your answer first.'; answer.focus(); return; }
        const sealed = second ? twin.sealed : q.sealed;
        if (FF.isRight(cardId, sealed, answer.value)) {
          if (!nudged && FF.canSimplify(answer.value)) { nudged = true; said.textContent = 'That\u2019s equal. Can you write it more simply?'; answer.select(); return; }
          settle(tick(true)); way.remove(); if (!second) remember({ fixed: answer.value.trim() });
          return second ? finish({ kind: 'done', why, tries }) : reason();
        }
        // Only a different, real try counts. Any two numbers open the way out, so still nobody is locked out.
        if (FF.wantsNumber(sealed) && !FF.isNumber(answer.value)) { said.textContent = window.Sums && Sums.solve(answer.value) != null ? 'That\u2019s the calculation. Now work it out.' : 'This answer is a number. Make your best guess.'; answer.select(); return; }
        const given = tidy(answer.value);
        const again = !second && asBefore(answer.value);
        if (again || tried.has(given)) { said.textContent = again ? 'That\u2019s what you wrote before. Try something else.' : 'You already tried that one. Try something else.'; answer.select(); return; }
        tried.add(given); here++; tries++; remember({ [part]: [...tried], tries });
        if (here === 2) way.hidden = false;
        const old = oldWay(second, answer.value) || halfway(second, answer.value), first = window.Sums ? Sums.firstStep(second ? twin.ask : q.ask) : '';
        const tight = (s) => String(s || '').replace(/\s/g, ''), sum = tight(q.sum) === tight(q.ask) ? '' : q.sum;   // the question itself is no help
        said.textContent = here < 2 ? (old || 'Not yet. ') + (second ? 'It works the same way as the one you just fixed.' : red ? 'Read the red comment again.' : 'Try once more.') + (how.asks ? ' If you\u2019re still stuck after one more try, your grade opens anyway.' : '')
          : old + (q.help ? (second ? 'The one you fixed went like this: ' : 'Here is how: ') + q.help : sum ? (second ? 'For the one you fixed, the calculation was ' : 'Try this calculation: ') + sum + '.' : first ? 'Start like this: ' + first + '.' : 'Still not right. Ask a friend or your teacher to show you how.');
        answer.select();
      });
      // After two different tries, the student can always open the grade and ask for help.
      const way = el('p', { hidden: true }, el('button', { class: 'btn plain small', type: 'button', onclick: () => {
        settle(cross()); way.remove();
        // One tap, so the open star on the paper always tells the teacher something.
        ask(how.unmarked ? 'What is still hard?' : 'What is still hard? Then your grade opens.', ['I don\u2019t know how to start', 'I don\u2019t understand the question', 'I know how, but it keeps going wrong'], (text) => finish({ kind: 'help', why: text, tries, tried: how.pick != null ? [...tried].slice(-2) : [] }));
      } }, how.unmarked ? 'I\u2019m still stuck' : 'I\u2019m still stuck. Open my grade'));
      if (here >= 2) way.hidden = false;
      box.append(form, said, way);
      return answer;
    }

    /* Everyone sent to this question gets the same comment, but not everyone made the same mistake. So ask first. */
    function before() {
      const id = 'wrote-' + (++serial), input = el('input', { class: 'answer', id, autocomplete: 'off', enterkeyhint: 'next', maxlength: '40' });
      const go = (text) => {
        wrote = text; remember({ wrote }); holder.remove();
        if (text && FF.isRight(cardId, q.sealed, text)) { box.append(el('p', { class: 'field' }, el('span', { class: 'blue' }, text), tick(true))); remember({ fixed: text }); return reason(); }
        reply(); answerBox(false).focus({ preventScroll: true });
      };
      const form = el('form', { class: 'field' }, el('div', {}, el('label', { for: id }, 'What did you write on your paper?'), input), el('button', { class: 'btn' }, 'Next'));
      form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim()) go(input.value.trim()); else input.focus(); });
      const holder = el('div', { class: 'stack' }, form, el('p', {}, el('button', { class: 'btn plain small', type: 'button', onclick: () => go('') }, 'I left it empty')));
      box.append(holder);
      return input;
    }
    /* The teacher typed the comment for the usual mistake. Only a student who made that one gets it. */
    function reply() {
      const usual = window.Sums && Sums.slip(q.ask, q.sum), mine = wrote && oldWay(false, wrote), half = wrote && !mine && halfway(false, wrote), fits = Boolean(q.comment && !half && (mine || !usual));
      red = red || fits;
      if (wrote) box.append(el('p', {}, 'You wrote ', el('s', { class: 'blue' }, wrote)));
      box.append(fits ? el('p', { class: 'red' }, q.comment) : mine || half ? el('p', { class: 'red' }, (mine || half).trim())
        : el('p', {}, how.unmarked ? 'Go through it again, one step at a time.' : 'Read the red comment on your paper. Then try again.'));
    }

    /* A line for their own words. Asked once for a few real words, then it stays as they wrote it. */
    function line(title, done) {
      const id = 'why-' + (++serial), words = el('input', { id, maxlength: '80', autocomplete: 'off', enterkeyhint: 'done' });
      const hint = el('p', { class: 'say-so', role: 'status' }); let asked = false;
      const form = el('form', { class: 'field' }, el('div', { style: 'flex:1 1 12rem' }, el('label', { for: id }, title), words), el('button', { class: 'btn' }, 'Next'));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = words.value.trim(), clear = new Set(text.toLowerCase().match(/\p{L}{2,}/gu)).size > 1;
        if (clear || (asked && text)) return done(text);
        asked = true; hint.textContent = 'Write a few words, so your teacher understands.'; words.focus();
      });
      return { form, hint, words };
    }

    /* Explaining is the part that helps, so their own words come first. Ready sentences are only ideas, and they can change them. */
    function tell(title, ideas, done) {
      const { form, hint, words } = line('In your own words', (text) => { holder.replaceWith(el('p', { class: 'blue' }, text)); done(text); });
      words.placeholder = 'I thought\u2026';
      const idea = (text) => el('button', { class: 'btn plain small', type: 'button', onclick: () => { words.value = text; hint.textContent = 'Not quite it? Change the words.'; words.focus(); } }, text);
      const more = el('p', { class: 'actions' }, el('button', { class: 'btn plain small', type: 'button', onclick: () => more.replaceChildren(...ideas.filter(Boolean).map(idea)) }, 'Give me ideas'));
      const holder = el('div', { class: 'stack' }, el('p', {}, title), form, hint, more);
      box.append(holder); words.focus({ preventScroll: true });
    }

    /* One tap, or a few words of their own. */
    function ask(title, options, done) {
      const holder = el('div', { class: 'stack' });
      const choose = (text) => { holder.replaceWith(el('p', { class: 'blue' }, text)); done(text); };
      const pick = (text) => el('button', { class: 'btn plain small', type: 'button', onclick: () => choose(text) }, text);
      const own = el('button', { class: 'btn plain small', type: 'button' }, 'Something else');
      own.addEventListener('click', () => {
        const { form, hint, words } = line('In your own words', choose);
        own.parentNode.replaceWith(form, hint); words.focus();
      });
      const choices = options.filter(Boolean).map(pick);
      holder.append(el('p', {}, title), el('p', { class: 'actions' }, choices, own));
      box.append(holder);
      choices[0].focus({ preventScroll: true });
    }
    const reason = () => (how.oneTap ? ask : tell)('Right. What went wrong the first time?', [q.idea && (/^i\b/i.test(q.idea) ? 'I' + q.idea.slice(1) : 'I thought ' + q.idea), 'I rushed', 'I misread the question', 'I didn\u2019t know how'], (text) => { why = text; remember({ why }); next(); });

    function next() {
      if (!twin) return finish({ kind: 'fixed', why, tries });
      box.append(el('p', {}, 'Now one like it, to see if it stuck:'), el('p', { class: 'big' }, el('span', { class: 'todo' }, twin.ask)));
      const input = answerBox(true); input.focus({ preventScroll: true }); return input;
    }

    /* After a reload in the middle, the student carries on from the same place. */
    function start() {
      tries = past.tries || 0;
      wrote = past.wrote;
      if (!past.fixed && how.asks) { if (wrote === undefined) return before(); reply(); }
      if (!past.fixed) return answerBox(false);
      box.append(el('p', { class: 'field' }, el('span', { class: 'blue' }, past.fixed), tick()));
      if (!past.why) { reason(); return null; }
      why = past.why; box.append(el('p', { class: 'blue' }, why)); return next();
    }
    return { box, first: start() };
  }

  /* What the student writes on the paper, in words the teacher can read without looking anything up. */
  const paperLine = (r) => ({ done: '\u2605 ', fixed: '\u2713 ', help: '\u2606 ' })[r.kind] + (r.star ? r.star + ': ' : r.tried && r.tried.length ? r.tried.map((s) => s.slice(0, 12)).join(', ') + ': ' : '') + (r.why || '');

  async function copy(text, button) {
    const old = button.textContent;
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
    catch (e) { window.prompt('Copy this:', text); }
    setTimeout(() => { button.textContent = old; }, 1600);
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* still works online */ }));
  }
  window.UI = { $, el, store, tick, cross, gradeCircle, gradeText, fixer, paperLine, copy };
})();
