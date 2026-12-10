# AuraStories — Design System v1 "Cinematic documentary"

Source of truth: `public/assets/aura.css` (tokens at the top).

## Direction
Documentary, warm and human: dark film-like chapters alternate with paper-toned reading chapters. Large confident headlines, generous space, real footage, and one luminous accent used sparingly (the "aura"). It deliberately avoids generic SaaS patterns such as gradient blobs, glassmorphism cards and stock 3D icons.

## Colour
| Token | Hex | Use |
|---|---|---|
| Obsidian | #101612 | Dark chapters, text on light |
| Forest | #173D2C | Campaign and founder chapters, focus accents |
| Aura | #E1E100 | Primary CTA, highlights, progress (never body text on ivory) |
| Ivory | #F5F1E8 | Light chapters, text on dark |
| Sage | #B6C9BB | Secondary text on dark, dividers |
| Paper | #ECE6DA | Alternate light chapter |

Contrast: Obsidian on Aura ≈ 15:1, Ivory on Obsidian ≈ 16:1, Obsidian on Ivory ≈ 16:1. Aura is only used as a background behind dark text, or as a line or graphic on dark backgrounds.

## Typography (self-hosted, SIL OFL)
- Display: **Manrope** 600/700/800, tight tracking (−0.02 to −0.035em).
- UI/body: **Inter** 400/500/600.
- Arabic: **IBM Plex Sans Arabic** 400/600, with no negative tracking in RTL.
- Accent: **Instrument Serif** italic for single emotive lines only.
- Fluid scale via `clamp()`: `h-mega`, `h-xl`, `h-lg`, `h-md`, `lede`, `eyebrow`.

## Components
Header (transparent over the hero, solid when scrolled), language and ecosystem menus (`<details>`), buttons (primary aura, ghost, dark), eyebrow with rule, tags (`Illustrative example`, `Demonstration`, `Planned`), progress card with milestone ticks, flow chain, numbered steps, story tiles, Studio tabs (ARIA tablist), forms with inline errors, filming scene cards, teleprompter, vision-film dialog.

## Motion
- Reveal on scroll (16px fade-up, 0.8s). Disabled under `prefers-reduced-motion`.
- The hero video autoplays muted only when motion is allowed and `saveData` is off. There is always a pause control, and the user's choice is remembered.

## RTL
Logical properties only (`margin-inline`, `inset-inline-start`, `padding-inline-end`). Directional icons flip with `[dir=rtl]`.

## Honesty components
The tags *Illustrative example*, *Demonstration*, *Planned* and *Fictional* must be used wherever content is not real data. The footage note next to the hero states that the clips are licensed stock, not AuraStories productions.
