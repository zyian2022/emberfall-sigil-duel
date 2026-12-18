// Emberfall controller: owns the duel state, turn flow and animation
// pacing, and wires render + input + effects together.

import { SIGILS } from './cards.js';
import {
  canAfford, createGame, drawCards, legalTargets, logLine, nextRound,
  playCard, resolveCombat, startTurn,
} from './state.js';
import { wardenIntent, wardenPlayOne } from './ai.js';
import { renderApp } from './render.js';
import { bindKeyboard, bindPointer } from './input.js';
import { burstAt, floatText, isMuted, mountParticles, playSound, setMuted } from './effects.js';
import { stageScreenshot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const baseSeed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 1e9) + 1;

let duelNumber = 0;
let state = shot
  ? stageScreenshot(shot, baseSeed)
  : createGame({ seed: baseSeed, difficulty: 'warden' });
if (!shot) state.screen = 'title';

const ui = {
  selectedUid: null,
  selectedCard: null,
  targetLanes: [],
  targetSide: null,
  message: '',
  busy: false,
  showHelp: false,
  difficulty: 'warden',
  muted: false,
  hideEnd: false,
};

if (shot) document.body.classList.add('shot');
const app = document.getElementById('app');
const status = document.getElementById('status');
mountParticles(document.getElementById('particles'));

function announce(text) {
  status.textContent = text;
}

function render() {
  ui.selectedCard = state.player.hand.find((card) => card.uid === ui.selectedUid) ?? null;
  renderApp(app, state, ui);
  announce(`${state.screen}. Your life ${state.player.life}, Warden life ${state.warden.life}, round ${state.round}.`);
}

function clearSelection() {
  ui.selectedUid = null;
  ui.targetLanes = [];
  ui.targetSide = null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, shot ? 0 : ms));
}

function laneElement(who, lane) {
  return app.querySelector(`.lane-slot[data-side="${who}"][data-lane="${lane}"]`);
}

function portraitElement(who) {
  return app.querySelector(`.portrait-${who}`);
}

// Turn rule events into sound, particles and floating numbers.
function presentEvents(events) {
  for (const event of events ?? []) {
    if (event.type === 'play') playSound('play');
    else if (event.type === 'lane-hit') {
      playSound('hit');
      const el = laneElement(event.who, event.lane);
      floatText(el, `-${event.amount}`, 'floater-damage');
      if (el) {
        const rect = el.getBoundingClientRect();
        burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#ff8a5e', 16);
      }
    } else if (event.type === 'face-hit') {
      playSound('hit');
      floatText(portraitElement(event.who), `-${event.amount} ♥`, 'floater-damage');
    } else if (event.type === 'heal') {
      playSound('heal');
      floatText(portraitElement(event.who), `+${event.amount} ♥`, 'floater-heal');
    } else if (event.type === 'death') {
      playSound('death');
      const el = laneElement(event.who, event.lane);
      if (el) {
        const rect = el.getBoundingClientRect();
        burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#d8c690', 30);
      }
    } else if (event.type === 'resonance') {
      const el = laneElement(event.who, event.lane);
      floatText(el, 'Resonance +1/+1', 'floater-buff');
      if (el) {
        const rect = el.getBoundingClientRect();
        burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, '#7dff8a', 22);
      }
    } else if (event.type === 'buff') {
      floatText(laneElement(event.who, event.lane), '+2/+3', 'floater-buff');
    }
  }
  if (state.winner === 'player') playSound('win');
  else if (state.winner === 'warden') playSound('loss');
}

function targetSideFor(card) {
  if (card.kind === 'creature' || card.target === 'ally') return 'player';
  return 'warden';
}

function selectCard(uid) {
  if (ui.busy || state.screen !== 'battle' || state.turn !== 'player') return;
  const card = state.player.hand.find((entry) => entry.uid === uid);
  if (!card) return;
  if (ui.selectedUid === uid) {
    // Second click on a no-target spell casts it.
    if (card.target === 'none' && canAfford(state, 'player', card)) {
      void castSelected('none');
      return;
    }
    clearSelection();
    ui.message = '';
    render();
    return;
  }
  if (!canAfford(state, 'player', card)) {
    ui.message = `${card.name} needs more mana — chain a ${SIGILS[card.sigil].name} card first, or wait a round.`;
    render();
    return;
  }
  const targets = legalTargets(state, 'player', card);
  if (targets.length === 0) {
    ui.message = card.kind === 'creature'
      ? 'All three lanes are held. End the turn and let combat open one.'
      : `${card.name} has no legal target right now.`;
    render();
    return;
  }
  ui.selectedUid = uid;
  ui.targetLanes = targets;
  ui.targetSide = targetSideFor(card);
  playSound('select');
  ui.message = card.target === 'none'
    ? `Click ${card.name} again to cast it.`
    : `${card.name}: choose a glowing ${card.kind === 'creature' ? 'lane' : 'target'}${targets.includes('face') ? ', or the Warden itself' : ''}.`;
  render();
}

