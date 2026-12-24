import { LanguageString } from 'src/app/types';
import { ManualChapter, ManualGameValues, ManualTopic } from '../types';
import { createAiChapter, createSymbolGlossaryChapter } from './manual-reference-chapters';
import { text } from './manual-text';

export function createManualChapters(values: ManualGameValues): ManualChapter[] {
  return [
    createOverviewChapter(values),
    createRoundChapter(values),
    createBoardChapter(values),
    createCardsChapter(values),
    createConflictChapter(values),
    createLeaderChapter(),
    createGameEndChapter(values),
    createSymbolGlossaryChapter(values),
    createAiChapter(),
  ];
}

function createOverviewChapter(values: ManualGameValues): ManualChapter {
  return {
    title: text('Überblick', 'Overview'),
    topics: [
      {
        title: text('Ziel des Spiels', 'Goal of the game'),
        paragraphs: [
          text(
            'Die Häuser des Landsraads kämpfen um die Kontrolle über Arrakis. Ihr setzt Agenten ein, baut euer Deck aus, schmiedet Allianzen mit den Fraktionen und schickt Truppen und mächtige Leichter in Schlachten um wichtige Orte.',
            'The houses of the Landsraad fight for control over Arrakis. You place agents, improve your deck, forge alliances with the factions and send troops and powerful lighters into battles about important locations.',
          ),
          text(
            `Wer am Ende die meisten Siegpunkte {resource:victory-point} hat, gewinnt. Erreicht ein Spieler am Rundenende den Schwellenwert (${values.finaleTriggers.de}), wird noch eine letzte Runde (das Finale) gespielt, dann ist das Spiel beendet.`,
            `Whoever has the most victory points {resource:victory-point} at the end wins. If a player reaches the threshold (${values.finaleTriggers.en}) at the end of a round, one final round (the endgame) is played, then the game is finished.`,
          ),
        ],
      },
      {
        title: text('Spielaufbau', 'Setup'),
        bulletPoints: [
          text(
            'Der Startspieler wird zufällig bestimmt. Danach wählen die Spieler ihre Anführer in umgekehrter Zugreihenfolge: Der letzte Spieler wählt zuerst, der Startspieler zuletzt.',
            'The starting player is determined randomly. Then the players choose their leaders in reverse turn order: the last player chooses first, the starting player last.',
          ),
          text(
            `Jeder Spieler beginnt mit seinem Startdeck und ${values.startingAgents} Agenten {resource:agent}. Zu Beginn jeder Runde zieht jeder ${values.cardsDrawnPerRound} Karten.`,
            `Every player starts with their starting deck and ${values.startingAgents} agents {resource:agent}. At the start of each round, everyone draws ${values.cardsDrawnPerRound} cards.`,
          ),
          text(
            `Der letzte Spieler in der Zugreihenfolge erhält das imperiale Lehen über Arrakis und bestimmt seine Hauptstadt (${values.imperialFiefLocations}). Alle anderen Spieler erhalten dafür eine Intrige {resource:intrigue}.`,
            `The last player in turn order receives the imperial fief over Arrakis and decides his capital {resource:imperial-fief-choice} (${values.imperialFiefLocations}). All other players receive an intrigue {resource:intrigue} instead.`,
          ),
          text(
            'Manche Felder sind erst ab einer bestimmten Spielerzahl verfügbar. So bleibt das Brett auch mit wenigen Spielern eng.',
            'Some board spaces are only available from a certain player count on. This keeps the board tight even with few players.',
          ),
        ],
      },
    ],
  };
}

