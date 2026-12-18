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

// Painted-silhouette card art: every named card gets its own creature or
// spell silhouette against a sigil-coloured sky, drawn in code so no image
// files ship. The sigil glyph rides in the corner, shape plus colour.
const ART_SHAPES = {
  imp: '<path d="M38 14 L46 26 L54 26 L62 14 L60 30 Q66 40 58 52 L54 62 L50 54 L46 62 L42 52 Q34 40 40 30 Z"/><circle cx="45" cy="36" r="2.4" fill="#ffd9a0"/><circle cx="55" cy="36" r="2.4" fill="#ffd9a0"/>',
  knight: '<path d="M50 8 L58 20 L58 34 L66 40 L62 62 L38 62 L34 40 L42 34 L42 20 Z"/><path d="M50 8 Q64 2 70 12 Q60 12 56 18 Z"/><rect x="45" y="28" width="10" height="3" fill="#ffd9a0"/>',
  drake: '<path d="M14 56 Q26 44 40 44 L30 20 Q44 26 50 38 Q58 22 76 16 L66 32 Q82 30 88 40 L72 46 Q76 56 66 60 L54 50 Q34 62 14 56 Z"/><circle cx="72" cy="38" r="2.4" fill="#ffd9a0"/>',
  lance: '<path d="M24 60 L68 16 L78 6 L74 20 L34 62 Z"/><path d="M66 8 Q80 18 74 30 Q86 24 84 36 Q74 48 62 40 Q54 24 66 8 Z" fill-opacity="0.85"/>',
  mist: '<path d="M40 62 L42 26 L36 26 L50 10 L64 26 L58 26 L60 62 Z"/><rect x="46" y="34" width="8" height="10" fill="#bfe9ff"/><path d="M8 54 Q26 46 44 54 T92 54 L92 62 L8 62 Z" fill-opacity="0.55"/>',
  oracle: '<path d="M14 34 Q50 8 86 34 Q50 60 14 34 Z"/><circle cx="50" cy="34" r="11" fill="#dff4ff"/><circle cx="50" cy="34" r="5" fill="#0d3d63"/>',
  leviathan: '<path d="M6 52 Q24 34 40 46 Q52 24 66 34 Q78 20 92 28 L84 40 Q94 44 90 54 Q70 46 58 56 Q40 64 24 58 Q12 60 6 52 Z"/><path d="M58 30 L66 14 L70 30 Z"/>',
  mend: '<path d="M6 48 Q20 36 34 48 T62 48 T94 48 L94 62 L6 62 Z"/><path d="M50 12 L56 26 L70 26 L59 35 L63 49 L50 40 L37 49 L41 35 L30 26 L44 26 Z" fill-opacity="0.9"/>',
  sprite: '<path d="M50 30 Q30 8 14 16 Q22 34 42 38 Q26 42 20 56 Q38 58 48 46 L48 62 L54 62 L54 46 Q64 58 82 56 Q76 42 60 38 Q80 34 88 16 Q72 8 52 30 Z"/><circle cx="51" cy="34" r="5" fill="#eaffea"/>',
  stag: '<path d="M36 6 L44 24 L40 20 L30 26 L40 30 L46 40 L42 62 L48 62 L50 48 L54 62 L60 62 L56 40 L62 30 L72 26 L62 20 L58 24 L66 6 L54 22 L48 22 Z"/><circle cx="47" cy="36" r="2" fill="#eaffea"/><circle cx="55" cy="36" r="2" fill="#eaffea"/>',
  oak: '<path d="M50 6 Q72 10 74 26 Q88 34 80 46 Q66 54 56 46 L58 62 L44 62 L46 46 Q34 54 20 46 Q12 34 26 26 Q28 10 50 6 Z"/><circle cx="42" cy="28" r="2.4" fill="#eaffea"/><circle cx="58" cy="28" r="2.4" fill="#eaffea"/>',
  roots: '<path d="M50 8 L56 30 L72 18 L60 36 L84 34 L62 44 L78 56 L56 48 L52 62 L46 48 L24 56 L40 44 L18 34 L42 36 L30 18 L44 30 Z"/>',
  duelist: '<path d="M20 58 L74 12 L80 8 L76 16 L28 62 Z"/><path d="M80 58 L26 12 L20 8 L24 16 L72 62 Z"/><circle cx="50" cy="34" r="6" fill="#fff3cf"/>',
  herald: '<path d="M12 34 Q34 14 52 24 L46 8 L62 20 Q80 14 90 24 L70 30 Q78 42 64 48 L52 40 L46 58 L38 42 Q20 46 12 34 Z"/><path d="M54 42 L45 56 L55 56 L47 68 L64 52 L53 52 Z" fill="#fff3cf"/>',
  sovereign: '<path d="M28 44 L22 18 L40 32 L50 12 L60 32 L78 18 L72 44 Z"/><path d="M14 52 Q34 42 50 50 Q66 42 86 52 L80 62 Q50 54 20 62 Z"/><circle cx="50" cy="36" r="4" fill="#fff3cf"/>',
  gust: '<path d="M10 26 Q44 10 66 24 Q82 34 70 46 Q60 54 52 44 Q62 40 58 30 Q44 20 18 34 Z"/><path d="M6 48 Q34 38 56 46 L50 54 Q28 48 10 56 Z" fill-opacity="0.8"/>',
};

