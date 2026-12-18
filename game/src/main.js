// Emberfall Duel bootstrap: input (click / touch / keys 1-5), screens, demo states.
import { createMatch, playPlayerCard, endPlayerTurn } from './state.js';
import { runVesperTurn, telegraphIntent } from './ai.js';
import { renderMatch, renderEndScreen, showScreen, floatText } from './render.js';
import { sfx, toggleSound } from './audio.js';

let state = createMatch();
telegraphIntent(state);
let started = false;

function refresh() {
  renderMatch(state);
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.addEventListener('click', () => playFromHand(Number(el.dataset.index)));
  });
  if (state.winner) {
    renderEndScreen(state);
    if (state.winner === 'you') sfx.victory(); else sfx.defeat();
  }
}

function playFromHand(index) {
  if (!started || state.phase !== 'player' || state.winner) return;
  const before = state.foe.hp;
  const card = playPlayerCard(state, index);
  if (!card) return;
  sfx.playCard(state.chainCount);
  if (card.kind === 'shield' || card.kind === 'draw') sfx.shield();
  if (card.kind === 'burn') sfx.burn();
  if (state.foe.hp < before) { sfx.hit(); floatText('-' + (before - state.foe.hp), 330, 120, '#ff8a7a'); }
  if (state.chainCount > 0) floatText('CHAIN ×' + Math.min(1 + state.chainCount, 4), 560, 300, '#ffe27a');
  refresh();
}

function finishTurn() {
  if (!started || state.phase !== 'player' || state.winner) return;
  sfx.endTurn();
  endPlayerTurn(state);
  refresh();
  setTimeout(() => { runVesperTurn(state); sfx.hit(); refresh(); }, 650);
}

function startDuel(seed) {
  state = createMatch(seed ?? Math.floor(Math.random() * 1e9));
  telegraphIntent(state);
  started = true;
  showScreen(null);
  refresh();
}

// Deterministic staged states so screenshots show real gameplay moments.
function stageDemo(name) {
  startDuel(20261218);
  const byId = (id) => state.you.hand.findIndex((c) => c.id === id);
  if (name === 'title') { started = false; showScreen('title-screen'); refresh(); showScreen('title-screen'); return; }
  if (name === 'cover' || name === 'chain') {
    state.turn = 4; state.maxEnergy = 5; state.energy = 5;
    state.you.hp = 26; state.foe.hp = 21; state.foe.shield = 4;
    state.you.hand = ['ember-lance', 'cinder-hex', 'pyre-blast', 'tide-aegis', 'void-siphon']
      .map((id) => state.you.deck.find((c) => c.id === id) || state.you.hand[0]);
    playPlayerCard(state, 0);            // Ember Lance
    playPlayerCard(state, 0);            // Cinder Hex -> CHAIN x2, burn on Vesper
    state.lastFoeCard = state.foe.deck.find((c) => c.id === 'leviathan');
    state.foeIntent = state.foe.deck.find((c) => c.id === 'event-horizon');
    state.log = 'Cinder Hex chains! Vesper burns — shield before Event Horizon lands!';
    refresh(); return;
  }
  if (name === 'victory' || name === 'defeat') {
    state.turn = 9; state.stats = { played: 23, bestChain: 4, damageDealt: 41 };
    if (name === 'victory') { state.you.hp = 14; state.foe.hp = 0; state.winner = 'you'; }
    else { state.you.hp = 0; state.foe.hp = 11; state.winner = 'foe'; }
    refresh(); return;
  }
  refresh();
}

document.getElementById('start-btn').addEventListener('click', () => startDuel());
document.getElementById('again-btn').addEventListener('click', () => startDuel());
document.getElementById('restart-btn').addEventListener('click', () => startDuel());
document.getElementById('resume-btn').addEventListener('click', () => showScreen(null));
document.getElementById('pause-btn').addEventListener('click', () => showScreen('pause-screen'));
document.getElementById('end-turn').addEventListener('click', finishTurn);
document.getElementById('sound-btn').addEventListener('click', (e) => {
  e.target.textContent = toggleSound() ? '🔊 Sound' : '🔇 Muted';
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') playFromHand(Number(e.key) - 1);
  else if (e.key === 'Enter') finishTurn();
  else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') showScreen('pause-screen');
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) { document.body.classList.add('still'); stageDemo(shot); }
else { showScreen('title-screen'); refresh(); showScreen('title-screen'); }
window.__emberfall = { get state() { return state; }, playFromHand, finishTurn, startDuel };
