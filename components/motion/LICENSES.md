# Motion component sources and licences

Sourcing rule (implement.md §2.5): free/MIT Bencho block → React Bits → in-house `motion`. No paid blocks.
Each pasted file keeps its licence header; local edits are marked `clipNG:` in the file.

| File | Source | Licence | Imports | Notes |
|---|---|---|---|---|
| `count-up.tsx` | React Bits **CountUp** (`CountUp-TS-TW`), https://reactbits.dev | MIT + Commons Clause v1.0 (© 2026 David Haz) | `motion` | Used for every stat number ("roll" mode = rolling counter). Changed to a named export. |
| `blur-text.tsx` | React Bits **BlurText** (`BlurText-TS-TW`) | MIT + Commons Clause v1.0 | `motion` | Homepage headline. Renders `<span>` instead of `<p>` so it can sit inside `<h1>`; named export. |
| `grainient.tsx` | React Bits **Grainient** (`Grainient-TS-TW`) | MIT + Commons Clause v1.0 | none (raw WebGL2) | Hero background, tinted to the brand palette. Loaded with `next/dynamic`. Already pauses off-screen/hidden and respects reduced motion. Named export. |
| `tilt-card.tsx` | In-house | — | `motion` | Bencho's free Tilt card was not used: its source is only shown in-browser, so we wrote an equivalent. |
| `slide-to-confirm.tsx` | In-house | — | `motion` | No free equivalent found. |
| `hold-button.tsx` | In-house | — | `motion` | No free equivalent found. |
| `confetti.ts` | `canvas-confetti` (npm) | ISC | — | |
| `components/ui/command-bar.tsx` | `cmdk` (npm) | MIT | — | ⌘K search. |
| `components/home/globe.tsx` | `cobe` (npm) | MIT | — | Homepage dot globe. |

**Commons Clause reminder:** React Bits components may be used as part of clipNG, including commercially, but
must not be sold, sublicensed or redistributed on their own (e.g. in a component kit).
