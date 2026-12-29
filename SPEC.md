# SPEC — Which one is edited?

## Subject and audience

An anonymous image-viewing experiment for a student's IB Computer Science
Extended Essay. Visitors are members of the public (and their parents or
guardians) who agree to take part in a short online test. No account,
no name, email, or age is ever collected.

## The one thing a visitor should do

Take the test once: look at 10 pairs of images, pick the edited one in
each pair, answer two questions about their device, and send the answers.

## Real content (nothing invented)

- Study information: what the test is, that participation is voluntary,
  the under-18 rule, and exactly what is saved vs not saved.
- The test itself: consent, screen-fit check, one practice pair, 10 pairs
  (6 photos and 4 plain colours, no image twice), two closing
  questions, and a debrief shown only after submitting.
- Images: the 24 Kodak Lossless True Color photos and 4 plain-colour images
  (1, 2, 3 and 4 colours), in `pairs/` (768x512). Nothing is cropped. The 6
  portraits are shrunk to fit upright, with grey sides. Photographers are
  credited in the study information. Each photo
  has one version with data hidden in a smooth area and one in a busy
  area, both about the same distance from the centre. Each person
  gets the photo and place pairs with the fewest answers so far, half smooth
  and half busy, in a shuffled order with limits on streaks.
- Contact email from `scripts/config.js`. No testimonials, customers,
  or statistics are claimed anywhere.

## References and what was taken from each

- The previous three-page version of this site (git history): the
  content, the exact-size photo measurement logic in `scripts/test.js`
  and `scripts/screen.js`, and the Libre Franklin font. Preserved.
- The owner's frontend procedure (pasted in chat, 2026-12-28): code
  style, design rules, and done criteria. Applied in full; see DESIGN.md.
- `scripts/config.js`: block size, timings, submit URL, contact address.
  `scripts/images.js` is written by `makeImages.py`; don't edit it by hand.

## Hard requirements carried over from the owner

1. One page only — no separate webpages for information or the test.
2. Not a scroll page — the whole app fits one screen (`100dvh`,
   `overflow: hidden` on the page); Home and Test are two views swapped
   in place on the same page.
3. Study information pops up as a card (`<dialog>`) over the current
   view; closing it returns focus to wherever the visitor was.
4. Old `information.html` / `test.html` URLs redirect into the new page.

5. The test runs in full screen only (`scripts/lockdown.js`). It pauses and
   hides the images when someone leaves full screen, switches window or
   presses a screenshot shortcut that the browser can see. Copying, dragging,
   right-clicking, saving and printing are blocked during the test. A web page
   can't stop every screenshot, and can't stop a phone camera.
6. Each answer saves `exits` (times the test was paused during that pair) and
   `away_ms` (total time paused). `time_ms` leaves out the time away.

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
      to-scale diagram), practice pair, 10 trials
      (original alone for 3 seconds, 0.5 s blank, then the pair until
      an arrow-key/button answer), two questions, submit or CSV download,
      debrief.
- [ ] Pairs still display at exact 768x512 CSS size on a neutral grey
      background, full-screen, with header/footer hidden.
- [ ] Leaving full screen during the original repeats its 3 seconds; leaving
      during the pair hides it until the person comes back.
- [ ] A browser that refuses full screen can't start the test and says why.
- [ ] Keyboard only: tab order reaches every control, `:focus-visible`
      is always visible, Left/Right arrows answer pairs.
- [ ] No horizontal scrolling at 320px wide; stepper labels collapse
      to numbers on narrow screens.
- [ ] `information.html` redirects to `index.html#information` and
      `test.html` to `index.html#test`.
- [ ] Code follows the owner's style rules (see DESIGN.md): 4-space
      indent, `const`/`let` only, `===`, one statement per line,
      flat selectors, no `!important`, no inline styles/handlers,
      no dead code or debug logs, failed requests handled with a
      user-visible fix.
- [ ] All JS passes `node --check`; HTML has no dead links.
