# Architecture

## From source to page

```
rust/snippets ─────┐
rust/checkpoints ──┼─► verify-rust.ts ─► src/generated/rust.json ─┐
src/content ───────┘         └────────► CONCEPTS.md               ├─► astro build ─► dist/
src/sprites ──► build-sprites.ts ─► public/sprites/*.png ─────────┘
```

`bun run build` runs these steps in order and stops at the first one that fails.

## The verifier

`scripts/verify-rust.ts` is the only source of the outputs and errors shown on the site. It:

1. Runs `cargo test` on the workspace, then runs every checkpoint and records its output.
2. Compiles every snippet with the pinned `rustc`. If it compiles, it runs it with a 2-second limit; if not, it records the error code, line and full message.
3. Runs `cargo new` and compares the result with checkpoint `0-0`, so screen 0 stays true.
4. Compares each challenge with its code. In gap challenges it also compiles every wrong option.
5. Walks the lessons in order and rejects any concept used before it is taught.

It collects every problem before failing and writes nothing if there is one. The comparison rules are pure functions in `scripts/lib/checks.ts`; only `rust-runner.ts` and `verify-challenge.ts` touch the compiler.

## Pages

| Route | File |
|---|---|
| `/` | `src/pages/index.astro` |
| `/mapa/` | `src/pages/mapa.astro` |
| `/nivel/<id>/` | `src/pages/nivel/[id].astro`, for screen 0, levels and the boss |
| `/victoria/`, `/creditos/`, `404` | Files with the same name |

A level page renders the lesson, all challenge steps with their answers and feedback, and the checkpoint. Everything is in the HTML from the start, partly hidden.

## Islands

Vanilla custom elements in `src/islands/`. They add behavior to HTML that Astro has already rendered.

| Element | File | Role |
|---|---|---|
| `<level-game>` | `level-game.ts` | Grades answers, opens the next step, shows the reward |
| `<world-map>` | `world-map.ts` | Marks levels as done, current or locked |
| `<xp-hud>` | `hud.ts` | XP and completed levels in the header |
| `<continue-link>`, `<reset-progress>` | `continue-link.ts` | Title screen link and the reset button |

`level-game` reads its data from attributes: `data-step`, `data-question`, `data-correct`, `data-feedback`, `data-fills` and `data-slot`. If you change them in the components, change them in the island and in `tests/e2e/helpers.ts` too.

## Progress

Stored in `localStorage` under `rust-n-goblins:progress`:

```json
{ "version": 1, "lessons": { "1-1": { "completed": true, "attempts": 2, "xp": 60 } } }
```

- A level gives 100 XP with no failed attempts, 60 with one and 30 with more. Only the first completion counts.
- `parseProgress` accepts any text. Invalid entries are dropped one by one; unreadable data or an unknown version starts a new game.
- If storage is blocked, levels are not locked and the game works without remembering anything.
- Saving fires the `progress-change` event on `document`, which refreshes the header and the map.

To change the format, increase `PROGRESS_VERSION` in `src/lib/progress.ts` and add an entry to `migrations` that takes the old version and returns the next one.

## Known limits

- Locking is only visual. Answers are in the page source, as expected in a static site.
- Challenges and progress need JavaScript. Explanations can be read without it.
- Some parts assume a single world. See [Adding a world](content-guide.md#adding-a-world).
