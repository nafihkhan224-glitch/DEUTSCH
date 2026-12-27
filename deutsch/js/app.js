/* ============================================================================
   KLANG — Interactive App Controller
   Views: home · practice (srs/cloze/gender) · input · shadow · patterns · deck
   ============================================================================ */

(function () {
  const DATA = window.KLANG_DATA;
  const ENG = window.KLANG_ENGINE;
  const PULSE = window.KLANG_PULSE || { QUOTES: [], BRIEFINGS: [], LIVE_SOURCES: [], MILESTONE_SPARKS: {} };

  const state = ENG.loadState();

  // Pick fresh quote & briefing indices on every visit
  const daySeed = new Date().getDate() + new Date().getHours();

  const ui = {
    view: 'home',
    practiceMode: 'srs', // 'srs' | 'cloze' | 'gender'
    quoteIdx: PULSE.QUOTES.length ? daySeed % PULSE.QUOTES.length : 0,
    briefIdx: 0,
    wordSpotOffset: 0,
    pulseAllLevels: false,
    pulseShowEn: {},
    sessionQueue: [],
    currentCard: null,
    isRevealed: false,
    clozeFeedback: null,
    clozeInput: '',
    genderChoice: null,
    genderStreak: 0,
    sessionReviewed: 0,
    // Input Lab
    storyId: null,
    showTranslations: false,
    speakingLineIdx: -1,
    storyAnswers: {},
    // Shadowing
    shadowIdx: 0,
    shadowPhase: 'idle', // 'idle' | 'playing' | 'shadowing'
    shadowCountdown: 0,
    shadowAutoLoop: false,
    shadowTimer: null,
    shadowTicker: null,
    shadowListening: false,
    shadowResult: null,
    // Patterns
    patternVariant: {},
    patternAnswers: {},
    // Deck
    deckQuery: '',
    deckFilter: 'all',
    confirmReset: false
  };

  const viewRoot = document.getElementById('viewRoot');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalTitle = document.getElementById('modalTitle');
  const modalEyebrow = document.getElementById('modalEyebrow');
  const modalBody = document.getElementById('modalBody');
  const glossPopover = document.getElementById('glossPopover');
  const toastStack = document.getElementById('toastStack');

  // Inline SVG icons
  const ICON = {
    audio: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
    play: `<svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    stop: `<svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>`,
    mic: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
    plus: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    check: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    trash: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`,
    srs: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    input: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v18h5.5a2.5 2.5 0 0 0 2.5-2.5v-13Z"/></svg>`,
    shadow: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 12h2l2-5 3 10 3-13 3 12 2-4h3"/></svg>`,
    pattern: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="4" width="7" height="6" rx="1.5"/><rect x="8.5" y="14" width="7" height="6" rx="1.5"/><path d="M6.5 10v2h11v-2M12 12v2"/></svg>`,
    arrow: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function maybeCelebrateMilestone() {
    const c = state.stats.todayCount || 0;
    const goal = state.dailyGoal || 15;
    if (c === goal && PULSE.MILESTONE_SPARKS.goal) {
      toast(PULSE.MILESTONE_SPARKS.goal);
    } else if (PULSE.MILESTONE_SPARKS[c]) {
      toast(PULSE.MILESTONE_SPARKS[c]);
    }
  }

  function addPulseVocabToDeck(item, level) {
    const exists = ENG.getAllCards(state).some((c) => c.word.toLowerCase() === item.word.toLowerCase());
    if (exists) {
      toast(`"${item.word}" is already in your deck.`);
      return;
    }
    const isNoun = item.type === 'noun' && (item.article === 'der' || item.article === 'die' || item.article === 'das');
    state.customCards.push({
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      level: level || state.level,
      type: item.type || (isNoun ? 'noun' : 'expr'),
      article: isNoun ? item.article : '',
      word: item.word,
      plural: '',
      ipa: '',
      en: item.en,
      example: '',
      exampleEn: '',
      cloze: '',
      clozeAnswer: item.word,
      tip: item.note || `Added from ${level || state.level} German Pulse.`
    });
    ENG.saveState(state);
    ENG.playTone('ok', state.soundEffects);
    toast(`Added "${isNoun ? `${item.article} ` : ''}${item.word}" to your ${level || state.level} SRS deck!`);
  }

  function speakGerman(text, opts = {}) {
    return ENG.speak(text, {
      rate: opts.rate || state.speechRate || 0.92,
      voiceURI: state.voiceURI,
      onStart: opts.onStart,
      onEnd: opts.onEnd,
      onUnsupported: () => toast('Speech synthesis is unavailable in this browser.')
    });
  }

  function stopMedia() {
    ENG.stopSpeaking();
    clearTimeout(ui.shadowTimer);
    clearInterval(ui.shadowTicker);
    ui.shadowTimer = null;
    ui.shadowTicker = null;
    ui.shadowPhase = 'idle';
    ui.shadowCountdown = 0;
    ui.speakingLineIdx = -1;
  }

  function hideGloss() {
    glossPopover.hidden = true;
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const label = document.getElementById('themeToggleLabel');
    if (label) label.textContent = state.theme === 'dark' ? 'Light Mode' : 'Dark Mode';
  }

  function updateChrome() {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      if (el.classList.contains('brand-lockup') || el.classList.contains('mobile-brand')) return;
      const active = el.getAttribute('data-nav') === ui.view;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    document.querySelectorAll('.level-pill').forEach((btn) => {
      const active = btn.getAttribute('data-level') === state.level;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const ld = DATA.getLevelData(state.level);
    const cap = document.getElementById('levelCaption');
    if (cap) cap.textContent = ld.name;

    const metrics = ENG.getLevelMetrics(state, state.level);
    const dueBadge = document.getElementById('navDueBadge');
    if (dueBadge) {
      const totalReady = metrics.due;
      dueBadge.textContent = totalReady;
      dueBadge.hidden = totalReady <= 0;
    }

    document.getElementById('topStreak').textContent = state.stats.streak || 0;
    document.getElementById('topTodayCount').textContent = state.stats.todayCount || 0;
    document.getElementById('topGoalCount').textContent = state.dailyGoal || 15;
  }

  function genderTag(card) {
    if (card.type === 'noun' && card.article) return card.article;
    if (card.type === 'verb') return 'verb';
    return 'expr';
  }

  function genderLabel(card) {
    if (card.type === 'noun' && card.article) return card.article;
    if (card.type === 'verb') return 'Verb';
    return 'Chunk';
  }

  function setView(view, opts = {}) {
    stopMedia();
    hideGloss();
    ui.view = view;
    if (opts.practiceMode) {
      ui.practiceMode = opts.practiceMode;
      rebuildPracticeQueue(true);
    } else if (view === 'practice') {
      rebuildPracticeQueue(true);
    }
    if (view === 'input') {
      const ld = DATA.getLevelData(state.level);
      if (!ui.storyId || !ld.stories.some((s) => s.id === ui.storyId)) {
        ui.storyId = ld.stories[0]?.id || null;
      }
    }
    if (view === 'shadow') {
      const ld = DATA.getLevelData(state.level);
      if (ui.shadowIdx >= ld.shadowing.length) ui.shadowIdx = 0;
    }
    updateChrome();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setLevel(level) {
    if (!DATA.LEVELS.includes(level) || state.level === level) return;
    stopMedia();
    hideGloss();
    state.level = level;
    ENG.saveState(state);
    ui.storyId = null;
    ui.shadowIdx = 0;
    ui.storyAnswers = {};
    if (ui.view === 'input') {
      ui.storyId = DATA.getLevelData(level).stories[0]?.id || null;
    }
    if (ui.view === 'practice') {
      rebuildPracticeQueue(true);
    }
    updateChrome();
    render();
    toast(`Switched to ${level} · ${DATA.getLevelData(level).name}`);
  }

  function rebuildPracticeQueue(resetStats = false) {
    const q = ENG.buildQueue(state, { mode: ui.practiceMode });
    ui.sessionQueue = q.combined;
    ui.currentCard = ui.sessionQueue[0] || null;
    ui.isRevealed = false;
    ui.clozeFeedback = null;
    ui.clozeInput = '';
    ui.genderChoice = null;
    if (resetStats) ui.sessionReviewed = 0;
  }

  function advancePracticeCard() {
    if (ui.sessionQueue.length > 0) ui.sessionQueue.shift();
    if (ui.sessionQueue.length === 0) {
      const q = ENG.buildQueue(state, { mode: ui.practiceMode });
      ui.sessionQueue = q.combined;
    }
    ui.currentCard = ui.sessionQueue[0] || null;
    ui.isRevealed = false;
    ui.clozeFeedback = null;
    ui.clozeInput = '';
    ui.genderChoice = null;
    updateChrome();
    render();
  }

  // ==========================================================================
  // VIEW 1: HOME / TODAY
  // ==========================================================================
  function renderForgettingCurveSVG(avgEase) {
    // Conceptual Ebbinghaus curve vs SM-2 refresh trajectory
    const easeFactor = Math.max(1.5, Math.min(3.2, avgEase || 2.5));
    const stabilityBoost = (easeFactor - 1.3) * 0.45;
    const w = 520;
    const h = 165;
    const padL = 34;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const toX = (day) => padL + (day / 30) * plotW;
    const toY = (ret) => padT + (1 - ret) * plotH;

    // Without review: R(t) = e^(-t/3.2)
    let passivePts = [];
    for (let d = 0; d <= 30; d += 0.5) {
      passivePts.push(`${toX(d).toFixed(1)},${toY(Math.exp(-d / 3.2)).toFixed(1)}`);
    }

    // With SM-2 reviews at days 1, 4, 11, 22
    const reviewDays = [0, 1, 4, 11, 22];
    const stabilities = [3.2, 6.2 * stabilityBoost + 4, 13 * stabilityBoost + 7, 26 * stabilityBoost + 14, 48 * stabilityBoost + 24];
    let srsPath = '';
    for (let i = 0; i < reviewDays.length; i++) {
      const start = reviewDays[i];
      const end = i < reviewDays.length - 1 ? reviewDays[i + 1] : 30;
      const stab = stabilities[i];
      for (let d = start; d <= end; d += 0.5) {
        const dt = d - start;
        const r = Math.exp(-dt / stab);
        const cmd = d === start && i === 0 ? 'M' : 'L';
        srsPath += `${cmd}${toX(d).toFixed(1)},${toY(r).toFixed(1)} `;
      }
      if (i < reviewDays.length - 1) {
        srsPath += `L${toX(end).toFixed(1)},${toY(1).toFixed(1)} `;
      }
    }

    return `
      <svg class="curve-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Memory retention curve comparing passive forgetting versus SM-2 spaced repetition">
        <defs>
          <linearGradient id="srsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--das)" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="var(--das)" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${toY(0.9)}" x2="${w - padR}" y2="${toY(0.9)}" stroke="var(--border)" stroke-dasharray="4 4"/>
        <line x1="${padL}" y1="${toY(0.5)}" x2="${w - padR}" y2="${toY(0.5)}" stroke="var(--border)" stroke-dasharray="4 4"/>
        <line x1="${padL}" y1="${toY(0.1)}" x2="${w - padR}" y2="${toY(0.1)}" stroke="var(--border)"/>
        <text x="${padL - 8}" y="${toY(0.9) + 4}" text-anchor="end" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">90%</text>
        <text x="${padL - 8}" y="${toY(0.5) + 4}" text-anchor="end" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">50%</text>
        <text x="${padL - 8}" y="${toY(0.1) + 4}" text-anchor="end" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">10%</text>
        <text x="${toX(0)}" y="${h - 6}" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">Day 0</text>
        <text x="${toX(7)}" y="${h - 6}" text-anchor="middle" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">7d</text>
        <text x="${toX(15)}" y="${h - 6}" text-anchor="middle" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">15d</text>
        <text x="${toX(30)}" y="${h - 6}" text-anchor="end" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">30d</text>
        <polyline fill="none" stroke="var(--die)" stroke-opacity="0.72" stroke-width="2" stroke-dasharray="5 4" points="${passivePts.join(' ')}" />
        <path d="${srsPath}" fill="none" stroke="var(--das)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        ${reviewDays.slice(1).map((d) => `<circle cx="${toX(d).toFixed(1)}" cy="${toY(1).toFixed(1)}" r="3.6" fill="var(--das)"/>`).join('')}
      </svg>
    `;
  }

  function renderHome() {
    const ld = DATA.getLevelData(state.level);
    const m = ENG.getLevelMetrics(state, state.level);
    const readyCount = m.due + Math.min(m.fresh, Math.max(0, state.dailyGoal - state.stats.todayCount));
    const goalPct = Math.min(100, Math.round(((state.stats.todayCount || 0) / (state.dailyGoal || 15)) * 100));
    const circ = 2 * Math.PI * 38;
    const offset = circ - (goalPct / 100) * circ;

    const ctaLabel = m.due > 0
      ? `Review ${m.due} due card${m.due === 1 ? '' : 's'}`
      : m.fresh > 0
        ? `Learn ${Math.min(m.fresh, 8)} new ${state.level} cards`
        : `Practice ${state.level} reflex drill`;

    const ctaTarget = m.due > 0 || m.fresh > 0 ? 'srs' : 'gender';
    const quote = PULSE.QUOTES[ui.quoteIdx] || null;
    const levelBriefs = PULSE.BRIEFINGS.filter((b) => b.level === state.level);
    const activeBrief = levelBriefs[ui.briefIdx % Math.max(1, levelBriefs.length)] || PULSE.BRIEFINGS[0];
    const levelVocab = ld.vocab || [];
    const spotCard = levelVocab[(daySeed + ui.wordSpotOffset) % Math.max(1, levelVocab.length)] || null;
    const spotTag = spotCard ? genderTag(spotCard) : 'der';

    viewRoot.innerHTML = `
      ${quote ? `
        <section class="quote-card" aria-label="Daily motivational quote">
          <div class="quote-top">
            <span class="eyebrow" style="margin:0;">Daily Spark · Real Quote</span>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="icon-btn" style="width:32px;height:32px;" id="quoteAudioBtn" title="Listen in German" aria-label="Play quote audio">${ICON.audio}</button>
              <button class="btn btn-ghost btn-sm" id="quoteNextBtn">New Quote</button>
            </div>
          </div>
          <p class="quote-de">„${esc(quote.de)}“</p>
          <p class="quote-en">${esc(quote.en)}</p>
          <div class="quote-foot">
            <span class="quote-author">— ${esc(quote.author)} · ${esc(quote.source)}</span>
            <span class="quote-spark">${esc(quote.spark)}</span>
          </div>
        </section>
      ` : ''}

      <div class="hero-grid">
        <section class="hero-card">
          <div>
            <p class="eyebrow">Level ${esc(ld.code)} · ${esc(ld.name)} · Evidence-Based Flow</p>
            <h1 class="hero-title">Less clutter.<br/>Deeper German memory.</h1>
            <p class="hero-meta">${esc(ld.summary)} Short daily sessions combine spaced repetition, active recall, dual coding, comprehensible input, and shadowing.</p>
          </div>

          <div class="hero-actions">
            <button class="btn btn-primary" data-go-practice="${ctaTarget}">
              ${ICON.play}
              <span>${ctaLabel}</span>
            </button>
            <button class="btn btn-ghost" data-go-practice="gender">
              <span>der / die / das Drill</span>
            </button>
            <button class="btn btn-ghost" data-go-view="input">
              <span>Read ${esc(ld.code)} Story</span>
            </button>
          </div>

          <div class="gender-legend" aria-label="Dual coding noun gender colors">
            <span class="legend-item"><span class="brand-dot dot-der"></span><strong class="text-der">der</strong> masculine</span>
            <span class="legend-item"><span class="brand-dot dot-die"></span><strong class="text-die">die</strong> feminine</span>
            <span class="legend-item"><span class="brand-dot dot-das"></span><strong class="text-das">das</strong> neuter</span>
            <span class="legend-item"><span class="brand-dot dot-amber"></span><strong class="text-verb">verb</strong> action</span>
          </div>
        </section>

        <section class="card ring-card">
          <div>
            <p class="eyebrow">Daily Momentum</p>
            <div class="ring-wrap">
              <svg class="ring-svg" viewBox="0 0 96 96" aria-hidden="true">
                <circle class="ring-track" cx="48" cy="48" r="38"></circle>
                <circle class="ring-fill" cx="48" cy="48" r="38" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
              </svg>
              <div>
                <div class="ring-value">${goalPct}%</div>
                <div class="ring-label">${state.stats.todayCount} of ${state.dailyGoal} reviews today</div>
              </div>
            </div>
          </div>

          <div class="mini-stats-row">
            <div class="mini-stat">
              <div class="mini-stat-val text-der">${m.due}</div>
              <div class="mini-stat-lbl">Due now</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-val text-das">${m.learned}/${m.total}</div>
              <div class="mini-stat-lbl">Started</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-val">${state.stats.totalReviews || 0}</div>
              <div class="mini-stat-lbl">Total reps</div>
            </div>
          </div>
        </section>
      </div>

      <section class="spark-grid" aria-label="Instant learning impulses">
        ${spotCard ? `
          <article class="spark-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="eyebrow" style="margin:0;">Word Impulse · ${esc(spotCard.level)}</span>
              <span class="gender-chip gender-${spotTag}">${esc(genderLabel(spotCard))}</span>
            </div>
            <div class="spark-word">
              ${spotCard.article ? `<span class="text-${spotTag}">${esc(spotCard.article)}</span> ` : ''}${esc(spotCard.word)}
            </div>
            <div style="font-size:0.95rem;color:var(--text-muted);">
              <strong style="color:var(--text);">${esc(spotCard.en)}</strong>
              ${spotCard.plural ? ` · <span class="mono" style="font-size:0.78rem;">${esc(spotCard.plural)}</span>` : ''}
            </div>
            <p class="spark-statement" style="font-size:0.86rem;color:var(--text-muted);">„${esc(spotCard.example)}“</p>
            <div class="spark-actions">
              <button class="btn btn-accent btn-sm" id="spotAudioBtn">${ICON.audio}<span>Hear It</span></button>
              <button class="btn btn-ghost btn-sm" id="spotNextBtn">Next Word</button>
              <button class="btn btn-ghost btn-sm" data-go-practice="srs">Drill Now</button>
            </div>
          </article>
        ` : ''}

        ${activeBrief ? `
          <article class="spark-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="eyebrow" style="margin:0;">German Brief · ${esc(activeBrief.category)}</span>
              <span class="status-pill">${esc(activeBrief.level)} · ${esc(activeBrief.readTime)}</span>
            </div>
            <h3 style="font-size:1.12rem;line-height:1.28;">${esc(activeBrief.headline)}</h3>
            <p class="spark-statement">${esc(activeBrief.statement)}</p>
            <div class="spark-actions">
              <button class="btn btn-accent btn-sm" id="briefAudioBtn">${ICON.audio}<span>Listen</span></button>
              <button class="btn btn-ghost btn-sm" id="briefNextBtn">Next Brief</button>
              <button class="btn btn-ghost btn-sm" data-go-view="pulse">Open Pulse ${ICON.arrow}</button>
            </div>
          </article>
        ` : ''}
      </section>

      <section class="method-grid" aria-label="Core learning methods">
        <button class="method-card" data-go-practice="srs">
          <div class="method-icon gender-der">${ICON.srs}</div>
          <h3>SRS Recall</h3>
          <p>SM-2 active recall cards with live interval scheduling and optional gender hiding.</p>
          <div class="method-foot"><span>${readyCount} queued</span>${ICON.arrow}</div>
        </button>

        <button class="method-card" data-go-view="input">
          <div class="method-icon gender-die">${ICON.input}</div>
          <h3>Input Lab</h3>
          <p>${ld.stories.length} comprehensible ${ld.code} stories with tap-to-gloss definitions and audio.</p>
          <div class="method-foot"><span>i + 1 context</span>${ICON.arrow}</div>
        </button>

        <button class="method-card" data-go-view="shadow">
          <div class="method-icon gender-das">${ICON.shadow}</div>
          <h3>Shadowing</h3>
          <p>Listen, pause, and repeat aloud with rhythm stress cues and optional mic check.</p>
          <div class="method-foot"><span>${ld.shadowing.length} lines</span>${ICON.arrow}</div>
        </button>

        <button class="method-card" data-go-view="patterns">
          <div class="method-icon gender-verb">${ICON.pattern}</div>
          <h3>Patterns</h3>
          <p>Visual German word-order rails (V2, weil, Passive) with instant retrieval checks.</p>
          <div class="method-foot"><span>${ld.patterns.length} decoders</span>${ICON.arrow}</div>
        </button>
      </section>

      <div class="insights-grid">
        <section class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
            <div>
              <p class="eyebrow">Ebbinghaus vs. SM-2</p>
              <h3>Retention Stability Projection</h3>
            </div>
            <span class="status-pill status-mastered">Avg Ease ${m.avgEase.toFixed(2)}×</span>
          </div>
          ${renderForgettingCurveSVG(m.avgEase)}
          <div class="curve-legend">
            <span class="legend-item"><span class="brand-dot dot-das"></span>Spaced reviews (SM-2)</span>
            <span class="legend-item"><span class="brand-dot dot-die"></span>Passive cramming decay</span>
          </div>
        </section>

        <section class="card">
          <p class="eyebrow">CEFR Progression</p>
          <h3 style="margin-bottom:8px;">All Levels</h3>
          ${DATA.LEVELS.map((lvl) => {
            const lm = ENG.getLevelMetrics(state, lvl);
            const info = DATA.getLevelData(lvl);
            return `
              <div class="level-row" data-pick-level="${lvl}" role="button" tabindex="0">
                <div class="level-row-head">
                  <span><strong class="mono">${lvl}</strong> <span style="color:var(--text-dim);">· ${esc(info.name)}</span></span>
                  <span class="mono" style="font-size:0.78rem;color:var(--text-muted);">${lm.learned}/${lm.total}</span>
                </div>
                <div class="progress-bar"><div class="progress-fill" style="width:${lm.progressPct}%"></div></div>
              </div>
            `;
          }).join('')}
        </section>
      </div>
    `;

    viewRoot.querySelectorAll('[data-go-practice]').forEach((el) => {
      el.addEventListener('click', () => setView('practice', { practiceMode: el.getAttribute('data-go-practice') }));
    });
    viewRoot.querySelectorAll('[data-go-view]').forEach((el) => {
      el.addEventListener('click', () => setView(el.getAttribute('data-go-view')));
    });
    viewRoot.querySelectorAll('[data-pick-level]').forEach((el) => {
      el.addEventListener('click', () => setLevel(el.getAttribute('data-pick-level')));
    });

    const quoteAudioBtn = document.getElementById('quoteAudioBtn');
    if (quoteAudioBtn && quote) quoteAudioBtn.addEventListener('click', () => speakGerman(quote.de));
    const quoteNextBtn = document.getElementById('quoteNextBtn');
    if (quoteNextBtn) {
      quoteNextBtn.addEventListener('click', () => {
        ui.quoteIdx = (ui.quoteIdx + 1) % Math.max(1, PULSE.QUOTES.length);
        ENG.playTone('tap', state.soundEffects);
        render();
      });
    }

    const spotAudioBtn = document.getElementById('spotAudioBtn');
    if (spotAudioBtn && spotCard) {
      const txt = spotCard.article ? `${spotCard.article} ${spotCard.word}. ${spotCard.example}` : `${spotCard.word}. ${spotCard.example}`;
      spotAudioBtn.addEventListener('click', () => speakGerman(txt));
    }
    const spotNextBtn = document.getElementById('spotNextBtn');
    if (spotNextBtn) {
      spotNextBtn.addEventListener('click', () => {
        ui.wordSpotOffset += 1;
        ENG.playTone('tap', state.soundEffects);
        render();
      });
    }

    const briefAudioBtn = document.getElementById('briefAudioBtn');
    if (briefAudioBtn && activeBrief) briefAudioBtn.addEventListener('click', () => speakGerman(activeBrief.statement));
    const briefNextBtn = document.getElementById('briefNextBtn');
    if (briefNextBtn) {
      briefNextBtn.addEventListener('click', () => {
        ui.briefIdx += 1;
        ENG.playTone('tap', state.soundEffects);
        render();
      });
    }
  }

  // ==========================================================================
  // VIEW 2: PRACTICE STUDIO (SRS FLASHCARDS · CLOZE · GENDER REFLEX)
  // ==========================================================================
  function renderPractice() {
    const qInfo = ENG.buildQueue(state, { mode: ui.practiceMode });
    const card = ui.currentCard;

    let stageHTML = '';
    if (!card) {
      stageHTML = `
        <div class="card empty-state">
          <p class="eyebrow">All Caught Up</p>
          <h2>No cards in this queue right now.</h2>
          <p style="color:var(--text-muted);max-width:42ch;margin:0;">Switch levels, enable Interleaving to mix earlier levels, or add custom vocabulary inside the Input Lab or Deck.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
            <button class="btn btn-primary" data-go-view="input">Explore Input Lab</button>
            <button class="btn btn-ghost" data-go-view="deck">Open Deck</button>
          </div>
        </div>
      `;
    } else if (ui.practiceMode === 'srs') {
      stageHTML = renderFlashcardStage(card, qInfo);
    } else if (ui.practiceMode === 'cloze') {
      stageHTML = renderClozeStage(card, qInfo);
    } else {
      stageHTML = renderGenderStage(card, qInfo);
    }

    viewRoot.innerHTML = `
      <div class="practice-controls">
        <div class="segmented" role="tablist" aria-label="Practice mode">
          <button class="seg-btn ${ui.practiceMode === 'srs' ? 'is-active' : ''}" data-pmode="srs">Flashcards (SM-2)</button>
          <button class="seg-btn ${ui.practiceMode === 'cloze' ? 'is-active' : ''}" data-pmode="cloze">Cloze Recall</button>
          <button class="seg-btn ${ui.practiceMode === 'gender' ? 'is-active' : ''}" data-pmode="gender">der / die / das</button>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          ${ui.practiceMode === 'srs' ? `
            <button class="toggle-chip ${state.colorHints ? 'is-on' : ''}" id="toggleColorHintBtn" title="Hide or show gender colors before revealing the answer">
              <span>${state.colorHints ? 'Gender colors: On' : 'Gender colors: Blind'}</span>
            </button>
          ` : ''}
          <button class="toggle-chip ${state.interleave ? 'is-on' : ''}" id="toggleInterleaveBtn" title="Mix cards from earlier CEFR levels to build discrimination">
            <span>${state.interleave ? `Interleave: A1–${state.level}` : `Only ${state.level}`}</span>
          </button>
        </div>
      </div>

      <div class="practice-stage">
        ${stageHTML}
      </div>
    `;

    viewRoot.querySelectorAll('[data-pmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.practiceMode = btn.getAttribute('data-pmode');
        rebuildPracticeQueue(false);
        render();
      });
    });

    const colorBtn = document.getElementById('toggleColorHintBtn');
    if (colorBtn) {
      colorBtn.addEventListener('click', () => {
        state.colorHints = !state.colorHints;
        ENG.saveState(state);
        render();
      });
    }

    const interleaveBtn = document.getElementById('toggleInterleaveBtn');
    if (interleaveBtn) {
      interleaveBtn.addEventListener('click', () => {
        state.interleave = !state.interleave;
        ENG.saveState(state);
        rebuildPracticeQueue(false);
        render();
        toast(state.interleave ? `Interleaving active (A1–${state.level})` : `Focused on ${state.level} only`);
      });
    }

    viewRoot.querySelectorAll('[data-go-view]').forEach((el) => {
      el.addEventListener('click', () => setView(el.getAttribute('data-go-view')));
    });

    bindPracticeEvents(card);
  }

  function renderFlashcardStage(card, qInfo) {
    const tag = genderTag(card);
    const showTint = ui.isRevealed || state.colorHints;
    const tintClass = showTint ? `tint-${tag}` : '';
    const progress = ENG.getCardProgress(state, card.id);
    const status = ENG.getCardStatus(progress);
    const preview = [1, 2, 3, 4].map((q) => ENG.formatInterval(ENG.computeSM2(progress, q).interval));

    const speakText = card.type === 'noun' && card.article ? `${card.article} ${card.word}` : card.word;

    return `
      <div class="flashcard-shell ${tintClass}">
        <div class="card-top">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="status-pill">${esc(card.level)}</span>
            <span class="status-pill ${status === 'mastered' ? 'status-mastered' : status === 'due' ? 'status-review' : ''}">${esc(status)}</span>
            ${showTint ? `<span class="gender-chip gender-${tag}">${esc(genderLabel(card))}</span>` : `<span class="status-pill">Recall gender + meaning</span>`}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="mono" style="font-size:0.75rem;color:var(--text-dim);">${qInfo.due.length} due · ${qInfo.fresh.length} new</span>
            <button class="icon-btn" id="speakWordBtn" title="Listen (R)" aria-label="Pronounce word">${ICON.audio}</button>
          </div>
        </div>

        <div class="card-body-center">
          <div class="card-word">
            ${ui.isRevealed && card.article ? `<span class="card-article text-${tag}">${esc(card.article)}</span>` : ''}${esc(card.word)}
          </div>
          ${state.showIPA && card.ipa ? `<div class="card-ipa">${esc(card.ipa)}</div>` : ''}
          ${!ui.isRevealed ? `<div class="card-hint-line">Retrieve the ${card.type === 'noun' ? 'article, ' : ''}meaning, and one sentence before flipping.</div>` : ''}
        </div>

        ${ui.isRevealed ? `
          <div class="card-answer-panel">
            <div>
              <div class="answer-meaning">${esc(card.en)}</div>
              ${card.plural ? `<div class="answer-plural">${esc(card.plural)}</div>` : ''}
            </div>
            ${card.example ? `
              <div class="example-box">
                <div>
                  <p class="example-de">${esc(card.example)}</p>
                  <p class="example-en">${esc(card.exampleEn || '')}</p>
                </div>
                <button class="icon-btn" id="speakExampleBtn" aria-label="Play example sentence">${ICON.audio}</button>
              </div>
            ` : ''}
            ${card.tip ? `<div class="tip-line">${esc(card.tip)}</div>` : ''}
          </div>
        ` : `
          <div style="display:flex;justify-content:center;">
            <button class="btn btn-primary" id="revealBtn" style="min-width:210px;">
              <span>Show Answer</span>
              <span class="kbd" style="background:rgba(128,128,128,0.18);border-color:transparent;color:inherit;">Space</span>
            </button>
          </div>
        `}
      </div>

      ${ui.isRevealed ? `
        <div class="rating-row" role="group" aria-label="Rate your recall">
          <button class="rate-btn rate-again" data-rate="1"><strong>Again <span class="kbd">1</span></strong><span>${preview[0]}</span></button>
          <button class="rate-btn rate-hard" data-rate="2"><strong>Hard <span class="kbd">2</span></strong><span>${preview[1]}</span></button>
          <button class="rate-btn rate-good" data-rate="3"><strong>Good <span class="kbd">3</span></strong><span>${preview[2]}</span></button>
          <button class="rate-btn rate-easy" data-rate="4"><strong>Easy <span class="kbd">4</span></strong><span>${preview[3]}</span></button>
        </div>
      ` : `
        <div class="session-hints">
          <span class="hint-pair"><span class="kbd">Space</span> Reveal</span>
          <span class="hint-pair"><span class="kbd">R</span> Replay Audio</span>
          <span class="hint-pair"><span class="kbd">1–4</span> Grade SM-2</span>
        </div>
      `}
      <span id="hiddenSpeakText" data-text="${esc(speakText)}" hidden></span>
    `;
  }

  function renderClozeStage(card, qInfo) {
    const tag = genderTag(card);
    const parts = (card.cloze || '____').split('____');
    const filled = ui.clozeFeedback
      ? `<span class="cloze-blank" style="color:var(--das);border-color:var(--das);">${esc(card.clozeAnswer)}</span>`
      : `<span class="cloze-blank">?</span>`;
    const renderedSentence = `${esc(parts[0] || '')}${filled}${esc(parts[1] || '')}`;

    return `
      <div class="flashcard-shell ${ui.clozeFeedback ? `tint-${tag}` : ''}">
        <div class="card-top">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="status-pill">${esc(card.level)}</span>
            <span class="status-pill">Contextual Recall</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="mono" style="font-size:0.75rem;color:var(--text-dim);">${qInfo.due.length + qInfo.fresh.length} in deck</span>
            <button class="icon-btn" id="speakExampleBtn" aria-label="Hear full sentence" title="Listen (R)">${ICON.audio}</button>
          </div>
        </div>

        <div class="card-body-center" style="gap:16px;">
          <p class="eyebrow" style="margin:0;">Hint: ${esc(card.en)}</p>
          <div class="cloze-sentence">${renderedSentence}</div>

          ${!ui.clozeFeedback ? `
            <form class="cloze-form" id="clozeForm" autocomplete="off">
              <div class="cloze-input-row">
                <input class="text-input" id="clozeInput" type="text" placeholder="Type the missing word…" value="${esc(ui.clozeInput)}" autocapitalize="off" spellcheck="false" />
                <button class="btn btn-primary" type="submit">Check</button>
              </div>
              <div class="umlaut-bar" aria-label="German special characters">
                ${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((ch) => `<button type="button" class="umlaut-key" data-insert="${ch}">${ch}</button>`).join('')}
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="clozeRevealBtn">Show Answer</button>
            </form>
          ` : `
            <div class="feedback-banner ${ui.clozeFeedback.kind === 'ok' ? 'feedback-ok' : ui.clozeFeedback.kind === 'warn' ? 'feedback-warn' : 'feedback-err'}">
              ${esc(ui.clozeFeedback.msg)}
            </div>
            <div style="color:var(--text-muted);font-size:0.88rem;">${esc(card.exampleEn || '')}</div>
            ${card.tip ? `<div class="tip-line" style="text-align:left;width:100%;">${esc(card.tip)}</div>` : ''}
            <button class="btn btn-primary" id="clozeNextBtn">Next Card ${ICON.arrow}</button>
          `}
        </div>
      </div>
    `;
  }

  function renderGenderStage(card) {
    const tag = card.article;
    const chosen = ui.genderChoice;
    const isCorrect = chosen && chosen === tag;
    const mnemonic = DATA.getGenderHint(card);

    return `
      <div class="flashcard-shell ${chosen ? `tint-${tag}` : ''}">
        <div class="card-top">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="status-pill">${esc(card.level)}</span>
            <span class="status-pill">Dual Coding Reflex</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="mono" style="font-size:0.78rem;color:var(--das);">Streak ${ui.genderStreak}</span>
            <button class="icon-btn" id="speakWordBtn" title="Listen (R)" aria-label="Pronounce noun">${ICON.audio}</button>
          </div>
        </div>

        <div class="card-body-center">
          <div class="card-word">
            ${chosen ? `<span class="card-article text-${tag}">${esc(tag)}</span>` : `<span style="color:var(--text-dim);margin-right:0.18em;">___</span>`}${esc(card.word)}
          </div>
          <div class="card-hint-line" style="font-size:1rem;">${esc(card.en)}</div>
          ${chosen ? `
            <div class="feedback-banner ${isCorrect ? 'feedback-ok' : 'feedback-err'}" style="margin-top:10px;max-width:460px;">
              <strong>${isCorrect ? 'Exact match!' : `It’s ${tag} ${card.word}.`}</strong> ${esc(mnemonic)}
            </div>
          ` : ''}
        </div>

        ${chosen ? `
          <div style="display:flex;justify-content:center;">
            <button class="btn btn-primary" id="genderNextBtn">Next Noun ${ICON.arrow}</button>
          </div>
        ` : `<div style="text-align:center;font-size:0.8rem;color:var(--text-dim);">Choose fast — instinct builds subconscious article memory.</div>`}
      </div>

      <div class="reflex-buttons" role="group" aria-label="Select noun gender">
        ${['der', 'die', 'das'].map((art, i) => {
          let cls = `reflex-btn reflex-${art}`;
          if (chosen) {
            if (art === tag) cls += ' is-correct';
            else cls += ' is-wrong';
          }
          return `<button class="${cls}" data-gender="${art}" ${chosen ? 'disabled' : ''}>${art} <span class="kbd" style="vertical-align:middle;margin-left:4px;">${i + 1}</span></button>`;
        }).join('')}
      </div>
    `;
  }

  function bindPracticeEvents(card) {
    if (!card) return;
    const speakText = card.type === 'noun' && card.article ? `${card.article} ${card.word}` : card.word;

    const speakWordBtn = document.getElementById('speakWordBtn');
    if (speakWordBtn) speakWordBtn.addEventListener('click', () => speakGerman(speakText));

    const speakExBtn = document.getElementById('speakExampleBtn');
    if (speakExBtn) speakExBtn.addEventListener('click', () => speakGerman(card.example || speakText));

    const revealBtn = document.getElementById('revealBtn');
    if (revealBtn) {
      revealBtn.addEventListener('click', () => {
        ui.isRevealed = true;
        render();
      });
    }

    viewRoot.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Number(btn.getAttribute('data-rate'));
        ENG.recordReview(state, card.id, q);
        ENG.playTone(q === 1 ? 'err' : 'ok', state.soundEffects);
        ui.sessionReviewed += 1;
        maybeCelebrateMilestone();
        advancePracticeCard();
      });
    });

    // Cloze handlers
    const clozeInput = document.getElementById('clozeInput');
    if (clozeInput) {
      clozeInput.focus();
      clozeInput.addEventListener('input', (e) => { ui.clozeInput = e.target.value; });
    }
    viewRoot.querySelectorAll('[data-insert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!clozeInput) return;
        const ch = btn.getAttribute('data-insert');
        const start = clozeInput.selectionStart ?? clozeInput.value.length;
        const end = clozeInput.selectionEnd ?? clozeInput.value.length;
        clozeInput.value = clozeInput.value.slice(0, start) + ch + clozeInput.value.slice(end);
        ui.clozeInput = clozeInput.value;
        clozeInput.focus();
        clozeInput.setSelectionRange(start + ch.length, start + ch.length);
      });
    });

    const clozeForm = document.getElementById('clozeForm');
    if (clozeForm) {
      clozeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = ENG.evaluateCloze(ui.clozeInput, card.clozeAnswer);
        if (res.result === 'empty') return;
        if (res.result === 'exact') {
          ui.clozeFeedback = { kind: 'ok', msg: `Spot on: "${card.clozeAnswer}". Scheduled via SM-2.` };
          ENG.recordReview(state, card.id, 3);
          ENG.playTone('ok', state.soundEffects);
        } else if (res.result === 'umlaut' || res.result === 'case') {
          ui.clozeFeedback = { kind: 'warn', msg: res.message };
          ENG.recordReview(state, card.id, 2);
          ENG.playTone('ok', state.soundEffects);
        } else {
          ui.clozeFeedback = { kind: 'err', msg: `Answer: "${card.clozeAnswer}" (you wrote "${ui.clozeInput}"). Marked Again.` };
          ENG.recordReview(state, card.id, 1);
          ENG.playTone('err', state.soundEffects);
        }
        updateChrome();
        maybeCelebrateMilestone();
        render();
        speakGerman(card.example || speakText);
      });
    }

    const clozeRevealBtn = document.getElementById('clozeRevealBtn');
    if (clozeRevealBtn) {
      clozeRevealBtn.addEventListener('click', () => {
        ui.clozeFeedback = { kind: 'err', msg: `Answer: "${card.clozeAnswer}". Added back into review queue.` };
        ENG.recordReview(state, card.id, 1);
        updateChrome();
        render();
      });
    }

    const clozeNextBtn = document.getElementById('clozeNextBtn');
    if (clozeNextBtn) clozeNextBtn.addEventListener('click', advancePracticeCard);

    // Gender Reflex handlers
    viewRoot.querySelectorAll('[data-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const guess = btn.getAttribute('data-gender');
        ui.genderChoice = guess;
        const ok = guess === card.article;
        if (ok) {
          ui.genderStreak += 1;
          ENG.recordReview(state, card.id, 3);
          ENG.playTone('ok', state.soundEffects);
        } else {
          ui.genderStreak = 0;
          ENG.recordReview(state, card.id, 1);
          ENG.playTone('err', state.soundEffects);
        }
        updateChrome();
        maybeCelebrateMilestone();
        render();
        speakGerman(`${card.article} ${card.word}`);
      });
    });

    const genderNextBtn = document.getElementById('genderNextBtn');
    if (genderNextBtn) genderNextBtn.addEventListener('click', advancePracticeCard);
  }

  // ==========================================================================
  // VIEW 3: INPUT LAB (COMPREHENSIBLE INPUT i+1)
  // ==========================================================================
  function tokenizeLine(text, story) {
    const gloss = story.glossary || {};
    const tokens = text.split(/(\s+)/);
    return tokens.map((tok) => {
      if (/^\s+$/.test(tok)) return tok;
      const bare = tok.replace(/^[^a-zA-ZäöüÄÖÜß]+|[^a-zA-ZäöüÄÖÜß]+$/g, '');
      const key = bare.toLowerCase();
      if (key && gloss[key]) {
        const g = gloss[key];
        const cls = g.gender ? `g-${g.gender}` : '';
        return `<span class="gloss-word ${cls}" data-gloss-key="${esc(key)}" role="button" tabindex="0">${esc(tok)}</span>`;
      }
      return esc(tok);
    }).join('');
  }

  function renderInputLab() {
    const ld = DATA.getLevelData(state.level);
    const stories = ld.stories || [];
    const active = stories.find((s) => s.id === ui.storyId) || stories[0];
    if (active) ui.storyId = active.id;

    viewRoot.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Comprehensible Input · Krashen i+1</p>
          <h1 class="page-title">${esc(ld.code)} Input Lab</h1>
          <p class="page-subtitle">Tap any underlined word for its article color, audio, and grammar note—then add it directly to your SM-2 review deck.</p>
        </div>
      </div>

      <div class="story-grid">
        ${stories.map((s) => `
          <button class="story-select-card ${active && s.id === active.id ? 'is-active' : ''}" data-story="${esc(s.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="eyebrow" style="margin:0;">${esc(s.tag)}</span>
              ${state.storyDone[s.id] ? `<span class="status-pill status-mastered">Done</span>` : ''}
            </div>
            <h3 style="font-size:1.05rem;">${esc(s.title)}</h3>
          </button>
        `).join('')}
      </div>

      ${active ? `
        <article class="story-reader">
          <div class="story-toolbar">
            <div>
              <p class="eyebrow" style="margin:0;">${esc(ld.code)} · ${esc(active.tag)}</p>
              <h2 style="font-size:1.4rem;">${esc(active.title)}</h2>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button class="btn btn-accent btn-sm" id="readStoryAllBtn">
                ${ui.speakingLineIdx >= 0 ? ICON.stop : ICON.play}
                <span>${ui.speakingLineIdx >= 0 ? 'Stop Audio' : 'Read Aloud'}</span>
              </button>
              <button class="toggle-chip ${ui.showTranslations ? 'is-on' : ''}" id="toggleStoryTransBtn">
                <span>${ui.showTranslations ? 'Hide English' : 'Show English'}</span>
              </button>
            </div>
          </div>

          <div class="story-lines">
            ${active.lines.map((line, i) => `
              <div class="story-line ${ui.speakingLineIdx === i ? 'is-speaking' : ''}" data-line-idx="${i}">
                <div class="story-line-main">
                  <div class="story-de">
                    ${line.speaker ? `<span class="story-speaker">${esc(line.speaker)}</span>` : ''}
                    ${tokenizeLine(line.de, active)}
                  </div>
                  <button class="icon-btn" data-speak-line="${i}" aria-label="Play line" title="Listen">${ICON.audio}</button>
                </div>
                ${ui.showTranslations ? `<p class="story-en">${esc(line.en)}</p>` : ''}
              </div>
            `).join('')}
          </div>

          ${active.questions && active.questions.length ? `
            <div class="comp-section">
              <p class="eyebrow">Quick Comprehension Check</p>
              ${active.questions.map((q, qi) => {
                const chosen = ui.storyAnswers[`${active.id}-${qi}`];
                return `
                  <div class="comp-q">
                    <strong>${esc(q.q)}</strong>
                    <div class="comp-options">
                      ${q.opts.map((opt, oi) => {
                        let cls = 'option-btn';
                        if (chosen !== undefined) {
                          if (oi === q.answer) cls += ' is-correct';
                          else if (oi === chosen) cls += ' is-wrong';
                        }
                        return `<button class="${cls}" data-sq="${qi}" data-so="${oi}">${esc(opt)}</button>`;
                      }).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </article>
      ` : ''}
    `;

    viewRoot.querySelectorAll('[data-story]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopMedia();
        hideGloss();
        ui.storyId = btn.getAttribute('data-story');
        render();
      });
    });

    const toggleTrans = document.getElementById('toggleStoryTransBtn');
    if (toggleTrans) {
      toggleTrans.addEventListener('click', () => {
        ui.showTranslations = !ui.showTranslations;
        render();
      });
    }

    const readAllBtn = document.getElementById('readStoryAllBtn');
    if (readAllBtn && active) {
      readAllBtn.addEventListener('click', () => {
        if (ui.speakingLineIdx >= 0) {
          stopMedia();
          render();
          return;
        }
        playStorySequence(active, 0);
      });
    }

    viewRoot.querySelectorAll('[data-speak-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-speak-line'));
        stopMedia();
        ui.speakingLineIdx = idx;
        render();
        speakGerman(active.lines[idx].de, {
          onEnd: () => { ui.speakingLineIdx = -1; render(); }
        });
      });
    });

    viewRoot.querySelectorAll('[data-gloss-key]').forEach((el) => {
      const open = (e) => {
        e.stopPropagation();
        const key = el.getAttribute('data-gloss-key');
        const entry = active.glossary[key];
        if (!entry) return;
        showGlossPopover(el, entry, active);
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(e);
        }
      });
    });

    viewRoot.querySelectorAll('[data-sq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qi = Number(btn.getAttribute('data-sq'));
        const oi = Number(btn.getAttribute('data-so'));
        ui.storyAnswers[`${active.id}-${qi}`] = oi;
        const ok = oi === active.questions[qi].answer;
        ENG.playTone(ok ? 'ok' : 'err', state.soundEffects);
        // Mark story completed once all questions answered accurately
        const allRight = active.questions.every((q, i) => ui.storyAnswers[`${active.id}-${i}`] === q.answer);
        if (allRight) {
          state.storyDone[active.id] = true;
          ENG.saveState(state);
          toast(`Completed "${active.title}"`);
        }
        render();
      });
    });
  }

  function playStorySequence(story, idx) {
    if (ui.view !== 'input' || ui.storyId !== story.id || idx >= story.lines.length) {
      ui.speakingLineIdx = -1;
      if (ui.view === 'input') render();
      return;
    }
    ui.speakingLineIdx = idx;
    render();
    const started = speakGerman(story.lines[idx].de, {
      onEnd: () => {
        if (ui.speakingLineIdx === idx) {
          ui.shadowTimer = setTimeout(() => playStorySequence(story, idx + 1), 380);
        }
      }
    });
    if (!started) {
      ui.speakingLineIdx = -1;
      if (ui.view === 'input') render();
    }
  }

  function showGlossPopover(anchor, entry) {
    const rect = anchor.getBoundingClientRect();
    const g = entry.gender || 'expr';
    const isNoun = g === 'der' || g === 'die' || g === 'das';
    const cleanWord = isNoun ? entry.lemma.replace(/^(der|die|das)\s+/i, '') : entry.lemma;
    const alreadyExists = ENG.getAllCards(state).some((c) => c.word.toLowerCase() === cleanWord.toLowerCase());

    glossPopover.innerHTML = `
      <div class="gloss-head">
        <span class="gender-chip gender-${g}">${esc(g === 'expr' ? 'chunk' : g)}</span>
        <button class="icon-btn" id="glossAudioBtn" style="width:30px;height:30px;" aria-label="Pronounce">${ICON.audio}</button>
      </div>
      <div style="font-family:var(--font-display);font-size:1.22rem;font-weight:700;margin-bottom:2px;">${esc(entry.lemma)}</div>
      <div style="font-weight:600;color:var(--text);margin-bottom:6px;">${esc(entry.en)}</div>
      <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:12px;">${esc(entry.note || '')}</div>
      <button class="btn ${alreadyExists ? 'btn-ghost' : 'btn-primary'} btn-sm" id="glossAddBtn" style="width:100%;" ${alreadyExists ? 'disabled' : ''}>
        ${alreadyExists ? `${ICON.check} Already in Deck` : `${ICON.plus} Add to SRS Deck`}
      </button>
    `;
    glossPopover.hidden = false;

    const top = Math.min(window.innerHeight - 210, Math.max(14, rect.bottom + 8));
    const left = Math.min(window.innerWidth - 316, Math.max(14, rect.left - 20));
    glossPopover.style.top = `${top}px`;
    glossPopover.style.left = `${left}px`;

    document.getElementById('glossAudioBtn').addEventListener('click', () => speakGerman(entry.lemma));
    const addBtn = document.getElementById('glossAddBtn');
    if (addBtn && !alreadyExists) {
      addBtn.addEventListener('click', () => {
        const newCard = {
          id: `custom-${Date.now()}`,
          level: state.level,
          type: isNoun ? 'noun' : g === 'verb' ? 'verb' : 'expr',
          article: isNoun ? g : '',
          word: cleanWord,
          plural: '',
          ipa: '',
          en: entry.en,
          example: '',
          exampleEn: '',
          cloze: '',
          clozeAnswer: cleanWord,
          tip: entry.note || `Added from ${state.level} Input Lab.`
        };
        state.customCards.push(newCard);
        ENG.saveState(state);
        toast(`Added "${entry.lemma}" to your ${state.level} SRS deck.`);
        hideGloss();
      });
    }
  }

  // ==========================================================================
  // VIEW 4: SHADOWING STUDIO
  // ==========================================================================
  function renderShadow() {
    const ld = DATA.getLevelData(state.level);
    const lines = ld.shadowing || [];
    const current = lines[ui.shadowIdx] || lines[0];
    const barDelays = [0, 0.12, 0.24, 0.08, 0.3, 0.16, 0.4, 0.22, 0.06, 0.32, 0.18, 0.28, 0.1, 0.36, 0.2, 0.04, 0.26, 0.14];
    const recSupported = ENG.isRecognitionSupported();

    const phaseLabel = ui.shadowPhase === 'playing'
      ? 'Listen closely to rhythm & melody…'
      : ui.shadowPhase === 'shadowing'
        ? `Repeat aloud now · ${ui.shadowCountdown}s`
        : 'Ready · Listen → Pause → Repeat aloud';

    viewRoot.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Speech Shadowing · Articulatory Memory</p>
          <h1 class="page-title">${esc(ld.code)} Shadow Studio</h1>
          <p class="page-subtitle">Echo native cadence aloud immediately after hearing it. Stressed syllables are capitalized so your rhythm sounds natural.</p>
        </div>
        <button class="toggle-chip ${ui.shadowAutoLoop ? 'is-on' : ''}" id="shadowLoopBtn">
          <span>${ui.shadowAutoLoop ? 'Auto-loop: On' : 'Auto-loop: Off'}</span>
        </button>
      </div>

      <div class="shadow-stage">
        <section class="shadow-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="status-pill">${esc(ld.code)} · Line ${ui.shadowIdx + 1}/${lines.length}</span>
            <span class="shadow-phase-pill ${ui.shadowPhase === 'shadowing' ? 'is-live' : ui.shadowPhase === 'playing' ? 'is-play' : ''}">${esc(phaseLabel)}</span>
            <span class="mono" style="font-size:0.75rem;color:var(--text-dim);">Done ${state.shadowDone[current.id] || 0}×</span>
          </div>

          <div class="waveform ${ui.shadowPhase === 'playing' ? 'is-playing' : ui.shadowPhase === 'shadowing' ? 'is-shadowing' : ''}" aria-hidden="true">
            ${barDelays.map((d) => `<span class="wave-bar" style="animation-delay:${d}s"></span>`).join('')}
          </div>

          <div class="shadow-phrase">${esc(current.de)}</div>
          <div class="shadow-rhythm">${esc(current.rhythm)}</div>
          <div class="shadow-en">${esc(current.en)}</div>

          <div class="shadow-actions">
            <button class="btn btn-primary" id="shadowStartBtn">
              ${ui.shadowPhase !== 'idle' ? ICON.stop : ICON.play}
              <span>${ui.shadowPhase !== 'idle' ? 'Stop' : 'Listen → Shadow'}</span>
            </button>
            <button class="btn btn-ghost" id="shadowSlowBtn">${ICON.audio}<span>0.7× Slow</span></button>
            ${recSupported ? `
              <button class="btn ${ui.shadowListening ? 'btn-accent' : 'btn-ghost'}" id="shadowMicBtn">
                ${ICON.mic}
                <span>${ui.shadowListening ? 'Listening…' : 'Mic Check'}</span>
              </button>
            ` : ''}
            <button class="btn btn-ghost" id="shadowNextBtn">Next ${ICON.arrow}</button>
          </div>

          ${ui.shadowResult ? `
            <div class="feedback-banner ${ui.shadowResult.score >= 70 ? 'feedback-ok' : 'feedback-warn'}" style="margin-top:18px;">
              Heard: "${esc(ui.shadowResult.text)}" · Word match <strong>${ui.shadowResult.score}%</strong>
            </div>
          ` : ''}
        </section>

        <div class="shadow-list">
          ${lines.map((l, idx) => `
            <button class="shadow-item ${idx === ui.shadowIdx ? 'is-active' : ''}" data-shadow-idx="${idx}">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(l.de)}</span>
              ${state.shadowDone[l.id] ? `<span class="status-pill status-mastered">${state.shadowDone[l.id]}×</span>` : `<span class="mono" style="font-size:0.72rem;color:var(--text-dim);">${idx + 1}</span>`}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('shadowLoopBtn').addEventListener('click', () => {
      ui.shadowAutoLoop = !ui.shadowAutoLoop;
      render();
    });

    document.getElementById('shadowStartBtn').addEventListener('click', () => {
      if (ui.shadowPhase !== 'idle') {
        stopMedia();
        render();
        return;
      }
      runShadowCycle(current, lines);
    });

    document.getElementById('shadowSlowBtn').addEventListener('click', () => {
      stopMedia();
      ui.shadowPhase = 'playing';
      render();
      speakGerman(current.de, {
        rate: 0.7,
        onEnd: () => { ui.shadowPhase = 'idle'; if (ui.view === 'shadow') render(); }
      });
    });

    const micBtn = document.getElementById('shadowMicBtn');
    if (micBtn) {
      micBtn.addEventListener('click', () => {
        stopMedia();
        ui.shadowListening = true;
        ui.shadowResult = null;
        render();
        ENG.recognizeGermanOnce({
          onResult: (transcript) => {
            const score = ENG.scoreTranscript(transcript, current.de);
            ui.shadowResult = { text: transcript, score };
            if (score >= 70) {
              state.shadowDone[current.id] = (state.shadowDone[current.id] || 0) + 1;
              ENG.saveState(state);
              ENG.playTone('ok', state.soundEffects);
            }
          },
          onError: () => toast('Microphone check cancelled or unavailable.'),
          onEnd: () => { ui.shadowListening = false; if (ui.view === 'shadow') render(); }
        });
      });
    }

    document.getElementById('shadowNextBtn').addEventListener('click', () => {
      stopMedia();
      ui.shadowIdx = (ui.shadowIdx + 1) % lines.length;
      ui.shadowResult = null;
      render();
    });

    viewRoot.querySelectorAll('[data-shadow-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopMedia();
        ui.shadowIdx = Number(btn.getAttribute('data-shadow-idx'));
        ui.shadowResult = null;
        render();
      });
    });
  }

  function runShadowCycle(line, lines) {
    ui.shadowPhase = 'playing';
    ui.shadowResult = null;
    render();
    const startShadowPause = () => {
      if (ui.view !== 'shadow') return;
      const pauseSec = Math.min(6, Math.max(3, Math.ceil(line.de.split(/\s+/).length * 0.6)));
      ui.shadowPhase = 'shadowing';
      ui.shadowCountdown = pauseSec;
      render();
      ui.shadowTicker = setInterval(() => {
        ui.shadowCountdown -= 1;
        if (ui.shadowCountdown <= 0) {
          clearInterval(ui.shadowTicker);
          ui.shadowTicker = null;
          state.shadowDone[line.id] = (state.shadowDone[line.id] || 0) + 1;
          ENG.saveState(state);
          ui.shadowPhase = 'idle';
          if (ui.shadowAutoLoop && ui.view === 'shadow') {
            ui.shadowIdx = (ui.shadowIdx + 1) % lines.length;
            render();
            ui.shadowTimer = setTimeout(() => runShadowCycle(lines[ui.shadowIdx], lines), 450);
          } else if (ui.view === 'shadow') {
            render();
          }
        } else if (ui.view === 'shadow') {
          render();
        }
      }, 1000);
    };
    const started = speakGerman(line.de, { onEnd: startShadowPause });
    if (!started) startShadowPause();
  }

  // ==========================================================================
  // VIEW 5: PATTERNS (VISUAL GRAMMAR DECODER)
  // ==========================================================================
  function renderPatterns() {
    const ld = DATA.getLevelData(state.level);
    const patterns = ld.patterns || [];

    viewRoot.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Noticing Hypothesis · Schmidt (1990)</p>
          <h1 class="page-title">${esc(ld.code)} Pattern Decoders</h1>
          <p class="page-subtitle">Skip dense textbook walls. Toggle sentence rails to see exactly how German moves verbs, then lock the rule in with one quick check.</p>
        </div>
      </div>

      <div class="pattern-stack">
        ${patterns.map((p) => {
          const vIdx = ui.patternVariant[p.id] || 0;
          const variant = p.variants[vIdx] || p.variants[0];
          const chosen = ui.patternAnswers[p.id];
          const sentence = variant.slots.map((s) => s.word).join(' ');
          return `
            <article class="pattern-card">
              <div class="pattern-head">
                <div>
                  <p class="eyebrow" style="margin:0 0 4px;">${esc(ld.code)} Structure</p>
                  <h2 style="font-size:1.32rem;">${esc(p.title)}</h2>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  ${state.patternDone[p.id] ? `<span class="status-pill status-mastered">Decoded</span>` : ''}
                  <button class="icon-btn" data-speak-pattern="${esc(sentence)}" title="Hear sentence" aria-label="Hear sentence">${ICON.audio}</button>
                </div>
              </div>

              <p class="pattern-rule">${esc(p.rule)}</p>

              <div class="segmented" style="margin-bottom:14px;">
                ${p.variants.map((v, vi) => `
                  <button class="seg-btn ${vi === vIdx ? 'is-active' : ''}" data-pvar="${esc(p.id)}" data-vi="${vi}">${esc(v.label)}</button>
                `).join('')}
              </div>

              <div class="syntax-rail" aria-label="Word order slots">
                ${variant.slots.map((s) => {
                  const kindCls = s.kind === 'verb' ? 'is-verb' : s.kind === 'subject' ? 'is-subject' : s.kind === 'connector' ? 'is-connector' : s.kind === 'end' ? 'is-end' : '';
                  return `
                    <div class="syntax-slot ${kindCls}">
                      <span class="slot-role">${esc(s.role)}</span>
                      <span class="slot-word">${esc(s.word)}</span>
                    </div>
                  `;
                }).join('')}
              </div>

              ${p.quiz ? `
                <div class="pattern-quiz">
                  <strong style="font-size:0.9rem;">${esc(p.quiz.prompt)}</strong>
                  <div class="pattern-quiz-opts">
                    ${p.quiz.options.map((opt, oi) => {
                      let cls = 'option-btn';
                      if (chosen !== undefined) {
                        if (oi === p.quiz.answer) cls += ' is-correct';
                        else if (oi === chosen) cls += ' is-wrong';
                      }
                      return `<button class="${cls}" data-pquiz="${esc(p.id)}" data-oi="${oi}">${esc(opt)}</button>`;
                    }).join('')}
                  </div>
                  ${chosen !== undefined ? `
                    <div style="margin-top:10px;font-size:0.82rem;color:var(--text-muted);">${esc(p.quiz.explanation)}</div>
                  ` : ''}
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;

    viewRoot.querySelectorAll('[data-pvar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.patternVariant[btn.getAttribute('data-pvar')] = Number(btn.getAttribute('data-vi'));
        render();
      });
    });

    viewRoot.querySelectorAll('[data-speak-pattern]').forEach((btn) => {
      btn.addEventListener('click', () => speakGerman(btn.getAttribute('data-speak-pattern')));
    });

    viewRoot.querySelectorAll('[data-pquiz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-pquiz');
        const oi = Number(btn.getAttribute('data-oi'));
        const pat = patterns.find((x) => x.id === pid);
        ui.patternAnswers[pid] = oi;
        const ok = oi === pat.quiz.answer;
        ENG.playTone(ok ? 'ok' : 'err', state.soundEffects);
        if (ok) {
          state.patternDone[pid] = true;
          ENG.saveState(state);
        }
        render();
      });
    });
  }

  // ==========================================================================
  // VIEW 6: DECK & VOCABULARY BROWSER
  // ==========================================================================
  function renderDeck() {
    const cards = ENG.getLevelCards(state, state.level);
    const q = ui.deckQuery.trim().toLowerCase();

    const filtered = cards.filter((c) => {
      const p = ENG.getCardProgress(state, c.id);
      const st = ENG.getCardStatus(p);
      if (ui.deckFilter !== 'all' && st !== ui.deckFilter) return false;
      if (!q) return true;
      return `${c.article} ${c.word} ${c.en}`.toLowerCase().includes(q);
    });

    viewRoot.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Personal Spaced Deck · ${cards.length} Cards</p>
          <h1 class="page-title">${esc(state.level)} Vocabulary Deck</h1>
          <p class="page-subtitle">Browse every word in ${esc(state.level)}, check SM-2 intervals, or add your own custom cards from everyday life.</p>
        </div>
        <button class="btn btn-primary" id="openAddCardBtn">${ICON.plus}<span>Add Card</span></button>
      </div>

      <div class="deck-toolbar">
        <div class="search-wrap">
          <input class="text-input" id="deckSearchInput" type="search" placeholder="Search German or English…" value="${esc(ui.deckQuery)}" />
        </div>
        <div class="segmented" role="tablist" aria-label="Filter cards by status">
          ${[['all', 'All'], ['new', 'New'], ['due', 'Due'], ['review', 'Review'], ['mastered', 'Mastered']].map(([k, lbl]) => `
            <button class="seg-btn ${ui.deckFilter === k ? 'is-active' : ''}" data-dfilter="${k}">${lbl}</button>
          `).join('')}
        </div>
      </div>

      <div class="deck-table-wrap">
        <div class="deck-row deck-row-head">
          <span>Type</span>
          <span>German</span>
          <span class="deck-col-hide">English</span>
          <span class="deck-col-hide">Status</span>
          <span style="text-align:right;">Audio</span>
        </div>
        ${filtered.length ? filtered.map((c) => {
          const p = ENG.getCardProgress(state, c.id);
          const st = ENG.getCardStatus(p);
          const tag = genderTag(c);
          const isCustom = String(c.id).startsWith('custom-');
          const speakStr = c.type === 'noun' && c.article ? `${c.article} ${c.word}` : c.word;
          return `
            <div class="deck-row">
              <span><span class="gender-chip gender-${tag}">${esc(genderLabel(c))}</span></span>
              <div>
                <strong>${c.article ? `<span class="text-${tag}">${esc(c.article)}</span> ` : ''}${esc(c.word)}</strong>
                ${c.plural ? `<div style="font-size:0.74rem;color:var(--text-dim);">${esc(c.plural)}</div>` : ''}
              </div>
              <span class="deck-col-hide" style="color:var(--text-muted);">${esc(c.en)}</span>
              <span class="deck-col-hide">
                <span class="status-pill ${st === 'mastered' ? 'status-mastered' : st === 'review' ? 'status-review' : st === 'due' ? 'status-learning' : ''}">
                  ${esc(st)}${p.interval > 0 ? ` · ${ENG.formatInterval(p.interval)}` : ''}
                </span>
              </span>
              <div style="display:flex;justify-content:flex-end;gap:6px;">
                <button class="icon-btn" style="width:32px;height:32px;" data-deck-speak="${esc(speakStr)}" aria-label="Pronounce ${esc(c.word)}">${ICON.audio}</button>
                ${isCustom ? `<button class="icon-btn" style="width:32px;height:32px;color:var(--die);" data-deck-del="${esc(c.id)}" aria-label="Delete custom card">${ICON.trash}</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : `<div class="empty-state"><p style="color:var(--text-muted);margin:0;">No matching cards.</p></div>`}
      </div>
    `;

    document.getElementById('openAddCardBtn').addEventListener('click', openAddCardModal);

    const search = document.getElementById('deckSearchInput');
    search.addEventListener('input', (e) => {
      ui.deckQuery = e.target.value;
      render();
      const restored = document.getElementById('deckSearchInput');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(ui.deckQuery.length, ui.deckQuery.length);
      }
    });

    viewRoot.querySelectorAll('[data-dfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.deckFilter = btn.getAttribute('data-dfilter');
        render();
      });
    });

    viewRoot.querySelectorAll('[data-deck-speak]').forEach((btn) => {
      btn.addEventListener('click', () => speakGerman(btn.getAttribute('data-deck-speak')));
    });

    viewRoot.querySelectorAll('[data-deck-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-deck-del');
        state.customCards = state.customCards.filter((c) => c.id !== id);
        delete state.cards[id];
        ENG.saveState(state);
        updateChrome();
        render();
        toast('Custom card removed.');
      });
    });
  }

  // ==========================================================================
  // MODALS: SCIENCE · SETTINGS · ADD CARD
  // ==========================================================================
  function openModal(eyebrow, title, html) {
    modalEyebrow.textContent = eyebrow;
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.hidden = false;
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    ui.confirmReset = false;
  }

  function openScienceModal() {
    openModal(
      'Evidence-Based Architecture',
      'Why Klang Works',
      `
        <p style="color:var(--text-muted);font-size:0.9rem;margin-top:0;">Every interaction in Klang is intentionally minimal—no bloated gamification, just five well-replicated mechanisms from cognitive science.</p>
        ${DATA.SCIENCE_PRINCIPLES.map((s) => `
          <div class="science-item">
            <h4>${esc(s.title)}</h4>
            <p>${esc(s.body)}</p>
            <div class="science-cite">${esc(s.cite)}</div>
          </div>
        `).join('')}
      `
    );
  }

  function openSettingsModal() {
    const voices = ENG.listGermanVoices();
    const voiceOpts = voices.length
      ? `<option value="">Auto (Best German voice)</option>` + voices.map((v) => `<option value="${esc(v.voiceURI)}" ${state.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')
      : `<option value="">No local German voice detected (browser default)</option>`;

    openModal(
      'Preferences & Backup',
      'Studio Settings',
      `
        <div class="setting-row">
          <div><strong>Daily review goal</strong><div style="font-size:0.8rem;color:var(--text-muted);">Recommended sweet spot: 15–25 focused cards/day</div></div>
          <input class="text-input mono" id="setDailyGoal" type="number" min="5" max="100" value="${state.dailyGoal}" style="width:88px;text-align:center;" />
        </div>
        <div class="setting-row">
          <div><strong>German speech speed</strong><div style="font-size:0.8rem;color:var(--text-muted);"><span id="rateVal">${state.speechRate.toFixed(2)}×</span> playback rate</div></div>
          <input id="setSpeechRate" type="range" min="0.65" max="1.2" step="0.05" value="${state.speechRate}" style="width:140px;" />
        </div>
        <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div><strong>Voice</strong><div style="font-size:0.8rem;color:var(--text-muted);">Uses your browser’s built-in German speech engine</div></div>
          <div style="display:flex;gap:8px;">
            <select class="select-input" id="setVoice">${voiceOpts}</select>
            <button class="btn btn-ghost btn-sm" id="testVoiceBtn">Test</button>
          </div>
        </div>
        <div class="setting-row">
          <div><strong>Show IPA phonetics</strong><div style="font-size:0.8rem;color:var(--text-muted);">Displays pronunciation notation on flashcards</div></div>
          <button class="toggle-chip ${state.showIPA ? 'is-on' : ''}" id="setIPA">${state.showIPA ? 'On' : 'Off'}</button>
        </div>
        <div class="setting-row">
          <div><strong>Subtle audio chimes</strong><div style="font-size:0.8rem;color:var(--text-muted);">Soft feedback tones during active recall</div></div>
          <button class="toggle-chip ${state.soundEffects ? 'is-on' : ''}" id="setSFX">${state.soundEffects ? 'On' : 'Off'}</button>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
          <button class="btn btn-ghost btn-sm" id="exportBtn">Export JSON Backup</button>
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
            Import Backup
            <input type="file" id="importInput" accept="application/json" hidden />
          </label>
          <button class="btn btn-danger btn-sm" id="resetBtn" style="margin-left:auto;">${ui.confirmReset ? 'Click again to erase all' : 'Reset Progress'}</button>
        </div>
      `
    );

    document.getElementById('setDailyGoal').addEventListener('change', (e) => {
      const val = Math.max(5, Math.min(100, Number(e.target.value) || 15));
      state.dailyGoal = val;
      ENG.saveState(state);
      updateChrome();
      if (ui.view === 'home') render();
    });

    const rateSlider = document.getElementById('setSpeechRate');
    rateSlider.addEventListener('input', (e) => {
      state.speechRate = Number(e.target.value);
      document.getElementById('rateVal').textContent = `${state.speechRate.toFixed(2)}×`;
      ENG.saveState(state);
    });

    document.getElementById('setVoice').addEventListener('change', (e) => {
      state.voiceURI = e.target.value;
      ENG.saveState(state);
    });

    document.getElementById('testVoiceBtn').addEventListener('click', () => {
      speakGerman('Willkommen bei Klang. Klarheit durch Wiederholung.');
    });

    document.getElementById('setIPA').addEventListener('click', () => {
      state.showIPA = !state.showIPA;
      ENG.saveState(state);
      openSettingsModal();
      render();
    });

    document.getElementById('setSFX').addEventListener('click', () => {
      state.soundEffects = !state.soundEffects;
      ENG.saveState(state);
      openSettingsModal();
    });

    document.getElementById('exportBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `klang-backup-${ENG.todayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('Backup exported.');
    });

    document.getElementById('importInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || typeof parsed !== 'object') throw new Error('Invalid');
          localStorage.setItem(ENG.STORAGE_KEY, JSON.stringify(parsed));
          window.location.reload();
        } catch (err) {
          toast('Invalid backup JSON file.');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      if (!ui.confirmReset) {
        ui.confirmReset = true;
        openSettingsModal();
        return;
      }
      localStorage.removeItem(ENG.STORAGE_KEY);
      window.location.reload();
    });
  }

  function openAddCardModal() {
    openModal(
      `Add to ${state.level} Deck`,
      'Create Custom Card',
      `
        <form id="addCardForm">
          <div class="form-grid">
            <div class="form-field">
              <label for="ncType">Category</label>
              <select class="select-input" id="ncType">
                <option value="der">Noun · der (masculine)</option>
                <option value="die">Noun · die (feminine)</option>
                <option value="das">Noun · das (neuter)</option>
                <option value="verb">Verb</option>
                <option value="expr">Phrase / Expression</option>
              </select>
            </div>
            <div class="form-field">
              <label for="ncLevel">CEFR Level</label>
              <select class="select-input" id="ncLevel">
                ${DATA.LEVELS.map((l) => `<option value="${l}" ${l === state.level ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label for="ncWord">German word (without article)</label>
              <input class="text-input" id="ncWord" placeholder="e.g. Freiheit" required />
            </div>
            <div class="form-field">
              <label for="ncEn">English meaning</label>
              <input class="text-input" id="ncEn" placeholder="e.g. freedom" required />
            </div>
          </div>
          <div class="form-field">
            <label for="ncEx">Example sentence (optional)</label>
            <input class="text-input" id="ncEx" placeholder="e.g. Freiheit bedeutet Verantwortung." />
          </div>
          <div class="form-field">
            <label for="ncTip">Memory note / plural (optional)</label>
            <input class="text-input" id="ncTip" placeholder="e.g. -heit → always feminine (die)" />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;">
            <button type="button" class="btn btn-ghost" id="cancelAddCard">Cancel</button>
            <button type="submit" class="btn btn-primary">Add to SRS Deck</button>
          </div>
        </form>
      `
    );

    document.getElementById('cancelAddCard').addEventListener('click', closeModal);
    document.getElementById('addCardForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const cat = document.getElementById('ncType').value;
      const lvl = document.getElementById('ncLevel').value;
      const word = document.getElementById('ncWord').value.trim();
      const en = document.getElementById('ncEn').value.trim();
      const ex = document.getElementById('ncEx').value.trim();
      const tip = document.getElementById('ncTip').value.trim();
      if (!word || !en) return;
      const isNoun = cat === 'der' || cat === 'die' || cat === 'das';
      state.customCards.push({
        id: `custom-${Date.now()}`,
        level: lvl,
        type: isNoun ? 'noun' : cat,
        article: isNoun ? cat : '',
        word,
        plural: '',
        ipa: '',
        en,
        example: ex,
        exampleEn: '',
        cloze: ex && ex.includes(word) ? ex.replace(word, '____') : '',
        clozeAnswer: word,
        tip
      });
      ENG.saveState(state);
      closeModal();
      updateChrome();
      render();
      toast(`Added "${isNoun ? `${cat} ` : ''}${word}" to ${lvl}.`);
    });
  }

  // ==========================================================================
  // VIEW: PULSE (REAL QUOTES · GERMAN NEWS BRIEFINGS · LIVE NEWS LINKS)
  // ==========================================================================
  function renderPulse() {
    const quote = PULSE.QUOTES[ui.quoteIdx] || null;
    const briefs = ui.pulseAllLevels
      ? PULSE.BRIEFINGS
      : PULSE.BRIEFINGS.filter((b) => b.level === state.level);

    viewRoot.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Motivation & DACH Real-World Pulse</p>
          <h1 class="page-title">German Pulse</h1>
          <p class="page-subtitle">Stay inspired with verified quotes, learn fresh vocabulary from real-world German statements on culture, tech, and society, and jump directly to live German learner news.</p>
        </div>
        <button class="toggle-chip ${ui.pulseAllLevels ? 'is-on' : ''}" id="pulseAllLevelsBtn">
          <span>${ui.pulseAllLevels ? 'Showing: A1–B2' : `Showing: ${state.level} only`}</span>
        </button>
      </div>

      ${quote ? `
        <section class="quote-card" aria-label="Featured real quote">
          <div class="quote-top">
            <span class="eyebrow" style="margin:0;">Quote ${ui.quoteIdx + 1} of ${PULSE.QUOTES.length}</span>
            <div style="display:flex;gap:6px;align-items:center;">
              <button class="btn btn-accent btn-sm" id="pulseQuoteAudio">${ICON.audio}<span>Listen</span></button>
              <button class="btn btn-ghost btn-sm" id="pulseQuoteNext">Next Quote ${ICON.arrow}</button>
            </div>
          </div>
          <p class="quote-de">„${esc(quote.de)}“</p>
          <p class="quote-en">${esc(quote.en)}</p>
          <div class="quote-foot">
            <span class="quote-author">— ${esc(quote.author)} · ${esc(quote.source)}</span>
            <span class="quote-spark">${esc(quote.spark)}</span>
          </div>
        </section>
      ` : ''}

      <div style="margin:26px 0 12px;">
        <p class="eyebrow" style="margin:0;">German Briefings · Culture, Tech & Society</p>
        <h2 style="font-size:1.35rem;">News-Style Statements (${briefs.length})</h2>
      </div>

      <div class="pulse-grid">
        ${briefs.map((b, idx) => {
          const showEn = Boolean(ui.pulseShowEn[b.id]);
          const allCards = ENG.getAllCards(state);
          return `
            <article class="pulse-brief-card ${idx === 0 ? 'is-featured' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="eyebrow" style="margin:0;">${esc(b.category)}</span>
                <span class="status-pill">${esc(b.level)} · ${esc(b.readTime)}</span>
              </div>
              <h3 style="font-size:1.08rem;line-height:1.28;">${esc(b.headline)}</h3>
              <p class="spark-statement">${esc(b.statement)}</p>
              ${showEn ? `<p style="margin:0;font-size:0.84rem;color:var(--text-muted);">${esc(b.en)}</p>` : ''}
              <div class="pulse-vocab-row" aria-label="Add vocabulary to SRS deck">
                ${(b.vocab || []).map((v, vi) => {
                  const g = v.type === 'noun' ? v.article : 'verb';
                  const exists = allCards.some((c) => c.word.toLowerCase() === v.word.toLowerCase());
                  return `<button class="vocab-add-chip g-${g}" data-add-pv="${esc(b.id)}" data-vi="${vi}" title="${esc(v.en)} — ${exists ? 'Already in deck' : 'Click to add to SM-2 deck'}">${exists ? '✓' : '+'} ${v.article ? `${esc(v.article)} ` : ''}${esc(v.word)}</button>`;
                }).join('')}
              </div>
              <div class="spark-actions">
                <button class="btn btn-ghost btn-sm" data-brief-play="${esc(b.id)}">${ICON.audio}<span>Listen</span></button>
                <button class="btn btn-ghost btn-sm" data-brief-en="${esc(b.id)}">${showEn ? 'Hide EN' : 'Translate'}</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <section class="card">
        <p class="eyebrow" style="margin:0 0 4px;">Live Daily Broadcasts</p>
        <h2 style="font-size:1.25rem;">Read & Hear Today’s Real German News</h2>
        <p style="margin:6px 0 0;font-size:0.88rem;color:var(--text-muted);">Curated free news sources made for German learners (opens official websites in a new tab).</p>
        <div class="news-source-grid">
          ${PULSE.LIVE_SOURCES.map((src) => `
            <a class="news-source-card" href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="status-pill status-review">${esc(src.tag)}</span>
                <span style="color:var(--text-dim);">${ICON.arrow}</span>
              </div>
              <strong style="font-size:0.96rem;">${esc(src.name)}</strong>
              <span style="font-size:0.82rem;color:var(--text-muted);">${esc(src.desc)}</span>
            </a>
          `).join('')}
        </div>
      </section>
    `;

    document.getElementById('pulseAllLevelsBtn').addEventListener('click', () => {
      ui.pulseAllLevels = !ui.pulseAllLevels;
      render();
    });

    const pqa = document.getElementById('pulseQuoteAudio');
    if (pqa && quote) pqa.addEventListener('click', () => speakGerman(quote.de));
    const pqn = document.getElementById('pulseQuoteNext');
    if (pqn) {
      pqn.addEventListener('click', () => {
        ui.quoteIdx = (ui.quoteIdx + 1) % Math.max(1, PULSE.QUOTES.length);
        ENG.playTone('tap', state.soundEffects);
        render();
      });
    }

    viewRoot.querySelectorAll('[data-brief-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = PULSE.BRIEFINGS.find((x) => x.id === btn.getAttribute('data-brief-play'));
        if (b) speakGerman(b.statement);
      });
    });

    viewRoot.querySelectorAll('[data-brief-en]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-brief-en');
        ui.pulseShowEn[id] = !ui.pulseShowEn[id];
        render();
      });
    });

    viewRoot.querySelectorAll('[data-add-pv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = PULSE.BRIEFINGS.find((x) => x.id === btn.getAttribute('data-add-pv'));
        const vi = Number(btn.getAttribute('data-vi'));
        if (b && b.vocab[vi]) {
          addPulseVocabToDeck(b.vocab[vi], b.level);
          updateChrome();
          render();
        }
      });
    });
  }

  // ==========================================================================
  // MASTER RENDER & GLOBAL EVENTS
  // ==========================================================================
  function render() {
    if (ui.view === 'home') renderHome();
    else if (ui.view === 'practice') renderPractice();
    else if (ui.view === 'pulse') renderPulse();
    else if (ui.view === 'input') renderInputLab();
    else if (ui.view === 'shadow') renderShadow();
    else if (ui.view === 'patterns') renderPatterns();
    else if (ui.view === 'deck') renderDeck();
  }

  // Interactive Pointer Specular Glass Sheen
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.card, .hero-card, .method-card, .flashcard-shell, .quote-card, .spark-card');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
    el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
  }, { passive: true });

  // Navigation buttons
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => setView(el.getAttribute('data-nav')));
  });

  // Level pills
  document.querySelectorAll('.level-pill').forEach((btn) => {
    btn.addEventListener('click', () => setLevel(btn.getAttribute('data-level')));
  });

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    ENG.saveState(state);
    applyTheme();
  });

  document.getElementById('openScienceBtn').addEventListener('click', openScienceModal);
  document.getElementById('openSettingsBtn').addEventListener('click', openSettingsModal);
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });

  document.addEventListener('click', (e) => {
    if (!glossPopover.hidden && !glossPopover.contains(e.target) && !e.target.closest('[data-gloss-key]')) {
      hideGloss();
    }
  });

  // Keyboard shortcuts for zero-friction active recall
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      if (!modalBackdrop.hidden) closeModal();
      else hideGloss();
      return;
    }

    if (!modalBackdrop.hidden || isTyping) return;

    if (ui.view === 'practice' && ui.currentCard) {
      if (ui.practiceMode === 'srs') {
        if ((e.code === 'Space' || e.key === 'Enter') && !ui.isRevealed) {
          e.preventDefault();
          ui.isRevealed = true;
          render();
        } else if (ui.isRevealed && ['1', '2', '3', '4'].includes(e.key)) {
          const q = Number(e.key);
          ENG.recordReview(state, ui.currentCard.id, q);
          ENG.playTone(q === 1 ? 'err' : 'ok', state.soundEffects);
          maybeCelebrateMilestone();
          advancePracticeCard();
        } else if (e.key.toLowerCase() === 'r') {
          const c = ui.currentCard;
          speakGerman(c.type === 'noun' && c.article ? `${c.article} ${c.word}` : c.word);
        }
      } else if (ui.practiceMode === 'gender') {
        if (!ui.genderChoice && ['1', '2', '3'].includes(e.key)) {
          const art = ['der', 'die', 'das'][Number(e.key) - 1];
          const btn = viewRoot.querySelector(`[data-gender="${art}"]`);
          if (btn) btn.click();
        } else if (ui.genderChoice && (e.code === 'Space' || e.key === 'Enter')) {
          e.preventDefault();
          advancePracticeCard();
        } else if (e.key.toLowerCase() === 'r') {
          speakGerman(`${ui.currentCard.article} ${ui.currentCard.word}`);
        }
      } else if (ui.practiceMode === 'cloze') {
        if (ui.clozeFeedback && e.key === 'Enter') {
          e.preventDefault();
          advancePracticeCard();
        } else if (e.key.toLowerCase() === 'r') {
          speakGerman(ui.currentCard.example || ui.currentCard.word);
        }
      }
    }
  });

  // Preload voices asynchronously when browsers populate them
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = () => { window.speechSynthesis.getVoices(); };
    }
  }

  // Boot
  applyTheme();
  updateChrome();
  render();
})();
