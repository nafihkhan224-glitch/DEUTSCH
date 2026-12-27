/* ============================================================================
   KLANG — Verified Motivational Quotes, DACH Briefings & Live News Resources
   ============================================================================ */

(function () {
  const QUOTES = [
    {
      id: 'q-wittgenstein',
      de: 'Die Grenzen meiner Sprache bedeuten die Grenzen meiner Welt.',
      en: 'The limits of my language mean the limits of my world.',
      author: 'Ludwig Wittgenstein',
      source: 'Tractatus Logico-Philosophicus, §5.6 (1921)',
      spark: 'Every new German word literally widens the world you can think and live in.'
    },
    {
      id: 'q-goethe-1',
      de: 'Wer fremde Sprachen nicht kennt, weiß nichts von seiner eigenen.',
      en: 'He who knows no foreign languages knows nothing of his own.',
      author: 'Johann Wolfgang von Goethe',
      source: 'Maximen und Reflexionen',
      spark: 'Learning German sharpens how you hear every language you already know.'
    },
    {
      id: 'q-goethe-2',
      de: 'Es ist nicht genug, zu wissen, man muss auch anwenden; es ist nicht genug, zu wollen, man muss auch tun.',
      en: 'Knowing is not enough; we must apply. Willing is not enough; we must do.',
      author: 'Johann Wolfgang von Goethe',
      source: 'Wilhelm Meisters Wanderjahre',
      spark: 'Stop only reading grammar. Answer one active-recall card right now.'
    },
    {
      id: 'q-kant',
      de: 'Habe Mut, dich deines eigenen Verstandes zu bedienen!',
      en: 'Have the courage to use your own understanding!',
      author: 'Immanuel Kant',
      source: 'Was ist Aufklärung? (1784)',
      spark: 'Trust your instinct on the next der / die / das drill—then refine it.'
    },
    {
      id: 'q-humboldt',
      de: 'Die Sprache ist das bildende Organ des Gedanken.',
      en: 'Language is the formative organ of thought.',
      author: 'Wilhelm von Humboldt',
      source: 'Über die Verschiedenheit des menschlichen Sprachbaues (1836)',
      spark: 'Speaking a phrase aloud locks a new neural pathway into place.'
    },
    {
      id: 'q-rilke',
      de: 'Lebe jetzt die Fragen. Vielleicht lebst du dann allmählich, ohne es zu merken, eines fernen Tages in die Antwort hinein.',
      en: 'Live the questions now. Perhaps you will then gradually, without noticing it, live along some distant day into the answer.',
      author: 'Rainer Maria Rilke',
      source: 'Briefe an einen jungen Dichter (1903)',
      spark: 'Stay curious about mistakes—fluency grows quietly from consistent reps.'
    },
    {
      id: 'q-lichtenberg',
      de: 'Ich weiß nicht, ob es besser wird, wenn es anders wird. Aber es muss anders werden, wenn es besser werden soll.',
      en: 'I do not know if things will get better if they change. But they must change if they are to get better.',
      author: 'Georg Christoph Lichtenberg',
      source: 'Sudelbücher',
      spark: 'Switch from passive scrolling to active spaced recall—feel the difference.'
    },
    {
      id: 'q-mandela',
      de: 'Wenn du mit einem Menschen in einer Sprache sprichst, die er versteht, geht das in seinen Kopf. Sprichst du in seiner Sprache, geht das in sein Herz.',
      en: 'If you talk to a man in a language he understands, that goes to his head. If you talk to him in his own language, that goes to his heart.',
      author: 'Nelson Mandela',
      source: 'Widely documented remark',
      spark: 'You are not memorizing rules—you are earning human connection.'
    },
    {
      id: 'q-smith',
      de: 'Eine Sprache stellt dich in einen Korridor fürs Leben. Zwei Sprachen öffnen jede Tür auf dem Weg.',
      en: 'One language sets you in a corridor for life. Two languages open every door along the way.',
      author: 'Frank Smith',
      source: 'Psycholinguist & literacy researcher',
      spark: 'Five focused minutes today keeps every future door unlocked.'
    },
    {
      id: 'q-fellini',
      de: 'Eine andere Sprache ist eine andere Sicht auf das Leben.',
      en: 'A different language is a different vision of life.',
      author: 'Federico Fellini',
      source: 'Film director',
      spark: 'Notice how German precision changes the way ideas click together.'
    }
  ];

  // Timeless, authentic German news-style briefings (DACH culture, society, science & innovation)
  const BRIEFINGS = [
    // A1
    {
      id: 'br-a1-1',
      level: 'A1',
      category: 'Everyday Germany',
      readTime: '20 sec',
      headline: 'Pfand: Flaschen zurückgeben in jedem Supermarkt',
      statement: 'In Deutschland gibt man leere Flaschen im Supermarkt zurück. Dafür bekommt man Geld zurück. Das heißt Pfand und hilft der Umwelt.',
      en: 'In Germany, people return empty bottles at the supermarket. You get money back for them. That is called Pfand and helps the environment.',
      vocab: [
        { word: 'Flasche', article: 'die', type: 'noun', en: 'bottle', note: 'Plural: die Flaschen.' },
        { word: 'Supermarkt', article: 'der', type: 'noun', en: 'supermarket', note: 'Plural: die Supermärkte.' },
        { word: 'Umwelt', article: 'die', type: 'noun', en: 'environment', note: 'Always singular feminine.' }
      ]
    },
    {
      id: 'br-a1-2',
      level: 'A1',
      category: 'Culture',
      readTime: '20 sec',
      headline: 'Sonntagsruhe: Am Sonntag ist es ruhig',
      statement: 'Am Sonntag sind die meisten Geschäfte in Deutschland geschlossen. Viele Familien gehen spazieren, essen Kuchen und ruhen sich aus.',
      en: 'On Sunday most shops in Germany are closed. Many families go for a walk, eat cake, and rest.',
      vocab: [
        { word: 'Geschäft', article: 'das', type: 'noun', en: 'shop / store', note: 'Plural: die Geschäfte.' },
        { word: 'Kuchen', article: 'der', type: 'noun', en: 'cake', note: 'Kaffee und Kuchen is a classic afternoon ritual.' },
        { word: 'Familie', article: 'die', type: 'noun', en: 'family', note: 'Ends in -e → die.' }
      ]
    },
    {
      id: 'br-a1-3',
      level: 'A1',
      category: 'Food & Heritage',
      readTime: '20 sec',
      headline: 'Über 3.000 Brotsorten in Deutschland',
      statement: 'Brot ist in Deutschland sehr wichtig. In vielen Bäckereien gibt es frische Brötchen am Morgen. Es gibt über 3.000 verschiedene Brotsorten.',
      en: 'Bread is very important in Germany. Many bakeries have fresh rolls in the morning. There are over 3,000 different varieties of bread.',
      vocab: [
        { word: 'Brot', article: 'das', type: 'noun', en: 'bread', note: 'Plural: die Brote.' },
        { word: 'Bäckerei', article: 'die', type: 'noun', en: 'bakery', note: 'Ends in -ei → always die.' },
        { word: 'Brötchen', article: 'das', type: 'noun', en: 'bread roll', note: 'Ends in -chen → ALWAYS das!' }
      ]
    },
    // A2
    {
      id: 'br-a2-1',
      level: 'A2',
      category: 'Mobility',
      readTime: '30 sec',
      headline: 'Mit einem Ticket durch das ganze Land',
      statement: 'Mit dem Deutschlandticket fahren Millionen Menschen mit Bus, U-Bahn und Regionalzug zu einem festen Monatspreis. Das macht den Alltag einfacher und spart CO₂.',
      en: 'With the Deutschlandticket, millions of people travel by bus, subway, and regional train for one fixed monthly price. That simplifies daily life and saves CO₂.',
      vocab: [
        { word: 'Regionalzug', article: 'der', type: 'noun', en: 'regional train', note: 'der Zug sets gender → der.' },
        { word: 'Monatspreis', article: 'der', type: 'noun', en: 'monthly price', note: 'Compound: Monat + Preis.' },
        { word: 'sparen', article: '', type: 'verb', en: 'to save', note: 'Zeit oder Geld sparen.' }
      ]
    },
    {
      id: 'br-a2-2',
      level: 'A2',
      category: 'City Life',
      readTime: '30 sec',
      headline: 'Fahrradstädte werden immer moderner',
      statement: 'In Städten wie Münster und Freiburg fahren viele Menschen täglich mit dem Fahrrad zur Arbeit. Neue Radwege sorgen für mehr Sicherheit im Verkehr.',
      en: 'In cities like Münster and Freiburg, many people commute to work by bicycle every day. New bike lanes provide greater safety in traffic.',
      vocab: [
        { word: 'Fahrrad', article: 'das', type: 'noun', en: 'bicycle', note: 'Plural: die Fahrräder.' },
        { word: 'Radweg', article: 'der', type: 'noun', en: 'bike lane', note: 'der Weg → masculine.' },
        { word: 'Sicherheit', article: 'die', type: 'noun', en: 'safety / security', note: '-heit → always feminine.' }
      ]
    },
    {
      id: 'br-a2-3',
      level: 'A2',
      category: 'DACH Region',
      readTime: '30 sec',
      headline: 'Deutsch spricht man in mehreren Ländern',
      statement: 'Nicht nur in Deutschland spricht man Deutsch. Auch in Österreich und in großen Teilen der Schweiz ist Deutsch Amtssprache, aber die Dialekte klingen sehr unterschiedlich.',
      en: 'German is spoken not only in Germany. In Austria and large parts of Switzerland it is also an official language, though dialects sound very different.',
      vocab: [
        { word: 'Amtssprache', article: 'die', type: 'noun', en: 'official language', note: 'die Sprache sets gender.' },
        { word: 'Dialekt', article: 'der', type: 'noun', en: 'dialect', note: 'Plural: die Dialekte.' },
        { word: 'klingen', article: '', type: 'verb', en: 'to sound', note: 'Origin of our app name: Klang!' }
      ]
    },
    // B1
    {
      id: 'br-b1-1',
      level: 'B1',
      category: 'Education & Work',
      readTime: '40 sec',
      headline: 'Warum die duale Ausbildung weltweit bekannt ist',
      statement: 'In der dualen Ausbildung lernen junge Menschen direkt im Betrieb und gleichzeitig in der Berufsschule. Dadurch verbinden sie Theorie und Praxis ab dem ersten Tag.',
      en: 'In dual vocational training, young people learn directly inside a company and simultaneously at a vocational school. This connects theory and practice from day one.',
      vocab: [
        { word: 'Ausbildung', article: 'die', type: 'noun', en: 'vocational training', note: '-ung → feminine.' },
        { word: 'Betrieb', article: 'der', type: 'noun', en: 'company / business', note: 'Also: außer Betrieb (out of service).' },
        { word: 'verbinden', article: '', type: 'verb', en: 'to connect / combine', note: 'Strong verb: verband, hat verbunden.' }
      ]
    },
    {
      id: 'br-b1-2',
      level: 'B1',
      category: 'Energy',
      readTime: '40 sec',
      headline: 'Die Energiewende baut Wind- und Solarkraft aus',
      statement: 'Deutschland investiert seit Jahren stark in Windenergie, Solaranlagen und moderne Stromnetze. Die größte Herausforderung bleibt, erneuerbare Energie zuverlässig zu speichern.',
      en: 'For years, Germany has invested heavily in wind energy, solar systems, and modern power grids. The biggest challenge remains storing renewable energy reliably.',
      vocab: [
        { word: 'Energiewende', article: 'die', type: 'noun', en: 'energy transition', note: 'Key term across German news.' },
        { word: 'Stromnetz', article: 'das', type: 'noun', en: 'power grid', note: 'das Netz sets gender.' },
        { word: 'speichern', article: '', type: 'verb', en: 'to store / save', note: 'Used for both energy and digital files.' }
      ]
    },
    {
      id: 'br-b1-3',
      level: 'B1',
      category: 'Language News',
      readTime: '40 sec',
      headline: 'Wie neue Wörter ihren Weg in den Duden finden',
      statement: 'Jedes Jahr beobachtet die Duden-Redaktion Millionen digitaler Texte aus Medien und Alltag. Wenn ein Begriff häufig genug genutzt wird, wird er offiziell aufgenommen.',
      en: 'Every year, the Duden editorial team observes millions of digital texts from media and daily life. When a term is used frequently enough, it is officially added.',
      vocab: [
        { word: 'Begriff', article: 'der', type: 'noun', en: 'term / concept', note: 'Plural: die Begriffe.' },
        { word: 'beobachten', article: '', type: 'verb', en: 'to observe', note: 'Inseparable be- verb.' },
        { word: 'aufnehmen', article: '', type: 'verb', en: 'to include / record', note: 'Separable: nimmt auf, hat aufgenommen.' }
      ]
    },
    // B2
    {
      id: 'br-b2-1',
      level: 'B2',
      category: 'Economy & Innovation',
      readTime: '45 sec',
      headline: 'Der Mittelstand als Rückgrat der deutschen Wirtschaft',
      statement: 'Abseits großer Konzerne prägen Zehntausende familiengeführte Unternehmen den deutschen Mittelstand. Viele gelten weltweit als „Hidden Champions“, weil sie hochspezialisierte Nischenmärkte bedienen.',
      en: 'Beyond major corporations, tens of thousands of family-owned companies define Germany’s Mittelstand. Many are regarded worldwide as “Hidden Champions” because they serve highly specialized niche markets.',
      vocab: [
        { word: 'Rückgrat', article: 'das', type: 'noun', en: 'backbone', note: 'Literal & figurative.' },
        { word: 'Unternehmen', article: 'das', type: 'noun', en: 'enterprise / company', note: 'Plural unchanged: die Unternehmen.' },
        { word: 'prägen', article: '', type: 'verb', en: 'to shape / define', note: 'High-frequency B2/C1 verb.' }
      ]
    },
    {
      id: 'br-b2-2',
      level: 'B2',
      category: 'Science & Tech',
      readTime: '45 sec',
      headline: 'Angewandte Forschung zwischen Labor und Industrie',
      statement: 'Einrichtungen wie die Fraunhofer-Gesellschaft schlagen eine Brücke zwischen Grundlagenforschung und praktischer Anwendung. So gelangen neue Entwicklungen in Robotik, Medizin und Klimatechnik schneller in den Alltag.',
      en: 'Institutions like the Fraunhofer Society bridge fundamental research and practical application. This brings new advances in robotics, medicine, and climate tech into daily life faster.',
      vocab: [
        { word: 'Forschung', article: 'die', type: 'noun', en: 'research', note: '-ung → feminine.' },
        { word: 'Anwendung', article: 'die', type: 'noun', en: 'application / use', note: 'Collocation: in die Anwendung gelangen.' },
        { word: 'Entwicklung', article: 'die', type: 'noun', en: 'development', note: '-ung → feminine.' }
      ]
    },
    {
      id: 'br-b2-3',
      level: 'B2',
      category: 'Society',
      readTime: '45 sec',
      headline: 'Digitalisierung der Verwaltung als Schlüsselprojekt',
      statement: 'Während Start-ups und Forschungslabore längst digital arbeiten, bleibt die Modernisierung öffentlicher Behörden eine zentrale Aufgabe. Experten betonen, dass einfache, bürgernahe Prozesse entscheidend für Vertrauen sind.',
      en: 'While startups and research labs have long worked digitally, modernizing public agencies remains a central task. Experts emphasize that simple, citizen-friendly processes are decisive for trust.',
      vocab: [
        { word: 'Verwaltung', article: 'die', type: 'noun', en: 'administration', note: '-ung → feminine.' },
        { word: 'Behörde', article: 'die', type: 'noun', en: 'government agency', note: 'Plural: die Behörden.' },
        { word: 'betonen', article: '', type: 'verb', en: 'to emphasize', note: 'Inseparable be- verb.' }
      ]
    }
  ];

  // Real, free, trusted live news outlets specifically built for German learners
  const LIVE_SOURCES = [
    {
      name: 'DW · Langsam gesprochene Nachrichten',
      tag: 'B1–B2 Audio',
      desc: 'Daily world news spoken slowly and clearly by Deutsche Welle.',
      url: 'https://learngerman.dw.com/de/langsam-gesprochene-nachrichten/s-60040332'
    },
    {
      name: 'Tagesschau in Einfacher Sprache',
      tag: 'A2–B1 News',
      desc: 'Germany’s flagship news broadcast rewritten in clear, simple German.',
      url: 'https://www.tagesschau.de/einfache-sprache'
    },
    {
      name: 'Nachrichtenleicht',
      tag: 'A2–B1 Read',
      desc: 'Weekly headlines in plain German with audio and glossary by Deutschlandfunk.',
      url: 'https://www.nachrichtenleicht.de/'
    }
  ];

  const MILESTONE_SPARKS = {
    1: 'First rep locked in. Momentum beats perfection every single time.',
    5: 'Five active recalls! Your synaptic pathways just lit up.',
    10: 'Ten reps deep—that is how real fluency compounds silently.',
    goal: 'Daily goal crushed! Your future German-speaking self thanks you.'
  };

  window.KLANG_PULSE = {
    QUOTES,
    BRIEFINGS,
    LIVE_SOURCES,
    MILESTONE_SPARKS
  };
})();
