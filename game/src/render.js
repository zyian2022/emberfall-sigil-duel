// DOM rendering for Emberfall: title, the three-shrine table, hands,
// portraits, intent banner, log and the win / loss overlays.

import { SIGILS, SIGIL_ORDER } from './cards.js';
import { DIFFICULTIES, LANE_NAMES, effectiveCost, laneSigilFor } from './state.js';

function esc(text) {
  return String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

export function sigilBadge(sigilId) {
  const sigil = SIGILS[sigilId];
  return `<span class="sigil-badge sigil-${sigilId}" title="${sigil.name}">${sigil.glyph}</span>`;
}

// Geometric card art: rays, the sigil glyph and an orbit of cost pips.
// Every card's art is drawn from its sigil and cost, so no image files ship.
export function cardArtSvg(card) {
  const sigil = SIGILS[card.sigil];
  // Each named card gets its own ray count, rotation and inner ring style,
  // derived from its art key so the same card always draws the same emblem.
  const artSeed = [...card.art].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const rayCount = 8 + (artSeed % 9);
  const rotation = (artSeed % 360) * Math.PI / 180;
  const rays = Array.from({ length: rayCount }, (_, i) => {
    const angle = rotation + (i * Math.PI * 2) / rayCount;
    const x2 = 50 + Math.cos(angle) * 46;
    const y2 = 34 + Math.sin(angle) * 32;
    return `<line x1="50" y1="34" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${sigil.color}" stroke-opacity="0.35" stroke-width="2"/>`;
  }).join('');
  const pips = Array.from({ length: card.cost }, (_, i) => {
    const angle = (i / Math.max(1, card.cost)) * Math.PI * 2 - Math.PI / 2;
    const x = 50 + Math.cos(angle) * 30;
    const y = 34 + Math.sin(angle) * 22;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${sigil.color}"/>`;
  }).join('');
  return `<svg class="card-art" viewBox="0 0 100 68" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="100" height="68" fill="${sigil.deep}"/>
    ${rays}
    <circle cx="50" cy="34" r="21" fill="none" stroke="${sigil.color}" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="${3 + (artSeed % 5)} ${2 + (artSeed % 4)}"/>
    <circle cx="50" cy="34" r="17" fill="rgba(0,0,0,0.35)" stroke="${sigil.color}" stroke-width="2"/>
    <text x="90" y="62" text-anchor="middle" font-size="13" fill="${sigil.color}" fill-opacity="0.8">${card.kind === 'creature' ? '♞' : '✦'}</text>
    <text x="50" y="43" text-anchor="middle" font-size="24" fill="${sigil.color}">${sigil.glyph}</text>
    ${pips}
  </svg>`;
}

export function handCardHtml(state, card, ui) {
  const cost = effectiveCost(state, 'player', card);
  const discounted = cost < card.cost;
  const affordable = cost <= state.player.mana && state.turn === 'player' && !ui.busy;
  const selected = ui.selectedUid === card.uid;
  const sigil = SIGILS[card.sigil];
  const stats = card.kind === 'creature'
    ? `<span class="stat stat-power" title="Power">${card.powerNow}</span><span class="stat stat-health" title="Health">${card.healthNow}</span>`
    : `<span class="stat stat-spell">✦</span>`;
  return `<button type="button" class="hand-card sigil-frame-${card.sigil} ${affordable ? 'playable' : 'dimmed'} ${selected ? 'selected' : ''}"
      data-action="select-card" data-uid="${card.uid}" aria-label="${esc(card.name)}, cost ${cost}">
    <span class="card-cost ${discounted ? 'discounted' : ''}">${cost}</span>
    <span class="card-name">${esc(card.name)}</span>
    ${cardArtSvg(card)}
    <span class="card-kind">${sigil.glyph} ${sigil.name} ${card.kind === 'creature' ? 'Creature' : 'Spell'}</span>
    <span class="card-text">${esc(card.text)}</span>
    <span class="card-stats">${stats}</span>
  </button>`;
}

export function boardCardHtml(card, who, lane, ui) {
  if (!card) return '';
  const sigil = SIGILS[card.sigil];
  const hurt = card.healthNow < card.healthMax;
  const targetable = ui.targetLanes?.includes(lane) && ui.targetSide === who;
  return `<div class="board-card sigil-frame-${card.sigil} ${card.justPlayed ? 'just-played' : ''} ${card.sick ? 'sick' : ''} ${targetable ? 'targetable' : ''}"
      data-action="lane" data-lane="${lane}" data-side="${who}" role="button" aria-label="${esc(card.name)} ${card.powerNow} power ${card.healthNow} health">
    <span class="board-card-top"><span class="board-card-name">${esc(card.name)}</span>${sigilBadge(card.sigil)}</span>
    <span class="board-card-art">${cardArtSvg(card)}</span>
    <span class="board-card-meta">${sigil.name}${card.keywords.length ? ` · ${card.keywords.join(' · ')}` : ''}${card.resonant ? ' · <b class="resonant-tag">Resonant +1/+1</b>' : ''}${card.sick ? ' · <i>ready next turn</i>' : ''}</span>
    <span class="board-card-stats">
      <span class="stat stat-power">${card.powerNow}</span>
      <span class="stat stat-health ${hurt ? 'hurt' : ''}">${card.healthNow}</span>
    </span>
  </div>`;
}

function laneSlotHtml(state, who, lane, ui) {
  const card = (who === 'player' ? state.player : state.warden).lanes[lane];
  const isTarget = ui.targetLanes?.includes(lane) && ui.targetSide === who;
  const shrine = laneSigilFor(state.round, lane);
  const resonantHint = who === 'player' && !card && ui.selectedCard?.kind === 'creature' && ui.selectedCard.sigil === shrine;
  return `<div class="lane-slot lane-${who} ${isTarget ? 'targetable' : ''} ${resonantHint ? 'resonant-hint' : ''}"
      data-action="lane" data-lane="${lane}" data-side="${who}">
    ${card ? boardCardHtml(card, who, lane, ui) : `<span class="lane-empty">${sigilBadge(shrine)}<span>${isTarget ? (resonantHint ? 'Resonance! +1/+1' : 'Play here') : 'Empty lane'}</span></span>`}
  </div>`;
}

function manaCrystals(side) {
  return Array.from({ length: side.manaMax }, (_, i) =>
    `<span class="crystal ${i < side.mana ? 'full' : 'spent'}"></span>`).join('');
}

function portraitHtml(state, who, ui) {
  const side = who === 'player' ? state.player : state.warden;
  const name = who === 'player' ? 'You · Sigil Duelist' : 'The Hollow Warden';
  const faceTarget = who === 'warden' && ui.targetLanes?.includes('face');
  return `<div class="portrait portrait-${who} ${faceTarget ? 'targetable' : ''}" data-action="face" data-side="${who}">
    <span class="portrait-face">${who === 'player' ? '♞' : '♜'}</span>
    <span class="portrait-main">
      <span class="portrait-name">${name}</span>
      <span class="portrait-life"><span class="heart">♥</span> ${side.life} life</span>
      <span class="portrait-mana" title="Mana ${side.mana} of ${side.manaMax}">${manaCrystals(side)}<b>${side.mana}/${side.manaMax}</b></span>
    </span>
    <span class="portrait-deck" title="Cards left in deck">▤ ${side.deck.length}</span>
  </div>`;
}

function wardenHandHtml(state) {
  const backs = state.warden.hand.map((card, i) =>
    `<span class="card-back sigil-frame-${card.sigil}" style="--tilt:${(i - (state.warden.hand.length - 1) / 2) * 7}deg">${SIGILS[card.sigil].glyph}</span>`).join('');
  return `<div class="warden-hand" aria-label="The Warden holds ${state.warden.hand.length} cards">${backs}<span class="warden-hand-count">${state.warden.hand.length} in hand</span></div>`;
}

function shrineRowHtml(state) {
  return `<div class="shrine-row">${LANE_NAMES.map((name, lane) => {
    const shrine = SIGILS[laneSigilFor(state.round, lane)];
    return `<div class="shrine shrine-${shrine.id}">${shrine.glyph} ${name} · ${shrine.name} shrine</div>`;
  }).join('')}</div>`;
}

function logHtml(state) {
  const lines = state.log.slice(-3).map((line) => `<div>${esc(line)}</div>`).join('');
  return `<div class="battle-log" aria-live="polite">${lines}</div>`;
}

function chainHtml(state) {
  const side = state.player;
  if (!side.chainSigil || side.chainCount < 1) {
    return '<span class="chain-idle">Chain: two of one sigil, the rest cost 1 less</span>';
  }
  const sigil = SIGILS[side.chainSigil];
  return `<span class="chain-active sigil-frame-${side.chainSigil}">${sigil.glyph} ${sigil.name} chain ×${side.chainCount} — next ${sigil.name} card costs 1 less</span>`;
}

export function battleHtml(state, ui) {
  const hand = state.player.hand.map((card) => handCardHtml(state, card, ui)).join('');
  const endLabel = ui.busy ? 'The Warden moves…' : 'End Turn ⏎';
  return `<section class="battle">
    <header class="top-bar">
      ${portraitHtml(state, 'warden', ui)}
      <div class="intent-banner"><span class="intent-eye">👁</span> ${esc(state.intent || 'The Warden watches the shrines.')}</div>
      ${wardenHandHtml(state)}
    </header>
    <div class="lanes lanes-warden">${[0, 1, 2].map((lane) => laneSlotHtml(state, 'warden', lane, ui)).join('')}</div>
    ${shrineRowHtml(state)}
    <div class="lanes lanes-player">${[0, 1, 2].map((lane) => laneSlotHtml(state, 'player', lane, ui)).join('')}</div>
    <footer class="bottom-bar">
      <div class="player-column">
        ${portraitHtml(state, 'player', ui)}
        <div class="round-line">Round ${state.round} · ${chainHtml(state)}</div>
        ${logHtml(state)}
      </div>
      <div class="hand" aria-label="Your hand">${hand || '<div class="hand-empty">Your hand is empty — end the turn to draw.</div>'}</div>
      <div class="controls">
        <button type="button" class="end-turn" data-action="end-turn" ${ui.busy || state.turn !== 'player' ? 'disabled' : ''}>${endLabel}</button>
        <button type="button" class="small-button" data-action="help">How to play (H)</button>
        <button type="button" class="small-button" data-action="mute">${ui.muted ? 'Sound off (M)' : 'Sound on (M)'}</button>
        <div class="hint">${esc(ui.message || 'Click a card, then a glowing lane. Keys 1–7 pick, Q W E play.')}</div>
      </div>
    </footer>
  </section>`;
}

function titleCardsHtml() {
  const showcase = ['pyre-drake', 'leviathan', 'elder-oak', 'sky-sovereign'];
  return `<div class="title-cards">${showcase.map((id, i) => {
    const sigil = SIGILS[SIGIL_ORDER[i]];
    return `<div class="title-card sigil-frame-${sigil.id}" style="--tilt:${(i - 1.5) * 6}deg">
      <span class="title-card-glyph">${sigil.glyph}</span>
      <span class="title-card-sigil">${sigil.name}</span>
      <span class="title-card-verb">${sigil.verb}</span>
    </div>`;
  }).join('')}</div>`;
}

export function titleHtml(state, ui) {
  const difficulties = Object.values(DIFFICULTIES).map((level) =>
    `<button type="button" class="difficulty ${ui.difficulty === level.id ? 'chosen' : ''}" data-action="difficulty" data-level="${level.id}">
       <b>${level.label}</b><span>${level.blurb}</span>
     </button>`).join('');
  return `<section class="title-screen">
    <div class="title-kicker">A DUEL OF FOUR SIGILS · THREE SHRINES · ONE HOLLOW COURT</div>
    <h1 class="game-title">EMBERFALL</h1>
    <p class="title-tagline">Hold the shrines. Chain your sigils. Bring the Hollow Warden to zero life before it brings you there.</p>
    ${titleCardsHtml()}
    <div class="title-rules">
      <span><b>▲●◆★</b> Match a creature to its shrine for <b>Resonance +1/+1</b></span>
      <span><b>Chain</b> two cards of one sigil and the rest cost <b>1 less</b></span>
      <span><b>Read</b> the Warden's announced intent — then counter it</span>
    </div>
    <div class="difficulty-row">${difficulties}</div>
    <button type="button" class="start-duel" data-action="start">⚔ Start the Duel</button>
    <div class="title-keys">Mouse or keys 1–7 + Q W E · Enter ends the turn · H for help</div>
  </section>`;
}

export function helpHtml() {
  return `<div class="overlay help-overlay" data-action="close-help">
    <div class="help-panel">
      <h2>How to play Emberfall</h2>
      <p><b>Goal.</b> Reduce the Hollow Warden from 20 life to 0. If your life reaches 0, the court keeps you.</p>
      <p><b>Your turn.</b> Mana refills and grows each round. Click a card in hand, then a glowing lane or target. Creatures hold one of three lanes; spells resolve at once.</p>
      <p><b>Combat.</b> When you end the turn, each ready creature strikes across its lane: the opposing creature, or the Warden's life if the lane is open. New creatures wait a turn unless they have <b>Rush</b>.</p>
      <p><b>Resonance.</b> Shrines rotate sigils every round. A creature played on its own sigil's shrine gains <b>+1/+1</b>.</p>
      <p><b>Sigil Chain.</b> After your first card of a sigil each turn, further cards of that sigil cost <b>1 less</b>. Plan the order of your hand.</p>
      <p><b>Keywords.</b> Pierce carries spare damage to life. Lifedrain heals you. Insight draws. Guard creatures are sturdy lane-holders.</p>
      <p><b>The Warden.</b> Its intent is announced at the top of the table. It plays, then its creatures strike back, then a new round begins and you draw.</p>
      <button type="button" class="start-duel" data-action="close-help">Back to the duel</button>
    </div>
  </div>`;
}

export function endHtml(state) {
  const won = state.winner === 'player';
  const stats = state.stats;
  return `<div class="overlay end-overlay ${won ? 'end-win' : 'end-loss'}">
    <div class="end-panel">
      <div class="end-glyph">${won ? '♛' : '♜'}</div>
      <h2 class="end-title">${won ? 'VICTORY' : 'DEFEAT'}</h2>
      <p class="end-line">${won
        ? 'The Hollow Court falls. The four sigils burn in your colours tonight.'
        : 'The Warden keeps the court — this time. Shuffle up and read its intent closer.'}</p>
      <div class="end-stats">
        <span><b>${state.round}</b> rounds</span>
        <span><b>${stats.damageDealt}</b> damage dealt</span>
        <span><b>${stats.creaturesSlain}</b> creatures slain</span>
        <span><b>${stats.resonantPlays}</b> resonant plays</span>
        <span><b>${Math.max(0, state.player.life)} ♥</b> your life left</span>
        <span><b>${Math.max(0, state.warden.life)} ♥</b> Warden life left</span>
      </div>
      <button type="button" class="start-duel" data-action="restart">↻ Duel Again</button>
      <button type="button" class="small-button" data-action="to-title">Change difficulty</button>
    </div>
  </div>`;
}

export function renderApp(root, state, ui) {
  let html = '';
  if (state.screen === 'title') html = titleHtml(state, ui);
  else html = battleHtml(state, ui);
  if (ui.showHelp) html += helpHtml();
  if ((state.screen === 'win' || state.screen === 'loss') && !ui.hideEnd) html += endHtml(state);
  root.innerHTML = html;
}
