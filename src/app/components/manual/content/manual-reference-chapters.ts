import { ManualChapter, ManualGameValues, ManualSymbolEntry } from '../types';
import { text } from './manual-text';

export function createSymbolGlossaryChapter(values: ManualGameValues): ManualChapter {
  return {
    title: text('Symbole', 'Symbols'),
    topics: [
      {
        title: text('Ressourcen', 'Resources'),
        symbolEntries: [
          {
            symbols: '{resource:victory-point}',
            description: text('Siegpunkt: Macht über Arrakis.', 'Victory point: Power over Arrakis.'),
          },
          {
            symbols: '{resource:solari}',
            description: text(
              'Solari (in Mrd. Tonnen): die Währung des Imperiums.',
              'Solari (in billion tons): the currency of the empire.',
            ),
          },
          {
            symbols: '{resource:spice}',
            description: text(
              'Spice (in Tonnen): die wertvollste Ressource des Universums.',
              'Spice (in tons): the most valuable resource of the universe.',
            ),
          },
          {
            symbols: '{resource:water}',
            description: text(
              'Wasser und Wüstenausrüstung (in Tonnen): Alles, was man zum Überleben in der Wüste braucht.',
              'Water and Desert equipment (in tons): Everything needed to survive in the desert.',
            ),
          },
          {
            symbols: '{resource:agent}',
            description: text(
              'Agent: Kann mit passenden Karten auf Feldern eingesetzt werden, um dessen Ressourcen zu erhalten.',
              'Agent: Can be used with matching cards on board spaces to gain their resources.',
            ),
          },
          {
            symbols: '{resource:leader-health}',
            description: text('Leben: Die Gesundheit deines Anführers.', 'Health: The health of your leader.'),
          },
          {
            symbols: '{resource:persuasion}',
            description: text('Überzeugung: zum Erwerben neuer Karten.', 'Persuasion: used to acquire new cards.'),
          },
          {
            symbols: '{resource:focus}',
            description: text(
              'Fokus: Kann während des Aufdeckzugs entsorgt werden, um eine Karte im Spiel oder im Ablagestapel zu entsorgen.',
              'Focus: May be trashed during the reveal phase to trash a card in play or in the discard pile.',
            ),
          },
          {
            symbols: '{resource:troop}',
            description: text(
              'Truppe: Eine Einheit, die in den Konflikt eingesetzt werden kann um Schlachten zu führen.',
              'Troop: A unit that can be used in the conflict to fight battles.',
            ),
          },
          ...createOptionalDreadnoughtEntry(values),
          {
            symbols: '{resource:intrigue}',
            description: text(
              'Intrige: Kann als Komplott während des Zuges oder als Kampfintrige während der Kampfphase eingesetzt werden.',
              'Intrigue: Can be used as a plot during the turn or as a combat intrigue during the combat phase.',
            ),
          },
          {
            symbols: '{resource:foldspace}',
            description: text(
              'Faltraum: Eine einmalig benutzbare Karte mit vielen Symbolen, die man direkt auf die Hand erhält.',
              'Foldspace: A one-time use card with many symbols that you receive directly into your hand.',
            ),
          },
        ],
      },
      {
        title: text('Felder und Orte', 'Board spaces and locations'),
        symbolEntries: [
          {
            symbols: '{resource:agent-lift}',
            description: text('Nimm einen deiner eingesetzten Agenten zurück.', 'Take back one of your placed agents.'),
          },
          {
            symbols: '{resource:spice-accumulation}',
            description: text(
              'Befindet sich auf diesem Feld am Rundenende kein Agent, lege 1 zusätzliches {resource:spice} darauf.',
              'If there is no agent on this board space at the end of the round, place 1 additional {resource:spice} on it.',
            ),
          },
          {
            symbols: '{resource:council-seat-small}',
            description: text('Erhalte deinen Sitz im Hohen Rat.', 'Gain your seat in the High Council.'),
          },
          {
            symbols: '{resource:location-control}',
            description: text(
              'Übernimm die Kontrolle über den Ort des Konflikts.',
              'Take control of the conflict location.',
            ),
          },
          {
            symbols: '{resource:location-control-choice}',
            description: text(
              'Übernimm die Kontrolle über  einen Ort mit deinem Agenten.',
              'Take control of a location with your agent.',
            ),
          },
          {
            symbols: '{resource:shield-choice}',
            description: text('Schütze einen eigenen Ort.', 'Shield one of your locations.'),
          },
        ],
      },
      {
        title: text('Karten', 'Cards'),
        symbolEntries: [
          { symbols: '{resource:card-draw}', description: text('Ziehe eine Karte.', 'Draw a card.') },
          {
            symbols: '{resource:card-draw-or-destroy}',
            description: text('Ziehe eine Karte oder erhalte einen Fokus.', 'Draw a card or gain one focus.'),
          },
          { symbols: '{resource:card-discard}', description: text('Wirf eine Handkarte ab.', 'Discard a hand card.') },
          { symbols: '{resource:intrigue-trash}', description: text('Entsorge eine Intrige.', 'Trash an intrigue.') },
          {
            symbols: '{resource:trash-self}',
            description: text('Entsorge diese Karte sofort.', 'Immediately trash this card.'),
          },
        ],
      },
      {
        title: text('Konflikt', 'Conflict'),
        symbolEntries: [
          {
            symbols: '{resource:sword}',
            description: text(
              'Erhalte eine zusätzliche Kampfstärke im Konflikt.',
              'Gain an additional combat strength in the conflict.',
            ),
          },
          {
            symbols: '{resource:troop-trash}',
            description: text('Entsorge eine Truppe aus deiner Garnison.', 'Trash a troop in your garrison.'),
          },
          {
            symbols: '{resource:combat}',
            description: text(
              'Du darfst in diesem Zug Einheiten in den Konflikt schicken.',
              'You may send units into the conflict during this turn.',
            ),
          },
          ...createOptionalDreadnoughtEffectsEntry(values),
        ],
      },
      {
        title: text('Sonstiges', 'Other'),
        symbolEntries: [
          {
            symbols: '{resource:faction-influence-up-choice}',
            description: text(
              'Erhalte 1 Einfluss bei einer Fraktion deiner Wahl.',
              'Gain 1 influence with a faction of your choice.',
            ),
          },
          {
            symbols: '{resource:faction-influence-down-choice}',
            description: text(
              'Verliere 1 Einfluss bei einer Fraktion deiner Wahl.',
              'Lose 1 influence with a faction of your choice.',
            ),
          },
          {
            symbols: '{faction:fremen}',
            description: text(
              'Verbindung: Der Effekt gilt nur, wenn bereits eine andere Karte dieser Fraktion im Spiel ist.',
              'Connection: The effect only applies if another card of that faction is already in play.',
            ),
          },
          {
            symbols: '{resource:signet-ring}',
            description: text(
              'Löse die Siegelring-Fähigkeit deines Anführers aus.',
              "Trigger your leader's signet ring ability.",
            ),
          },
          {
            symbols: '{resource:signet}',
            description: text(
              'Ein Siegel, das dein Anführer individuell nutzt.',
              'A signet that your leader uses individually.',
            ),
          },
          {
            symbols: '{resource:leader-wound}',
            description: text('Verwunde einen Anführer.', 'Wound a leader.'),
          },
          ...createOptionalTechEntries(values),
        ],
      },
    ],
  };
}

