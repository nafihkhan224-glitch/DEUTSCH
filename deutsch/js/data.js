/* ============================================================================
   KLANG — Data Aggregator, Science Principles & Gender Suffix Heuristics
   ============================================================================ */

(function () {
  const LEVELS = ['A1', 'A2', 'B1', 'B2'];
  const LEVEL_DATA = window.KLANG_LEVEL_DATA || {};

  const SCIENCE_PRINCIPLES = [
    {
      title: '1. Spaced Repetition (SM-2 Algorithm)',
      body: 'Memory decays exponentially unless refreshed right before you forget. Klang calculates a custom Ease Factor and review interval for every single card using the real SuperMemo-2 scheduling equation, maximizing retention per minute.',
      cite: 'Ebbinghaus (1885) · Wozniak SM-2 (1987)'
    },
    {
      title: '2. Active Recall & The Testing Effect',
      body: 'Re-reading word lists creates an illusion of mastery. Retrieving answers from scratch—via hidden flashcards, cloze sentence completion, and rapid gender reflex drills—rewires neural retrieval pathways far more effectively.',
      cite: 'Roediger & Karpicke (2006) · Psychological Science'
    },
    {
      title: '3. Dual Coding (Color + Sound + Image)',
      body: 'Encoding a German noun alongside both a consistent spatial color (der = cyan, die = rose, das = mint) and spoken pronunciation creates parallel visual and verbal memory traces, cutting article hesitation dramatically.',
      cite: 'Paivio (1971) · Dual Coding Theory'
    },
    {
      title: '4. Comprehensible Input (i + 1)',
      body: 'Language sticks when absorbed in meaningful context slightly above your comfort zone. Every level features curated stories with tap-to-gloss vocabulary that drops straight into your personal SM-2 deck.',
      cite: 'Krashen (1982) · Input Hypothesis'
    },
    {
      title: '5. Speech Shadowing, Noticing & Interleaving',
      body: 'Repeating aloud directly behind a native rhythm builds articulatory muscle memory; visual grammar rails trigger conscious noticing of V2/Verb-Ende patterns; mixing adjacent CEFR levels prevents autopilot guessing.',
      cite: 'Schmidt (1990) · Rohrer & Taylor (2007) · Shadowing Protocol'
    }
  ];

  // High-reliability German noun ending cues for Gender Reflex hints
  const GENDER_CUES = [
    { test: /(ung|heit|keit|schaft|tion|tät|ik)$/i, gender: 'die', reason: 'Nouns ending in -ung, -heit, -keit, -schaft, -tion, -tät, -ik are ~99% feminine (die).' },
    { test: /(chen|lein|ment|tum|nis)$/i, gender: 'das', reason: 'Nouns ending in -chen, -lein, -ment, -tum, or -nis are strongly neuter (das).' },
    { test: /(ling|ismus|ig|or)$/i, gender: 'der', reason: 'Nouns ending in -ling, -ismus, -ig, or -or are reliably masculine (der).' },
    { test: /e$/i, gender: 'die', reason: 'Roughly 90% of German nouns ending in -e are feminine (die).' },
    { test: /^Ge/i, gender: 'das', reason: 'Many collective nouns starting with Ge- are neuter (das Gefühl, das Gespräch, das Gepäck).' }
  ];

  function getGenderHint(card) {
    if (!card || card.type !== 'noun') return '';
    for (const rule of GENDER_CUES) {
      if (rule.test.test(card.word) && rule.gender === card.article) {
        return rule.reason;
      }
    }
    if (card.word.endsWith('el') && card.article === 'der') {
      return 'Many nouns ending in -el are masculine (der Schlüssel, der Apfel).';
    }
    if (card.word.endsWith('er') && card.article === 'der') {
      return 'Nouns ending in -er are frequently masculine (tools, people, days).';
    }
    return card.tip || `Pair the article with color: ${card.article} ${card.word}.`;
  }

  function getLevelData(level) {
    return LEVEL_DATA[level] || LEVEL_DATA.A1;
  }

  function getAllBaseVocab() {
    const out = [];
    for (const lvl of LEVELS) {
      if (LEVEL_DATA[lvl] && Array.isArray(LEVEL_DATA[lvl].vocab)) {
        out.push(...LEVEL_DATA[lvl].vocab);
      }
    }
    return out;
  }

  window.KLANG_DATA = {
    LEVELS,
    LEVEL_DATA,
    SCIENCE_PRINCIPLES,
    getLevelData,
    getAllBaseVocab,
    getGenderHint
  };
})();
