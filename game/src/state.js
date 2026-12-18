// Match state and rules: energy, chains, burn ticks, shields, win/loss.
import { buildDeck, shuffle, chainMultiplier } from './cards.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function makeDuelist(name, rng) {
  return {
    name, hp: 34, maxHp: 34, shield: 0, burn: 0, burnTurns: 0, curse: 0,
    deck: buildDeck(rng), hand: [], discard: [],
  };
}

export function createMatch(seed = 20261218) {
  const rng = makeRng(seed);
  const state = {
    rng, turn: 1, phase: 'player', winner: null,
    you: makeDuelist('You', rng), foe: makeDuelist('Vesper', rng),
    energy: 3, maxEnergy: 3,
    chainSuit: null, chainCount: 0, foeChainSuit: null, foeChainCount: 0,
    lastYouCard: null, lastFoeCard: null, foeIntent: null,
    log: 'Play cards, chain suits, break Vesper\u2019s guard!',
    stats: { played: 0, bestChain: 1, damageDealt: 0 },
  };
  drawCards(state, state.you, 5);
  drawCards(state, state.foe, 5);
  return state;
}

export function drawCards(state, who, n) {
  for (let i = 0; i < n; i++) {
    if (who.deck.length === 0) { who.deck = shuffle(who.discard, state.rng); who.discard = []; }
    if (who.deck.length && who.hand.length < 7) who.hand.push(who.deck.pop());
  }
}

function dealDamage(state, target, amount, source) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  if (source === state.you) state.stats.damageDealt += through;
  if (target.hp <= 0 && !state.winner)
    state.winner = target === state.foe ? 'you' : 'foe';
  return { blocked, through };
}

// Resolve one played card. chainCount is how many same-suit cards preceded it.
export function resolveCard(state, actor, target, card, chainCount) {
  const mult = chainMultiplier(chainCount);
  const power = Math.max(1, Math.round(card.power * mult) - (actor.curse || 0));
  actor.curse = 0;
  const events = [];
  switch (card.kind) {
    case 'strike': {
      const hit = dealDamage(state, target, power, actor);
      events.push(`${actor.name} strikes for ${hit.through}${hit.blocked ? ` (${hit.blocked} blocked)` : ''}`);
      if (card.id === 'thorn-jab') { actor.hp = Math.min(actor.maxHp, actor.hp + 2 * mult); events.push(`${actor.name} mends ${2 * mult}`); }
      if (card.id === 'worldtree') events.push(`${actor.name} mends ${power}`);
      break;
    }
    case 'shield':
      actor.shield += power; events.push(`${actor.name} gains ${power} shield`); break;
    case 'burn':
      target.burn = Math.max(target.burn, power); target.burnTurns = 3;
      events.push(`${target.name} burns for ${power}/turn`); break;
    case 'mend':
      actor.hp = Math.min(actor.maxHp, actor.hp + power);
      events.push(`${actor.name} mends ${power} HP`);
      if (card.id === 'worldtree') {
        const hit = dealDamage(state, target, 6 * mult, actor);
        events.push(`roots strike for ${hit.through}`);
      }
      break;
    case 'draw':
      drawCards(state, actor, 2); actor.shield += 4 * mult;
      events.push(`${actor.name} draws 2, +${4 * mult} shield`); break;
    case 'drain': {
      const hit = dealDamage(state, target, power, actor);
      actor.hp = Math.min(actor.maxHp, actor.hp + hit.through);
      events.push(`${actor.name} drains ${hit.through} HP`); break;
    }
    case 'curse':
      target.curse = power; events.push(`${target.name} cursed: next card −${power}`); break;
  }
  return events;
}

export function playPlayerCard(state, handIndex) {
  if (state.phase !== 'player' || state.winner) return null;
  const card = state.you.hand[handIndex];
  if (!card || card.cost > state.energy) return null;
  state.energy -= card.cost;
  state.you.hand.splice(handIndex, 1);
  state.you.discard.push(card);
  if (state.chainSuit === card.suit) state.chainCount++;
  else { state.chainSuit = card.suit; state.chainCount = 0; }
  state.stats.bestChain = Math.max(state.stats.bestChain, chainMultiplier(state.chainCount));
  state.stats.played++;
  const events = resolveCard(state, state.you, state.foe, card, state.chainCount);
  state.lastYouCard = card;
  state.log = events.join(' · ') + (state.chainCount ? `  CHAIN ×${chainMultiplier(state.chainCount)}!` : '');
  return card;
}

export function tickBurn(state, who) {
  if (who.burnTurns > 0 && who.burn > 0) {
    who.burnTurns--;
    const hit = dealDamage(state, who, who.burn, null);
    if (who.burnTurns === 0) who.burn = 0;
    return `${who.name} burns for ${hit.through}`;
  }
  return null;
}

export function endPlayerTurn(state) {
  if (state.winner) return;
  state.phase = 'foe';
  state.chainSuit = null; state.chainCount = 0;
  drawCards(state, state.you, 2);
}