function createRoundChapter(values: ManualGameValues): ManualChapter {
  const roundEndBulletPoints: LanguageString[] = [
    text(
      'Verwundete Anführer können für {resource:leader-health} geheilt werden.',
      'Wounded leaders can be healed for {resource:leader-health}.',
    ),
    text(
      'Alle Agenten kehren zurück, Truppen im Konflikt werden entfernt.',
      'All agents return, troops in the conflict are removed.',
    ),
    text(
      'Auf jedes unbesetzte Spice-Feld mit {resource:spice-accumulation} wird ein zusätzliches Spice gelegt.',
      'An additional spice is placed on every unoccupied spice field with {resource:spice-accumulation}.',
    ),
    text(
      'Die Imperium-Reihe rückt weiter: Karten, die zu lange liegen bleiben, werden ersetzt.',
      'The imperium row moves on: cards that remain unbought for too long are replaced.',
    ),
    text(
      'Ablagestapel werden gemischt und unter die Decks gelegt. Der Startspieler wechselt zum nächsten Spieler.',
      'Discard piles are shuffled and placed below the decks. The starting player passes to the next player.',
    ),
  ];
  if (values.useDreadnoughts) {
    roundEndBulletPoints.push(
      text(
        'Dreadnoughts {resource:dreadnought} aus dem Konflikt müssen eine Runde pausieren, bevor sie in die Garnison zurückkehren.',
        'Dreadnoughts {resource:dreadnought} from the conflict have to rest for one round before they return to the garrison.',
      ),
    );
  }
  if (values.eventsEnabled) {
    roundEndBulletPoints.push(
      text(
        'Ein neues Ereignis wird aufgedeckt und wirkt in der kommenden Runde.',
        'A new event is revealed and applies to the coming round.',
      ),
    );
  }

  return {
    title: text('Rundenablauf', 'Round flow'),
    topics: [
      {
        title: text('1. Agentenzüge', '1. Agent turns'),
        paragraphs: [
          text(
            'Reihum spielt jeder Spieler eine Handkarte aus und setzt damit einen Agenten {resource:agent} auf ein Feld. Wer keine Agenten mehr hat oder sie nicht mehr platzieren möchte, führt stattdessen seinen Aufdeckzug aus.',
            'In turn, each player plays a hand card and places an agent {resource:agent} on a board space with it. Players without agents left, or who do not want to place any more agents, take their reveal turn instead.',
          ),
        ],
      },
      {
        title: text('2. Aufdeckzug', '2. Reveal turn'),
        bulletPoints: [
          text(
            'Alle Handkarten werden aufgedeckt und ihre Aufdeckeffekte ausgeführt.',
            'All hand cards are revealed and their reveal effects resolved.',
          ),
          text(
            'Kontrollierte Orte und permanente Boni (z. B. der Sitz im Hohen Rat) bringen ihre Belohnungen.',
            'Controlled locations and permanent boni (e.g. the High Council seat) grant their rewards.',
          ),
          text(
            'Mit Überzeugung {resource:persuasion} können neue Karten erworben werden. Nicht genutzte Überzeugung verfällt.',
            'New cards may be acquired with persuasion {resource:persuasion}. Unused persuasion is lost.',
          ),
          text(
            'Schwerter {resource:sword} erhöhen deine Kampfstärke, aber nur, wenn du Einheiten im Konflikt hast.',
            'Swords {resource:sword} increase your combat strength, but only if you have units in the conflict.',
          ),
        ],
      },
      {
        title: text('3. Konflikt', '3. Conflict'),
        paragraphs: [
          text(
            'Wenn alle Spieler ihren Aufdeckzug gemacht haben, wird der Konflikt ausgetragen und ausgewertet (siehe Kapitel „Konflikt“).',
            'Once all players have taken their reveal turn, the conflict is fought and resolved (see chapter "Conflict").',
          ),
        ],
      },
      {
        title: text('4. Rundenende', '4. End of round'),
        bulletPoints: roundEndBulletPoints,
      },
    ],
  };
}

