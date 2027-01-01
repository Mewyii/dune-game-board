import { TestBed } from '@angular/core/testing';
import { ActionField } from 'src/app/types';
import { GameState } from 'src/app/types/ai';
import { Player } from 'src/app/types/player';
import { BoardSpacesService } from '../board-spaces.service';
import { LocationsService, OwnedLocation } from '../location-manager.service';
import { PlayerResourcesService, Resources } from '../player-resources.service';
import { SettingsService } from '../settings.service';
import { AIPlayersService } from './ai-players.service';
import { AIBoardSpacesService } from './ai-board-spaces.service';
import { AIEffectEvaluationService } from './ai.effect-evaluation.service';

const aiPlayerId = 1;
const enemyPlayerId = 2;

describe('AIBoardSpacesService', () => {
  let service: AIBoardSpacesService;
  let enemyResources: Resources;
  let boardSpaces: ActionField[];

  beforeEach(() => {
    enemyResources = createResources({ spice: 5 });
    boardSpaces = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: SettingsService, useValue: {} },
        {
          provide: BoardSpacesService,
          useValue: { getBoardSpace: (fieldId: string) => boardSpaces.find((x) => x.title.en === fieldId) },
        },
        { provide: LocationsService, useValue: {} },
        { provide: AIEffectEvaluationService, useValue: {} },
        { provide: AIPlayersService, useValue: {} },
        {
          provide: PlayerResourcesService,
          useValue: { getPlayerResources: (playerId: number) => (playerId === enemyPlayerId ? enemyResources : undefined) },
        },
      ],
    });
    service = TestBed.inject(AIBoardSpacesService);
  });

  it('blocks a board space with costs the AI cannot pay but the enemy can before free board spaces', () => {
    const spiceSpace = createBoardSpace('spice-market', [{ type: 'spice', amount: 2 }]);
    const freeSpace = createBoardSpace('free-field', []);
    const gameState = createGameState({
      boardSpaces: [freeSpace, spiceSpace],
      playerResources: createResources({ spice: 0 }),
    });

    const blockedFieldIds = service.getBoardSpaceIdsToBlock(createPlayer(aiPlayerId), gameState, 1);

    expect(blockedFieldIds).toEqual(['spice-market']);
  });

  it('shields the imperial fief before cheaper locations', () => {
    boardSpaces = [createBoardSpace('Arrakeen', [{ type: 'water', amount: 2 }]), createBoardSpace('Imperial Basin', [])];
    const gameState = createGameState({
      playerLocations: [createOwnedLocation('Arrakeen', false), createOwnedLocation('Imperial Basin', false)],
      imperialFiefLocationId: 'Arrakeen',
    });

    expect(service.getLocationToShield(createPlayer(aiPlayerId), gameState)).toBe('Arrakeen');
  });

  it('shields the cheapest unshielded location when the imperial fief is already shielded', () => {
    boardSpaces = [
      createBoardSpace('Arrakeen', []),
      createBoardSpace('Imperial Basin', []),
      createBoardSpace('Carthag', [{ type: 'water', amount: 1 }]),
    ];
    const gameState = createGameState({
      playerLocations: [
        createOwnedLocation('Arrakeen', true),
        createOwnedLocation('Imperial Basin', true),
        createOwnedLocation('Carthag', false),
      ],
      imperialFiefLocationId: 'Arrakeen',
    });

    expect(service.getLocationToShield(createPlayer(aiPlayerId), gameState)).toBe('Carthag');
  });
});

function createOwnedLocation(locationId: string, isShielded: boolean): OwnedLocation {
  return { locationId, playerId: aiPlayerId, isShielded } as OwnedLocation;
}

function createBoardSpace(fieldId: string, costs: ActionField['costs']): ActionField {
  return { title: { en: fieldId, de: fieldId }, actionType: 'spice', rewards: [], costs, pathToImage: '' };
}

function createResources(amounts: Partial<Resources>): Resources {
  return { solari: 0, spice: 0, water: 0, persuasion: 0, ...amounts } as Resources;
}

function createPlayer(playerId: number): Player {
  return { id: playerId } as Player;
}

function createGameState(
  overrides: Partial<Pick<GameState, 'boardSpaces' | 'playerResources' | 'playerLocations' | 'imperialFiefLocationId'>>,
): GameState {
  return {
    agentsOnFields: [],
    playerLocations: [],
    enemyPlayers: [createPlayer(enemyPlayerId)],
    boardSpaces: [],
    playerResources: createResources({}),
    ...overrides,
  } as unknown as GameState;
}
