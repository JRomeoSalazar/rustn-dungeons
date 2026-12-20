# Rust'n Dungeons

Static Astro game, in Spanish, that teaches Rust. Start with [README.md](README.md); details are in [docs/](docs/).

- Default branch: `main`.
- Use Bun to install and launch scripts, and `bun run test`, never `bun test`.
- Never write a program output or compiler error by hand. They come from `bun run verify`.
- Do not edit `CONCEPTS.md`, `src/generated/` or `public/sprites/`: they are generated.
- Site text, Rust comments and game messages in Spanish. Rust identifiers and docs in English.
- Content rules: [docs/content-guide.md](docs/content-guide.md). Visual and licensing rules: [docs/art-and-interface.md](docs/art-and-interface.md).
- Before finishing a task, run the checks in [docs/testing.md](docs/testing.md#before-merging).
- When behavior changes, update the matching file in `docs/` and `TASK_LIST.md`.
