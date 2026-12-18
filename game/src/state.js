// Pure duel rules for Emberfall. Every move returns event objects the
// controller animates; nothing here touches the DOM.

import { SIGIL_ORDER, makeCardInstance, mulberry32, shuffledDeck } from './cards.js';

export const LANE_NAMES = ['West Shrine', 'Hollow Court', 'East Shrine'];
export const START_LIFE = 20;
export const HAND_LIMIT = 7;

export const DIFFICULTIES = {
  squire: { id: 'squire', label: 'Squire', wardenLife: 18, wardenManaBonus: 0, bonusFinishers: 0, blurb: 'A gentle first duel.' },
  warden: { id: 'warden', label: 'Warden', wardenLife: 20, wardenManaBonus: 0, bonusFinishers: 0, blurb: 'The duel as intended.' },
  nightmare: { id: 'nightmare', label: 'Nightmare', wardenLife: 24, wardenManaBonus: 1, bonusFinishers: 1, blurb: 'The Warden holds nothing back.' },
};

export function laneSigilFor(round, lane) {
  return SIGIL_ORDER[(round + lane) % SIGIL_ORDER.length];
}

function makeSide(life, deck) {
  return {
    life,
    lifeMax: life,
    mana: 0,
    manaMax: 0,
    deck,
    hand: [],
    lanes: [null, null, null],
    fatigue: 0,
    chainSigil: null,
    chainCount: 0,
  };
}

export function createGame({ seed = 1, difficulty = 'warden' } = {}) {
  const rng = mulberry32(seed);
  const level = DIFFICULTIES[difficulty] ?? DIFFICULTIES.warden;
  const state = {
    screen: 'title',
    difficulty: level.id,
    seed,
    round: 1,
    turn: 'player',
    player: makeSide(START_LIFE, shuffledDeck(rng)),
    warden: makeSide(level.wardenLife, shuffledDeck(rng, level.bonusFinishers)),
    log: [],
    stats: { cardsPlayed: 0, damageDealt: 0, creaturesSlain: 0, resonantPlays: 0 },
    winner: null,
    intent: '',
    lastEvents: [],
  };
  drawCards(state, 'player', 4);
  drawCards(state, 'warden', 4);
  startTurn(state, 'player');
  return state;
}

export function sideOf(state, who) {
  return who === 'player' ? state.player : state.warden;
}

export function foeOf(who) {
  return who === 'player' ? 'warden' : 'player';
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

export function drawCards(state, who, count) {
  const side = sideOf(state, who);
  const events = [];
  for (let i = 0; i < count; i += 1) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      side.life -= side.fatigue;
      events.push({ type: 'fatigue', who, amount: side.fatigue });
      logLine(state, `${who === 'player' ? 'You' : 'The Warden'} draw on an empty deck — ${side.fatigue} fatigue.`);
    } else if (side.hand.length >= HAND_LIMIT) {
      const burned = side.deck.pop();
      events.push({ type: 'burn', who, card: burned.name });
      logLine(state, `A full hand burns ${burned.name}.`);
    } else {
      side.hand.push(side.deck.pop());
    }
  }
  checkEnd(state);
  return events;
}

export function manaForRound(state, who) {
  const bonus = who === 'warden' ? (DIFFICULTIES[state.difficulty]?.wardenManaBonus ?? 0) : 0;
  return Math.min(10, 2 + state.round + bonus);
}

export function startTurn(state, who) {
  const side = sideOf(state, who);
  side.manaMax = manaForRound(state, who);
  side.mana = side.manaMax;
  side.chainSigil = null;
  side.chainCount = 0;
  for (const creature of side.lanes) {
    if (creature) { creature.sick = false; creature.justPlayed = false; }
  }
  state.turn = who;
}

// Sigil Chain: the second and later cards of one sigil in a turn cost 1 less.
export function effectiveCost(state, who, card) {
  const side = sideOf(state, who);
  const chained = side.chainSigil === card.sigil && side.chainCount >= 1;
  return Math.max(0, card.cost - (chained ? 1 : 0));
}

export function canAfford(state, who, card) {
  return effectiveCost(state, who, card) <= sideOf(state, who).mana;
}

