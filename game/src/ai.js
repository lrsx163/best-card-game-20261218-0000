// Vesper the Owl: a readable opponent. Her intent is telegraphed one turn ahead,
// and she reacts to your shield, her HP and her own chain — so you can counter her.
import { chainMultiplier } from './cards.js';
import { resolveCard, drawCards, tickBurn } from './state.js';

export function scoreCardForVesper(state, card) {
  const foe = state.foe, you = state.you;
  const chain = state.foeChainSuit === card.suit ? state.foeChainCount + 1 : 0;
  const power = card.power * chainMultiplier(chain);
  let score = power;
  if (card.kind === 'strike' || card.kind === 'drain') {
    if (power >= you.hp + you.shield) score += 100;              // lethal: take it
    if (you.shield >= 10 && card.kind === 'strike') score -= 6;  // hates hitting aegis
  }
  if (card.kind === 'shield' && foe.hp < 16) score += 9;         // turtles when hurt
  if (card.kind === 'mend' && foe.hp < 20) score += 10;
  if (card.kind === 'mend' && foe.hp > 30) score -= 8;
  if (card.kind === 'burn' && you.burnTurns === 0) score += 5;   // keeps burn rolling
  if (card.kind === 'curse' && state.chainCount > 0) score += 4; // breaks your chain plans
  if (chain > 0) score += 4;                                     // loves chaining suits
  return score;
}

export function chooseVesperCard(state, energy) {
  let best = null, bestScore = -Infinity;
  state.foe.hand.forEach((card, i) => {
    if (card.cost > energy) return;
    const s = scoreCardForVesper(state, card) + state.rng() * 2;
    if (s > bestScore) { bestScore = s; best = { card, index: i }; }
  });
  return best;
}

// Telegraph: the strongest card she could play next turn, shown to the player.
export function telegraphIntent(state) {
  const pick = chooseVesperCard(state, Math.min(3 + Math.floor(state.turn / 2), 6));
  state.foeIntent = pick ? pick.card : null;
  return state.foeIntent;
}

export function runVesperTurn(state) {
  const played = [];
  const burnNote = tickBurn(state, state.foe);
  if (burnNote) played.push(burnNote);
  let energy = Math.min(3 + Math.floor(state.turn / 2), 6);
  state.foeChainSuit = null; state.foeChainCount = 0;
  while (!state.winner) {
    const pick = chooseVesperCard(state, energy);
    if (!pick) break;
    energy -= pick.card.cost;
    state.foe.hand.splice(pick.index, 1);
    state.foe.discard.push(pick.card);
    if (state.foeChainSuit === pick.card.suit) state.foeChainCount++;
    else { state.foeChainSuit = pick.card.suit; state.foeChainCount = 0; }
    const events = resolveCard(state, state.foe, state.you, pick.card, state.foeChainCount);
    state.lastFoeCard = pick.card;
    played.push(events.join(' · '));
    if (played.length > 5) break;
  }
  drawCards(state, state.foe, 2);
  const yourBurn = tickBurn(state, state.you);
  if (yourBurn) played.push(yourBurn);
  state.turn++;
  state.maxEnergy = Math.min(3 + Math.floor((state.turn - 1) / 2), 6);
  state.energy = state.maxEnergy;
  state.phase = 'player';
  telegraphIntent(state);
  state.log = played.length ? 'Vesper: ' + played.join(' · ') : 'Vesper waits, watching.';
  return played;
}
