# Testing

## Rules

1. Every new or changed behavior ships with its tests in the same change. Only changes without behavior, such as docs or styling, are exempt.
2. Fix a bug by first writing a test that fails because of it.
3. Test at the lowest level that can prove the behavior:
   - **Unit:** pure logic. Move logic out of islands and scripts into `src/lib/` or `scripts/lib/` so it can be tested here.
   - **Integration:** anything that needs the Rust compiler, including each checkpoint program.
   - **End to end:** what only a browser can show, such as a player journey, the keyboard or storage.
4. Keep each suite's share of the total number of tests within the target below.
5. Keep unit coverage at 80 % or more of lines and functions. Never lower the threshold or delete a test to make it pass.

`bun run test` enforces only the coverage threshold, and only for files that unit tests load. A new file with no tests does not make it fail, so check rules 1 to 4 in review. Update the counts below when you add or remove tests.

## Suites

| Suite | Tests | Share | Target | Location |
|---|---|---|---|---|
| Unit | 112 | 79 % | 70-80 % | `tests/unit/` |
| Integration | 22 | 15 % | 10-20 % | `tests/integration/` (6) and `rust/checkpoints/*/tests/` (16) |
| End to end | 8 | 6 % | 5-10 % | `tests/e2e/`, each run on desktop and on a 360 px mobile screen |

Counts as of 2026-12-20.

## What each one covers

- **Unit:** progress, map layout, text helpers, source markers, concept detection, schemas, verifier rules, sprites and links. Uses Node's test runner. Fails under 80 % line or function coverage.
- **Integration (verifier):** runs the real compiler. One test sabotages a copy of the content and checks that the build stops without writing data.
- **Integration (Rust):** runs each checkpoint as a program. `bun run verify` and `bun run build` include them.
- **End to end:** full playthrough, failing and retrying, locked levels, corrupt and blocked storage, keyboard only, reset, and an axe, overflow and reduced-motion check of every page.

Test names and messages are in Spanish. `tests/fixtures.ts` has valid challenges to break in unit and integration tests.

## What coverage does not show

The report only counts files that unit tests load. These are covered elsewhere:

- `level-game.ts`, `world-map.ts`, `hud.ts` and `continue-link.ts`: end to end only.
- `rust-runner.ts` and `verify-challenge.ts`: integration only.
- `build-sprites.ts` and `check-links.ts`: no tests of their own; their logic in `scripts/lib/` is tested.

No automated test can tell whether someone new to Rust can finish World 1. That needs people.

## Before merging

```sh
bun run test
bun run build
bun run test:integration
bun run test:e2e
bun run check:links
```

The end-to-end suite and the link check read `dist/`, so build first. The link check needs network access.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request, on pushes to `main` and by hand from the Actions tab. Two jobs run in parallel:

- **Unit, build and e2e:** unit tests, full build and browser tests. If they fail, `test-results/` can be downloaded from the run for 7 days. It also checks links, but a broken one only warns, because other people's websites can be down.
- **Integration:** the verifier against the real compiler.

Rust, Bun and packages use the versions pinned in the repository; Node uses version 24. Actions are pinned by commit: to update one, change the hash and the version comment next to it.

## Lighthouse

Not automated. With `bun run preview` running and nothing else using the machine:

```sh
bunx lighthouse http://localhost:4321/nivel/1-8/ --view
```

The target is 95 or more in performance and accessibility on a lesson page. On 2026-12-20, levels 1-8 and 1-11 scored 100 in both. On WSL, Lighthouse may leave folders named `C:\Users\...\lighthouse.*` in the project; delete them.

## Troubleshooting

- **The end-to-end tests show old content:** Playwright reuses any server on port 4321. Run `bunx astro preview stop` and build again.
- **`cargo` is not found:** open a new terminal after installing rustup.
