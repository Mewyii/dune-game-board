import { TechTileCard } from 'src/app/types/tech-tile';

export const techTiles: TechTileCard[] = [
  {
    name: {
      en: 'Poison Snoopers',
      de: 'Giftschnüffler',
    },
    costs: 1,
    imageUrl: ' /assets/images/action-backgrounds/poison_snooper.png',
    effectSize: 'large',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'trash-self',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'leader-health',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Controlled Spice Explosions',
      de: 'Gesteuerte Spice-Explosionen',
    },
    costs: 1,
    imageUrl: '/assets/images/action-backgrounds/spice_explosion.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{resource:tech-tile-flip} {resource:helper-trade}Place {resource:spice} on a {faction:spice} board space of your choice.',
      de: '<b>Aufdeckzug:</b> <br>{resource:tech-tile-flip} {resource:helper-trade}Lege {resource:spice} auf ein {faction:spice}-Feld deiner Wahl.',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Personal Suspensors',
      de: 'Persönliche Suspensoren',
    },
    faction: 'emperor',
    costs: 1,
    imageUrl: '/assets/images/action-backgrounds/jet_packs.png',
    effectSize: 'medium',
    imagePosition: 'bottom',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'troop-insert',
        amount: 1,
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Personal Shield',
      de: 'Persönlicher Schild',
    },
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/personal_shield.png',
    effectSize: 'large',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'trash-self',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'leader-health',
        amount: 2,
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Spice transport modules',
      de: 'Spice-Transportmodule',
    },
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/leighter_spice_module.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'multiplier-dreadnought-in-garrison-amount',
      },
      {
        type: 'spice',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Spy modules',
      de: 'Spionagemodule',
    },
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/leighter_spy_module.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'multiplier-dreadnought-in-garrison-amount',
      },
      {
        type: 'persuasion',
        amount: 1,
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Wind Traps',
      de: 'Windfallen',
    },
    faction: 'fremen',
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/windtraps.png',
    effectSize: 'large',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'card-discard',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'water',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Chaumurky',
      de: 'Chaumurky',
    },
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/chaumurky.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'trash-self',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'target-enemies',
      },
      {
        type: 'leader-wound',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Hunter Seekers',
      de: 'Jäger-Sucher',
    },
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/hunter_seeker.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'trash-self',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'target-enemies',
      },
      {
        type: 'leader-wound',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Landing Ships',
      de: 'Landungsschiffe',
    },
    costs: 2,
    imageUrl: '/assets/images/action-backgrounds/landing_ships.png',
    effectSize: 'large',
    imagePosition: 'center',
    buyEffects: [
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'combat',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Smuggler outposts',
      de: 'Schmuggler-Aussenposten',
    },
    faction: 'guild',
    costs: 3,
    imageUrl: '/assets/images/action-backgrounds/desert_4.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'card-draw',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'tech',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Improved projectile rifles',
      de: 'Verbesserte Projektilwaffen',
    },
    costs: 3,
    imageUrl: '/assets/images/action-backgrounds/assault_trooper.png',
    effectSize: 'small',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'multiplier-cards-with-sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Imperial Barracks',
      de: 'Imperiale Kaserne',
    },
    faction: 'emperor',
    costs: 3,
    imageUrl: '/assets/images/action-backgrounds/troops_3.png',
    effectSize: 'medium',
    imagePosition: 'bottom',
    buyEffects: [
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'troop',
      },
      {
        type: 'troop',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Maula Pistol Works',
      de: 'Maula-Pistolen Werk',
    },
    costs: 3,
    imageUrl: '/assets/images/action-backgrounds/arrakeen_6.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'trash-self',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'shield-choice',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Stilltents',
      de: 'Destillzelte',
    },
    faction: 'fremen',
    costs: 3,
    imageUrl: '/assets/images/action-backgrounds/stilltent.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>If you have an agent on a <br>{faction:spice} board space: {resource:persuasion;amount:1}{resource:helper-or}{resource:focus}',
      de: '<b>Aufdeckzug:</b> <br>Wenn du einen Agenten auf einem <br>{faction:spice}-Feld hast: {resource:persuasion;amount:1}{resource:helper-or}{resource:focus}',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Axolotl-Tanks',
      de: 'Axolotl-Tanks',
    },
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/axolotl_tanks.png',
    effectSize: 'large',
    imagePosition: 'bottom',
    buyEffects: [],
    effects: [
      {
        type: 'trash-self',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'leader-health',
        amount: 3,
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Artillery Arsenal',
      de: 'Artillerie-Arsenal',
    },
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/infrastructure.png',
    effectSize: 'large',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'faction-influence-down-choice',
      },
    ],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Spy Network',
      de: 'Spionage-Netzwerk',
    },
    faction: 'bene',
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/bene_gesserit.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'card-discard',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'signet-ring',
      },
      {
        type: 'turn-pass',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Satellite Control',
      de: 'Satellitenkontrolle',
    },
    faction: 'guild',
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/dune.png',
    effectSize: 'small',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'card-draw',
      },
      {
        type: 'card-draw',
      },
    ],
    effects: [],
    customEffect: {
      en: '<b>Round start:</b> <br>{resource:tech-tile-flip} {resource:spice}{resource:helper-trade}Remove all units from <br>your garrison for this round. You <br>can use them as if they were in it.',
      de: '<b>Rundenbeginn:</b> <br>{resource:tech-tile-flip} {resource:spice}{resource:helper-trade}Entferne alle Einheiten<br> für diese Runde aus deiner <br>Garnison. Du kannst sie einsetzen als wären sie darin.',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Ornithoper Squadron',
      de: 'Ornithopterstaffel',
    },
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/ornithopters.png',
    effectSize: 'small',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'troop-insert-or-retreat',
        amount: 2,
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Stillsuits Factory',
      de: 'Destillanzugs-Fabrik',
    },
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/arrakeen_5.png',
    effectSize: 'large',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'water',
      },
      {
        type: 'card-draw',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Enhanced Sandcrawler Engines',
      de: 'Verbesserte Sandcrawler',
    },
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/tech.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: '<b>When you place an agent <br>on a {faction:spice} board space:</b><br>{resource:spice}',
      de: '<b>Wenn du einen Agenten auf <br>einem {faction:spice}-Feld platzierst:</b><br>{resource:spice}',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Heavy Lasguns',
      de: 'Schwere Lasguns',
    },
    costs: 4,
    imageUrl: '/assets/images/action-backgrounds/leigther_heavy_lasguns.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: '<b>Turn start:</b><br>{resource:tech-tile-flip}{resource:helper-trade}Remove enemy <br>{resource:agent} from a board space of your choice. They are no longer available for this round.',
      de: '<b>Zugbeginn:</b><br>{resource:tech-tile-flip}{resource:helper-trade}Entferne gegnerische {resource:agent} von einem Feld deiner Wahl. Sie sind für diese Runde nicht mehr verfügbar.',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Minimic-Film Library',
      de: 'Minimic-Film Bibliothek',
    },
    costs: 4,
    customEffect: {
      en: '',
      de: '',
    },
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'card-discard',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'card-draw',
      },
    ],
    buyEffects: [],
    effectSize: 'large',
    imageUrl: '/assets/images/action-backgrounds/minimic_film.png',
  },
  {
    name: {
      en: 'Stone Burner',
      de: 'Steinbrenner',
    },
    costs: 4,
    customEffect: {
      en: '<b>Reveal turn:</b> <br>If you have a high council seat:<br>{resource:tech-tile-flip} {resource:helper-trade}{resource:water}{resource:helper-or}Each opponent loses one troop in the conflict.',
      de: '<b>Aufdeckzug:</b> <br>Wenn du einen Sitz im hohen Rat hast:<br>{resource:tech-tile-flip} {resource:helper-trade}{resource:water}{resource:helper-or}Jeder Gegner verliert einen Trupp im Konflikt.',
    },
    effects: [],
    buyEffects: [{ type: 'faction-influence-down-choice' }],
    imageUrl: '/assets/images/action-backgrounds/stone_burner.png',
  },
  {
    name: {
      en: 'Armored Spice Harvesters',
      de: 'Gepanzerte Sandcrawler',
    },
    faction: 'guild',
    costs: 5,
    imageUrl: '/assets/images/action-backgrounds/spice_harvester_2.png',
    effectSize: 'medium',
    imagePosition: 'bottom',
    buyEffects: [],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'multiplier-own-agents-on-field-type',
        action: 'spice',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Barrage Rockets',
      de: 'Sperrfeuerraketen',
    },
    costs: 5,
    imageUrl: '/assets/images/action-backgrounds/assault.png',
    effectSize: 'small',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'board-space-block',
        amount: 1,
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'multiplier-dreadnought-in-garrison-amount',
      },
      {
        type: 'target-enemies',
      },
      {
        type: 'troop-trash',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Upgraded Carryall Suspensors',
      de: 'Verbesserte Carryalls',
    },
    costs: 5,
    imageUrl: '/assets/images/action-backgrounds/carryall.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: 'Access to {faction:spice} board spaces costs {resource:water} less.',
      de: 'Der Zugang zu {faction:spice}-Feldern kostet {resource:water} weniger.',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Botanical Research Station',
      de: 'Botanische Forschungsstation',
    },
    faction: 'fremen',
    costs: 5,
    imageUrl: '/assets/images/action-backgrounds/ecological_testing_station.png',
    effectSize: 'small',
    imagePosition: 'center',
    buyEffects: [
      {
        type: 'focus',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'water',
      },
    ],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{faction:fremen} -Connections<br> 1 {resource:persuasion;amount:1}{resource:helper-or}2 {resource:focus}{resource:helper-or} 3+ {resource:persuasion;amount:1} {resource:focus}',
      de: '<b>Aufdeckzug:</b> <br>{faction:fremen} -Verbindungen<br> 1 {resource:persuasion;amount:1}{resource:helper-or}2 {resource:focus}{resource:helper-or} 3+ {resource:persuasion;amount:1} {resource:focus}',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Sardaukar Commando Post',
      de: 'Sardaukar Kommando-Posten',
    },
    faction: 'emperor',
    costs: 5,
    imageUrl: '/assets/images/action-backgrounds/emperor_camp.png',
    effectSize: 'small',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'card-draw',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'card-discard',
      },
    ],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{faction:emperor} -Connections<br> 1 {resource:sword}{resource:helper-or}2 {resource:sword}{resource:sword}{resource:helper-or} 3+ {resource:sword}{resource:sword}{resource:intrigue}',
      de: '<b>Aufdeckzug:</b> <br>{faction:emperor} -Verbindungen<br> 1 {resource:sword}{resource:helper-or}2 {resource:sword}{resource:sword}{resource:helper-or} 3+ {resource:sword}{resource:sword}{resource:intrigue}',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Recruitment Hub',
      de: 'Anwerbungszentrum',
    },
    costs: 6,
    imageUrl: '/assets/images/action-backgrounds/meeting_4.png',
    effectSize: 'medium',
    imagePosition: 'bottom',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{resource:tech-tile-flip} {resource:solari} {resource:helper-trade}Acquire a card for {resource:persuasion;amount:-2} and place it on top of your deck.',
      de: '<b>Aufdeckzug:</b> <br>{resource:tech-tile-flip} {resource:solari} {resource:helper-trade}Erwirb eine Karte für {resource:persuasion;amount:-2} und lege sie oben auf dein Deck.',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Ornithopter Hangar',
      de: 'Ornithopter Hangar',
    },
    costs: 6,
    imageUrl: '/assets/images/action-backgrounds/port_2.png',
    effectSize: 'large',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'card-discard',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'agent-lift',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Trade Port',
      de: 'Handelshafen',
    },
    faction: 'guild',
    costs: 6,
    imageUrl: '/assets/images/action-backgrounds/port.png',
    effectSize: 'small',
    imagePosition: 'bottom',
    buyEffects: [
      {
        type: 'foldspace',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'spice',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'solari',
        amount: 4,
      },
    ],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{faction:guild} -Connections<br> 1 {resource:solari}{resource:helper-or}2 {resource:tech}{resource:helper-or} 3+ {resource:solari;amount:2} {resource:tech}',
      de: '<b>Aufdeckzug:</b> <br>{faction:guild} -Verbindungen<br> 1 {resource:solari}{resource:helper-or}2 {resource:tech}{resource:helper-or} 3+ {resource:solari;amount:2} {resource:tech}',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Missionaria Protectiva',
      de: 'Missionaria Protectiva',
    },
    faction: 'bene',
    costs: 6,
    imageUrl: '/assets/images/action-backgrounds/bene_gesserit_3.png',
    effectSize: 'small',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'water',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'faction-influence-up-choice',
      },
    ],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{faction:bene} -Connections<br> 1 {resource:intrigue-trash}{resource:intrigue}{resource:helper-or}2 {resource:intrigue}{resource:helper-or} 3+ {resource:faction-influence-up-choice}',
      de: '<b>Aufdeckzug:</b> <br>{faction:bene} -Verbindungen<br> 1 {resource:intrigue-trash}{resource:intrigue}{resource:helper-or}2 {resource:intrigue}{resource:helper-or} 3+ {resource:faction-influence-up-choice}',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Upgraded Ornithoper Engines',
      de: 'Verbesserte Ornithopertriebwerke',
    },
    costs: 6,
    imageUrl: '/assets/images/action-backgrounds/ornithopter.png',
    effectSize: 'small',
    imagePosition: 'top',
    buyEffects: [],
    effects: [
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'card-return-to-hand',
        amount: 1,
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Shieldbreakers',
      de: 'Schildbrecher',
    },
    costs: 7,
    imageUrl: '/assets/images/action-backgrounds/shields.png',
    effectSize: 'small',
    imagePosition: 'bottom',
    buyEffects: [],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'target-enemies',
      },
      {
        type: 'dreadnought-retreat',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'multiplier-dreadnought-in-conflict-amount',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Gunship',
      de: 'Panzerschiff',
    },
    costs: 7,
    imageUrl: '/assets/images/action-backgrounds/dreadnought.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'timing-turn-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 3,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'target-enemies',
      },
      {
        type: 'leader-wound',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Spice Refineries',
      de: 'Spice Raffinerien',
    },
    costs: 8,
    imageUrl: '/assets/images/action-backgrounds/spice_port.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: 'All {resource:spice} -costs are reduced by 1 (min. 1).',
      de: 'Alle {resource:spice} -Kosten sind um 1 reduziert (min. 1).',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Sietch',
      de: 'Sietch',
    },
    faction: 'fremen',
    costs: 8,
    imageUrl: '/assets/images/action-backgrounds/desert_4.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'faction-influence-up-fremen',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'troop',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'water',
      },
      {
        type: 'water',
      },
      {
        type: 'water',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'victory-point',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Guild Bank',
      de: 'Gilden-Bank',
    },
    faction: 'guild',
    costs: 8,
    imageUrl: '/assets/images/action-backgrounds/arrakeen_13.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [
      {
        type: 'faction-influence-up-guild',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'spice',
        amount: 4,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'victory-point',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Deployment Ship',
      de: 'Einsatzsschiff',
    },
    costs: 9,
    imageUrl: '/assets/images/action-backgrounds/landing_ship_2.png',
    effectSize: 'medium',
    imagePosition: 'bottom',
    buyEffects: [],
    effects: [],
    customEffect: {
      en: '<b>Reveal turn:</b> <br>{resource:tech-tile-flip} {resource:helper-trade}Acquire a card for {resource:persuasion;amount:-1}. Immediately execute its reveal effect.',
      de: '<b>Aufdeckzug:</b> <br>{resource:tech-tile-flip} {resource:helper-trade}Erwirb eine Karte für {resource:persuasion;amount:-1}. Führe ihren Aufdeck-Effekt sofort aus.',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: "Governor's Palace",
      de: 'Statthalterpalast',
    },
    faction: 'emperor',
    costs: 9,
    imageUrl: '/assets/images/action-backgrounds/arrakeen_12.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'faction-influence-up-emperor',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'intrigue',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'solari',
        amount: 6,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'victory-point',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Bene Gesserit Conclave',
      de: 'Bene Gesserit Konklave',
    },
    faction: 'bene',
    costs: 9,
    imageUrl: '/assets/images/action-backgrounds/arrakeen_7.png',
    effectSize: 'medium',
    imagePosition: 'center',
    buyEffects: [
      {
        type: 'faction-influence-up-bene',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'card-draw',
      },
      {
        type: 'helper-separator',
      },
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'intrigue-trash',
      },
      {
        type: 'spice',
      },
      {
        type: 'water',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'victory-point',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
  {
    name: {
      en: 'Lighter',
      de: 'Leichter',
    },
    costs: 10,
    imageUrl: '/assets/images/action-backgrounds/spaceship.png',
    effectSize: 'medium',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'troop',
      },
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'persuasion',
        amount: 3,
      },
      {
        type: 'helper-or',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
      {
        type: 'sword',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Planetary Surveillance',
      de: 'Planetare Überwachung',
    },
    costs: 10,
    imageUrl: '/assets/images/action-backgrounds/surveillance.png',
    effectSize: 'small',
    imagePosition: 'top',
    buyEffects: [
      {
        type: 'card-draw',
      },
      {
        type: 'card-draw',
      },
      {
        type: 'card-draw',
      },
    ],
    effects: [
      {
        type: 'timing-round-start',
      },
      {
        type: 'solari',
        amount: 2,
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'card-draw',
      },
      {
        type: 'card-draw',
      },
    ],
    customEffect: {
      en: '<br>It costs you {resource:troop} less to conquer<br> enemy locations.',
      de: '<br>Es kostet dich {resource:troop} weniger, <br>gegnerische Orte zu erobern.',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Imperial Palace',
      de: 'Imperiale Residenz',
    },
    faction: 'emperor',
    costs: 12,
    imageUrl: '/assets/images/action-backgrounds/imperial_camp_2.png',
    effectSize: 'large',
    imagePosition: 'center',
    buyEffects: [],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'persuasion',
        amount: 2,
      },
      {
        type: 'recruitment-emperor',
      },
      {
        type: 'faction-influence-up-choice',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'small',
    },
  },
  {
    name: {
      en: 'Flagship',
      de: 'Flaggschiff',
    },
    costs: 15,
    imageUrl: '/assets/images/action-backgrounds/lighter.png',
    effectSize: 'large',
    imagePosition: 'center',
    buyEffects: [
      {
        type: 'troop',
      },
      {
        type: 'troop',
      },
    ],
    effects: [
      {
        type: 'timing-reveal-turn',
      },
      {
        type: 'tech-tile-flip',
      },
      {
        type: 'faction-influence-down-choice',
      },
      {
        type: 'helper-trade',
      },
      {
        type: 'victory-point',
      },
    ],
    customEffect: {
      en: '',
      de: '',
      fontSize: 'medium',
    },
  },
];
