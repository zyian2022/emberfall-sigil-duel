// Deterministic screenshot staging (?shot=title|battle|win|loss&seed=N).
// Each shot is a real game state built with the same constructors and rules
// the duel uses, frozen mid-story so the table reads at a glance.

import { makeCardInstance } from './cards.js';
import { createGame, logLine } from './state.js';
import { wardenIntent } from './ai.js';

function place(state, who, lane, cardId, tweak = {}) {
  const card = makeCardInstance(cardId);
  Object.assign(card, tweak);
  card.sick = false;
  card.justPlayed = false;
  state[who].lanes[lane] = card;
  return card;
}

function setHand(state, who, cardIds) {
  state[who].hand = cardIds.map((id) => makeCardInstance(id));
}

function stageBattle(state) {
  state.screen = 'battle';
  state.round = 5;
  state.turn = 'player';
  state.player.life = 17;
  state.warden.life = 14;
  state.player.manaMax = 7;
  state.player.mana = 5;
  state.warden.manaMax = 7;
  state.warden.mana = 7;
  state.player.deck = state.player.deck.slice(0, 13);
  state.warden.deck = state.warden.deck.slice(0, 12);

  // Round 5 shrines: West = tide, Court = grove, East = gale.
  place(state, 'player', 0, 'pearl-oracle', { resonant: true, powerNow: 3, healthNow: 4, healthMax: 4 });
  place(state, 'player', 1, 'briar-stag', { resonant: true, powerNow: 5, healthNow: 6, healthMax: 6 });
  place(state, 'player', 2, 'gale-duelist', { resonant: true, powerNow: 4, healthNow: 2, healthMax: 3 });

  place(state, 'warden', 0, 'mist-warden', { healthNow: 3 });
  place(state, 'warden', 1, 'ash-knight', { healthNow: 2 });
  place(state, 'warden', 2, 'storm-herald', { healthNow: 1 });
  // Full 3v3 table, frozen mid-clash: damage and lifedrain numbers up.
  state.fx = {
    'warden-1': { kind: 'damage', text: '-3' },
    'player-1': { kind: 'heal', text: '+2 ♥' },
    'warden-2': { kind: 'damage', text: '-2' },
  };

  setHand(state, 'player', ['ember-lance', 'pyre-drake', 'rootbind', 'tide-mend', 'storm-herald']);
  setHand(state, 'warden', ['cinder-imp', 'gale-gust', 'elder-oak', 'ember-lance']);
  state.player.chainSigil = 'ember';
  state.player.chainCount = 1;

  state.log = [];
  logLine(state, 'Briar Stag resonates with the Hollow Court (+1/+1).');
  logLine(state, 'Ash Knight clashes with Briar Stag in the Hollow Court.');
  logLine(state, 'Round 5. The shrines turn; mana rises to 7.');
  state.intent = wardenIntent(state);
  state.stats = { cardsPlayed: 9, damageDealt: 11, creaturesSlain: 3, resonantPlays: 4 };
  return state;
}

function stageEnd(state, won) {
  stageBattle(state);
  state.round = won ? 8 : 9;
  state.winner = won ? 'player' : 'warden';
  state.screen = won ? 'win' : 'loss';
  state.warden.life = won ? 0 : 6;
  state.player.life = won ? 9 : 0;
  state.stats = won
    ? { cardsPlayed: 16, damageDealt: 24, creaturesSlain: 7, resonantPlays: 6 }
    : { cardsPlayed: 15, damageDealt: 17, creaturesSlain: 5, resonantPlays: 3 };
  return state;
}

export function stageScreenshot(name, seed = 7) {
  const state = createGame({ seed, difficulty: 'warden' });
  if (name === 'title') {
    state.screen = 'title';
    return state;
  }
  if (name === 'win') return stageEnd(state, true);
  if (name === 'loss') return stageEnd(state, false);
  return stageBattle(state);
}