// Where a card may legally land. Returns lane indexes, or ['face'] / ['none'].
export function legalTargets(state, who, card) {
  const mine = sideOf(state, who);
  const foe = sideOf(state, foeOf(who));
  if (card.kind === 'creature') {
    return mine.lanes.map((slot, lane) => (slot ? null : lane)).filter((lane) => lane !== null);
  }
  if (card.target === 'ally') return mine.lanes.map((slot, lane) => (slot ? lane : null)).filter((lane) => lane !== null);
  if (card.target === 'enemy') return foe.lanes.map((slot, lane) => (slot ? lane : null)).filter((lane) => lane !== null);
  if (card.target === 'any') {
    const lanes = foe.lanes.map((slot, lane) => (slot ? lane : null)).filter((lane) => lane !== null);
    return [...lanes, 'face'];
  }
  return ['none'];
}

function removeDead(state, events) {
  for (const who of ['player', 'warden']) {
    const side = sideOf(state, who);
    side.lanes = side.lanes.map((creature, lane) => {
      if (creature && creature.healthNow <= 0) {
        events.push({ type: 'death', who, lane, card: creature.name });
        logLine(state, `${creature.name} falls in the ${LANE_NAMES[lane]}.`);
        if (who === 'warden') state.stats.creaturesSlain += 1;
        return null;
      }
      return creature;
    });
  }
}