function createBoardChapter(values: ManualGameValues): ManualChapter {
  const specialSpacesBulletPoints: LanguageString[] = [
    text(
      'Sitz im Hohen Rat {resource:council-seat-small}: dauerhaft zusätzliche Überzeugung bei jedem Aufdeckzug und einmalig {resource:faction-influence-up-choice}. Jeder Spieler kann nur einen Sitz besitzen.',
      'High Council seat {resource:council-seat-small}: permanent additional persuasion in every reveal turn and once {resource:faction-influence-up-choice}. Each player can only own one seat.',
    ),
    text(
      'Mentat {resource:agent}: ein dauerhafter zusätzlicher Agent. Kann nur einmal erworben werden.',
      'Mentat {resource:agent}: a permanent additional agent. Can only be acquired once.',
    ),
    text(
      'Spice-Handel: Spice {resource:spice} kann gegen Solari {resource:solari} getauscht werden. Je mehr Spice, desto mehr Solari.',
      'Spice trade: spice {resource:spice} can be traded for solari {resource:solari}. The more spice, the more solari.',
    ),
  ];
  if (values.useDreadnoughts) {
    specialSpacesBulletPoints.push(
      text(
        `Leichter {resource:dreadnought}: ein Dreadnought mit Kampfstärke ${values.dreadnoughtStrength}. Jeder Spieler kann höchstens ${values.maxDreadnoughts} besitzen.`,
        `Lighter {resource:dreadnought}: a dreadnought with combat strength ${values.dreadnoughtStrength}. Each player can own at most ${values.maxDreadnoughts}.`,
      ),
    );
  }

  return {
    title: text('Spielbrett', 'Board'),
    topics: [
      {
        title: text('Agenten einsetzen', 'Placing agents'),
        example: 'board-space',
        bulletPoints: [
          text(
            'Die gespielte Karte muss Zugang zum Feldtyp haben (z. B. {faction:landsraad} {faction:town} {faction:spice} {faction:fremen}).',
            'The played card must grant access to the space type (e.g. {faction:landsraad} {faction:town} {faction:spice} {faction:fremen}).',
          ),
          text(
            'Ein Feld darf nur von einem Agenten besetzt werden. Mit Infiltration darf ein fremdes Feld trotzdem betreten werden, aber nie ein eigenes.',
            'A space can only hold one agent. Infiltration allows entering an enemy-occupied space anyway, but never one of your own.',
          ),
          text(
            'Kosten werden zuerst bezahlt. Dann erhältst du die Belohnungen des Feldes und den Agenteneffekt der Karte.',
            'Costs are paid first. Then you receive the rewards of the space and the agent effect of the card.',
          ),
          text(
            'Felder mit {resource:combat} erlauben es, Einheiten in den Konflikt zu schicken.',
            'Spaces with {resource:combat} allow you to send units into the conflict.',
          ),
        ],
      },
      {
        title: text('Fraktionen und Bündnisse', 'Factions and alliances'),
        example: 'alliance-token',
        bulletPoints: [
          text(
            'Jedes Fraktionsfeld ({faction:emperor} {faction:guild} {faction:bene} {faction:fremen}) bringt zusätzlich 1 Einfluss bei dieser Fraktion.',
            'Every faction space ({faction:emperor} {faction:guild} {faction:bene} {faction:fremen}) additionally grants 1 influence with that faction.',
          ),
          text(
            'Manche Orte setzen Einfluss bei einer Fraktion voraus, bevor sie betreten werden dürfen.',
            'Some locations require influence with a faction before they can be entered.',
          ),
          text(
            `Ab ${values.allianceThreshold} Einfluss erhältst du 1 {resource:victory-point}. Wer als Erster ${values.allianceThreshold} erreicht, erhält zusätzlich das Bündnis (+1 {resource:victory-point}). Überholt dich ein anderer Spieler, übernimmt er das Bündnis.`,
            `At ${values.allianceThreshold} influence you gain 1 {resource:victory-point}. The first player to reach ${values.allianceThreshold} also gains the alliance (+1 {resource:victory-point}). If another player overtakes you, they take the alliance.`,
          ),
          text(
            `Der maximale Einfluss beträgt ${values.maxInfluence}. Fällt dein Einfluss unter ${values.allianceThreshold}, verlierst du den Siegpunkt wieder.`,
            `Maximum influence is ${values.maxInfluence}. If your influence drops below ${values.allianceThreshold}, you lose the victory point again.`,
          ),
        ],
      },
      {
        title: text('Orte und Kontrolle', 'Locations and control'),
        example: 'location',
        bulletPoints: [
          text(
            `Der Besitzer eines Ortes erhält bei jedem Aufdeckzug die Belohnung neben der Flagge und ${values.locationVictoryPoints} {resource:victory-point}, solange er den Ort kontrolliert.`,
            `The owner of a location receives the reward next to the flag in every reveal turn and ${values.locationVictoryPoints} {resource:victory-point} for as long as they control it.`,
          ),
          text(
            '{resource:location-control}: Du übernimmst den Ort des aktuellen Konflikts.',
            '{resource:location-control}: You take control of the location of the current conflict.',
          ),
          text(
            `{resource:location-control-choice}: Du übernimmst einen Ort, auf dem einer deiner Agenten steht. Gehört er einem Gegner, zahlst du ${values.ownedLocationDefendingTroops} {resource:troop} aus deiner Garnison (${values.shieldedLocationDefendingTroops}, wenn der Ort geschützt ist).`,
            `{resource:location-control-choice}: You take control of a location with one of your agents on it. If an enemy owns it, you pay ${values.ownedLocationDefendingTroops} {resource:troop} from your garrison (${values.shieldedLocationDefendingTroops} if the location is shielded).`,
          ),
          text(
            '{resource:shield-choice}: Ein eigener Ort wird geschützt und ist dadurch schwerer zu erobern.',
            '{resource:shield-choice}: One of your locations gets shielded and is harder to conquer.',
          ),
        ],
      },
      {
        title: text('Das imperiale Lehen', 'The imperial fief'),
        paragraphs: [
          text(
            `Arrakis ist ein imperiales Lehen. Die Hauptstadt des Leheens bringt seinem Besitzer zusätzlich ${values.imperialFiefBonusVictoryPoints} {resource:victory-point}. Das Lehen bleibt beim Ort: Wer ihn erobert, erhält auch den Bonus.`,
            `Arrakis is an imperial fief. The capital city of the fief grants its owner an additional ${values.imperialFiefBonusVictoryPoints} {resource:victory-point}. The fief stays with the location: whoever conquers it also gets the bonus.`,
          ),
        ],
      },
      {
        title: text('Spice-Felder', 'Spice spaces'),
        paragraphs: [
          text(
            'Auf jedes unbesetzte Feld mit {resource:spice-accumulation} kommt am Rundenende ein zusätzliches Spice. Wer dort einen Agenten einsetzt, erhält das gesammelte Spice dazu.',
            'At the end of each round, an additional spice is placed on every unoccupied space with {resource:spice-accumulation}. Whoever places an agent there also receives the accumulated spice.',
          ),
        ],
      },
      {
        title: text('Besondere Felder', 'Special spaces'),
        bulletPoints: specialSpacesBulletPoints,
      },
    ],
  };
}

