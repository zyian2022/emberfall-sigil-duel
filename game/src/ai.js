// The Hollow Warden's brain: greedy, legible, and announced in advance so
// the player can read its plan and counter it.

import { LANE_NAMES, canAfford, effectiveCost, laneSigilFor, legalTargets, playCard } from './state.js';

function creatureValue(card) {
  let value = card.powerNow * 1.4 + card.healthNow;
  if (card.keywords.includes('Rush')) value += 1.2;
  if (card.keywords.includes('Pierce')) value += 1;
  if (card.keywords.includes('Guard')) value += 0.8;
  if (card.keywords.includes('Lifedrain')) value += 1;
  if (card.keywords.includes('Insight')) value += 1.2;
  return value;
}

// How much the Warden wants a creature in this lane right now.
export function scoreLaneForWarden(state, card, lane) {
  const hero = state.player.lanes[lane];
  let score = creatureValue(card);
  if (laneSigilFor(state.round, lane) === card.sigil) score += 2.2; // resonance
  if (!hero) score += card.powerNow * 0.9; // open lane: face damage coming
  else if (card.powerNow >= hero.healthNow) score += creatureValue(hero) * 0.8; // favourable trade
  else if (hero.powerNow >= card.healthNow) score -= 1.5; // walks into death
  if (state.player.life <= 8 && !hero) score += 3; // smell blood
  return score;
}

function bestPlay(state) {
  const warden = state.warden;
  let best = null;
  for (const card of warden.hand) {
    if (!canAfford(state, 'warden', card)) continue;
    const cost = effectiveCost(state, 'warden', card);
    for (const target of legalTargets(state, 'warden', card)) {
      let score = -cost * 0.35;
      if (card.kind === 'creature') {
        score += scoreLaneForWarden(state, card, target);
      } else if (card.id === 'ember-lance') {
        if (target === 'face') score += state.player.life <= card.amount ? 99 : 2.4;
        else {
          const victim = state.player.lanes[target];
          score += victim.healthNow <= card.amount ? creatureValue(victim) : 1.6;
        }
      } else if (card.id === 'tide-mend') {
        score += warden.life <= 10 ? 5 : 1.2;
      } else if (card.id === 'rootbind') {
        const ally = warden.lanes[target];
        score += ally.powerNow >= 3 ? 4.2 : 2.6;
      } else if (card.id === 'gale-gust') {
        const victim = state.player.lanes[target];
        score += victim.powerNow >= 4 ? creatureValue(victim) * 0.7 : 1.4;
      }
      // Prefer spending mana over passing with a full hand.
      score += cost * 0.55;
      if (!best || score > best.score) best = { card, target, score };
    }
  }
  return best && best.score > 0.4 ? best : null;
}

// One Warden card play, or null when it is done. The controller calls this
// with pauses so each play lands visibly.
export function wardenPlayOne(state) {
  if (state.winner) return null;
  const move = bestPlay(state);
  if (!move) return null;
  const result = playCard(state, 'warden', move.card.uid, move.target);
  return result.ok ? result.events : null;
}

// The intent banner: what the Warden means to do, in plain words.
export function wardenIntent(state) {
  const move = bestPlay(state);
  const openThreat = state.player.lanes.findIndex((slot, lane) => !slot && state.warden.lanes[lane]);
  if (state.player.life <= 6) return 'Intent: finish the hero — guard your life.';
  if (move && move.card.kind === 'creature') {
    const lane = move.target;
    const resonant = laneSigilFor(state.round, lane) === move.card.sigil;
    return `Intent: contest the ${LANE_NAMES[lane]}${resonant ? ' with a resonant sigil' : ''} — ${move.card.name} is coming.`;
  }
  if (move && move.card.id === 'ember-lance') return 'Intent: burn something down with Ember Lance.';
  if (move && move.card.id === 'gale-gust') return 'Intent: sweep your strongest creature back to hand.';
  if (move && move.card.id === 'tide-mend') return 'Intent: mend and draw — press your advantage now.';
  if (openThreat !== -1) return `Intent: strike through the open ${LANE_NAMES[openThreat]}.`;
  return 'Intent: hold the court and build mana.';
}
