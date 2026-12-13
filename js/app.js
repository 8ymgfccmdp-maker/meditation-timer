/* UI controller: navigation, rendering and wiring of Timer / Store / Stats / Sound. */
(function () {
  'use strict';
  const { Store, Timer, Stats, Sound } = window.MT;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const DAY_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const DAY_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const REMINDER_TEXTS = ['Zeit für deine Meditation.', 'Ein paar ruhige Minuten für dich?', 'Deine kleine Pause wartet.'];
  const MIN_SAVE_SECONDS = 30;
  const MAX_MIN = 180;
  const RING_C = 2 * Math.PI * 140;

  /* ---------- Icons ---------- */
  const I = {
    home: '<path d="M3.5 10.5 12 3.5l8.5 7V20a.8.8 0 0 1-.8.8H15v-6H9v6H4.3a.8.8 0 0 1-.8-.8z"/>',
    chart: '<path d="M5.5 20v-8M12 20V5M18.5 20v-5"/>',
    settings: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><circle cx="12" cy="12" r="3"/>',
    bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.8h-15zM10 20.5a2.1 2.1 0 0 0 4 0"/>',
    play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    starFill: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="currentColor"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 3-5 3-8.4 2.6 1.2 4 3.4 4 5.4.9-.6 1.5-1.6 1.6-2.8 1.9 1.4 3.4 3.4 3.4 5.8 0 3.2-2.4 5.6-6 5.6z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    leaf: '<path d="M5 19c0-8 5-13.5 14-14-.5 9-6 14-14 14zM5 19l7-7"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
    sparkle: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4M7 7l2 2M15 15l2 2M17 7l-2 2M9 15l-2 2"/>'
  };
  const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[name]}</svg>`;

  /* Placeholder line-art illustration (to be replaced by the design concept). */
  const ILLU = `<svg class="illu" viewBox="0 0 200 170" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M78 40a22 22 0 0 1 44 0"/>
    <path d="M100 6v8M72 16l5 6M128 16l-5 6M60 36h7M133 36h7"/>
    <path d="M48 58c3-2 6-2 8 1M150 66c-3-2-6-1-8 2M40 92c2-3 5-3 7-1" stroke-width="1.6"/>
    <circle cx="100" cy="58" r="15" fill="var(--c-bg)"/>
    <path d="M85 57c-1-11 6-18 15-18s16 6 15 17c-4-5-9-8-15-7-6 0-11 3-15 8z" fill="currentColor"/>
    <path d="M93 60q2.5 2 5 0M102 60q2.5 2 5 0M96.5 66q3.5 2.5 7 0" stroke-width="1.8"/>
    <path d="M100 73v4"/>
    <path d="M84 82q16-9 32 0c5 9 6 22 5 34H79c-1-12 0-25 5-34z" fill="var(--c-surface)"/>
    <path d="M84 84c-8 9-15 20-22 30M116 84c8 9 15 20 22 30"/>
    <circle cx="60" cy="116" r="3.2"/><circle cx="140" cy="116" r="3.2"/>
    <path d="M52 128c15-12 32-11 48 0 16-11 33-12 48 0-11 13-33 16-48 9-15 7-37 4-48-9z" fill="currentColor"/>
  </svg>`;

  /* ---------- State ---------- */
  let data = Store.load();
  let selected = data.settings.defaultDurationSeconds;
  let ticker = null;
  let wakeLock = null;

  const save = () => Store.save(data);

  /* ---------- Formatting ---------- */
  function fmtClock(sec) {
    sec = Math.max(0, Math.ceil(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  }
  function fmtDur(sec) {
    const m = Math.max(1, Math.round(sec / 60));
    if (m < 60) return `${m} Min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} Std ${r} Min` : `${h} Std`;
  }
  const minLabel = m => (m === 1 ? 'Minute' : 'Minuten');
  const fmtDate = d => { d = new Date(d); return `${DAY_SHORT[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`; };
  const fmtTime = d => { d = new Date(d); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  function plannedWeekdays() {
    return new Set(data.reminders.filter(r => r.enabled).flatMap(r => r.weekdays));
  }

  /* ---------- Navigation ---------- */
  function go(tab) {
    $$('.screen').forEach(s => s.classList.toggle('is-active', s.id === tab));
    $$('.tab').forEach(t => {
      const on = t.dataset.go === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-current', on ? 'page' : 'false');
    });
    if (tab === 'home') renderHome();
    if (tab === 'stats') renderStats();
    if (tab === 'settings') renderSettings();
    $('#' + tab).scrollTop = 0;
  }

  /* ---------- Home ---------- */
  function renderHome() {
    const h = new Date().getHours();
    $('#greeting').textContent = h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : h < 22 ? 'Guten Abend' : 'Gute Nacht';

    const start = Stats.startOfWeek(new Date());
    const done = Stats.week(data.sessions).days;
    const planned = plannedWeekdays();
    const today = Stats.dayKey(new Date());
    $('#weekstrip').innerHTML = Array.from({ length: 7 }, (_, i) => {
      const d = Stats.addDays(start, i);
      const k = Stats.dayKey(d);
      const cls = ['day', k === today && 'is-today', done.has(k) && 'is-done', planned.has(d.getDay()) && 'is-planned'].filter(Boolean).join(' ');
      return `<div class="${cls}" aria-label="${DAY_LONG[d.getDay()]} ${d.getDate()}.${done.has(k) ? ', meditiert' : ''}">
        <span>${DAY_SHORT[d.getDay()]}</span><span class="day-num">${d.getDate()}</span><span class="day-dot"></span></div>`;
    }).join('');

    renderDial();
    renderPresets();
    renderGuide();
  }

  function renderDial() {
    const m = Math.round(selected / 60);
    $('#dial-min').textContent = m;
    $('#dial-unit').textContent = minLabel(m);
    $('#minus').disabled = m <= 1;
    $('#plus').disabled = m >= MAX_MIN;
  }

  function renderPresets() {
    const s = data.settings;
    $('#presets').innerHTML = [...s.presets].sort((a, b) => a - b).map(p => {
      const on = p === selected;
      const fav = p === s.defaultDurationSeconds;
      return `<button class="chip ${on ? 'is-selected' : ''}" role="radio" aria-checked="${on}" data-preset="${p}"
        aria-label="${p / 60} Minuten${fav ? ', Lieblingsdauer' : ''}">${fav ? icon('starFill') : ''}${Math.round(p / 60)}<small>Min</small></button>`;
    }).join('');
  }

  function renderGuide() {
    const el = $('#guide');
    if (!data.settings.guideEnabled) { el.hidden = true; return; }
    el.hidden = false;
    const g = Stats.guide(data.sessions, data.settings.targetDurationSeconds);
    const steps = g.stages.map((m, i) =>
      `<span class="g-step ${i < g.index ? 'is-past' : ''} ${i === g.index ? 'is-current' : ''}"><i></i><b>${m}</b></span>`).join('');
    const text = g.atTarget
      ? `Du bist bei deiner Zieldauer von <strong>${g.current} Min</strong> angekommen. Bleib in deinem Tempo dabei.`
      : `Vorschlag für jetzt: <strong>${g.current} Min</strong>. ${g.count} von ${g.needed} Sitzungen – danach vielleicht ${g.next} Min. Ganz ohne Druck.`;
    const btn = selected !== g.current * 60 ? `<button class="btn-small" data-pick="${g.current * 60}">${g.current} Min wählen</button>` : '';
    el.innerHTML = `<div class="guide-top"><p class="eyebrow">Dein Aufbau</p>${btn}</div><p class="guide-text">${text}</p><div class="g-steps">${steps}</div>`;
  }

  function setSelected(sec) {
    selected = clamp(Math.round(sec / 60) * 60, 60, MAX_MIN * 60);
    renderDial();
    renderPresets();
    renderGuide();
  }

  function bindStepper(btn, delta) {
    let t1, t2, viaPointer = false;
    const stop = () => { clearTimeout(t1); clearInterval(t2); };
    btn.addEventListener('pointerdown', () => {
      viaPointer = true;
      setSelected(selected + delta);
      t1 = setTimeout(() => { t2 = setInterval(() => setSelected(selected + delta), 110); }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener('click', () => { // keyboard activation
      if (viaPointer) { viaPointer = false; return; }
      setSelected(selected + delta);
    });
  }

  function openDurationSheet() {
    openSheet({
      title: 'Dauer festlegen',
      body: `<label class="field"><input id="dur-input" type="number" inputmode="numeric" min="1" max="${MAX_MIN}" value="${Math.round(selected / 60)}" aria-label="Minuten"><span>Minuten</span></label>`,
      actions: [
        { label: 'Übernehmen', kind: 'primary', run() {
            const m = parseInt($('#dur-input').value, 10);
            if (!(m >= 1 && m <= MAX_MIN)) { toast(`Bitte 1–${MAX_MIN} Minuten eingeben`); return false; }
            setSelected(m * 60);
          } },
        { label: 'Abbrechen' }
      ]
    });
    const inp = $('#dur-input');
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') $('#sheet [data-i="0"]').click(); });
    setTimeout(() => inp.select(), 80);
  }

  /* ---------- Session ---------- */
  function startSession() {
    Sound.unlock();
    const s = data.settings;
    Timer.start(selected, s.testMode ? 60 : 1);
    if (s.startSound) Sound.play(s.endSound, 1, s.volume * 0.5);
    openSession();
  }

  function openSession() {
    $('#session').classList.add('is-open');
    updatePauseUI();
    tick();
    clearInterval(ticker);
    ticker = setInterval(tick, 250);
    if (Timer.state.status === 'running') requestWake();
  }

  function closeSession() {
    $('#session').classList.remove('is-open');
    clearInterval(ticker);
    ticker = null;
    releaseWake();
    document.title = 'Meditations-Timer';
  }

  function tick() {
    const st = Timer.state;
    if (!st) return;
    if (Timer.isFinished()) { complete(); return; }
    const rem = Timer.remainingSeconds();
    $('#remaining').textContent = fmtClock(rem);
    $('#ring-prog').style.strokeDashoffset = String(RING_C * (rem / st.plannedSeconds));
    document.title = `${fmtClock(rem)} · Meditation`;
  }

  function updatePauseUI() {
    const st = Timer.state;
    if (!st) return;
    const paused = st.status === 'paused';
    const btn = $('#pause');
    btn.innerHTML = icon(paused ? 'play' : 'pause');
    btn.setAttribute('aria-label', paused ? 'Fortsetzen' : 'Pausieren');
    $('#session').classList.toggle('is-paused', paused);
    $('#session-hint').textContent = paused ? 'Pausiert – nimm dir die Zeit, die du brauchst.' : 'Atme ruhig ein und aus.';
    const m = Math.round(st.plannedSeconds / 60);
    $('#session-title').textContent = `${m} ${minLabel(m)}`;
  }

  function togglePause() {
    Sound.unlock();
    if (!Timer.state) return;
    if (Timer.state.status === 'running') { Timer.pause(); releaseWake(); }
    else { Timer.resume(); requestWake(); }
    updatePauseUI();
    tick();
  }

  function complete() {
    const { session, overdueMs } = Timer.finish();
    session.selectedSound = data.settings.endSound;
    data.sessions.push(session);
    save();
    closeSheet();
    closeSession();
    // If completion is only noticed much later (page was asleep), skip the gong.
    if (overdueMs < 90000) Sound.play(data.settings.endSound, data.settings.strikes, data.settings.volume);
    if (navigator.vibrate) navigator.vibrate([180, 120, 180]);
    showDone(session);
  }

  function askStop() {
    const el = Timer.elapsedSeconds();
    openSheet({
      title: 'Meditation beenden?',
      text: el >= MIN_SAVE_SECONDS ? `Deine bisherige Zeit (${fmtDur(el)}) wird im Verlauf gespeichert.` : 'Diese kurze Sitzung wird nicht gespeichert.',
      actions: [
        { label: 'Beenden', kind: 'primary', run: cancelSession },
        { label: 'Weiter meditieren' }
      ]
    });
  }

  function cancelSession() {
    if (!Timer.state) return;
    const session = Timer.cancel();
    session.selectedSound = data.settings.endSound;
    closeSession();
    if (session.actualDurationSeconds >= MIN_SAVE_SECONDS) {
      data.sessions.push(session);
      save();
      showDone(session);
    } else {
      renderHome();
      toast('Sitzung beendet');
    }
  }

  const tile = (val, label, ic) =>
    `<div class="tile">${ic ? icon(ic) : ''}<span class="tile-val">${val}</span><span class="tile-lbl">${label}</span></div>`;

  function showDone(s) {
    const w = Stats.week(data.sessions);
    const t = Stats.totals(data.sessions);
    $('#done-illu').innerHTML = ILLU;
    $('#done-title').textContent = s.completed ? 'Schön, dass du dir die Zeit genommen hast.' : 'Jede Minute zählt.';
    $('#done-sub').textContent = `${fmtDur(s.actualDurationSeconds)} meditiert${s.completed ? '' : ' · vorzeitig beendet'}`;
    $('#done-tiles').innerHTML =
      tile(w.count, 'Diese Woche', 'leaf') +
      tile(Math.round(w.seconds / 60), 'Minuten diese Woche', 'clock') +
      tile(t.count, 'Insgesamt', 'sparkle');
    $('#done').classList.add('is-open');
  }

  /* ---------- Wake lock (keeps the screen on while meditating) ---------- */
  async function requestWake() {
    try {
      if ('wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) { /* not available (e.g. non-HTTPS) – timer stays correct anyway */ }
  }
  function releaseWake() {
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }

  /* ---------- Stats ---------- */
  function renderStats() {
    const S = data.sessions;
    const root = $('#stats-body');
    if (!S.length) {
      root.innerHTML = `<div class="panel empty">${ILLU}<p>Noch keine Meditationen.<br>Deine erste Sitzung erscheint hier.</p></div>`;
      return;
    }
    const w = Stats.week(S);
    const t = Stats.totals(S);
    const weeks = Stats.weeks(S, 8);
    const planned = plannedWeekdays();
    const start = Stats.startOfWeek(new Date());
    const todayK = Stats.dayKey(new Date());

    let plannedSoFar = 0, plannedDone = 0;
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = Stats.addDays(start, i);
      const k = Stats.dayKey(d);
      const isDone = w.days.has(k);
      const isPlanned = planned.has(d.getDay());
      if (isPlanned && d <= new Date()) { plannedSoFar++; if (isDone) plannedDone++; }
      return `<div class="wv-day ${k === todayK ? 'is-today' : ''}">
        <span class="wv-dot ${isDone ? 'is-done' : ''} ${isPlanned ? 'is-planned' : ''}">${isDone ? icon('check') : ''}</span>${DAY_SHORT[d.getDay()]}</div>`;
    }).join('');
    const note = planned.size
      ? (plannedSoFar ? `An ${plannedDone} von ${plannedSoFar} geplanten Tagen bisher meditiert.` : 'Deine geplanten Tage kommen noch.')
      : `Diese Woche an ${w.days.size} ${w.days.size === 1 ? 'Tag' : 'Tagen'} meditiert.`;

    const max = Math.max(...weeks.map(x => x.seconds), 60);
    const bars = weeks.map((x, i) => {
      const m = Math.round(x.seconds / 60);
      const pct = Math.round((x.seconds / max) * 100);
      return `<div class="bar ${i === weeks.length - 1 ? 'is-now' : ''}" title="${m} Min">
        <span class="bar-val">${m || ''}</span>
        <div class="bar-track"><div class="bar-fill" style="height:${pct}%"></div></div>
        <span class="bar-lbl">${i === weeks.length - 1 ? 'Jetzt' : `${x.start.getDate()}.${x.start.getMonth() + 1}.`}</span></div>`;
    }).join('');

    const recent = S.slice().sort((a, b) => new Date(b.startDate) - new Date(a.startDate)).slice(0, 8).map(s => `
      <div class="row list-row">
        <div><div class="row-label">${fmtDate(s.startDate)}</div><div class="row-sub">${fmtTime(s.startDate)} Uhr${s.completed ? '' : ' · vorzeitig beendet'}</div></div>
        <span class="list-dur">${fmtDur(s.actualDurationSeconds)}${s.completed ? icon('check') : ''}</span>
      </div>`).join('');

    root.innerHTML = `
      <div class="tiles stats-tiles">
        ${tile(w.count, 'Meditationen diese Woche', 'leaf')}
        ${tile(Math.round(w.seconds / 60), 'Minuten diese Woche', 'clock')}
        ${tile(t.count, 'Meditationen insgesamt', 'sparkle')}
      </div>
      <h2 class="section-title">Diese Woche</h2>
      <div class="panel pad"><div class="weekview">${days}</div><p class="wv-note">${note}</p></div>
      <h2 class="section-title">Minuten pro Woche</h2>
      <div class="panel pad"><div class="bars" role="img" aria-label="Meditierte Minuten der letzten 8 Wochen">${bars}</div></div>
      <h2 class="section-title">Insgesamt</h2>
      <div class="panel pad"><dl class="kv">
        <div><dt>Meditierte Zeit</dt><dd>${fmtDur(t.seconds)}</dd></div>
        <div><dt>Sitzungen</dt><dd>${S.length}</dd></div>
        <div><dt>Längste Sitzung</dt><dd>${fmtDur(t.longest)}</dd></div>
        <div><dt>Ø Dauer</dt><dd>${fmtDur(t.average)}</dd></div>
      </dl></div>
      <h2 class="section-title">Letzte Sitzungen</h2>
      <div class="panel">${recent}</div>`;
  }

  /* ---------- Settings ---------- */
  function notifState() {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission; // default | granted | denied
  }

  function reminderHTML(r) {
    const days = DAY_ORDER.map(d => {
      const on = r.weekdays.includes(d);
      return `<button class="wd ${on ? 'is-on' : ''}" data-action="r-day" data-v="${d}" aria-pressed="${on}" aria-label="${DAY_LONG[d]}">${DAY_SHORT[d]}</button>`;
    }).join('');
    return `<div class="reminder ${r.enabled ? '' : 'is-off'}" data-id="${r.id}">
      <div class="row">
        <input type="time" class="time-input" value="${esc(r.timeOfDay)}" data-action="r-time" aria-label="Uhrzeit der Erinnerung">
        <div class="row-actions">
          <label class="switch"><input type="checkbox" ${r.enabled ? 'checked' : ''} data-action="r-toggle" aria-label="Erinnerung aktiv"><span></span></label>
          <button class="icon-btn sm" data-action="r-del" aria-label="Erinnerung löschen">${icon('trash')}</button>
        </div>
      </div>
      <div class="weekdays">${days}</div>
    </div>`;
  }

  function renderSettings() {
    const s = data.settings;
    const presets = [...s.presets].sort((a, b) => a - b).map(p => {
      const fav = p === s.defaultDurationSeconds;
      return `<div class="row">
        <div><div class="row-label">${p / 60} Min</div>${fav ? '<div class="row-sub">Lieblingsdauer · beim Öffnen ausgewählt</div>' : ''}</div>
        <div class="row-actions">
          <button class="icon-btn sm ${fav ? 'is-on' : ''}" data-action="fav" data-v="${p}" aria-pressed="${fav}" aria-label="${p / 60} Minuten als Lieblingsdauer">${icon(fav ? 'starFill' : 'star')}</button>
          <button class="icon-btn sm" data-action="del-preset" data-v="${p}" aria-label="${p / 60} Minuten entfernen" ${s.presets.length <= 1 ? 'disabled' : ''}>${icon('x')}</button>
        </div></div>`;
    }).join('');

    const sounds = Object.entries(Sound.VOICES).map(([k, v]) => `<div class="row">
      <label class="radio"><input type="radio" name="sound" value="${k}" ${s.endSound === k ? 'checked' : ''} data-action="sound"><span>${v.label}</span></label>
      <button class="icon-btn sm" data-action="preview" data-v="${k}" aria-label="${v.label} anhören">${icon('play')}</button></div>`).join('');

    const strikes = [1, 2, 3].map(n => `<button class="seg ${s.strikes === n ? 'is-on' : ''}" data-action="strikes" data-v="${n}" aria-pressed="${s.strikes === n}">${n}×</button>`).join('');

    const perm = notifState();
    const permRow = perm === 'granted'
      ? `<span class="badge ok">Erlaubt</span>`
      : perm === 'denied' ? `<span class="badge">Blockiert</span>`
      : perm === 'unsupported' ? `<span class="badge">Nicht verfügbar</span>`
      : `<button class="btn-small" data-action="perm">Erlauben</button>`;

    $('#settings-body').innerHTML = `
      <h2 class="section-title">Schnellwahl</h2>
      <div class="panel">
        ${presets}
        <div class="add-row">
          <input id="new-preset" type="number" inputmode="numeric" min="1" max="${MAX_MIN}" placeholder="Minuten" aria-label="Neue Dauer in Minuten">
          <button data-action="add-preset">Hinzufügen</button>
        </div>
      </div>
      <p class="hint">Der Stern markiert deine Lieblingsdauer – sie ist beim Öffnen der App vorausgewählt, damit du mit einem Tipp starten kannst.</p>

      <h2 class="section-title">Klang</h2>
      <div class="panel">
        ${sounds}
        <div class="row"><span class="row-label">Anschläge am Ende</span><div class="seg-group">${strikes}</div></div>
        <div class="range-row">
          <div class="row"><span class="row-label">Lautstärke</span><span class="muted" id="vol-val">${Math.round(s.volume * 100)} %</span></div>
          <input type="range" min="0.1" max="1" step="0.05" value="${s.volume}" data-action="volume" aria-label="Lautstärke">
        </div>
        <div class="row"><div><div class="row-label">Startklang</div><div class="row-sub">Ein leiser Anschlag zu Beginn</div></div>
          <label class="switch"><input type="checkbox" ${s.startSound ? 'checked' : ''} data-action="start-sound" aria-label="Startklang"><span></span></label></div>
      </div>

      <h2 class="section-title">Aufbau</h2>
      <div class="panel">
        <div class="row"><div><div class="row-label">Aufbau-Vorschlag</div><div class="row-sub">Schrittweise von 5 Min zur Zieldauer</div></div>
          <label class="switch"><input type="checkbox" ${s.guideEnabled ? 'checked' : ''} data-action="guide" aria-label="Aufbau-Vorschlag anzeigen"><span></span></label></div>
        <div class="row"><span class="row-label">Zieldauer</span>
          <div class="stepper-inline">
            <button class="step" data-action="target" data-v="-300" aria-label="Zieldauer verringern">${icon('minus')}</button>
            <span class="stepper-val">${s.targetDurationSeconds / 60} Min</span>
            <button class="step" data-action="target" data-v="300" aria-label="Zieldauer erhöhen">${icon('plus')}</button>
          </div></div>
      </div>

      <h2 class="section-title" id="reminders">Erinnerungen</h2>
      <div class="panel">
        <div class="row"><div><div class="row-label">Benachrichtigungen</div><div class="row-sub">Nur für deine eigenen Erinnerungen</div></div>${permRow}</div>
        ${data.reminders.map(reminderHTML).join('')}
        <button class="link-btn" data-action="r-add">${icon('plus')} Erinnerung hinzufügen</button>
      </div>
      <p class="hint">Erinnerungen helfen, eine Routine aufzubauen – ohne Druck. Im Web-Prototyp erscheinen sie nur, solange die Seite geöffnet ist; die iPhone-App nutzt dafür echte lokale Benachrichtigungen.</p>

      <h2 class="section-title">Daten & Datenschutz</h2>
      <div class="panel">
        <button class="link-btn" data-action="export">${icon('download')} Daten exportieren (JSON)</button>
        <button class="link-btn danger" data-action="reset">${icon('trash')} Alle Daten löschen</button>
      </div>
      <p class="hint">Alle Daten bleiben auf diesem Gerät. Kein Konto, kein Server, keine Analyse- oder Werbedienste.</p>

      <h2 class="section-title">Prototyp</h2>
      <div class="panel">
        <div class="row"><div><div class="row-label">Testmodus</div><div class="row-sub">1 Minute dauert 1 Sekunde</div></div>
          <label class="switch"><input type="checkbox" ${s.testMode ? 'checked' : ''} data-action="test-mode" aria-label="Testmodus"><span></span></label></div>
        <button class="link-btn" data-action="demo">${icon('sparkle')} Beispieldaten erzeugen</button>
      </div>
      <p class="hint">Meditations-Timer · Web-Prototyp v0.1</p>`;
  }

  function onSettingsClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el || el.matches('input')) return;
    const s = data.settings;
    const a = el.dataset.action;
    const v = el.dataset.v;
    const r = data.reminders.find(x => x.id === el.closest('.reminder')?.dataset.id);

    switch (a) {
      case 'fav':
        s.defaultDurationSeconds = +v;
        selected = +v;
        break;
      case 'del-preset':
        if (s.presets.length <= 1) return;
        s.presets = s.presets.filter(p => p !== +v);
        if (s.defaultDurationSeconds === +v) s.defaultDurationSeconds = Math.min(...s.presets);
        break;
      case 'add-preset': {
        const m = parseInt($('#new-preset').value, 10);
        if (!(m >= 1 && m <= MAX_MIN)) { toast(`Bitte 1–${MAX_MIN} Minuten eingeben`); return; }
        if (s.presets.includes(m * 60)) { toast('Diese Dauer gibt es schon'); return; }
        if (s.presets.length >= 6) { toast('Maximal 6 Schnellwahl-Dauern'); return; }
        s.presets.push(m * 60);
        break;
      }
      case 'preview':
        Sound.unlock();
        Sound.play(v, 1, s.volume);
        return;
      case 'strikes':
        s.strikes = +v;
        break;
      case 'target':
        s.targetDurationSeconds = clamp(s.targetDurationSeconds + +v, 300, 120 * 60);
        break;
      case 'perm':
        requestPermission();
        return;
      case 'r-add':
        data.reminders.push({ id: Store.uid(), enabled: true, timeOfDay: '07:30', weekdays: [1, 2, 3, 4, 5] });
        break;
      case 'r-del':
        data.reminders = data.reminders.filter(x => x !== r);
        break;
      case 'r-day':
        r.weekdays = r.weekdays.includes(+v) ? r.weekdays.filter(d => d !== +v) : [...r.weekdays, +v];
        break;
      case 'export':
        exportData();
        return;
      case 'reset':
        openSheet({
          title: 'Alle Daten löschen?',
          text: 'Verlauf, Erinnerungen und Einstellungen werden von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen.',
          actions: [
            { label: 'Endgültig löschen', kind: 'danger', run() {
                Store.reset();
                data = Store.load();
                selected = data.settings.defaultDurationSeconds;
                renderSettings();
                toast('Alle Daten gelöscht');
              } },
            { label: 'Abbrechen' }
          ]
        });
        return;
      case 'demo':
        data.sessions = data.sessions.concat(Stats.demoSessions())
          .sort((x, y) => new Date(x.startDate) - new Date(y.startDate));
        toast('Beispieldaten hinzugefügt');
        break;
      default:
        return;
    }
    save();
    renderSettings();
  }

  function onSettingsChange(e) {
    const el = e.target;
    const a = el.dataset.action;
    if (!a) return;
    const s = data.settings;
    const r = data.reminders.find(x => x.id === el.closest('.reminder')?.dataset.id);
    switch (a) {
      case 'sound': s.endSound = el.value; Sound.unlock(); Sound.play(el.value, 1, s.volume); break;
      case 'volume': s.volume = +el.value; break;
      case 'start-sound': s.startSound = el.checked; break;
      case 'guide': s.guideEnabled = el.checked; break;
      case 'test-mode': s.testMode = el.checked; break;
      case 'r-toggle': r.enabled = el.checked; el.closest('.reminder').classList.toggle('is-off', !el.checked); break;
      case 'r-time': if (el.value) r.timeOfDay = el.value; break;
      default: return;
    }
    save();
  }

  async function requestPermission() {
    if (!('Notification' in window)) { toast('Dieser Browser unterstützt keine Benachrichtigungen'); return; }
    const res = await Notification.requestPermission();
    renderSettings();
    toast(res === 'granted' ? 'Benachrichtigungen erlaubt' : 'Benachrichtigungen nicht erlaubt');
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `meditation-daten-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- Reminders (web: only while the page is open) ---------- */
  const FIRED_KEY = 'mt.remindersFired';
  function checkReminders() {
    const now = new Date();
    const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const today = Stats.dayKey(now);
    let fired = {};
    try { fired = JSON.parse(localStorage.getItem(FIRED_KEY)) || {}; } catch (e) { /* ignore */ }
    Object.keys(fired).forEach(k => { if (!k.endsWith('@' + today)) delete fired[k]; });
    data.reminders.forEach(r => {
      if (!r.enabled || !r.weekdays.includes(now.getDay()) || r.timeOfDay !== hm) return;
      const k = `${r.id}@${today}`;
      if (fired[k]) return;
      fired[k] = 1;
      if (!Timer.state) notify(REMINDER_TEXTS[Math.floor(Math.random() * REMINDER_TEXTS.length)]);
    });
    localStorage.setItem(FIRED_KEY, JSON.stringify(fired));
  }

  function notify(text) {
    const canNotify = 'Notification' in window && Notification.permission === 'granted';
    if (canNotify && document.visibilityState !== 'visible') {
      const opts = { body: text, icon: 'assets/icon.svg', tag: 'mt-reminder' };
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then(reg => reg.showNotification('Meditation', opts));
      } else {
        try { new Notification('Meditation', opts); } catch (e) { toast(text, 6000); }
      }
    } else {
      toast(text, 6000);
    }
  }

  /* ---------- Sheet & toast ---------- */
  function openSheet({ title, text = '', body = '', actions = [] }) {
    const sh = $('#sheet');
    sh.innerHTML = `<div class="sheet-grip"></div><h2 class="sheet-title" id="sheet-title">${esc(title)}</h2>
      ${text ? `<p class="sheet-text">${esc(text)}</p>` : ''}${body}
      <div class="sheet-actions">${actions.map((a, i) => `<button class="btn-${a.kind || 'ghost'}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>`;
    sh.setAttribute('aria-labelledby', 'sheet-title');
    sh.onclick = e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const a = actions[+b.dataset.i];
      if (a.run && a.run() === false) return;
      closeSheet();
    };
    $('#scrim').classList.add('is-open');
    sh.classList.add('is-open');
    setTimeout(() => { const f = sh.querySelector('input, button'); if (f) f.focus(); }, 60);
  }
  function closeSheet() {
    $('#sheet').classList.remove('is-open');
    $('#scrim').classList.remove('is-open');
  }

  let toastTimer;
  function toast(msg, ms = 2400) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), ms);
  }

  /* ---------- Init ---------- */
  function init() {
    // static icons
    $('#bell').innerHTML = icon('bell');
    $('#minus').innerHTML = icon('minus');
    $('#plus').innerHTML = icon('plus');
    $('#start').innerHTML = `${icon('play')}<span>Meditation starten</span>`;
    $('#stop').innerHTML = icon('stop');
    $('#extend').innerHTML = icon('plus');
    const tabIcons = { home: 'home', stats: 'chart', settings: 'settings' };
    $$('.tab').forEach(t => t.insertAdjacentHTML('afterbegin', icon(tabIcons[t.dataset.go])));
    const ring = $('#ring-prog');
    ring.style.strokeDasharray = String(RING_C);
    ring.style.strokeDashoffset = String(RING_C);

    // events
    $$('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.go)));
    $('#bell').addEventListener('click', () => {
      go('settings');
      const target = $('#reminders');
      $('#settings').scrollTo({ top: target.offsetTop - 70, behavior: 'smooth' });
    });
    $('#presets').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if (b) setSelected(+b.dataset.preset); });
    $('#guide').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) setSelected(+b.dataset.pick); });
    bindStepper($('#minus'), -60);
    bindStepper($('#plus'), 60);
    $('#dial-value').addEventListener('click', openDurationSheet);
    $('#start').addEventListener('click', startSession);
    $('#pause').addEventListener('click', togglePause);
    $('#stop').addEventListener('click', askStop);
    $('#extend').addEventListener('click', () => { Timer.extend(60); updatePauseUI(); tick(); toast('+1 Minute'); });
    $('#done-close').addEventListener('click', () => { $('#done').classList.remove('is-open'); go('home'); });
    $('#scrim').addEventListener('click', closeSheet);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
    $('#settings-body').addEventListener('click', onSettingsClick);
    $('#settings-body').addEventListener('change', onSettingsChange);
    $('#settings-body').addEventListener('input', e => {
      if (e.target.dataset.action === 'volume') $('#vol-val').textContent = `${Math.round(e.target.value * 100)} %`;
    });
    // any touch unlocks audio (needed after a reload during a running session on iOS)
    document.addEventListener('pointerdown', () => Sound.unlock(), { once: true });

    // returning to the app: recompute from timestamps, re-acquire wake lock
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (Timer.state) { tick(); if (Timer.state && Timer.state.status === 'running') requestWake(); }
      renderHome();
    });

    renderHome();

    // resume a meditation that was running before reload
    if (Timer.load()) {
      if (Timer.isFinished()) complete();
      else openSession();
    }

    checkReminders();
    setInterval(checkReminders, 15000);

    const sb = () => { const d = new Date(); $('#sb-time').textContent = `${d.getHours()}:${pad(d.getMinutes())}`; };
    sb(); setInterval(sb, 30000);

    if ('serviceWorker' in navigator && window.isSecureContext && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  init();
})();
