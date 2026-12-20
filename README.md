<div align="center">

# Rust'n Dungeons

**Learn Rust by fighting goblins who keep everything they touch.**

A retro web game, in Spanish, for people who already program.<br>
Each level you beat adds a piece to a dungeon crawler that ends up running in your own terminal.

[![CI](https://github.com/JRomeoSalazar/rustn-dungeons/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/JRomeoSalazar/rustn-dungeons/actions/workflows/ci.yml)
[![Rust 1.100.1](https://img.shields.io/badge/Rust-1.100.1-a33b22)](rust-toolchain.toml)
[![Astro 7](https://img.shields.io/badge/Astro-7-51303a?logo=astro&logoColor=white)](https://astro.build/)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-1d4c5c?logo=typescript&logoColor=white)](tsconfig.json)
[![Bun 1.4](https://img.shields.io/badge/Bun-1.4-2f1c31?logo=bun&logoColor=white)](https://bun.sh/)
[![Node 22.23.4 or later](https://img.shields.io/badge/Node-%E2%89%A5%2022.23.4-2c5f45?logo=nodedotjs&logoColor=white)](package.json)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-59636f)](https://www.conventionalcommits.org/)

<img src="docs/images/title.png" width="720" alt="Title screen: a miner with a wrench faces two goblins in front of a closed door, above the Empezar button">

[Quick start](#quick-start) · [Features](#features) · [Commands](#commands) · [Documentation](#documentation) · [Contributing](#contributing)

</div>

## Aviso

> Rust'n Dungeons es un proyecto educativo independiente y no oficial. No está
> afiliado, patrocinado ni respaldado por la Rust Foundation ni por el Proyecto Rust.
> "Rust" es una marca de la Rust Foundation y se usa aquí solo para referirse al
> lenguaje de programación.

*In English: Rust'n Dungeons is an independent, unofficial educational project. It is not affiliated with, sponsored or endorsed by the Rust Foundation or the Rust Project. "Rust" is a trademark of the Rust Foundation, used here only to refer to the programming language.*

## About

Tuerca, a scrap dealer, goes down into a mine where goblins keep whatever they are handed. That is also how Rust's *move* works, and the first world is built around that idea: from `println!` to ownership in ten levels and a boss.

It is aimed at developers coming from PHP, JavaScript or similar languages. Explanations are short, compare with what you already know and link to the exact section of [the Rust Book](https://doc.rust-lang.org/book/).

> [!NOTE]
> World 1 is complete and playable. Five more worlds are planned; see the [roadmap](#roadmap).

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/challenge.png" alt="A challenge: the player has found the line that fails and gets feedback on a wrong answer"><br><strong>Find the error.</strong> Every wrong answer explains the misconception behind it.</td>
    <td width="50%" valign="top"><img src="docs/images/map.png" alt="World map with five levels beaten and the rest locked"><br><strong>World map.</strong> Progress is saved in your browser.<br><br><img src="docs/images/boss.png" alt="Opening screen of the boss level, El Recaudador"><br><strong>Boss.</strong> Three phases that mix everything learned.</td>
  </tr>
</table>

## Features

- **Real compiler, no made-up answers.** Every output and error on screen comes from `rustc`. If the content and the compiler disagree, the build fails.
- **Wrong answers are checked too.** In fill-the-gap challenges, every wrong option is compiled to prove that it does not work.
- **Nothing is used before it is taught.** The build also enforces the [order of concepts](CONCEPTS.md).
- **Three kinds of challenge:** fill the gaps, predict the output and find the compiler error. All of them end by asking *why*.
- **A game you keep.** Each level has a checkpoint that compiles and passes its tests.
- **Original pixel art** in 16 colors, drawn as text files.
- **Accessible:** keyboard, screen readers, mobile and reduced motion.
- **Light:** static pages, with vanilla TypeScript only where the game needs it.

## Quick start

You need [Node](https://nodejs.org/) >= 22.23.4, [Bun](https://bun.sh/) and [rustup](https://rust-lang.org/tools/install/). The Rust version pinned in `rust-toolchain.toml` is installed on first use.

```sh
git clone https://github.com/JRomeoSalazar/rustn-dungeons.git
cd rustn-dungeons
bun install
bun run dev
```

Then open the address Astro prints, normally <http://localhost:4321>. The first start takes longer because it compiles all the Rust code.

## Commands

| Command | What it does |
|---|---|
| `bun run dev` | Builds sprites, verifies the Rust content and starts Astro |
| `bun run build` | Same checks, then `astro check`, then the static site in `dist/` |
| `bun run preview` | Serves `dist/` |
| `bun run verify` | Checks lessons and challenges against the compiler. Run it again after editing content while `dev` is running |
| `bun run sprites` | Rebuilds the PNG files from `src/sprites/` |
| `bun run test` | Unit tests, with an 80 % coverage threshold |
| `bun run check:tests` | The share of each kind of test, and that no module or checkpoint lacks tests |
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

## Roadmap

- [x] **World 1, La Mina de Óxido:** basics and ownership
- [ ] **World 2, El Mercado de Prestado:** borrowing, slices and structs
- [ ] **World 3, El Archivo de las Formas:** enums, `match` and collections
- [ ] **World 4, El Puente que Falla:** `Result`, the `?` operator and modules
- [ ] **World 5, La Torre de los Rasgos:** generics, traits, closures and iterators
- [ ] **World 6, El Último Taller:** tests and Cargo in depth

Smaller tasks are in the [task list](TASK_LIST.md).

## Contributing

1. Create a branch from `main`, such as `feature/short-name`.
2. Make your change. The [content guide](docs/content-guide.md) explains how to add levels and challenges.
3. Add tests for every behavior you add or change, following the [testing rules](docs/testing.md#rules).
4. Run the [checks](docs/testing.md#before-merging).
5. Use [Conventional Commits](https://www.conventionalcommits.org/) and open a pull request to `main`. The same checks run there.

Did you get stuck on a level, or was an explanation confusing? That is useful too: open an issue with the level number and the answer you expected.

## License

Copyright (c) 2026 Jorge Romeo. Each kind of content has its own license:

| Content | License |
|---|---|
| **Code:** website, scripts, all Rust files and `docs/` | [MIT](LICENSE-MIT) or [Apache 2.0](LICENSE-APACHE), at your option |
| **Lessons:** texts, explanations and exercises in `src/content/` | [CC BY-SA 4.0](LICENSE-CONTENT) |
| **Own assets:** sprites and screenshots | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode) |
| **Third-party assets** | CC0 or CC-BY, listed in the [credits](CREDITS.md) |

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as MIT OR Apache-2.0, without any additional terms or conditions.