function createCardsChapter(values: ManualGameValues): ManualChapter {
  return {
    title: text('Karten', 'Cards'),
    topics: [
      {
        title: text('Imperium-Karten', 'Imperium cards'),
        example: 'imperium-card',
        bulletPoints: [
          text(
            'Oben links stehen die Kosten in Überzeugung {resource:persuasion}, darunter die Feldtypen, die die Karte betreten darf.',
            'The persuasion costs {resource:persuasion} are shown in the top left, below them the space types the card can access.',
          ),
          text(
            'Der Agenteneffekt gilt, wenn du die Karte zum Einsetzen eines Agenten spielst. Der Aufdeckeffekt gilt, wenn die Karte bei deinem Aufdeckzug noch auf der Hand ist.',
            'The agent effect applies when you play the card to place an agent. The reveal effect applies if the card is still in your hand during your reveal turn.',
          ),
          text(
            'Verbindung (z. B. {faction:fremen}): Der Effekt gilt nur, wenn bereits eine andere Karte dieser Fraktion im Spiel ist, also ausgespielt oder abgeworfen wurde.',
            'Connection (e.g. {faction:fremen}): The effect only applies if another card of that faction is already in play, i.e. played or discarded.',
          ),
        ],
      },
      {
        title: text('Karten erwerben', 'Acquiring cards'),
        bulletPoints: [
          text(
            `In der Imperium-Reihe liegen ${values.imperiumRowCards} Karten. Daneben gibt es Karten, die immer erworben werden können.`,
            `The imperium row holds ${values.imperiumRowCards} cards. Additionally, some cards can always be acquired.`,
          ),
          text(
            'Erworbene Karten werden unter dein Deck gelegt. Faltraum {resource:foldspace} kommt dagegen direkt auf die Hand.',
            'Acquired cards are placed below your deck. Foldspace {resource:foldspace}, however, goes directly to your hand.',
          ),
          text(
            `Rekrutierung (z. B. {resource:recruitment-fremen}): Du darfst aus den obersten ${values.recruitmentCardAmount} Karten des Imperium-Decks eine Karte dieser Fraktion erwerben.`,
            `Recruitment (e.g. {resource:recruitment-fremen}): You may acquire a card of that faction from the top ${values.recruitmentCardAmount} cards of the imperium deck.`,
          ),
          text(
            '{resource:focus}: Bei deinem Aufdeckzug darfst du eine Karte zerstören. Ihr Aufdeckeffekt gilt trotzdem noch.',
            '{resource:focus}: During your reveal turn you may trash a card. Its reveal effect still applies.',
          ),
        ],
      },
      createIntrigueTopic(values),
      createTechTopic(values),
    ],
  };
}

