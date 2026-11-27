# Step 2 — EditorConfig

**Goal:** every editor, for every file type, uses the same basics (indentation, line endings, charset) while you type.

## Why, when we also have Prettier and ESLint

|                  | EditorConfig                               | Prettier                                  | ESLint                       |
| ---------------- | ------------------------------------------ | ----------------------------------------- | ---------------------------- |
| When it acts     | While you type (the editor reads it)       | When run (on save, pre-commit, CI)        | When run                     |
| Which files      | All: C#, Razor, Dockerfile, shell, YAML, … | Only languages it knows (JS/TS, CSS, MD…) | JS/TS                        |
| What it controls | Basics: indent, line endings, charset      | Full code layout                          | Code quality, not formatting |

- Prettier never formats C# or Razor (Stages 4 and 12); EditorConfig covers them.
- In .NET, `.editorconfig` is the main code-style config: `dotnet format` and the C# analyzers read it. We extend it on Stage 4.
- Prettier reads `.editorconfig` too, so shared basics are defined once (see below).

## The file

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
max_line_length = 100

[*.md]
trim_trailing_whitespace = false

[*.{cs,razor}]
indent_size = 4
```

| Line                               | Meaning and reason                                                                                                                                                                                                                           |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root = true`                      | Stop here. Editors search for `.editorconfig` files from the file's folder upwards; without this, a stray one in a parent folder (e.g. your home directory) could mix in.                                                                    |
| `[*]`                              | A section: the glob says which files the rules below apply to. `*` = every file.                                                                                                                                                             |
| `charset = utf-8`                  | Store text as UTF-8, so Estonian `õ ä ö ü` and the `€` sign survive on every machine.                                                                                                                                                        |
| `end_of_line = lf`                 | Unix line endings (`\n`). Windows editors default to CRLF (`\r\n`); mixing them makes every line show as changed in diffs. CI (Linux) and macOS use LF.                                                                                      |
| `indent_style = space`             | Indent with spaces, not tabs: the code looks the same everywhere (GitHub, terminal, any editor).                                                                                                                                             |
| `indent_size = 2`                  | 2 spaces: the JS/TS, JSON and YAML convention.                                                                                                                                                                                               |
| `insert_final_newline = true`      | End every file with a newline. Unix tools expect it, and without it git shows "\ No newline at end of file" and a noisy diff on the last line.                                                                                               |
| `trim_trailing_whitespace = true`  | Remove invisible spaces at line ends: they create diff noise and nobody can see them.                                                                                                                                                        |
| `max_line_length = 100`            | Lines up to 100 characters (added in step 3). Prettier wraps code at this width; editors can show a guide line. 100 instead of Prettier's default 80: TypeScript types and JSX attributes get long, and 80 wraps them into many short lines. |
| `[*.md]` … `false`                 | Exception: in Markdown, two trailing spaces mean a line break. Trimming them would change the text.                                                                                                                                          |
| `[*.{cs,razor}]` `indent_size = 4` | C# and Razor use 4 spaces by .NET convention (Microsoft templates, docs, `dotnet format`). `{a,b}` means "either".                                                                                                                           |

Rules apply top to bottom, and a later matching section overrides an earlier one. A `.cs` file gets everything from `[*]`, then `indent_size` is overridden to 4.

`.csproj` files keep 2 spaces: Microsoft's own templates write them that way.

## Overlap with Prettier

Prettier reads `.editorconfig` (CLI and VS Code extension, by default) and translates:

| `.editorconfig`         | Prettier option   |
| ----------------------- | ----------------- |
| `indent_style = space`  | `useTabs: false`  |
| `indent_size = 2`       | `tabWidth: 2`     |
| `end_of_line = lf`      | `endOfLine: "lf"` |
| `max_line_length = 100` | `printWidth: 100` |

So those are not repeated in the Prettier config. If an option is set in both, Prettier's own config wins, which is why duplicates are a trap. Prettier ignores `charset`, and always trims trailing whitespace and adds a final newline on its own.

## Line endings: what EditorConfig does not cover

EditorConfig only acts inside editors that support it. Git on Windows (`core.autocrlf=true`) can still convert `\n` to `\r\n` on checkout. The full defence has three layers: EditorConfig (editors), Prettier (formatted files; CI fails on `\r\n`), and a `.gitattributes` file with `* text=auto eol=lf` (Git itself). We skip `.gitattributes` for now: solo developer on macOS, CI on Linux. Add it when anyone works on the repo from Windows.

## Editor support

VS Code needs the **EditorConfig for VS Code** extension (`EditorConfig.EditorConfig`); JetBrains IDEs, Visual Studio and most others support it built in.

## Redo it by hand

Create `.editorconfig` in the repo root with the content above, then commit:

```bash
git add .editorconfig && git commit -m "chore: add editorconfig"
```

## Check yourself

1. A teammate on Windows edits a file and git shows every line as changed. Which line in `.editorconfig` prevents that, and why does it happen?
2. Which `indent_size` does `apps/api/Program.cs` get, and how is it decided?
3. Why is `trim_trailing_whitespace` turned off for Markdown?
4. Prettier's config says `tabWidth: 4` and `.editorconfig` says `indent_size = 2`. What does Prettier use for a `.ts` file?
