## What and why

<!-- What does this PR change, and why? Name the plan stage. -->

## How to check

<!-- Commands to run or pages to open, so a reviewer can see it work. -->

## Checklist

- [ ] Docs updated if tooling or behaviour changed (`CLAUDE.md`, `docs/`).
- [ ] Screenshots added for visible UI changes.

## Accessibility

<!-- UI changes only. No UI change? Delete the list and write "No UI changes". -->
<!-- Lint and axe catch only part of accessibility problems; these manual checks cover the rest. -->

- [ ] **Keyboard:** every action works with Tab, Shift+Tab, Enter, Space, Esc and arrow keys where expected. Tab order follows the visual order; focus never gets stuck.
- [ ] **Focus:** the focused element is always clearly visible.
- [ ] **Screen reader** (VoiceOver: Cmd+F5): controls announce a name, role and state ("Add to basket, button"). Informative images have alt text; decorative ones are hidden.
- [ ] **Forms:** every field has a visible label. Errors are shown in text, next to the field, and announced.
- [ ] **Zoom:** at 200% zoom and 320px width, nothing is cut off and there is no sideways scrolling.
- [ ] **Colour:** information is never shown by colour alone (e.g. an error also has an icon or text).
- [ ] **Motion:** animations respect `prefers-reduced-motion`.