function createIntrigueTopic(values: ManualGameValues): ManualTopic {
  const bulletPoints: LanguageString[] = [
    text(
      'Komplott-Intrigen werden während der Agentenzüge gespielt, Kampf-Intrigen während des Konflikts. Kombinierte Intrigen dürfen zu beiden Zeitpunkten gespielt werden.',
      'Plot intrigues are played during the agent turns, combat intrigues during the conflict. Combined intrigues can be played at either time.',
    ),
  ];
  if (values.maxIntrigues) {
    bulletPoints.push(
      text(
        `Du darfst höchstens ${values.maxIntrigues} Intrigen besitzen. Überzählige musst du sofort abwerfen.`,
        `You may hold at most ${values.maxIntrigues} intrigues. You have to discard any surplus immediately.`,
      ),
    );
  }

  return { title: text('Intrigen', 'Intrigues'), example: 'intrigue', bulletPoints };
}

function createTechTopic(values: ManualGameValues): ManualTopic {
  if (values.useTechTiles) {
    return {
      title: text('Tech-Plättchen', 'Tech tiles'),
      example: 'tech-tile',
      bulletPoints: [
        text(
          '{resource:tech}: Bis zum Ende deines Zuges darfst du beliebig viele Tech-Plättchen mit Solari {resource:solari} kaufen.',
          '{resource:tech}: Until the end of your turn you may buy any number of tech tiles with solari {resource:solari}.',
        ),
        text(
          'Tech-Plättchen sind dauerhafte Verbesserungen. Manche müssen umgedreht {resource:tech-tile-flip} werden, um ihren Effekt zu nutzen, und werden zu Rundenbeginn wieder aufgedeckt.',
          'Tech tiles are permanent upgrades. Some have to be flipped {resource:tech-tile-flip} to use their effect and are turned face up again at the start of the round.',
        ),
      ],
    };
  }

  return {
    title: text('Tech', 'Tech'),
    example: 'tech-replacement',
    paragraphs: [
      text(
        'In dieser Variante gibt es keine Tech-Plättchen. Erhältst du {resource:tech}, darfst du stattdessen die rechts abgebildete Umwandlung nutzen.',
        'This variant has no tech tiles. If you receive {resource:tech}, you may use the conversion shown on the right instead.',
      ),
    ],
  };
}

