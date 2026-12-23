import { GameModifiers, TechTileModifier } from 'src/app/services/game-modifier.service';
import { TechTileCard } from 'src/app/types/tech-tile';
import { getTechTileCostModifier, removeLeaderAbilityModifiers, setAsLeaderAbility } from './game-modifiers';

describe('leader ability modifiers', () => {
  it('removes only leader ability modifiers while keeping other modifiers', () => {
    const daraModifiers = setAsLeaderAbility<GameModifiers>({
      fieldCost: [{ id: 'dara-landsraad-costs', actionType: 'landsraad', costType: 'solari', amount: 2 }],
      combat: { id: 'dara-combat', combatMaxDeployableUnits: 5 },
    });
    const modifiers: GameModifiers = {
      ...daraModifiers,
      fieldCost: [
        ...(daraModifiers.fieldCost ?? []),
        { id: 'tech-spice-costs', actionType: 'spice', costType: 'water', amount: -1 },
      ],
    };

    const activeModifiers = removeLeaderAbilityModifiers(modifiers);

    expect(activeModifiers.fieldCost?.map((x) => x.id)).toEqual(['tech-spice-costs']);
    expect(activeModifiers.combat).toBeUndefined();
  });
});

describe('tech tile cost modifiers', () => {
  it('applies a tile-specific modifier only to that tech tile', () => {
    const modifiers: TechTileModifier[] = [{ id: 'cheaper-windtraps', techTileId: 'Windtraps', techAmount: -2 }];

    expect(getTechTileCostModifier(createTechTile('Windtraps', 5), modifiers)).toBe(-2);
    expect(getTechTileCostModifier(createTechTile('Ornithopters', 5), modifiers)).toBe(0);
  });

  it('applies a general modifier to every tech tile', () => {
    const modifiers: TechTileModifier[] = [{ id: 'cheaper-tech', techAmount: -1 }];

    expect(getTechTileCostModifier(createTechTile('Ornithopters', 5), modifiers)).toBe(-1);
  });
});

function createTechTile(name: string, costs: number): TechTileCard {
  return { name: { de: name, en: name }, costs };
}
