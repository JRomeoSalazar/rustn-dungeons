# Rust'n Goblins

Static web game, in Spanish, that teaches Rust to people who already program. Every challenge adds a piece to a terminal dungeon crawler that the player ends up running locally.

**Current scope:** screen 0 (installation), World 1 (10 levels and a three-phase boss), world map and saved progress.

The site never runs Rust, but the build does: every output and compiler error on screen comes from the real compiler. If the content and the compiler disagree, the build fails.

## Quick start

You need Node >= 22.23.4, [Bun](https://bun.sh/) and [rustup](https://rust-lang.org/tools/install/). The Rust version pinned in `rust-toolchain.toml` is installed on first use.

```sh
bun install
bun run dev
```

## Commands

| Command | What it does |
|---|---|
| `bun run dev` | Builds sprites, verifies the Rust content and starts Astro |
| `bun run build` | Same checks, then `astro check`, then the static site in `dist/` |
| `bun run preview` | Serves `dist/` |
| `bun run verify` | Checks lessons and challenges against the compiler. Run it again after editing content while `dev` is running |
| `bun run sprites` | Rebuilds the PNG files from `src/sprites/` |
| `bun run test` | Unit tests, with an 80 % coverage threshold |
| `bun run test:integration` | The verifier against the real compiler |
| `bun run test:e2e` | Browser tests. Needs a build and `bunx playwright install chromium` |
| `bun run check:links` | Every link and anchor in `dist/`. Needs a build and network access |

Bun installs packages and launches scripts; everything else runs on Node. Use `bun run test`, not `bun test`, which starts Bun's own test runner.

## Project layout

| Path | Contents |
|---|---|
| `rust/snippets/` | One `.rs` file per example and challenge. Some fail on purpose |
| `rust/checkpoints/` | The dungeon crawler after each level, one crate each, with tests |
| `scripts/` | Build scripts. Their logic lives in `scripts/lib/` |
| `src/content/` | Lessons (MDX), challenges and worlds (YAML), and their schema |
| `src/data/` | Concepts taught and color palette |
| `src/islands/` | The only client-side JavaScript: vanilla TypeScript custom elements |
| `src/lib/` | Pure logic shared by pages, islands and scripts |
| `src/sprites/` | Pixel art as text grids |
| `tests/` | `unit/`, `integration/` and `e2e/` |

Generated, not versioned: `src/generated/`, `public/sprites/` and `dist/`. `CONCEPTS.md` is also generated, but it is versioned so that curriculum changes show up in reviews.

## Documentation

- [Architecture](docs/architecture.md): how the build and the game work.
- [Content guide](docs/content-guide.md): writing lessons, challenges and checkpoints.
- [Art and interface](docs/art-and-interface.md): sprites, palette, pixel rules and accessibility.
- [Testing](docs/testing.md): what each suite covers and what none does.
- [Decisions](docs/decisions.md): why things are the way they are.
- [Concepts](CONCEPTS.md): where each Rust concept is introduced.
- [Task list](TASK_LIST.md) and [credits](CREDITS.md).

## Deploying

`dist/` is plain static files. Serve it from the root of a domain: links are absolute, so a subfolder will not work. The machine that runs the build needs Rust.
