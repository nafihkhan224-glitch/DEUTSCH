/* ============================================================================
   KLANG — SM-2 Spaced Repetition, Persistence, Audio & Speech Engine
   ============================================================================ */

(function () {
  const STORAGE_KEY = 'klang_state_v1';
  const DAY_MS = 86400000;

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function daysBetweenKeys(a, b) {
    if (!a || !b) return 999;
    const da = new Date(a + 'T12:00:00');
    const db = new Date(b + 'T12:00:00');
    return Math.round((db - da) / DAY_MS);
  }

  function defaultState() {
    return {
      version: 1,
      theme: 'dark',
      level: 'A1',
      dailyGoal: 15,
      showIPA: true,
      colorHints: false,
      interleave: false,
      soundEffects: true,
      speechRate: 0.92,
      voiceURI: '',
      cards: {},
      customCards: [],
      shadowDone: {},
      patternDone: {},
      storyDone: {},
      stats: {
        streak: 0,
        lastStudyDate: '',
        todayDate: todayKey(),
        todayCount: 0,
        totalReviews: 0,
        history: {}
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const merged = {
        ...base,
        ...parsed,
        stats: {
          ...base.stats,
          ...(parsed.stats || {}),
          history: (parsed.stats && parsed.stats.history) || {}
        },
        cards: parsed.cards || {},
        customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
        shadowDone: parsed.shadowDone || {},
        patternDone: parsed.patternDone || {},
        storyDone: parsed.storyDone || {}
      };
      // Roll over today's counter if calendar date changed
      const tk = todayKey();
      if (merged.stats.todayDate !== tk) {
        merged.stats.todayDate = tk;
        merged.stats.todayCount = merged.stats.history[tk] || 0;
      }
      // Reset broken streak cleanly if more than 1 day missed
      if (merged.stats.lastStudyDate) {
        const diff = daysBetweenKeys(merged.stats.lastStudyDate, tk);
        if (diff > 1) merged.stats.streak = 0;
      }
      return merged;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Storage quota or restricted context
    }
  }

  // Real SM-2 Scheduling Algorithm
  function getCardProgress(state, cardId) {
    return state.cards[cardId] || {
      reps: 0,
      interval: 0,
      ease: 2.5,
      lapses: 0,
      due: 0,
      lastReviewed: 0
    };
  }

  function computeSM2(prev, quality, nowMs) {
    const now = nowMs || Date.now();
    let reps = prev.reps || 0;
    let interval = prev.interval || 0;
    let ease = typeof prev.ease === 'number' ? prev.ease : 2.5;
    let lapses = prev.lapses || 0;
    let due = now;

    if (quality === 1) {
      // Again — relearn very soon
      reps = 0;
      interval = 0;
      lapses += 1;
      ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
      due = now + 60 * 1000; // 1 minute
    } else if (quality === 2) {
      // Hard
      if (reps === 0) {
        interval = 0.5; // 12 hours
      } else {
        interval = Math.max(1, Math.round(interval * 1.2));
      }
      reps = Math.max(1, reps);
      ease = Math.max(1.3, Number((ease - 0.14).toFixed(2)));
      due = now + Math.round(interval * DAY_MS);
    } else if (quality === 3) {
      // Good
      if (reps === 0) interval = 1;
      else if (reps === 1) interval = 4;
      else interval = Math.max(2, Math.round(interval * ease));
      reps += 1;
      due = now + Math.round(interval * DAY_MS);
    } else {
      // Easy (4)
      if (reps === 0) interval = 4;
      else if (reps === 1) interval = 7;
      else interval = Math.max(4, Math.round(interval * ease * 1.3));
      reps += 1;
      ease = Number((ease + 0.15).toFixed(2));
      due = now + Math.round(interval * DAY_MS);
    }

    return {
      reps,
      interval,
      ease,
      lapses,
      due,
      lastReviewed: now
    };
  }

  function formatInterval(days) {
    if (!days || days <= 0) return '< 1m';
    if (days < 1) return `${Math.round(days * 24)}h`;
    if (days < 14) return `${Math.round(days)}d`;
    if (days < 45) return `${Math.round(days / 7)}w`;
    return `${(days / 30).toFixed(1)}mo`;
  }

  function getCardStatus(progress, nowMs) {
    const now = nowMs || Date.now();
    if (!progress || !progress.lastReviewed) return 'new';
    if (progress.interval >= 14) return 'mastered';
    if (progress.reps >= 1 && progress.interval >= 1) {
      return progress.due <= now ? 'due' : 'review';
    }
    return 'learning';
  }

  function recordReview(state, cardId, quality) {
    const now = Date.now();
    const prev = getCardProgress(state, cardId);
    const next = computeSM2(prev, quality, now);
    state.cards[cardId] = next;

    const tk = todayKey();
    if (state.stats.todayDate !== tk) {
      state.stats.todayDate = tk;
      state.stats.todayCount = 0;
    }

    state.stats.todayCount += 1;
    state.stats.totalReviews += 1;
    state.stats.history[tk] = (state.stats.history[tk] || 0) + 1;

    if (state.stats.lastStudyDate !== tk) {
      const diff = daysBetweenKeys(state.stats.lastStudyDate, tk);
      state.stats.streak = diff === 1 ? (state.stats.streak || 0) + 1 : 1;
      state.stats.lastStudyDate = tk;
    }

    saveState(state);
    return next;
  }

  function getAllCards(state) {
    const base = window.KLANG_DATA.getAllBaseVocab();
    return [...base, ...(state.customCards || [])];
  }

  function getLevelCards(state, level) {
    return getAllCards(state).filter((c) => c.level === level);
  }

  function getScopedLevels(level, interleave) {
    const levels = window.KLANG_DATA.LEVELS;
    if (!interleave) return [level];
    const idx = levels.indexOf(level);
    return levels.slice(0, Math.max(0, idx) + 1);
  }

  function buildQueue(state, options = {}) {
    const now = Date.now();
    const mode = options.mode || 'srs';
    const allowedLevels = getScopedLevels(state.level, state.interleave);
    let pool = getAllCards(state).filter((c) => allowedLevels.includes(c.level));

    if (mode === 'gender') {
      pool = pool.filter((c) => c.type === 'noun' && (c.article === 'der' || c.article === 'die' || c.article === 'das'));
    } else if (mode === 'cloze') {
      pool = pool.filter((c) => c.cloze && c.clozeAnswer);
    }

    const due = [];
    const fresh = [];
    const rest = [];

    for (const card of pool) {
      const p = state.cards[card.id];
      if (!p || !p.lastReviewed) {
        fresh.push(card);
      } else if (p.due <= now) {
        due.push(card);
      } else {
        rest.push(card);
      }
    }

    // Due cards prioritized by earliest due date; shuffle lightly if interleaving
    due.sort((a, b) => (state.cards[a.id].due || 0) - (state.cards[b.id].due || 0));
    if (state.interleave) {
      for (let i = due.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [due[i], due[j]] = [due[j], due[i]];
      }
      for (let i = fresh.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
      }
    }

    return {
      due,
      fresh,
      rest,
      combined: [...due, ...fresh]
    };
  }

  function getLevelMetrics(state, level) {
    const now = Date.now();
    const cards = getLevelCards(state, level);
    let due = 0;
    let learned = 0;
    let mastered = 0;
    let fresh = 0;
    let easeSum = 0;
    let reviewedCount = 0;

    for (const card of cards) {
      const p = state.cards[card.id];
      if (!p || !p.lastReviewed) {
        fresh += 1;
        continue;
      }
      reviewedCount += 1;
      easeSum += p.ease || 2.5;
      if (p.due <= now) due += 1;
      if (p.reps >= 1) learned += 1;
      if (p.interval >= 14) mastered += 1;
    }

    return {
      total: cards.length,
      due,
      fresh,
      learned,
      mastered,
      avgEase: reviewedCount ? easeSum / reviewedCount : 2.5,
      progressPct: cards.length ? Math.round((learned / cards.length) * 100) : 0
    };
  }

  // Answer checking for Cloze active recall
  function normalizeBasic(str) {
    return String(str || '').trim().replace(/[.,!?;:"'()]/g, '');
  }

  function normalizeLoose(str) {
    return normalizeBasic(str)
      .toLowerCase()
      .replace(/ä/g, 'a')
      .replace(/ö/g, 'o')
      .replace(/ü/g, 'u')
      .replace(/ß/g, 'ss');
  }

  function normalizeDigraph(str) {
    return normalizeBasic(str)
      .toLowerCase()
      .replace(/ae/g, 'ä')
      .replace(/oe/g, 'ö')
      .replace(/ue/g, 'ü');
  }

  function evaluateCloze(userInput, target) {
    const clean = normalizeBasic(userInput);
    const goal = normalizeBasic(target);
    if (!clean) return { result: 'empty' };
    if (clean === goal) return { result: 'exact' };
    if (clean.toLowerCase() === goal.toLowerCase()) {
      return { result: 'case', message: `Correct word! In German, watch capitalization: "${goal}".` };
    }
    if (normalizeDigraph(clean) === goal.toLowerCase() || normalizeLoose(clean) === normalizeLoose(goal)) {
      return { result: 'umlaut', message: `Almost exact! Watch the umlaut/ß spelling: "${goal}".` };
    }
    return { result: 'wrong' };
  }

  // Subtle Web Audio feedback tones
  let audioCtx = null;
  function playTone(kind, enabled) {
    if (!enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (kind === 'ok') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.08);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (kind === 'err') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(175, now + 0.12);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(410, now);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.065);
      }
    } catch (e) {
      // Audio unavailable
    }
  }

  // Web Speech API (TTS)
  function listGermanVoices() {
    if (!('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    return voices.filter((v) => /^de([-_]|$)/i.test(v.lang));
  }

  function pickGermanVoice(preferredURI) {
    const deVoices = listGermanVoices();
    if (!deVoices.length) return null;
    if (preferredURI) {
      const found = deVoices.find((v) => v.voiceURI === preferredURI);
      if (found) return found;
    }
    const rank = (v) => {
      let s = 0;
      if (/de[-_]DE/i.test(v.lang)) s += 10;
      if (/natural|neural|google|anna|katja|hedda|markus|marlene|conrad/i.test(v.name)) s += 5;
      return s;
    };
    return [...deVoices].sort((a, b) => rank(b) - rank(a))[0];
  }

  function stopSpeaking() {
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) { /* noop */ }
  }

  function speak(text, opts = {}) {
    if (!text) return false;
    if (!('speechSynthesis' in window)) {
      if (opts.onUnsupported) opts.onUnsupported();
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'de-DE';
      utter.rate = opts.rate || 0.92;
      utter.pitch = 1.0;
      const voice = pickGermanVoice(opts.voiceURI);
      if (voice) utter.voice = voice;
      utter.onstart = () => { if (opts.onStart) opts.onStart(); };
      utter.onend = () => { if (opts.onEnd) opts.onEnd(); };
      utter.onerror = () => { if (opts.onEnd) opts.onEnd(); };
      window.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      if (opts.onEnd) opts.onEnd();
      return false;
    }
  }

  // Optional Speech Recognition (progressive enhancement)
  function isRecognitionSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function recognizeGermanOnce(callbacks = {}) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    try {
      const rec = new SR();
      rec.lang = 'de-DE';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (callbacks.onResult) callbacks.onResult(transcript);
      };
      rec.onerror = (ev) => { if (callbacks.onError) callbacks.onError(ev.error || 'error'); };
      rec.onend = () => { if (callbacks.onEnd) callbacks.onEnd(); };
      rec.start();
      return rec;
    } catch (e) {
      if (callbacks.onError) callbacks.onError('unavailable');
      return null;
    }
  }

  // Compute word overlap score for shadowing feedback
  function scoreTranscript(spoken, target) {
    const clean = (s) => normalizeLoose(s).split(/\s+/).filter(Boolean);
    const a = clean(spoken);
    const b = clean(target);
    if (!a.length || !b.length) return 0;
    const setA = new Set(a);
    let hits = 0;
    for (const w of b) if (setA.has(w)) hits += 1;
    return Math.round((hits / b.length) * 100);
  }

  window.KLANG_ENGINE = {
    STORAGE_KEY,
    todayKey,
    defaultState,
    loadState,
    saveState,
    getCardProgress,
    computeSM2,
    formatInterval,
    getCardStatus,
    recordReview,
    getAllCards,
    getLevelCards,
    getScopedLevels,
    buildQueue,
    getLevelMetrics,
    evaluateCloze,
    playTone,
    listGermanVoices,
    pickGermanVoice,
    speak,
    stopSpeaking,
    isRecognitionSupported,
    recognizeGermanOnce,
    scoreTranscript
  };
})();