export function createAiChapter(): ManualChapter {
  return {
    title: text('KI', 'AI'),
    topics: [
      {
        title: text('Spielen gegen die KI', 'Playing against the AI'),
        bulletPoints: [
          text(
            'Die KI führt ihren Zug selbst aus, sobald du auf die Sanduhr unter ihrem Anführerbild klickst.',
            'The AI takes its turn by itself as soon as you click the hourglass below its leader image.',
          ),
          text(
            'Auf der Schwierigkeit „schwer“ erhält jede KI zu Spielbeginn 1 {resource:victory-point}.',
            'On "hard" difficulty, every AI receives 1 {resource:victory-point} at the start of the game.',
          ),
        ],
      },
    ],
  };
}

function createOptionalTechEntries(values: ManualGameValues): ManualSymbolEntry[] {
  const entries: ManualSymbolEntry[] = [
    {
      symbols: '{resource:tech}',
      description: values.useTechTiles
        ? text('Du kannst in diesem Zug Tech-Plättchen erwerben.', 'You may buy tech tiles during this turn.')
        : text(
            'Du kannst die Tech-Umwandlung (siehe Kapitel „Karten“) nutzen.',
            'You may use the tech conversion (see chapter "Cards").',
          ),
    },
  ];
  return entries;
}

function createOptionalDreadnoughtEntry(values: ManualGameValues): ManualSymbolEntry[] {
  const entries: ManualSymbolEntry[] = [];
  if (values.useDreadnoughts) {
    entries.push({
      symbols: '{resource:dreadnought}',
      description: text(
        'Leichter: Eine starke Einheit, die nach einem Sieg im Kampf in {resource:victory-point} umgewandelt werden kann.',
        'Lighter: A strong unit that can be converted into a {resource:victory-point} after winning a combat.',
      ),
    });
  }
  return entries;
}

function createOptionalDreadnoughtEffectsEntry(values: ManualGameValues): ManualSymbolEntry[] {
  const entries: ManualSymbolEntry[] = [];
  if (values.useDreadnoughts) {
    entries.push({
      symbols: '{resource:dreadnought-retreat}',
      description: text('Ziehe einen Leichter aus dem Konflikt zurück.', 'Retreat a lighter from the conflict.'),
    });
  }
  return entries;
}