export function checkEnd(state) {
  if (state.winner) return state.winner;
  if (state.warden.life <= 0 && state.player.life > 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'warden';
  if (state.winner) state.screen = state.winner === 'player' ? 'win' : 'loss';
  return state.winner;
}

// Play one card from a hand. target is a lane index, 'face', or 'none'.
export function playCard(state, who, uid, target) {
  const side = sideOf(state, who);
  const foe = sideOf(state, foeOf(who));
  const index = side.hand.findIndex((card) => card.uid === uid);
  if (index === -1 || state.winner) return { ok: false, reason: 'That card is gone.' };
  const card = side.hand[index];
  const cost = effectiveCost(state, who, card);
  if (cost > side.mana) return { ok: false, reason: 'Not enough mana.' };
  if (!legalTargets(state, who, card).includes(target)) {
    return { ok: false, reason: card.kind === 'creature' ? 'That lane is held.' : 'No legal target there.' };
  }

  side.hand.splice(index, 1);
  side.mana -= cost;
  if (side.chainSigil === card.sigil) side.chainCount += 1;
  else { side.chainSigil = card.sigil; side.chainCount = 1; }
  if (who === 'player') state.stats.cardsPlayed += 1;

  const events = [{ type: 'play', who, card: card.name, sigil: card.sigil, target, cost }];
  const actor = who === 'player' ? 'You play' : 'The Warden plays';

  if (card.kind === 'creature') {
    card.sick = !card.keywords.includes('Rush');
    card.justPlayed = true;
    // Resonance: a creature on its own sigil's shrine grows +1/+1.
    if (laneSigilFor(state.round, target) === card.sigil) {
      card.powerNow += 1;
      card.healthNow += 1;
      card.healthMax += 1;
      card.resonant = true;
      if (who === 'player') state.stats.resonantPlays += 1;
      events.push({ type: 'resonance', who, lane: target, card: card.name });
      logLine(state, `${card.name} resonates with the ${LANE_NAMES[target]} (+1/+1).`);
    }
    side.lanes[target] = card;
    logLine(state, `${actor} ${card.name} to the ${LANE_NAMES[target]}.`);
    if (card.keywords.includes('Insight')) events.push(...drawCards(state, who, 1));
  } else if (card.id === 'ember-lance') {
    if (target === 'face') {
      foe.life -= card.amount;
      if (who === 'player') state.stats.damageDealt += card.amount;
      events.push({ type: 'face-hit', who: foeOf(who), amount: card.amount });
      logLine(state, `${actor} Ember Lance at the ${who === 'player' ? 'Warden' : 'hero'} for ${card.amount}.`);
    } else {
      foe.lanes[target].healthNow -= card.amount;
      events.push({ type: 'lane-hit', who: foeOf(who), lane: target, amount: card.amount });
      logLine(state, `${actor} Ember Lance on ${foe.lanes[target].name} for ${card.amount}.`);
    }
  } else if (card.id === 'tide-mend') {
    side.life = Math.min(side.lifeMax, side.life + card.amount);
    events.push({ type: 'heal', who, amount: card.amount });
    logLine(state, `${actor} Tide Mend and restore ${card.amount} life.`);
    events.push(...drawCards(state, who, 1));
  } else if (card.id === 'rootbind') {
    const ally = side.lanes[target];
    ally.powerNow += 2;
    ally.healthNow += 3;
    ally.healthMax += 3;
    events.push({ type: 'buff', who, lane: target });
    logLine(state, `${actor} Rootbind: ${ally.name} grows +2/+3.`);
  } else if (card.id === 'gale-gust') {
    const bounced = foe.lanes[target];
    foe.lanes[target] = null;
    bounced.powerNow = bounced.power;
    bounced.healthNow = bounced.health;
    bounced.healthMax = bounced.health;
    bounced.resonant = false;
    if (foe.hand.length < HAND_LIMIT) foe.hand.push(bounced);
    events.push({ type: 'bounce', who: foeOf(who), lane: target, card: bounced.name });
    logLine(state, `${actor} Gale Gust and sweeps ${bounced.name} back to hand.`);
  }

  removeDead(state, events);
  checkEnd(state);
  state.lastEvents = events;
  return { ok: true, events };
}

// End-of-turn combat: each ready creature strikes across its lane.
export function resolveCombat(state, who) {
  const side = sideOf(state, who);
  const foe = sideOf(state, foeOf(who));
  const events = [];
  for (let lane = 0; lane < 3; lane += 1) {
    const attacker = side.lanes[lane];
    if (!attacker || attacker.sick || state.winner) continue;
    const defender = foe.lanes[lane];
    events.push({ type: 'attack', who, lane, card: attacker.name });
    if (defender) {
      defender.healthNow -= attacker.powerNow;
      attacker.healthNow -= defender.powerNow;
      events.push({ type: 'lane-hit', who: foeOf(who), lane, amount: attacker.powerNow });
      events.push({ type: 'lane-hit', who, lane, amount: defender.powerNow });
      logLine(state, `${attacker.name} clashes with ${defender.name} in the ${LANE_NAMES[lane]}.`);
      const spare = attacker.powerNow - Math.max(0, defender.healthNow + attacker.powerNow);
      if (attacker.keywords.includes('Pierce') && defender.healthNow < 0) {
        const pierce = Math.min(attacker.powerNow, -defender.healthNow);
        foe.life -= pierce;
        if (who === 'player') state.stats.damageDealt += pierce;
        events.push({ type: 'face-hit', who: foeOf(who), amount: pierce });
        logLine(state, `Pierce carries ${pierce} through to the ${who === 'player' ? 'Warden' : 'hero'}.`);
        void spare;
      }
    } else {
      foe.life -= attacker.powerNow;
      if (who === 'player') state.stats.damageDealt += attacker.powerNow;
      events.push({ type: 'face-hit', who: foeOf(who), amount: attacker.powerNow });
      logLine(state, `${attacker.name} strikes the ${who === 'player' ? 'Warden' : 'hero'} for ${attacker.powerNow}.`);
    }
    if (attacker.keywords.includes('Lifedrain') && attacker.powerNow > 0) {
      side.life = Math.min(side.lifeMax, side.life + attacker.powerNow);
      events.push({ type: 'heal', who, amount: attacker.powerNow });
    }
    removeDead(state, events);
    checkEnd(state);
  }
  state.lastEvents = events;
  return events;
}

// Advance after the Warden's combat: a new round, shrines rotate, you draw.
export function nextRound(state) {
  state.round += 1;
  const events = drawCards(state, 'player', 1);
  startTurn(state, 'player');
  logLine(state, `Round ${state.round}. The shrines turn; mana rises to ${state.player.manaMax}.`);
  return events;
}

export function freshInstance(cardId) {
  return makeCardInstance(cardId);
}