async function castSelected(target) {
  const card = ui.selectedCard;
  if (!card) return;
  const result = playCard(state, 'player', card.uid, target);
  clearSelection();
  if (!result.ok) {
    ui.message = result.reason;
    render();
    return;
  }
  ui.message = '';
  render();
  presentEvents(result.events);
  state.intent = wardenIntent(state);
  render();
}

function chooseLane(side, lane) {
  if (ui.busy || !ui.selectedCard) return;
  if (side !== ui.targetSide || !ui.targetLanes.includes(lane)) {
    ui.message = 'That lane cannot take this card — follow the glow.';
    render();
    return;
  }
  void castSelected(lane);
}

function chooseFace(side) {
  if (ui.busy || !ui.selectedCard) return;
  if (side === 'warden' && ui.targetLanes.includes('face')) void castSelected('face');
}

async function endTurn() {
  if (ui.busy || state.screen !== 'battle' || state.turn !== 'player' || state.winner) return;
  ui.busy = true;
  clearSelection();
  ui.message = 'Your creatures strike across their lanes…';
  render();
  await sleep(420);
  presentEvents(resolveCombat(state, 'player'));
  render();
  if (state.winner) { ui.busy = false; render(); return; }
  await sleep(650);

  // The Warden's turn: draw, play visibly one card at a time, then strike.
  startTurn(state, 'warden');
  drawCards(state, 'warden', 1);
  ui.message = 'The Hollow Warden answers…';
  render();
  await sleep(550);
  for (let guard = 0; guard < 8 && !state.winner; guard += 1) {
    const events = wardenPlayOne(state);
    if (!events) break;
    render();
    presentEvents(events);
    await sleep(780);
  }
  if (!state.winner) {
    ui.message = 'The Warden\'s creatures strike back…';
    render();
    await sleep(420);
    presentEvents(resolveCombat(state, 'warden'));
    render();
    await sleep(650);
  }
  ui.busy = false;
  if (state.winner) { render(); return; }
  nextRound(state);
  state.intent = wardenIntent(state);
  ui.message = `Round ${state.round}. Shrines have turned — hunt resonance.`;
  playSound('turn');
  render();
}

function startDuel() {
  duelNumber += 1;
  state = createGame({ seed: baseSeed + duelNumber * 7919, difficulty: ui.difficulty });
  state.screen = 'battle';
  state.intent = wardenIntent(state);
  logLine(state, 'The duel begins. Hold the shrines, chain your sigils.');
  clearSelection();
  ui.busy = false;
  ui.hideEnd = false;
  ui.message = 'Click a card, then a glowing lane. Match the shrine sigil for Resonance.';
  playSound('turn');
  render();
}

const actions = {
  selectCard,
  selectCardAt(index) {
    const card = state.player.hand[index];
    if (card) selectCard(card.uid);
  },
  chooseLane,
  chooseLaneKey(lane) {
    if (ui.selectedCard) chooseLane(ui.targetSide, lane);
  },
  chooseFace,
  confirmKey() {
    if (state.screen === 'title') startDuel();
    else if (state.screen === 'win' || state.screen === 'loss') startDuel();
    else if (ui.selectedCard?.target === 'none') void castSelected('none');
    else void endTurn();
  },
  cancel() {
    clearSelection();
    ui.showHelp = false;
    ui.message = '';
    render();
  },
  endTurn: () => void endTurn(),
  startDuel,
  restart: startDuel,
  toTitle() {
    state.screen = 'title';
    ui.hideEnd = true;
    render();
  },
  setDifficulty(level) {
    ui.difficulty = level;
    playSound('select');
    render();
  },
  toggleHelp(force) {
    ui.showHelp = typeof force === 'boolean' ? force : !ui.showHelp;
    render();
  },
  toggleMute() {
    setMuted(!isMuted());
    ui.muted = isMuted();
    render();
  },
};

bindPointer(app, actions);
bindKeyboard(actions);
if (shot === 'battle') {
  // Pre-select the Ember Lance so the cover shot shows targeting glow too.
  const lance = state.player.hand.find((card) => card.id === 'ember-lance');
  if (lance) {
    ui.selectedUid = lance.uid;
    ui.targetLanes = legalTargets(state, 'player', lance);
    ui.targetSide = 'warden';
    ui.message = 'Ember Lance: choose a glowing target, or the Warden itself.';
  }
}
render();
