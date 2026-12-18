# Design system

## Direction

An independent travel magazine, not a startup landing page: generous reading measure, strong serif headlines, quiet interface, photography doing the colour work. Structure comes from typography, whitespace and thin rules, not from cards, shadows or coloured borders.

Research that shaped it (patterns, not copied designs): National Geographic Travel (kickers above headlines, headline-led cards, list modules), The Common Wanderer and Anywhere We Roam (destination-first navigation, place indexes, "read more" arrows), Condé Nast Traveller's lettering refresh as described by Terminal Design and Luxury Daily (a contemporary serif voice), Chrome Developers' typography guidance (fluid `clamp()` sizes, unitless line-height, `text-wrap: balance/pretty`), Practical Typography and Pimp my Type on line length (45 to 75 characters).

## Tokens (`src/styles/tokens.css`)

| Token | Light | Use |
|---|---|---|
| `--color-bg` | `#f6f3ec` | Page (warm paper) |
| `--color-surface` | `#fbf9f4` | Inputs, panels |
| `--color-sunken` | `#ece7dc` | Image placeholders, bands |
| `--color-text` | `#1f1e1b` | Body and headings |
| `--color-text-muted` | `#5c5a52` | Meta, captions |
| `--color-accent` | `#4b5a3c` | Olive: links on hover, small accents |
| `--color-border` | `#ddd7ca` | Hairlines |
| `--color-focus` | `#2f5d8a` | Focus ring (distinct from accent) |
| `--color-error` / `success` / `warning` | `#9a3324` / green / `#7d5a12` | Status text with matching pale backgrounds |

Dark theme swaps the same tokens (`[data-theme='dark']`); it follows the OS setting until the reader chooses.

All text/background pairs used were checked with axe-core at WCAG AA (4.5:1 body, 3:1 large text).

## Type

- **Newsreader** (variable serif) for headlines, article body and display numbers.
- **Inter** (variable sans) for navigation, forms, meta and UI.
- Both self-hosted via Fontsource (no third-party requests, no layout shift from late swaps).
- Fluid scale from `--text-xs` (0.8125 rem) to display sizes with `clamp()`, maximum never more than 2.5× minimum so zoom still works.
- Article measure `--measure: 40rem` (about 70 characters).

## Space, shape, motion

- 4 px based spacing scale (`--space-1` … `--space-9`).
- Radius 0, 2 or 4 px only. Buttons are rectangles, never pills.
- One soft shadow, used only for menus and dialogs.
- Motion limited to 120 to 200 ms fades and colour changes; disabled under `prefers-reduced-motion`.

## Components

Buttons (`.btn`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.btn-small`), fields with label/hint/error wired via `aria-describedby`, notices, skeletons, `StoryCard` (lead, standard, row, text variants), `SmartImage` (fixed aspect ratio, `srcset` for Cloudinary/Unsplash, quiet placeholder), `ConfirmDialog` (native `<dialog>`), `Pagination`, `ServerStatusBanner`, `EmptyState`/`ErrorState`.

## Accessibility rules

- Skip link, landmarks, one `h1` per page, headings in order (article `#` headings are demoted).
- Visible focus ring on every interactive element; 44 px targets for primary controls (40 px minimum on very small screens).
- Forms: real labels, errors announced, error summary focused on submit.
- Tabs follow the WAI-ARIA pattern with arrow keys; dialogs trap focus and close on Escape.
- Colour never carries meaning alone (password rules show text and a mark).

## Avoided on purpose

Gradients, neon or saturated accents, glassmorphism, pill buttons, emoji as icons, decorative blobs, stock "hero + three feature cards" layouts, fake statistics.
