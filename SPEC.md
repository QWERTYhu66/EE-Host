# SPEC — Which one is edited?

## Subject and audience

An anonymous image-viewing experiment for a student's IB Computer Science
Extended Essay. Visitors are members of the public (and their parents or
guardians) who agree to take part in a short online test. No account,
no name, email, or age is ever collected.

## The one thing a visitor should do

Take the test once: look at 70 pairs of photos, pick the edited photo in
each pair, answer two questions about their device, and send the answers.

## Real content (nothing invented)

- Study information: what the test is, that participation is voluntary,
  the under-18 rule, and exactly what is saved vs not saved.
- The test itself: consent, screen-fit check, one practice pair, 70 timed
  pairs (payloads 0/5/20/40/60/80/100, 10 trials each), two closing
  questions, and a debrief shown only after submitting.
- Photos: Kodak Lossless True Color Image Suite, 6 images in `edited/`
  (768x512), one edited variant per payload level.
- Contact email from `scripts/config.js`. No testimonials, customers,
  or statistics are claimed anywhere.

## References and what was taken from each

- The previous three-page version of this site (git history): the
  content, the exact-size photo measurement logic in `scripts/test.js`
  and `scripts/screen.js`, and the Libre Franklin font. Preserved.
- The owner's frontend procedure (pasted in chat, 2026-12-28): code
  style, design rules, and done criteria. Applied in full; see DESIGN.md.
- `scripts/config.js`: image list, payload levels, trial count, submit
  URL, contact address. Preserved unchanged.

## Hard requirements carried over from the owner

1. One page only — no separate webpages for information or the test.
2. Not a scroll page — the whole app fits one screen (`100dvh`,
   `overflow: hidden` on the page); Home and Test are two views swapped
   in place on the same page.
3. Study information pops up as a card (`<dialog>`) over the current
   view; closing it returns focus to wherever the visitor was.
4. Old `information.html` / `test.html` URLs redirect into the new page.

## Out of scope

- Any backend, login, or account system. `SUBMIT_URL` in config may
  point at an external collector; if empty, answers download as CSV.
- Editing the photos, scoring feedback during the test, or showing
  results to participants beyond the written debrief.
- Mobile-first photo judgement: photos are shown at exact size, so a
  too-small window pauses the test instead of scaling the photos.

## Definition of done (checkable)

- [ ] Opening `index.html` shows the Home view filling exactly one
      screen; no page scrollbar at 1440x900 or 375x667.
- [ ] "Take the test" swaps to the Test view in place; no navigation,
      no scroll. "Home" swaps back.
- [ ] Every "Study information" trigger opens the dialog card over the
      current view; Esc, the close button, and backdrop click close it
      and restore focus to the trigger.
- [ ] The test runs end to end: consent gate, screen-fit gate (live
      to-scale diagram), practice pair, original photo
      shown once for 1 second, 70 pairs with blank gap and
      arrow-key/button answers, two questions, submit or CSV download,
      debrief.
- [ ] Pairs still display at exact 768x512 CSS size on a neutral grey
      background, full-screen, with header/footer hidden.
- [ ] Keyboard only: tab order reaches every control, `:focus-visible`
      is always visible, Left/Right arrows answer pairs.
- [ ] No horizontal scrolling at 320px wide; stepper labels collapse
      to numbers on narrow screens.
- [ ] `information.html` redirects to `index.html#information` and
      `test.html` to `index.html#test`, preserving `?image=`.
- [ ] Code follows the owner's style rules (see DESIGN.md): 4-space
      indent, `const`/`let` only, `===`, one statement per line,
      flat selectors, no `!important`, no inline styles/handlers,
      no dead code or debug logs, failed requests handled with a
      user-visible fix.
- [ ] All JS passes `node --check`; HTML has no dead links.