function createConflictChapter(values: ManualGameValues): ManualChapter {
  const unitBulletPoints: LanguageString[] = [
    text(
      `Über Felder mit {resource:combat} darfst du bis zu ${values.maxDeployableUnits} Einheiten aus deiner Garnison in den Konflikt schicken.`,
      `Spaces with {resource:combat} allow you to send up to ${values.maxDeployableUnits} units from your garrison into the conflict.`,
    ),
    text(
      `Jede Truppe {resource:troop} hat Kampfstärke ${values.troopStrength}.`,
      `Each troop {resource:troop} has combat strength ${values.troopStrength}.`,
    ),
  ];
  if (values.useDreadnoughts) {
    unitBulletPoints.push(
      text(
        `Jeder Dreadnought {resource:dreadnought} hat Kampfstärke ${values.dreadnoughtStrength}.`,
        `Each dreadnought {resource:dreadnought} has combat strength ${values.dreadnoughtStrength}.`,
      ),
    );
  }

  const winnerBulletPoints: LanguageString[] = [
    text(
      'Die Plätze werden nach Kampfstärke vergeben. Bei Gleichstand teilen sich die Spieler den schlechteren Platz. Wer Kampfstärke 0 hat, erhält keine Belohnung.',
      'Ranks are assigned by combat strength. On a tie, the players share the lower rank. Players with combat strength 0 receive no reward.',
    ),
    text(
      `Ein alleiniger Sieger erhält für jede ${values.troopStrength} Kampfstärke, die er mehr hat als alle Gegner zusammen, eine Truppe zurück.`,
      `A sole winner gets one troop back for every ${values.troopStrength} combat strength they have above all enemies combined.`,
    ),
  ];
  if (values.useDreadnoughts) {
    winnerBulletPoints.push(
      text(
        'Für jeden seiner Dreadnoughts im Konflikt darf der Sieger diesen zerstören, um 1 {resource:victory-point} zu erhalten und einen eigenen Ort zu schützen.',
        'For each of their dreadnoughts in the conflict, the winner may trash it to gain 1 {resource:victory-point} and shield one of their locations.',
      ),
    );
  }

  return {
    title: text('Konflikt', 'Conflict'),
    topics: [
      {
        title: text('Konfliktkarten', 'Conflict cards'),
        example: 'conflict',
        paragraphs: [
          text(
            'Jede Konfliktkarte zeigt die Belohnungen für den ersten, zweiten und dritten Platz. Viele Konflikte gehören zu einem Ort, den der Sieger mit {resource:location-control} übernimmt.',
            'Each conflict card shows the rewards for first, second and third place. Many conflicts belong to a location which the winner takes over with {resource:location-control}.',
          ),
          text(
            'Wer als Erster Einheiten einsetzt, wählt den Konflikt der Runde. Zur Auswahl stehen die Konflikte der Orte, auf denen er einen Agenten hat.',
            'Whoever deploys units first chooses the conflict of the round. The available conflicts are those of the locations where they have an agent.',
          ),
          text(
            `Gehört der Ort einem Gegner, verteidigt dieser automatisch mit ${values.ownedLocationDefendingTroops} {resource:troop} (${values.shieldedLocationDefendingTroops}, wenn der Ort geschützt ist). Diese Truppen kommen nicht aus seiner Garnison.`,
            `If an enemy owns the location, they automatically defend with ${values.ownedLocationDefendingTroops} {resource:troop} (${values.shieldedLocationDefendingTroops} if the location is shielded). These troops do not come from their garrison.`,
          ),
        ],
      },
      {
        title: text('Einheiten einsetzen', 'Deploying units'),
        bulletPoints: unitBulletPoints,
      },
      {
        title: text('Kampfphase', 'Combat phase'),
        paragraphs: [
          text(
            'Nach den Aufdeckzügen dürfen die Spieler reihum Kampf-Intrigen und Siegelring-Fähigkeiten einsetzen, bis niemand mehr etwas spielen möchte.',
            'After the reveal turns, players may take turns playing combat intrigues and signet ring abilities until nobody wants to play anything else.',
          ),
        ],
      },
      {
        title: text('Auswertung', 'Resolution'),
        bulletPoints: winnerBulletPoints,
      },
    ],
  };
}

