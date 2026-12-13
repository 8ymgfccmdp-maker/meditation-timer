/*
 * Timestamp-based timer (concept §7.2).
 * Remaining time is always derived from a stored end time, never from counting
 * ticks, so it stays correct when the page is backgrounded, throttled or reloaded.
 * The active state is persisted, so a reload resumes the running meditation.
 */
(function () {
  'use strict';
  const MT = (window.MT = window.MT || {});
  const KEY = 'mt.activeTimer.v1';

  const Timer = {
    /** { status: 'running'|'paused', plannedSeconds, speed, startDate, endTime, remainingMs } */
    state: null,

    load() {
      try { this.state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { this.state = null; }
      return this.state;
    },
    _save() {
      if (this.state) localStorage.setItem(KEY, JSON.stringify(this.state));
      else localStorage.removeItem(KEY);
    },

    /** speed > 1 compresses real time (test mode): 60 → one minute lasts one second. */
    start(plannedSeconds, speed = 1, now = Date.now()) {
      const ms = (plannedSeconds * 1000) / speed;
      this.state = { status: 'running', plannedSeconds, speed, startDate: now, endTime: now + ms, remainingMs: ms };
      this._save();
      return this.state;
    },

    remainingMs(now = Date.now()) {
      const s = this.state;
      if (!s) return 0;
      return s.status === 'running' ? Math.max(0, s.endTime - now) : s.remainingMs;
    },
    /** Remaining time in "meditation seconds" (test-mode aware). */
    remainingSeconds(now = Date.now()) {
      const s = this.state;
      return s ? (this.remainingMs(now) * s.speed) / 1000 : 0;
    },
    elapsedSeconds(now = Date.now()) {
      const s = this.state;
      return s ? Math.max(0, s.plannedSeconds - this.remainingSeconds(now)) : 0;
    },

    pause(now = Date.now()) {
      const s = this.state;
      if (!s || s.status !== 'running') return;
      s.remainingMs = this.remainingMs(now);
      s.status = 'paused';
      this._save();
    },
    resume(now = Date.now()) {
      const s = this.state;
      if (!s || s.status !== 'paused') return;
      s.endTime = now + s.remainingMs;
      s.status = 'running';
      this._save();
    },
    extend(seconds) {
      const s = this.state;
      if (!s) return;
      const ms = (seconds * 1000) / s.speed;
      s.plannedSeconds += seconds;
      if (s.status === 'running') s.endTime += ms; else s.remainingMs += ms;
      this._save();
    },

    isFinished(now = Date.now()) {
      const s = this.state;
      return !!s && s.status === 'running' && now >= s.endTime;
    },

    /** Completes the timer; returns the session and how late completion was detected. */
    finish(now = Date.now()) {
      const s = this.state;
      const session = {
        id: MT.Store.uid(),
        startDate: new Date(s.startDate).toISOString(),
        endDate: new Date(s.endTime).toISOString(),
        plannedDurationSeconds: s.plannedSeconds,
        actualDurationSeconds: s.plannedSeconds,
        completed: true
      };
      const overdueMs = Math.max(0, now - s.endTime);
      this.state = null;
      this._save();
      return { session, overdueMs };
    },

    /** Ends early; returns the (partial) session. */
    cancel(now = Date.now()) {
      const s = this.state;
      const session = {
        id: MT.Store.uid(),
        startDate: new Date(s.startDate).toISOString(),
        endDate: new Date(now).toISOString(),
        plannedDurationSeconds: s.plannedSeconds,
        actualDurationSeconds: Math.round(this.elapsedSeconds(now)),
        completed: false
      };
      this.state = null;
      this._save();
      return session;
    }
  };

  MT.Timer = Timer;
})();
