# Step 9 — Pull request template

**Goal:** every PR description has the same sections, including a manual accessibility checklist, so nothing is forgotten in review.

## How it works

- GitHub reads `.github/pull_request_template.md` and pre-fills the description of every new PR with it.
- **Only from the default branch.** The template in this PR does nothing until it is merged into `main`. PR #1 itself was opened before the file existed, so its description stays as written.
- It's Markdown. `<!-- … -->` comments are visible while you edit the description and hidden once it's posted: use them for hints to the author.
- `- [ ]` becomes a clickable checkbox. GitHub shows "3 of 7 tasks" on the PR list.

## Sections

| Section       | Why                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| What and why  | The diff shows _what_; only the author knows _why_. With rebase-merge, the PR is where that reason lives. |
| How to check  | A reviewer (or you, months later) can see it work without guessing.                                       |
| Checklist     | Things CI can't check: docs kept in step with the change, screenshots for UI.                             |
| Accessibility | Manual checks for what tools can't judge.                                                                 |

Not in the checklist: format, lint, types and commit messages. CI checks those; a checkbox would only repeat it.

## Why a manual accessibility checklist

Accessibility is checked in layers (see step 4c):

1. **jsx-a11y** (lint): problems visible in the JSX source (missing `alt`, invalid ARIA).
2. **axe in Storybook** (Stage 3): rendered components, e.g. colour contrast, missing labels.
3. **axe in Playwright** (Stage 14): whole pages in a real browser.
4. **This checklist:** what needs a human. A tool can see that an image has `alt`, not whether the text makes sense; that a button is focusable, not whether the Tab order is logical.

| Check         | What a tool can't tell                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------ |
| Keyboard      | Whether every action is reachable, the order makes sense, and focus never gets stuck (a "trap"). |
| Focus         | Whether the focus ring is clearly visible on this background.                                    |
| Screen reader | Whether what is announced makes sense ("button" alone vs "Add to basket, button").               |
| Forms         | Whether errors are understandable and announced, not just red.                                   |
| Zoom          | WCAG 1.4.10 Reflow: usable at 320px width, the same as 1280px at 400% zoom.                      |
| Colour        | Whether information also exists without colour (colour-blind users).                             |
| Motion        | Whether animations stop for people who set "reduce motion" (it can cause nausea).                |

The checks come from WCAG 2.2 level AA. The European Accessibility Act (applies to online shops since June 2025) points to the standard EN 301 549, which currently uses WCAG 2.1 AA; 2.2 only adds criteria on top, so meeting 2.2 covers both.

## Redo it by hand

```bash
mkdir -p .github
# write .github/pull_request_template.md
git add .github/pull_request_template.md docs/setup/09-pr-template.md CLAUDE.md
git commit -m "docs: add pull request template with accessibility checklist"
```

## Check yourself

1. You merge the template into `main`, then open a new PR. What does its description contain? And before the merge?
2. Why aren't "lint passes" and "types pass" in the checklist?
3. jsx-a11y and axe pass. Name two problems only the manual checklist can still catch.
4. Your PR only changes `eslint.config.js`. What do you do with the accessibility section?
