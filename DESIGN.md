# DESIGN — Which one is edited?

Every choice below is tied to the subject: a photo-judgement experiment
where exact pixels and exact sizes are the whole point. Any line that
would fit an unrelated product has been rewritten or cut.

## Palette (colours named by role in CSS variables)

| Variable | Hex | Role and why |
| --- | --- | --- |
| `--page` | `#e4e7e6` | Cool light grey surround, like the wall of a viewing booth. Not cream, not a gradient. |
| `--surface` | `#ffffff` | Photo-paper white for the reading panels and the dialog card. |
| `--text` | `#1d2326` | Near-black ink for body text and borders. |
| `--muted` | `#4b5559` | Secondary text (captions, step counts). Contrast >= 4.5:1 on both greys above. |
| `--line` | `#c9d1cd` | Hairlines between groups on the page background. |
| `--accent` | `#f5b800` | Amber. Reserved for actions and state only: the one primary button per view, the active stepper step, the "edited" block in the fit diagram, checked choices. Never decoration. |
| `--danger` | `#9c2216` | Only for "photos don't fit" warnings. |
| `--test-grey` | `#808080` | Exact neutral mid-grey behind the photo pairs, so nothing about the surround biases the judgement. This grey is part of the experiment, not a theme. |
| `--ok` | `#14632f` | Only for the "both photos fit" status. |

## Type

Libre Franklin (already bundled in `fonts/`), one family, weights
400/550/650/750/800. It reads like a lab caption — neutral, print-like,
no personality to distract from the photos.

One scale only: 14 / 16 / 20 / 28 / 40.

- 40 — page title ("Two photos. One has been edited. Can you tell which?")
- 28 — step titles and the dialog title
- 20 — lead paragraph and section headings
- 16 — body text, line-height 1.5, reading column capped so lines run
  45-75 characters
- 14 — captions, stepper, footer, status text

## Layout

The app is one screen: header, main, footer share `100dvh`;
`body { overflow: hidden }`. Home and Test are two views in the same
`<main>`, swapped by toggling `hidden` — never by scrolling or loading.

- Home: reading in one left column (title, what happens, numbered
  steps, before-you-start list, privacy note), and the screen-fit
  checker as the only card, because it is a self-contained tool.
  One primary action: "Take the test".
- Test: one centred column, max-width 680px, stepper on top, one step
  visible at a time. The pair stage breaks out to a fixed full-screen
  grey overlay (unchanged measurement behaviour).
- Study information: a native `<dialog>` card, one reading column.
  "Saved vs not saved" is a table, because it is a comparison.
  Sequence is an ordered list. Reading is one column. Cards are used
  only for the fit checker, the test shell, and choices.

Spacing: one scale — 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Gaps between
groups (24/32) are larger than gaps inside a group (8/12). All content
shares the same left edge per column.

## The one memorable element

The live fit diagram: the visitor's actual window outline with the two
exact-size 768x512 photo blocks inside it, redrawn on every resize.
It is the experiment explaining itself — "your screen is the
instrument" — and it cannot be lifted from another product by swapping
the name.

## Motion

Almost none. The dialog opens with a 180 ms ease (opacity + 8px rise)
because the visitor caused that change. No fade-ins on sections, no
scroll hijacking, nothing hover-only. `prefers-reduced-motion`
removes the dialog animation.

## Avoid (applied)

- No purple/blue gradients, glass cards, or gradient text.
- No cream + serif + terracotta; no near-black + neon.
- No hero-as-marketing, no three equal cards, no testimonials, no CTA
  button repeated in header and body (one primary action per view).
- No all-caps eyebrow label above every heading.
- No emoji icons; the logo is two rectangles echoing a photo pair,
  already in `icon.svg`.

## Slop review (three most default choices, fixed)

1. Radial-gradient page background -> flat `--page` grey.
2. Yellow highlighter underline under the headline -> accent reserved
   for actions/state, per the rules.
3. Three equal strip cards under the hero -> a plain steps list and
   checklist in the reading column; only the fit checker keeps a card.

## States

Every control has hover, `:focus-visible` (3px ink outline),
active/pressed, and disabled styles. The Start button shows a loading
label ("Loading the images...") while photos decode, and errors say
how to fix the problem ("Check your connection, then press Start the
test again"). Targets are all >= 24px, most >= 40px.
