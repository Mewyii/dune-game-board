import { EffectType } from 'src/app/types';

// Roughly the base values of the AI effect evaluation at game start, without any player specific game state.
export const FACTION_INFLUENCE_VALUE = 2.5;
export const COMBAT_FIELD_TROOP_VALUE_FACTOR = 1.125;
export const COMBAT_FIELD_DREADNOUGHT_VALUE_FACTOR = 1.25;

const COUNCIL_SEAT_VALUE = 5.75;
const FACTION_INFLUENCE_CHOICE_VALUE = 3.5;

export const NEUTRAL_REWARD_VALUES: Partial<Record<EffectType, number>> = {
  water: 3,
  spice: 2.4,
  solari: 1.2,
  persuasion: 2.5,
  'leader-heal': 2,
  'leader-wound': -2,
  troop: 1.6,
  'loose-troop': -1.6,
  dreadnought: 14,
  tech: 2,
  'tech-or-solari': 2,
  'tech-tile-trash': -5,
  'card-draw': 1.8,
  'card-discard': -1.6,
  'card-trash': 1.5,
  'card-trash-from-hand': 1.5,
  'card-trash-in-play': 1.5,
  focus: 1.5,
  'card-draw-or-destroy': 2,
  'card-return-to-hand': 2,
  'trash-self': -1.25,
  intrigue: 2,
  'intrigue-draw': 0.25,
  'intrigue-trash': -1.2,
  foldspace: 2.1,
  // A council seat always comes with an additional faction influence of choice.
  'council-seat-small': COUNCIL_SEAT_VALUE + FACTION_INFLUENCE_CHOICE_VALUE,
  'council-seat-large': COUNCIL_SEAT_VALUE + FACTION_INFLUENCE_CHOICE_VALUE,
  'sword-master': 20,
  agent: 20,
  'agent-lift': 2.5,
  mentat: 2.5,
  'victory-point': 8,
  sword: 1,
  combat: 1.5,
  shipping: 2.7,
  'faction-influence-up-choice': FACTION_INFLUENCE_CHOICE_VALUE,
  'faction-influence-up-emperor': FACTION_INFLUENCE_VALUE,
  'faction-influence-up-guild': FACTION_INFLUENCE_VALUE,
  'faction-influence-up-bene': FACTION_INFLUENCE_VALUE,
  'faction-influence-up-fremen': FACTION_INFLUENCE_VALUE,
  'faction-influence-up-twice-choice': 7,
  'faction-influence-down-choice': -2.5,
  'faction-influence-down-emperor': -3,
  'faction-influence-down-guild': -3,
  'faction-influence-down-bene': -3,
  'faction-influence-down-fremen': -3,
  'signet-ring': 3,
  'location-control': 9,
  'location-control-choice': 9,
  'shield-choice': 3.5,
  'troop-insert': 1,
  'troop-insert-or-retreat': 1,
  'troop-retreat': 1,
  'dreadnought-insert': 1,
  'dreadnought-insert-or-retreat': 1,
  'dreadnought-retreat': -3,
};
