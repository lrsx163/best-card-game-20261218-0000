// Card catalogue: four suits told apart by colour AND shape, each with its own verb.
export const SUITS = {
  ember: { glyph: '◆', label: 'Ember', verb: 'burn' },
  tide:  { glyph: '●', label: 'Tide',  verb: 'shield & draw' },
  thorn: { glyph: '▲', label: 'Thorn', verb: 'strike & mend' },
  void:  { glyph: '■', label: 'Void',  verb: 'drain & curse' },
};

// kind: strike | shield | burn | mend | draw | drain | curse
export const CARD_LIBRARY = [
  { id: 'ember-lance',   suit: 'ember', name: 'Ember Lance',   cost: 1, kind: 'strike', power: 5,  rules: 'Strike 5' },
  { id: 'cinder-hex',    suit: 'ember', name: 'Cinder Hex',    cost: 1, kind: 'burn',   power: 3,  rules: 'Burn 3 / turn ×3' },
  { id: 'pyre-blast',    suit: 'ember', name: 'Pyre Blast',    cost: 3, kind: 'strike', power: 13, rules: 'Strike 13' },
  { id: 'tide-aegis',    suit: 'tide',  name: 'Tide Aegis',    cost: 1, kind: 'shield', power: 7,  rules: 'Gain 7 shield' },
  { id: 'undertow',      suit: 'tide',  name: 'Undertow',      cost: 2, kind: 'draw',   power: 2,  rules: 'Draw 2, +4 shield' },
  { id: 'leviathan',     suit: 'tide',  name: 'Leviathan',     cost: 3, kind: 'shield', power: 15, rules: 'Gain 15 shield' },
  { id: 'thorn-jab',     suit: 'thorn', name: 'Thorn Jab',     cost: 1, kind: 'strike', power: 4,  rules: 'Strike 4, mend 2' },
  { id: 'briar-mend',    suit: 'thorn', name: 'Briar Mend',    cost: 2, kind: 'mend',   power: 9,  rules: 'Mend 9 HP' },
  { id: 'worldtree',     suit: 'thorn', name: 'Worldtree',     cost: 3, kind: 'mend',   power: 8,  rules: 'Mend 8, strike 6' },
  { id: 'void-siphon',   suit: 'void',  name: 'Void Siphon',   cost: 2, kind: 'drain',  power: 6,  rules: 'Drain 6 HP' },
  { id: 'null-curse',    suit: 'void',  name: 'Null Curse',    cost: 1, kind: 'curse',  power: 3,  rules: 'Foe −3 power next' },
  { id: 'event-horizon', suit: 'void',  name: 'Event Horizon', cost: 3, kind: 'drain',  power: 10, rules: 'Drain 10 HP' },
];

export function buildDeck(rng, copies = 3) {
  const deck = [];
  for (let c = 0; c < copies; c++)
    for (const card of CARD_LIBRARY) deck.push({ ...card, uid: card.id + '-' + c });
  return shuffle(deck, rng);
}

export function shuffle(cards, rng) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The chain system: consecutive same-suit plays multiply power, capped at x4.
export function chainMultiplier(chainCount) {
  return Math.min(1 + chainCount, 4);
}

export function cardFaceValue(card, chainCount) {
  return Math.round(card.power * chainMultiplier(chainCount));
}
