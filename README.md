# Rust'n Goblins

Static web game, in Spanish, that teaches Rust to people who already program. Every challenge adds a piece to a terminal dungeon crawler that the player ends up running locally.

Current scope: screen 0 (installation), World 1 with its boss, world map and progress.

## Run it

Requires Node >= 22.23.4, [Bun](https://bun.sh/) as package manager and [rustup](https://rust-lang.org/tools/install/). The pinned toolchain in `rust-toolchain.toml` is installed on first use.

```sh
bun install
bun run dev          # verifies the Rust content, then starts Astro
bun run build        # verify + astro check + static site in dist/
bun run preview
```

After editing Rust, lessons or challenges while `dev` is running, run `bun run verify` again.

Bun only installs packages and launches scripts. The scripts, the tests and Astro run on Node, so use `bun run test`, not `bun test`.

| Command | What it checks |
|---|---|
| `bun run verify` | Compiles and runs all Rust, runs `cargo test`, and compares it with the content |
| `bun run test` | Unit tests of all pure logic, with an 80 % coverage threshold |
| `bun run test:integration` | The verifier against the real compiler, including sabotaged content |
| `bun run test:e2e` | Full playthrough, keyboard, storage, axe, overflow (needs a build and `bunx playwright install chromium`) |
| `bun run check:links` | Every internal and external link and anchor in `dist/` |

## Layout

- `rust/snippets/`: one `.rs` file per example and challenge. Some fail on purpose.
- `rust/checkpoints/`: the dungeon crawler after each level, one crate each, with tests.
- `scripts/lib/`: pure logic used by the scripts in `scripts/`.
- `scripts/verify-rust.ts`: the only source of outputs and compiler errors shown on the site. Writes `src/generated/rust.json` and `CONCEPTS.md`.
- `src/content/`: lessons (MDX), challenges and worlds (YAML), validated by `schema.ts`.
- `src/data/concepts.ts`: concepts and how to detect their use in code.
- `src/islands/`: vanilla TypeScript custom elements, the only client-side JavaScript.
- `src/sprites/`: text grids converted to PNG using `src/data/palette.ts`.

## Writing a challenge

Create `rust/snippets/challenges/<id>.rs` and `src/content/challenges/<id>.yaml`.

- Lines the player can pick end with `//@name`.
- Gaps are written around their solution: `/*<name*/solution/*>*/`.
- Never write the correct output: mark the option `correct: true` and the compiler fills it in.
- Every wrong option needs a `misconception`. In gap challenges each one is compiled, and the build fails if it also works.

## Deploying

`dist/` is plain static files meant to be served from the domain root. The build machine needs Rust.
