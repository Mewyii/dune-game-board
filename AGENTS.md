# Agent instructions

- An explicit instruction from the user overrides this file.
- If this file is wrong or out of date, ask the user to fix it.

## Project Overview

This project is a digitalized board game that is roughly based on the Dune Imperium board game. It's mix of worker placement, deck building and engine building. It's based in Frank Herberts Dune universe and lets players fight over the control of Arrakis. It is playable against AI or in hotseat or online against humans with 2-6 players. While the game itself (game-board page) is the most important thing, the project also includes configurator pages that let people customize imperium cards, tech tiles, conflicts, events or leaders.

## Project structure

- `src/app/` – Angular frontend. It contains the complete game logic, so the game stays playable offline.
  - `services/` – game logic and game state:
    - `ai/` for AI players
    - `configurators/` for the card configurators
    - `persistence/` for storing and syncing state
    - `multiplayer/` for multiplayer
  - `pages/` – UI of all pages.
  - `components/` - UI components and dialogs used in the pages.
  - `constants/` – game content data (cards, leaders, conflicts, AI settings and some AI logic) and `version.ts`.
  - `types/`, `helpers/`, `pipes/`, `directives/`, `locales/`
- `backend/` – PHP scripts and SQL for MariaDB, deployed to IONOS webspace. Only stores and synchronizes multiplayer sessions; it contains no game logic.
- `dist/`, `.angular/`, `node_modules/` - generated output (never edit this).

## Commands

| Task   | Command                                    |
| ------ | ------------------------------------------ |
| Build  | `npx ng build --configuration development` |
| Format | `npx prettier --write <files>`             |
| Tests  | `npx ng test --watch=false`                |

If a command fails because of the project setup, report it instead of inventing a workaround.

## App version

- Increase `appVersion` in `src/app/constants/version.ts` by 0.01 whenever the structure of persisted data changes. Multiplayer sessions require host and players to run the same version.

## Core Principles

Always follow these clean code principles.

