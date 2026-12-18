// Rendering: big legible cards, HP bars, shield/burn/chain badges, telegraphed intent.
import { SUITS, chainMultiplier } from './cards.js';

const $ = (id) => document.getElementById(id);

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const cls = ['card', card.suit, opts.mini ? 'mini' : '', opts.unaffordable ? 'unaffordable' : '', opts.slam ? 'slam' : ''].join(' ');
  return `<div class="${cls}" ${opts.index !== undefined ? `data-index="${opts.index}"` : ''}>
    <div class="cost">${card.cost}</div>
    <div class="suit">${suit.glyph}</div>
    <div class="name">${card.name}</div>
    <div class="power">${card.power}</div>
    <div class="rules">${card.rules}</div>
    ${opts.key ? `<div class="key">[${opts.key}]</div>` : ''}
  </div>`;
}

function badges(who, chainSuit, chainCount) {
  const parts = [];
  if (who.shield > 0) parts.push(`<span class="badge shield">🛡 Shield ${who.shield}</span>`);
  if (who.burnTurns > 0) parts.push(`<span class="badge burn">🔥 Burn ${who.burn}×${who.burnTurns}</span>`);
  if (who.curse > 0) parts.push(`<span class="badge burn">■ Cursed −${who.curse}</span>`);
  if (chainSuit && chainCount > 0)
    parts.push(`<span class="badge chain">${SUITS[chainSuit].glyph} CHAIN ×${chainMultiplier(chainCount)}</span>`);
  return parts.join('') || '<span class="badge">—</span>';
}

export function renderMatch(state) {
  $('foe-hp-fill').style.width = (state.foe.hp / state.foe.maxHp * 100) + '%';
  $('you-hp-fill').style.width = (state.you.hp / state.you.maxHp * 100) + '%';
  $('foe-hp-text').textContent = `❤ ${state.foe.hp} / ${state.foe.maxHp}`;
  $('you-hp-text').textContent = `❤ ${state.you.hp} / ${state.you.maxHp}`;
  $('foe-badges').innerHTML = badges(state.foe, state.foeChainSuit, state.foeChainCount);
  $('you-badges').innerHTML = badges(state.you, state.chainSuit, state.chainCount);
  $('turn-banner').textContent = state.winner ? 'Duel over' : `⚔ Turn ${state.turn} ⚔`;
  $('intent').innerHTML = state.foeIntent && !state.winner
    ? `🦉 Vesper telegraphs: <b>${SUITS[state.foeIntent.suit].glyph} ${state.foeIntent.name} — ${state.foeIntent.rules}</b> next turn!`
    : '';
  $('foe-played').outerHTML = state.lastFoeCard
    ? `<div id="foe-played">${cardHtml(state.lastFoeCard, { mini: true, slam: true })}</div>`
    : '<div class="played-slot" id="foe-played">Vesper\u2019s<br>card</div>';
  $('you-played').outerHTML = state.lastYouCard
    ? `<div id="you-played">${cardHtml(state.lastYouCard, { mini: true, slam: true })}</div>`
    : '<div class="played-slot" id="you-played">Your<br>card</div>';
  $('log').textContent = state.log;
  $('hand').innerHTML = state.you.hand.map((card, i) =>
    cardHtml(card, { index: i, key: i + 1, unaffordable: card.cost > state.energy || state.phase !== 'player' })).join('');
  let pips = '';
  for (let i = 0; i < state.maxEnergy; i++)
    pips += `<span class="pip${i < state.energy ? '' : ' spent'}"></span>`;
  $('energy').innerHTML = `⚡ ${state.energy}/${state.maxEnergy} ${pips}`;
  $('end-turn').disabled = state.phase !== 'player' || !!state.winner;
}

export function floatText(text, x, y, color) {
  const el = document.createElement('div');
  el.className = 'floater'; el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = color;
  document.getElementById('app').appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

export function showScreen(id) {
  for (const s of ['title-screen', 'pause-screen', 'end-screen'])
    $(s).classList.toggle('show', s === id);
}

export function renderEndScreen(state) {
  const won = state.winner === 'you';
  $('end-title').textContent = won ? '🏆 Victory!' : '🦉 Defeat';
  $('end-score').textContent = `You ${state.you.hp} HP  —  Vesper ${state.foe.hp} HP`;
  $('end-text').textContent = won
    ? `The Owl bows. ${state.stats.played} cards played, best chain ×${state.stats.bestChain}, ${state.stats.damageDealt} damage dealt in ${state.turn} turns.`
    : `Vesper's talons win this time. Best chain ×${state.stats.bestChain} in ${state.turn} turns — shield her telegraphed cards and chain suits to strike back.`;
  showScreen('end-screen');
}
