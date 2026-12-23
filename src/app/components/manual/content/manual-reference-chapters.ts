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
            symbols: '{resource:solari}',
            description: text('Solari: die Währung des Imperiums.', 'Solari: the currency of the empire.'),
          },
          {
            symbols: '{resource:spice}',
            description: text(
              'Spice: die wertvollste Ressource des Universums.',
              'Spice: the most valuable resource of the universe.',
            ),
          },
          {
            symbols: '{resource:water}',
            description: text(
              'Wasser und Wüstenausrüstung: Alles, was man zum Überleben in der Wüste braucht.',
              'Water and Desert equipment: Everything needed to survive in the desert.',
            ),
          },
          {
            symbols: '{resource:persuasion}',
            description: text('Überzeugung: zum Erwerben neuer Karten.', 'Persuasion: used to acquire new cards.'),
          },
          {
            symbols: '{resource:victory-point}',
            description: text(
              'Siegpunkt: Repräsentiert die Kontrolle über Arrakis.',
              'Victory point: Represents control over Arrakis.',
            ),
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
          {
            symbols: '{resource:focus}',
            description: text(
              'Erhalte einen Fokus. Du kannst ihn während deines Aufdeckzugs entsorgen, um eine deiner Karten im Spiel oder in deinem Ablagestapel zu entsorgen.',
              'Gain one focus. You may trash it during your reveal turn to trash one of your cards in play or in your discard pile.',
            ),
          },
          {
            symbols: '{resource:trash-self}',
            description: text('Entsorge diese Karte sofort.', 'Immediately trash this card.'),
          },
          {
            symbols: '{resource:foldspace}',
            description: text(
              'Erhalte eine Faltraum-Karte auf deine Hand.',
              'Foldspace: Gain a foldspace card and put it into your hand.',
            ),
          },
          { symbols: '{resource:intrigue}', description: text('Ziehe eine Intrige.', 'Draw an intrigue.') },
          { symbols: '{resource:intrigue-trash}', description: text('Entsorge eine Intrige.', 'Trash an intrigue.') },
        ],
      },
      {
        title: text('Brett und Konflikt', 'Board and conflict'),
        symbolEntries: [
          {
            symbols: '{resource:agent}',
            description: text('Erhalte einen zusätzlichen Agenten.', 'Gain an additional agent.'),
          },
          {
            symbols: '{resource:agent-lift}',
            description: text('Nimm einen deiner eingesetzten Agenten zurück.', 'Take back one of your placed agents.'),
          },
          {
            symbols: '{resource:sword}',
            description: text(
              'Schwert: zusätzliche Kampfstärke im Konflikt.',
              'Sword: additional combat strength in the conflict.',
            ),
          },
          {
            symbols: '{resource:troop}',
            description: text('Erhalte eine Truppe in deine Garnison.', 'Gain one troop into your garrison.'),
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
            description: text('Schilde einen eigenen Ort.', 'Shield one of your locations.'),
          },
          {
            symbols: '{resource:spice-accumulation}',
            description: text('Erhalte das angesammelte Spice des Feldes.', 'Gain the accumulated spice of the space.'),
          },
          ...createOptionalSymbolEntries(values),
        ],
      },
      {
        title: text('Fraktionen und Anführer', 'Factions and leaders'),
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
            symbols: '{resource:council-seat-small}',
            description: text('Erhalte deinen Sitz im Hohen Rat.', 'Gain your seat in the High Council.'),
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
            symbols: '{resource:leader-health}',
            description: text('Erhalte ein Leben für deinen Anführer.', 'Gain one health for your leader.'),
          },
          {
            symbols: '{resource:leader-wound}',
            description: text('Verwunde einen Anführer.', 'Wound a leader.'),
          },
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

function createOptionalSymbolEntries(values: ManualGameValues): ManualSymbolEntry[] {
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
  if (values.useDreadnoughts) {
    entries.push({
      symbols: '{resource:dreadnought}',
      description: text('Erhalte einen Leichter.', 'Gain a lighter or retreat one from the conflict.'),
    });
    entries.push({
      symbols: '{resource:dreadnought-retreat}',
      description: text('Ziehe einen Leichter aus dem Konflikt zurück.', 'Retreat a lighter from the conflict.'),
    });
  }
  return entries;
}
