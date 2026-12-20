# Rust'n Dungeons

Static Astro game, in Spanish, that teaches Rust. Start with [README.md](README.md); details are in [docs/](docs/).

- Default branch: `main`.
- Use Bun to install and launch scripts, and `bun run test`, never `bun test`.
- Never write a program output or compiler error by hand. They come from `bun run verify`.
- Do not edit `CONCEPTS.md`, `src/generated/` or `public/sprites/`: they are generated.
- Site text, Rust comments and game messages in Spanish. Rust identifiers and docs in English.
- Content rules: [docs/content-guide.md](docs/content-guide.md). Visual and licensing rules: [docs/art-and-interface.md](docs/art-and-interface.md).
- Every new or changed behavior ships with its tests in the same change. Fix a bug by first writing a test that fails. Follow the [testing rules](docs/testing.md#rules):
  - TDD is mandatory in `src/lib/` and `scripts/lib/`: write the test, run it and see it fail for the expected reason, write the minimum code to pass, then refactor.
  - Share of all tests: unit 70-80 %, integration 10-20 %, end to end 5-10 %.
  - Every module in `src/` and `scripts/` is imported by a unit or integration test. `bun run check:tests` enforces this and the shares.
  - Unit coverage: at least 80 % of lines and functions. Never lower the threshold or delete a test to make it pass.
- Before finishing a task, run the checks in [docs/testing.md](docs/testing.md#before-merging).
- When behavior changes, update the matching file in `docs/` and `TASK_LIST.md`.
