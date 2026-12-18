// Card pool for Emberfall: four sigils, each told apart by shape and colour,
// creatures that hold lanes and spells that bend a lane fight.

export const SIGILS = {
  ember: { id: 'ember', name: 'Ember', glyph: '▲', color: '#ff6a3d', deep: '#7a2410', verb: 'burns through' },
  tide: { id: 'tide', name: 'Tide', glyph: '●', color: '#39b6ff', deep: '#0d3d63', verb: 'endures and draws' },
  grove: { id: 'grove', name: 'Grove', glyph: '◆', color: '#62d96b', deep: '#174d22', verb: 'grows and mends' },
  gale: { id: 'gale', name: 'Gale', glyph: '★', color: '#ffc93d', deep: '#6b4a05', verb: 'strikes first' },
};

export const SIGIL_ORDER = ['ember', 'tide', 'grove', 'gale'];

// kind: 'creature' holds a lane; 'spell' resolves at once.
// target: 'lane' (empty lane), 'enemy' (a Warden creature), 'ally', 'any', 'none'.
export const CARD_POOL = [
  { id: 'cinder-imp', name: 'Cinder Imp', sigil: 'ember', kind: 'creature', cost: 1, power: 2, health: 1, keywords: ['Rush'], text: 'Rush — attacks the turn it lands.', art: 'imp' },
  { id: 'ash-knight', name: 'Ash Knight', sigil: 'ember', kind: 'creature', cost: 3, power: 3, health: 3, keywords: ['Pierce'], text: 'Pierce — spare damage hits the Warden.', art: 'knight' },
  { id: 'pyre-drake', name: 'Pyre Drake', sigil: 'ember', kind: 'creature', cost: 5, power: 5, health: 4, keywords: ['Pierce', 'Rush'], text: 'Pierce. Rush. The lane remembers fire.', art: 'drake' },
  { id: 'ember-lance', name: 'Ember Lance', sigil: 'ember', kind: 'spell', cost: 2, target: 'any', amount: 3, text: 'Deal 3 to a creature or the Warden.', art: 'lance' },

  { id: 'mist-warden', name: 'Mist Warden', sigil: 'tide', kind: 'creature', cost: 2, power: 1, health: 4, keywords: ['Guard'], text: 'Guard — this lane must be answered first.', art: 'mist' },
  { id: 'pearl-oracle', name: 'Pearl Oracle', sigil: 'tide', kind: 'creature', cost: 3, power: 2, health: 3, keywords: ['Insight'], text: 'Insight — draw a card when played.', art: 'oracle' },
  { id: 'leviathan', name: 'Deep Leviathan', sigil: 'tide', kind: 'creature', cost: 6, power: 5, health: 7, keywords: ['Guard'], text: 'Guard. The deep does not hurry.', art: 'leviathan' },
  { id: 'tide-mend', name: 'Tide Mend', sigil: 'tide', kind: 'spell', cost: 2, target: 'none', amount: 4, text: 'Restore 4 life. Draw a card.', art: 'mend' },

  { id: 'thorn-sprite', name: 'Thorn Sprite', sigil: 'grove', kind: 'creature', cost: 1, power: 1, health: 2, keywords: ['Insight'], text: 'Insight — draw a card when played.', art: 'sprite' },
  { id: 'briar-stag', name: 'Briar Stag', sigil: 'grove', kind: 'creature', cost: 4, power: 4, health: 5, keywords: ['Lifedrain'], text: 'Lifedrain — its damage heals you.', art: 'stag' },
  { id: 'elder-oak', name: 'Elder Oakheart', sigil: 'grove', kind: 'creature', cost: 6, power: 4, health: 8, keywords: ['Guard', 'Lifedrain'], text: 'Guard. Lifedrain. Older than the court.', art: 'oak' },
  { id: 'rootbind', name: 'Rootbind', sigil: 'grove', kind: 'spell', cost: 1, target: 'ally', amount: 2, text: 'Give a creature +2/+3.', art: 'roots' },

  { id: 'gale-duelist', name: 'Gale Duelist', sigil: 'gale', kind: 'creature', cost: 2, power: 3, health: 2, keywords: ['Rush'], text: 'Rush — attacks the turn it lands.', art: 'duelist' },
  { id: 'storm-herald', name: 'Storm Herald', sigil: 'gale', kind: 'creature', cost: 4, power: 4, health: 3, keywords: ['Rush', 'Pierce'], text: 'Rush. Pierce. Thunder keeps its word.', art: 'herald' },
  { id: 'sky-sovereign', name: 'Sky Sovereign', sigil: 'gale', kind: 'creature', cost: 7, power: 7, health: 6, keywords: ['Rush'], text: 'Rush. The court looks up, briefly.', art: 'sovereign' },
  { id: 'gale-gust', name: 'Gale Gust', sigil: 'gale', kind: 'spell', cost: 1, target: 'enemy', amount: 0, text: 'Return a Warden creature to its hand.', art: 'gust' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((card) => [card.id, card]));

// Two copies of the cheap cards, one of the finishers: a 26-card duelling deck.
const DECK_RECIPE = [
  ['cinder-imp', 2], ['ash-knight', 2], ['pyre-drake', 1], ['ember-lance', 2],
  ['mist-warden', 2], ['pearl-oracle', 1], ['leviathan', 1], ['tide-mend', 1],
  ['thorn-sprite', 2], ['briar-stag', 2], ['elder-oak', 1], ['rootbind', 2],
  ['gale-duelist', 2], ['storm-herald', 2], ['sky-sovereign', 1], ['gale-gust', 2],
];

let uidCounter = 0;

export function makeCardInstance(cardId) {
  const base = CARD_BY_ID[cardId];
  uidCounter += 1;
  return {
    ...base,
    uid: `${cardId}-${uidCounter}`,
    powerNow: base.power ?? 0,
    healthNow: base.health ?? 0,
    healthMax: base.health ?? 0,
    resonant: false,
    sick: false,
    justPlayed: false,
  };
}

// Small deterministic RNG so a seed always deals the same duel.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledDeck(rng, bonusFinishers = 0) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i += 1) deck.push(makeCardInstance(id));
  }
  for (let i = 0; i < bonusFinishers; i += 1) deck.push(makeCardInstance('sky-sovereign'));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function sigilOf(card) {
  return SIGILS[card.sigil];
}