- **KISS (Keep It Simple, Stupid):** Use the simplest solution that works. Avoid unnecessary complexity, abstractions and indirection.
- **DRY (Don't Repeat Yourself):** Encapsulate repeated logic in one well-named place. Do not duplicate logic, but also do not abstract mere coincidental similarity too early.
- **YAGNI (You Ain't Gonna Need It):** Implement only what is needed now. No speculative features, parameters, options or extension points.
- **Boy Scout Rule:** Leave the code a little cleaner than you found it, within the scope of your change.
- **SOLID** for object-oriented and modular design:
  - **S, Single Responsibility:** A class or module should have only one reason to change.
  - **O, Open-Closed:** Extend behavior by adding code, not by modifying stable code.
  - **L, Liskov Substitution:** Subtypes must be usable wherever their base type is expected, without breaking behavior.
  - **I, Interface Segregation:** Prefer several small, specific interfaces over one large, general interface.
  - **D, Dependency Inversion:** Depend on abstractions (interfaces, types), not on concrete implementations. Inject dependencies instead of creating them inside the consumer.

## Ask the user before you

- Add, remove or upgrade a dependency.
- Change build, test, lint or CI configuration (`angular.json`, `tsconfig*.json`, `package.json` scripts, …).
- Delete tests.

## Git

- Never run `git commit`, `git push`, `git merge`, `git rebase`, `git reset` or `git stash` on your own. Leave all changes uncommitted; the user reviews and commits them.
- If a commit seems useful, suggest a commit message instead of committing.

## Readability first

Code is written for humans who read it later. Prefer clarity over brevity and cleverness.

- Keep functions small and mostly single-purpose. Aim for at most 5 parameters; group related parameters into an object when there are more.
- Avoid creating functions that simply wrap another function.
- Reduce nesting with early returns or by extracting conditions into named helper functions or booleans.
- Avoid dense one-liners, chained ternaries and clever tricks when a few plain lines are clearer.
- Name intermediate results instead of inlining long expressions.
- No shorthand if statements (e.g. `if (x) return;`); use braces and a newline for clarity.
- No magic numbers or magic strings: replace unexplained literal values with named constants (e.g. `const maxRetryAttempts = 3;`).
- Never create standalone constants. Always put them inside and possible at the top of functions, classes, or config files.
- Write code that explains itself. Do not write comments that restate what the code does.
- Avoid side effects in functions whose names suggest a pure computation; keep side effects visible at the call site.

## Naming

- Use descriptive, intention-revealing names. No abbreviations or single letters, except `i`/`j` in loops.
- Use specific names that tell what is actually happening in the context. Avoid generic names like f.e. `getInfo` or `doFunction`. Longer names with up to 5 words are ok.
- Booleans should read as questions: `isValidHTML`, `hasXMLParsableContent`.
- Functions should start with a verb: `getConfigFromEnvFile`, `describeLoadError`, `createCrawlerClient`.
- In tests, use realistic example values and named helpers (e.g. `createPlaywrightError`) instead of placeholders.

## Comments

- As described in Naming, functions and variables should be self-explanatory. Use comments only for complex functions where naming alone is not enough.
- When using comments, focus on what's happening that is not covered by the name.
- Comments should explain the _why_ (intent, constraints, non-obvious decisions), never the _what_.
- Always clean up unnecessary comments when you find them.
- Do not leave commented-out code in the codebase; rely on version control instead.

## TypeScript

- Avoid `any`; prefer `unknown` and narrow it. Use `any` only where a precise type isn't possible or reasonable.
- Avoid non-null assertions (`!`); handle the missing case explicitly. Use them only where it isn't possible or reasonable otherwise.
- Don't use `@ts-ignore`. Use `@ts-expect-error` only with a comment explaining why.
- For shared functionality, use pure functions where feasible.

## Angular

This project started on Angular 17 and was updated to the current version without porting every new feature.
For consistency, follow these existing patterns instead of newer Angular APIs:

- State: `BehaviorSubject` + `Observable` in services, no signals (`signal`, `computed`, `effect`).
- Components: non-standalone (`standalone: false`), declared and imported via `app.module.ts`.
- Component APIs: `@Input()` / `@Output()` decorators, not `input()` / `output()` / `model()`.
- Templates: use the built-in control flow (`@if`, `@for`, `@switch`); it is already used everywhere.
- Dependency injection: use `inject()` in field initializers at the top of the class, no constructor parameters.

## File structure

- Follow the service structure from [GUIDELINES.md](GUIDELINES.md).
- Each top level or domain folder should hold not more than 3 files. These should be the most important files with the most reponsibility (e.g. `server.ts`, `app.ts`); if more files are needed, subfolders with domain-specific naming (if possible) should be used. Exception: configuration files that must stay in their folder (e.g. `package.json`, `tsconfig*.json`).
- Group files by domain/feature, not by technical type.
- Each folder should contain a `types/` folder with an `index.ts`. Type definitions go there for few types. When index would become too long, split into domain/feature-specific files.
- One main responsibility per file; split files that grow beyond ~500 lines or mix concerns.
- Put exported functions at the top of a file, private functions below.
- Keep the code of a module at a single level of abstraction; hide low-level details in helpers.
- Do not leave dead code (unused functions, variables, imports, parameters or branches) behind.
- Avoid creating generic dumping grounds like `utils.ts` or `misc/`; name files after what they contain.

## Formatting

- Format changed files with Prettier using the project config (`npx prettier --write <files>`).

## Testing

- You are allowed to write and run tests.
- Only write tests that are meaningful and likely to catch regressions. Don't write tests for trivial code or code that is unlikely to break. Don't write tests just for coverage.
- For bug fixes, first write a test that reproduces the bug, then fix it.
- Keep tests deterministic: no real randomness (shuffling), timers or network. Stub them instead.
- One behavior per `it`, named in plain language (e.g. `it('restores the stored round after reload')`).
- Always clean up unnecessary when you find them.
