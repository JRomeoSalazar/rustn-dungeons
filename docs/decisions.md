# Decisions

| Decision | Why |
|---|---|
| World 1 ends at ownership, without borrowing | Handing values over and taking them back is tedious. That discomfort is what makes `&` worth learning in World 2 |
| `read_command()` is given to the player as a sealed piece | Reading the keyboard needs `&mut` and `Result`, not taught yet. Without it, the game would play itself |
| Wrong options are compiled | It proves that they are wrong. It already caught one that also solved its challenge |
| No lives or game over | Failing must not stop anyone from learning. It only lowers the XP |
| Vanilla custom elements instead of Preact | Astro already renders the HTML. Three small pieces do not justify a framework |
| MDX instead of Markdown | Verified examples must sit inside the text. The package is official |
| Sätteri, Astro's default, without Expressive Code | Code comes from `.rs` files, not Markdown blocks. Astro's `<Code>` is enough |
| TypeScript 6 | `@astrojs/check` 0.9 does not support version 7 |
| Bun as package manager, Node as runtime | Installs are fast, and the scripts and tests already rely on Node |
| Generated data is not versioned | The build always recreates it, so it cannot go stale |
| PNG encoder written in the project | Around 70 lines avoid an image dependency |

## Name and the Rust trademark

Reviewed on 2026-12-20 against the [Rust trademark policy](https://rustfoundation.org/policy/rust-trademark-policy/):

- Using the word "Rust" on websites and documentation to refer to the language is allowed without asking.
- Nothing may look official, affiliated or endorsed, even at a glance. Keep the notice in the README, the footer and `/acerca/`, and never describe the project as "official" or "original".
- Using "Rust" within another trademark needs written permission from the Rust Foundation. Do not register the project name without it.
- The Rust logo is not used anywhere, including badges.

## Accepted risks

- `bun audit` may report moderate advisories in `css-what`, which arrives through Astro. On 2026-12-20 the only fix npm offered was going back to Astro 5. Review it with each Astro update.
