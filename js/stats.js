/* Pure functions for history, weekly overview and the build-up guide. Weeks start on Monday. */
(function () {
  'use strict';
  const MT = (window.MT = window.MT || {});

  const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const startOfWeek = d => { const x = startOfDay(d); return addDays(x, -((x.getDay() + 6) % 7)); };
  const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; };

  function inRange(sessions, from, to) {
    return sessions.filter(s => { const t = new Date(s.startDate); return t >= from && t < to; });
  }

  function summarize(list) {
    return {
      count: list.filter(s => s.completed).length,
      seconds: list.reduce((a, s) => a + (s.actualDurationSeconds || 0), 0),
      days: new Set(list.map(s => dayKey(s.startDate)))
    };
  }

  function week(sessions, ref = new Date()) {
    const start = startOfWeek(ref);
    return { start, ...summarize(inRange(sessions, start, addDays(start, 7))) };
  }

  /** Last n weeks, oldest first. */
  function weeks(sessions, n, ref = new Date()) {
    const cur = startOfWeek(ref);
    return Array.from({ length: n }, (_, i) => {
      const start = addDays(cur, -7 * (n - 1 - i));
      return { start, ...summarize(inRange(sessions, start, addDays(start, 7))) };
    });
  }

  function totals(sessions) {
    const done = sessions.filter(s => s.completed);
    const seconds = sessions.reduce((a, s) => a + (s.actualDurationSeconds || 0), 0);
    return {
      count: done.length,
      seconds,
      longest: sessions.reduce((a, s) => Math.max(a, s.actualDurationSeconds || 0), 0),
      average: sessions.length ? seconds / sessions.length : 0
    };
  }

  /**
   * Build-up guide (concept §4.4): 5 → 10 → 15 → 20 → target minutes.
   * Moves to the next stage after `needed` sessions of at least the current length.
   * Purely a suggestion – never changes the selected duration by itself.
   */
  function guide(sessions, targetSeconds, needed = 7) {
    const target = Math.round(targetSeconds / 60);
    const stages = [5, 10, 15, 20].filter(m => m < target).concat(target);
    const countFor = m => sessions.filter(s => (s.actualDurationSeconds || 0) >= m * 60 * 0.9).length;
    let index = 0;
    while (index < stages.length - 1 && countFor(stages[index]) >= needed) index++;
    return {
      stages, index, needed,
      current: stages[index],
      next: stages[index + 1] || null,
      count: Math.min(countFor(stages[index]), needed),
      atTarget: index === stages.length - 1
    };
  }

  /** Sample data for reviewing the prototype. */
  function demoSessions(days = 56) {
    const out = [];
    const durations = [300, 600, 600, 900, 900, 1200, 1800];
    for (let i = days; i >= 1; i--) {
      if (Math.random() < 0.38) continue;
      const d = addDays(startOfDay(new Date()), -i);
      d.setHours(6 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 60));
      const planned = durations[Math.floor(Math.random() * durations.length)];
      const completed = Math.random() > 0.1;
      const actual = completed ? planned : Math.round(planned * (0.3 + Math.random() * 0.6));
      out.push({
        id: MT.Store.uid(),
        startDate: d.toISOString(),
        endDate: new Date(d.getTime() + actual * 1000).toISOString(),
        plannedDurationSeconds: planned,
        actualDurationSeconds: actual,
        completed,
        selectedSound: 'bowl'
      });
    }
    return out;
  }

  MT.Stats = { startOfDay, startOfWeek, addDays, dayKey, week, weeks, totals, guide, demoSessions };
})();
