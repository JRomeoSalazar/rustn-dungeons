# Art and interface

The site must look and play like an original 8/16-bit game, not like documentation with a dark theme.

## Originality

Characters, sprites, names and texts are original, and nothing may evoke a specific game. Third-party assets must be CC0 or CC-BY and be listed both in `CREDITS.md` and in `src/pages/creditos.astro`. Ask before using an OFL font.

## Sprites

Each file in `src/sprites/` is a text grid: one letter per pixel, `.` for transparent.

```
# outline
....oooo....
...oooooo...
```

- Letters come from `src/data/palette.ts`. Any other letter, or rows of different length, fails the build.
- The optional first line `# outline` adds a 1-pixel dark outline. Leave an empty margin for it.
- Characters are 16×16; the boss is 24×24.
- `<name>-2.txt` is the second animation frame, used with `<Sprite animated>`.
- `candil.txt` is also the favicon.

Run `bun run sprites` after editing.

## Pixel rules

- `--px` is the size of one game pixel: 3 px on mobile, 4 px on desktop, always a whole number. Sprites, borders and tiles are multiples of it.
- Images use `image-rendering: pixelated`.
- Colors come only from the 16 in `palette.ts`, available in CSS by name: `var(--rust)`, `var(--lamp)`.
- Public Pixel is an 8×8 font. Use it at multiples of 8 px, and only for titles, buttons and the header. Long text and code use the system monospace font.
- Text is always text, never an image.

## Accessibility

- Contrast must reach WCAG AA. On `paper`, links are `rust`; on dark panels, `lamp`.
- Color never carries meaning alone: results say "Acierto" or "Fallo", and new lines have a `+`.
- Every control is a native element, usable with the keyboard, with a visible focus outline.
- After a correct answer, focus moves to the result, which screen readers announce.
- Decorative sprites have an empty `alt`.
- Animations live inside `@media (prefers-reduced-motion: no-preference)`.
- Pages must fit in 360 px without horizontal scrolling. Only code blocks scroll.
