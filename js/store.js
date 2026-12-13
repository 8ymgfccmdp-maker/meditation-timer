/*
 * Local persistence (localStorage). Mirrors the data model in the concept (§7.3)
 * so it maps 1:1 to SwiftData / Codable models in the native app later.
 */
(function () {
  'use strict';
  const MT = (window.MT = window.MT || {});
  const KEY = 'mt.data.v1';

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  const defaults = () => ({
    version: 1,
    settings: {
      presets: [300, 600, 900, 1200, 1800],   // TimerPreset.durationSeconds
      defaultDurationSeconds: 1800,           // favourite, preselected on open
      endSound: 'bowl',                       // bowl | gong | bell
      strikes: 3,
      volume: 0.8,
      startSound: true,
      guideEnabled: true,
      targetDurationSeconds: 1800,
      testMode: false                         // 1 minute runs as 1 second
    },
    sessions: [],   // MeditationSession
    reminders: []   // Reminder { id, enabled, timeOfDay 'HH:MM', weekdays [0=So..6=Sa] }
  });

  function load() {
    const base = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw) return base;
      return {
        ...base, ...raw,
        settings: { ...base.settings, ...(raw.settings || {}) },
        sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
        reminders: Array.isArray(raw.reminders) ? raw.reminders : []
      };
    } catch (e) {
      return base;
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function reset() {
    Object.keys(localStorage).filter(k => k.startsWith('mt.')).forEach(k => localStorage.removeItem(k));
  }

  MT.Store = { load, save, reset, uid, defaults };
})();
