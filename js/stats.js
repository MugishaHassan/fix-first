/* Adding up the trial. Runs in the browser (window.FFStats) and in Node (tests). */
(function (root) {
  'use strict';
  const bits = (n) => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };

  /* Fisher's exact test, both sides: how often luck alone would give a gap at least this big. */
  function luck(a, n, b, m) {
    const lf = [0]; for (let i = 1; i <= n + m; i++) lf[i] = lf[i - 1] + Math.log(i);
    const pick = (N, k) => lf[N] - lf[k] - lf[N - k], hits = a + b;
    const chance = (x) => Math.exp(pick(n, x) + pick(m, hits - x) - pick(n + m, hits));
    const seen = chance(a) * (1 + 1e-9);
    let sum = 0;
    for (let x = Math.max(0, hits - m); x <= Math.min(n, hits); x++) if (chance(x) <= seen) sum += chance(x);
    return Math.min(1, sum);
  }

  /* results: unpacked codes. Main question: asked the same kind of question again, did people get it right? */
  function addUp(results) {
    const group = () => ({ people: 0, again: 0, wrong: 0, wrongFixed: 0, change: 0, seconds: 0, practised: 0 });
    const g = [group(), group()]; let perfect = 0;
    for (const r of results) {
      const wrong = ~r.first & 31;
      if (!wrong) { perfect++; continue; }
      const x = g[r.group];
      x.people++; x.practised += r.group ? 1 : r.help; x.seconds += r.pace * 5; x.wrong += bits(wrong); x.wrongFixed += bits(wrong & r.second);
      x.again += (r.second >> r.fixed) & 1; x.change += bits(r.second) - bits(r.first);
    }
    const p = g[0].people && g[1].people ? luck(g[0].again, g[0].people, g[1].again, g[1].people) : null;
    return { gradeFirst: g[0], fixFirst: g[1], perfect, luck: p };
  }
  const api = { addUp, luck };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FFStats = api;
})(typeof window !== 'undefined' ? window : globalThis);
