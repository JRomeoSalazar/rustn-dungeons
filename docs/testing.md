# Testing

## Rules

1. Every new or changed behavior ships with its tests in the same change. Only changes without behavior, such as docs or styling, are exempt.
2. Fix a bug by first writing a test that fails because of it.
3. Use TDD for all logic in `src/lib/` and `scripts/lib/`, one behavior at a time:
   - **Red:** write the test and run it. It must fail because the behavior is missing, not because of a typo or a broken import.
   - **Green:** write the minimum code that makes it pass.
   - **Refactor:** clean up with the tests passing.

   Elsewhere, tests can be written before or after the code.
4. Test at the lowest level that can prove the behavior:
   - **Unit:** pure logic. Move logic out of islands and scripts into `src/lib/` or `scripts/lib/` so it can be tested here.
   - **Integration:** anything that needs the Rust compiler, including each checkpoint program.
   - **End to end:** what only a browser can show, such as a player journey, the keyboard or storage.
5. Keep each suite's share of the total number of tests within the target below.
6. Keep unit coverage at 80 % or more of lines and functions. Never lower the threshold or delete a test to make it pass.

CI enforces part of this:

- `bun run test` fails if unit coverage drops below the threshold.
- `bun run check:tests` fails if a suite leaves its target share, if a TypeScript module in `src/` or `scripts/` is not imported by a unit or integration test, or if a checkpoint has no tests.

If a module really cannot be imported by those tests, add it to `EXEMPT` in `scripts/lib/test-policy.ts` with the reason. Entries that are no longer needed also make the check fail.

Importing a module does not prove that its tests are good, and `.astro` components are not checked. Nor can CI tell whether a test was written first. Review rules 1 to 4 by hand.

## Suites

| Suite | Tests | Share | Target | Location |
|---|---|---|---|---|
| Unit | 100 | 77 % | 70-80 % | `tests/unit/` |
| Integration | 22 | 17 % | 10-20 % | `tests/integration/` (6) and `rust/checkpoints/*/tests/` (16) |
| End to end | 8 | 6 % | 5-10 % | `tests/e2e/`, each run on desktop and on a 360 px mobile screen |

Counts as of 2026-12-20; `bun run check:tests` prints the current ones. It counts test declarations, so a test inside a loop counts once and `bun run test` reports a higher number.

## What each one covers

- **Unit:** progress, map layout, text helpers, source markers, concept detection, schemas, verifier rules, sprites, links and the test policy. Uses Node's test runner. Fails under 80 % line or function coverage.
- **Integration (verifier):** runs the real compiler. One test sabotages a copy of the content and checks that the build stops without writing data.
- **Integration (Rust):** runs each checkpoint as a program. `bun run verify` and `bun run build` include them.
- **End to end:** full playthrough, failing and retrying, locked levels, corrupt and blocked storage, keyboard only, reset, and an axe, overflow and reduced-motion check of every page.

Test names and messages are in Spanish. `tests/fixtures.ts` has valid challenges to break in unit and integration tests.

## What coverage does not show

The report only counts files that unit tests load. These are covered elsewhere, and `EXEMPT` lists every module that no test imports:

- `level-game.ts`, `world-map.ts`, `hud.ts` and `continue-link.ts`: end to end only.
- `rust-runner.ts` and `verify-challenge.ts`: integration only.
- `build-sprites.ts`, `check-links.ts` and `check-tests.ts`: no tests of their own; their logic in `scripts/lib/` is tested.

No automated test can tell whether someone new to Rust can finish World 1. That needs people.

## Before merging

```sh
bun run check:tests
bun run test
bun run build
bun run test:integration
bun run test:e2e
bun run check:links
```

The end-to-end suite and the link check read `dist/`, so build first. The link check needs network access.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request, on pushes to `main` and by hand from the Actions tab. Two jobs run in parallel:

- **Unit, build and e2e:** test policy, unit tests, full build and browser tests. If they fail, `test-results/` can be downloaded from the run for 7 days. It also checks links, but a broken one only warns, because other people's websites can be down.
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
