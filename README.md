# Dune Imperium: Sands of Arrakis

A home-made digital board game roughly based on _Dune Imperium_ by Dire Wolf Digital and set in Frank Herbert's Dune universe. Players fight over the control of Arrakis in a mix of worker placement, deck building and engine building.

It is hosted here: [https://dune-imperium.mewyi.eu/](https://dune-imperium.mewyi.eu/)

## Features

- **Game board** – fully playable game for 2–6 players against AI, in hotseat or online against other humans, with ambient music, sound effects and particle effects.
- **Game manual** – an in-game manual explains rules, round flow, board, cards, conflicts, leaders, game end, symbols and the AI.
- **Configurators** – customize or create game content and export cards as images:
  - Imperium cards, starting cards and intrigues
  - Leaders, tech tiles, conflicts and events
- **Offline-first** – all game logic runs in the browser and a service worker caches the app, so the game stays playable without a server. The backend only stores and synchronizes multiplayer sessions.

## Pages

| Route                         | Page                        |
| ----------------------------- | --------------------------- |
| `/game-board`                 | The game itself (default)   |
| `/imperium-card-configurator` | Imperium card configurator  |
| `/starting-card-configurator` | Starting card configurator  |
| `/intrigue-configurator`      | Intrigue configurator       |
| `/leader-configurator`        | Leader configurator         |
| `/tech-tile-configurator`     | Tech tile configurator      |
| `/conflict-configurator`      | Conflict configurator       |
| `/event-configurator`         | Event configurator          |
| `/about`                      | About, AI usage and credits |

## Tech stack

| Part     | Technology                                                                  |
| -------- | --------------------------------------------------------------------------- |
| Frontend | Angular 22, Angular Material/CDK, RxJS 7, TypeScript 6, Lodash, tsParticles |
| Backend  | PHP + MariaDB                                                               |
| Tests    | Vitest with jsdom (via `ng test`)                                           |

## Getting started

Requirements: Node.js 22 and npm.

```powershell
npm ci
npm start   # dev server on http://localhost:4200/
```

For online multiplayer during development, start the local backend as described in [backend/README.md](backend/README.md).

## Commands

| Task             | Command                                    |
| ---------------- | ------------------------------------------ |
| Dev server       | `npm start`                                |
| Build            | `npx ng build --configuration development` |
| Build (watch)    | `npm run watch`                            |
| Production build | `npm run build`                            |
| Tests            | `npx ng test --watch=false`                |
| Format           | `npx prettier --write <files>`             |

## Project structure

- `src/app/` – Angular frontend with the complete game logic.
  - `services/` – game logic and state (`ai/`, `configurators/`, `persistence/`, `multiplayer/`, …).
  - `pages/` – game board, configurators and about page.
  - `components/` – UI components and dialogs (including the game manual).
  - `constants/` – game content (cards, leaders, conflicts, AI settings) and `version.ts`.
  - `types/`, `helpers/`, `pipes/`, `directives/`, `locales/`
- `backend/` – PHP scripts and SQL for the multiplayer backend. See [backend/README.md](backend/README.md) for deployment, endpoints and local testing with Docker.

## Deployment

Setup details for the database and `api/config.php` are in [backend/README.md](backend/README.md).

## Contributing

This project is open source. Ideas for improvement and bug reports are welcome as GitHub issues. Coding guidelines for humans and AI agents are in [AGENTS.md](AGENTS.md).

## AI usage

All ideas and designs of this project were created without AI, and about 95% of the code was written by hand. Most of the AI-written code is the PHP backend for multiplayer; every line was reviewed. Images are either AI-generated or filtered movie screenshots; the main background image was edited manually. If you have images that could replace the AI images, feel free to share them.

## Credits

- **Dire Wolf Digital** for _Dune Imperium_, which inspired this project, and **Frank Herbert** and **Denis Villeneuve** for the Dune books and movies.
- The full list of credits can is on the in-app about page.

This is a non-commercial fan project and is not affiliated with Dire Wolf Digital or the Dune rights holders.

