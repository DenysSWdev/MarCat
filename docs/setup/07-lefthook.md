# Step 7 — lefthook (Git hooks)

**Goal:** Prettier, ESLint and commitlint run by themselves on every `git commit`, so bad formatting, lint errors and bad messages never reach a commit.

## Words

- **Git hook:** a script Git runs at a fixed moment, stored in `.git/hooks/`. `.git/` is never committed, so hooks have to be installed on every clone.
- **`pre-commit` hook:** runs after `git commit`, before the commit is created. Fails → no commit.
- **`commit-msg` hook:** runs after you write the message. Git passes it the path of a file holding the message (`.git/COMMIT_EDITMSG`).
- **Staged files:** what `git add` put into the next commit. The hooks check only these, so they stay fast on a big repo.

## Why lefthook

| Tool                | What it is                                     | Why not / why                                                                                             |
| ------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| husky + lint-staged | Two JS packages: hooks + "run on staged files" | Works, but two tools and two configs for one job.                                                         |
| lefthook            | One small Go binary, one YAML file             | Staged-file handling built in, fast, language-agnostic: the same file can run `dotnet format` on Stage 4. |

## Install, and why pnpm complained

```bash
pnpm add -D -w lefthook@2.3.1
```

1. **Release age:** the newest version was 2.3.2, published the day before. pnpm's `minimumReleaseAge` held it back and installed 2.3.1.
2. **Build scripts:** lefthook has a `postinstall` script (it runs `lefthook install`). pnpm runs no dependency scripts unless they are listed in `allowBuilds`, and fails the install with `ERR_PNPM_IGNORED_BUILDS` until you decide.

Install scripts are how most npm supply-chain attacks run code on your machine, so we keep the rule "no dependency runs scripts":

```yaml
# pnpm-workspace.yaml
allowBuilds:
  lefthook: false
```

and install the hooks with our own script in `package.json`:

```json
"prepare": "lefthook install"
```

`prepare` is a standard lifecycle script: pnpm runs it after every `pnpm install` in the root. So a fresh clone + `pnpm install` = hooks installed. The binary itself comes from a platform package (`lefthook-darwin-arm64`, …) chosen by `os`/`cpu` in the lockfile, so no script is needed for it.

## `lefthook.yml`

```yaml
pre-commit:
  jobs:
    - name: prettier
      run: pnpm exec prettier --write --ignore-unknown {staged_files}
      stage_fixed: true

    - name: eslint
      glob: '*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'
      run: pnpm exec eslint --max-warnings=0 --no-warn-ignored {staged_files}

commit-msg:
  jobs:
    - name: commitlint
      run: pnpm exec commitlint --edit {1}
```

| Part                | Meaning and reason                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `jobs`              | Run in order (no `parallel`): Prettier writes files first, then ESLint reads the final version.                                                                    |
| `{staged_files}`    | lefthook replaces it with the staged file paths (added, copied, modified, renamed; not deleted).                                                                   |
| `--ignore-unknown`  | Prettier skips files it has no parser for (`.nvmrc`, `.cs`) instead of failing. `.prettierignore` still applies (the lockfile is skipped).                         |
| `stage_fixed: true` | After Prettier fixes a file, `git add` it again so the commit gets the formatted version. Only the staged part: unstaged edits in the same file stay out (tested). |
| `glob`              | ESLint only gets JS/TS files. Matches in subfolders too (`packages/ui/x.ts`). If no staged file matches, the job is skipped.                                       |
| `--no-warn-ignored` | Passing a file that `globalIgnores` excludes makes ESLint warn; with `--max-warnings=0` that would block the commit.                                               |
| `{1}`               | The hook's first argument: the message file. `commitlint --edit` reads the message from it.                                                                        |
| `pnpm exec`         | Run the project's pinned tool from `node_modules/.bin`, never a global one.                                                                                        |

**Not in the hooks:** `tsc`. Type errors can appear in files you didn't touch (you change a type, its users break), so it must check the whole project, which gets slow. `pnpm typecheck` runs in CI (step 8) and in the editor.

## Proof (run with `lefthook run`, no real commits)

| Test                                              | Result                                                                          |
| ------------------------------------------------- | ------------------------------------------------------------------------------- |
| Staged `probe.js` with no semicolons, `"x"`, `==` | Prettier fixed and re-staged it; ESLint failed on `eqeqeq` → no commit.         |
| Staged `packages/probe/x.ts`                      | ESLint ran on it: the glob reaches subfolders.                                  |
| Message `Added stuff.`                            | commitlint failed → no commit.                                                  |
| Message `build: add lefthook git hooks`           | Passed.                                                                         |
| File with staged + unstaged edits                 | Only the staged part was formatted and committed; the unstaged line stayed out. |

## Escape hatches

- `git commit --no-verify` (`-n`) skips `pre-commit` and `commit-msg`. For emergencies only: CI runs the same checks, so the PR fails anyway.
- `LEFTHOOK=0 git commit …` disables lefthook for one command.
- `LEFTHOOK_VERBOSE=1` shows what it runs.

## Redo it by hand

```bash
pnpm add -D -w lefthook@<version>   # exact version, then remove ^ if pnpm added it
# pnpm-workspace.yaml: allowBuilds: { lefthook: false }
# package.json scripts: "prepare": "lefthook install"
# write lefthook.yml (above)
pnpm install                        # runs prepare → hooks appear in .git/hooks
node_modules/.bin/lefthook run pre-commit   # try it on what's staged
git add -A && git commit -m "build: add lefthook git hooks"
```

## Check yourself

1. You clone the repo on a new laptop and run `pnpm install`. How do the hooks end up in `.git/hooks`, when `.git/` is never committed?
2. Why did we deny lefthook's `postinstall` and write our own `prepare` instead?
3. You staged a file, then edited it again without staging. Prettier reformats it in the hook. What goes into the commit?
4. Why does the pre-commit hook not run `tsc`, and where is it checked instead?
