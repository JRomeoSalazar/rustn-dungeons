# Content guide

Site text, Rust comments and game messages are in Spanish. Rust identifiers are in English.

## Teaching rules

- Write for people who already program. Compare with PHP or JavaScript only when it helps.
- Explain just enough for the challenge, then link to the exact section of the Rust Book.
- Every wrong option comes from a real misconception, and its feedback corrects that misconception.
- Every challenge ends with a "why" question.
- Use only what has already been taught. The build checks this.

## Adding a level

Example for level `1-12`:

1. **Examples:** `rust/snippets/lessons/1-12/<name>.rs`. They may compile or fail with exactly one error. Warnings are not allowed.
2. **Challenge:** `rust/snippets/challenges/1-12.rs` and `src/content/challenges/1-12.yaml`.
3. **Checkpoint:** `rust/checkpoints/1-12/`, with `Cargo.toml` (package `dungeon-1-12`), `src/main.rs` and `tests/game.rs`. Start from the previous one: the page highlights the lines that are new.
4. **Lesson:** `src/content/lessons/1-12.mdx`. Insert examples with `<Snippet id="1-12/<name>" />`.
5. Run `bun run verify`.
6. Update `LEVELS` and the expected XP total in `tests/e2e/`.

Level ids must look like `<world>-<number>`, or saved progress will ignore them. `order` decides the position, and must not repeat.

## Lesson fields

| Field | Meaning |
|---|---|
| `world` | Id from `src/content/worlds.yaml` |
| `order` | Position in the whole game |
| `kind` | `install`, `level` or `boss` |
| `title`, `summary`, `hook` | Title, subject and the opening line spoken by Candil, the lantern |
| `introduces` | Concept ids taught here for the first time |
| `links` | At least one link, normally to the Book |
| `challenges` | Challenge ids, in order. The boss has three |
| `checkpoint`, `checkpointNote` | Crate in `rust/checkpoints/` and what it adds |

## Challenges

All types have `title`, `prompt` and `why` (a `question` with `options`). Each list of options has exactly one with `correct: true`. The others need `misconception`, which documents the mistaken idea and is never shown. Every option has `feedback`, where `` `code` `` and `*emphasis*` work.

Options are shuffled at build time, always in the same order for the same challenge.

### `output`: predict the output

Wrong options have `stdout`, or `compiles: false` for "it does not compile". Never write the output of the correct one: the compiler provides it.

```yaml
options:
  - correct: true
    feedback: 'Eso es.'
  - stdout: 'Nivel 1Oro: 0 de 50'
    misconception: Trata println! como echo de PHP
    feedback: '`println!` añade el salto de línea.'
```

### `error`: find the compiler error

In the `.rs` file, end each line the player can pick with a marker:

```rust
let hand = chest; //@move
println!("{chest}"); //@use
```

In the YAML, `lines` refers to those markers and `options` carries the error codes. The build checks the line and the code against the compiler.

### `gaps`: fill the gaps

Write the working program with each gap around its solution:

```rust
if /*<condition*/gold > 0/*>*/ {
```

Each entry in `gaps` has the same `id`, a `label` and its `options`. The correct option must match the solution exactly. The build tries each wrong option with the other gaps solved, and fails if the program still works.

## Concepts

`src/data/concepts.ts` lists them in order. `detect` is a regular expression that finds the concept in Rust code, ignoring strings and comments. A concept without `detect` appears in the table but its early use is not detected.

`notYetTaught` is the syntax reserved for later worlds. When a new world teaches something from it, turn it into a concept and remove it from there.

## Checkpoints

- Each one must compile without warnings and pass its tests.
- Tests run the game as a program and check its output, so players do not need to know about testing.
- If the game reads the keyboard, `demo-input.txt` holds the input for the run shown on the page.
- Code between `// PIEZA SELLADA` and `// FIN DE LA PIEZA SELLADA` is exempt from the concept check. Players copy it as it is. Use it only when there is no alternative.

## Changing the Rust version

Edit `channel` in `rust-toolchain.toml` and run `bun run verify`. Error messages and screen 0 update themselves. If an error code or line has changed, the build names the affected challenge.

## Adding a world

The data model supports several worlds, but the interface was only built for the first. Before publishing World 2:

- Set `playable: true` in `worlds.yaml`.
- `lessonStates` works per map, so the first level of a new world would look open before the previous world is finished.
- The boss label ("Jefe del Mundo 1") in `src/pages/nivel/[id].astro` is fixed.
- `/victoria/` is only reached from the last level of the game, and its text is about World 1.
- The map page description mentions only World 1.