function createLeaderChapter(): ManualChapter {
  return {
    title: text('Anführer', 'Leaders'),
    topics: [
      {
        title: text('Fähigkeiten', 'Abilities'),
        example: 'leader',
        bulletPoints: [
          text(
            'Jeder Anführer hat eine Spezialfähigkeit, die das ganze Spiel über gilt.',
            'Every leader has a special ability that applies for the entire game.',
          ),
          text(
            'Die Siegelring-Fähigkeit wird durch Effekte mit {resource:signet-ring} ausgelöst.',
            'The signet ring ability is triggered by effects with {resource:signet-ring}.',
          ),
          text(
            'Manche Anführer nutzen Siegel {resource:signet} als eigene Ressource für ihre Fähigkeiten.',
            'Some leaders use signets {resource:signet} as their own resource for their abilities.',
          ),
        ],
      },
      {
        title: text('Verwundung und Heilung', 'Wounds and healing'),
        bulletPoints: [
          text(
            '{resource:leader-wound}: Der Anführer wird verwundet. Solange er verwundet ist, gelten weder seine Spezialfähigkeit noch seine Siegelring-Fähigkeit.',
            '{resource:leader-wound}: The leader gets wounded. While wounded, neither their special ability nor their signet ring ability applies.',
          ),
          text(
            '{resource:leader-health}: Mit Heilung kannst du deinen Anführer wieder heilen. Während der Runde kostet das 2, nach dem Konflikt nur noch 1.',
            '{resource:leader-health}: You can heal your leader with health. During the round this costs 2, after the conflict only 1.',
          ),
        ],
      },
    ],
  };
}

function createGameEndChapter(values: ManualGameValues): ManualChapter {
  const victoryPointBulletPoints: LanguageString[] = [
    text(
      `Einfluss bei einer Fraktion ab ${values.allianceThreshold} und das zugehörige Bündnis.`,
      `Influence of ${values.allianceThreshold} or more with a faction and the matching alliance.`,
    ),
    text('Kontrollierte Orte und das imperiale Lehen.', 'Controlled locations and the imperial fief.'),
    text('Belohnungen aus Konflikten, Karten und Intrigen.', 'Rewards from conflicts, cards and intrigues.'),
  ];
  if (values.victoryPointBonusScores) {
    victoryPointBulletPoints.push(
      text(
        `Beim Erreichen von ${values.victoryPointBonusScores} {resource:victory-point} erhältst du jeweils einen dauerhaften Bonus (z. B. zusätzliche Überzeugung {resource:persuasion}).`,
        `When reaching ${values.victoryPointBonusScores} {resource:victory-point} you gain a permanent bonus each (e.g. additional persuasion {resource:persuasion}).`,
      ),
    );
  }

  return {
    title: text('Spielende', 'Game end'),
    topics: [
      {
        title: text('Siegpunkte', 'Victory points'),
        bulletPoints: victoryPointBulletPoints,
      },
      {
        title: text('Ende des Spiels', 'End of the game'),
        paragraphs: [
          text(
            `Hat ein Spieler am Ende einer Runde den Schwellenwert erreicht (${values.finaleTriggers.de}), wird noch eine letzte Runde gespielt. Danach gewinnt der Spieler mit den meisten Siegpunkten.`,
            `If a player has reached the threshold (${values.finaleTriggers.en}) at the end of a round, one final round is played. Afterwards, the player with the most victory points wins.`,
          ),
          text(
            'Orts- und Einflusspunkte können wieder verloren gehen. Bis zum Schluss lohnt es sich also, seine Positionen zu verteidigen.',
            'Location and influence points can be lost again. So it pays off to defend your positions until the very end.',
          ),
        ],
      },
    ],
  };
}
