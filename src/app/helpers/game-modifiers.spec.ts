import { TechTileModifier } from 'src/app/services/game-modifier.service';
import { TechTileCard } from 'src/app/types/tech-tile';
import { getTechTileCostModifier } from './game-modifiers';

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