export function cardArtSvg(card) {
  const sigil = SIGILS[card.sigil];
  const shape = ART_SHAPES[card.art] || ART_SHAPES.lance;
  const stars = [12, 30, 70, 88].map((x, i) =>
    `<circle cx="${x}" cy="${8 + (i % 3) * 7}" r="1.3" fill="#ffffff" fill-opacity="0.65"/>`).join('');
  return `<svg class="card-art" style="background:${sigil.deep}" viewBox="0 0 100 68" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky-${card.art}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sigil.deep}"/><stop offset="1" stop-color="#0a0e24"/>
    </linearGradient></defs>
    <rect width="100" height="68" fill="url(#sky-${card.art})"/>
    ${stars}
    <circle cx="84" cy="14" r="8" fill="${sigil.color}" fill-opacity="0.28"/>
    <ellipse cx="50" cy="64" rx="46" ry="7" fill="#000000" fill-opacity="0.45"/>
    <g transform="translate(0 4) scale(1 0.88)" fill="#10142e" stroke="${sigil.color}" stroke-width="1.6" stroke-linejoin="round">${shape}</g>
    <text x="10" y="16" font-size="12" fill="${sigil.color}">${sigil.glyph}</text>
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
  const fx = state.fx?.[`${who}-${lane}`];
  return `<div class="lane-slot lane-${who} ${isTarget ? 'targetable' : ''} ${resonantHint ? 'resonant-hint' : ''}"
      data-action="lane" data-lane="${lane}" data-side="${who}">
    ${card ? boardCardHtml(card, who, lane, ui) : `<span class="lane-empty">${sigilBadge(shrine)}<span>${isTarget ? (resonantHint ? 'Resonance! +1/+1' : 'Play here') : 'Empty lane'}</span></span>`}
    ${fx ? `<span class="lane-fx lane-fx-${fx.kind}">${fx.text}</span>` : ''}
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
    const next = SIGILS[laneSigilFor(state.round + 1, lane)];
    return `<div class="shrine shrine-${shrine.id}">${shrine.glyph} ${name} · ${shrine.name} shrine <span class="shrine-next" title="Next round this shrine turns to ${next.name}">next ${next.glyph}</span></div>`;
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
  const showcase = [
    { id: 'pyre-drake', name: 'Pyre Drake', art: 'drake', sigil: 'ember', stats: '5 / 4' },
    { id: 'leviathan', name: 'Deep Leviathan', art: 'leviathan', sigil: 'tide', stats: '5 / 7' },
    { id: 'elder-oak', name: 'Elder Oakheart', art: 'oak', sigil: 'grove', stats: '4 / 8' },
    { id: 'sky-sovereign', name: 'Sky Sovereign', art: 'sovereign', sigil: 'gale', stats: '7 / 6' },
  ];
  return `<div class="title-cards">${showcase.map((card, i) => {
    const sigil = SIGILS[SIGIL_ORDER[i]];
    return `<div class="title-card sigil-frame-${sigil.id}" style="--tilt:${(i - 1.5) * 6}deg">
      <span class="title-card-name">${card.name}</span>
      ${cardArtSvg(card)}
      <span class="title-card-sigil">${sigil.glyph} ${sigil.name} · ${card.stats}</span>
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
