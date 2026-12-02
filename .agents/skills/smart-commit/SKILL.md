---
name: smart-commit
description: Trigger when the user says "commit", "save changes", or runs "/commit".
---

# Smart Commit Workflow

When triggered, follow this exact workflow:

1. **Media guard**: Run `git config core.hooksPath`; if it is not `.githooks`, run `git config core.hooksPath .githooks` so the pre-commit hook blocks media.
2. **Pre-flight Check**: Use the `run_command` tool to execute `git status --porcelain`. If the output is completely empty, inform the user there are no changes to commit and stop execution.
3. **Stage Changes**: Use the `run_command` tool to execute `git add .` to stage all modified, deleted, and untracked files, then execute `git diff --staged --name-only` and unstage (`git restore --staged <file>`) any image, video, or audio file, or anything under a `remotion/` or `out/` folder, unless it is a Chrome extension icon under `tools/**/icons/` or a `tools/flow-credits/public/favicon.*`. Never use `git add -f` on media. Then execute `git diff --staged` to read the changes.
4. **Generate Commit Message**: Read the staged diff output. Generate a commit message based on the diff in this exact format:

   type(scope): short subject

   - bullet of what changed
   - bullet of why

5. **Commit**: Use the `run_command` tool to execute `git commit -m "<generated message>"`. Output a brief success message once the commit is finalized.

## Commit Message Rules:
- **Types**: Use one of `feat`, `fix`, `refactor`, `chore`, `docs`, `style`, `test`.
- **Scope**: Keep scopes relevant to the architecture (e.g., `ui`, `api`, `deps`, `auth`, `seo`).
- **Subject**: Must be under 60 characters and in the imperative mood (e.g., "add eSewa QR", not "added eSewa QR").
- **Body bullets**: Mandatory if the code change spans multiple files or complex logic.
- **NEVER** include a Co-Authored-By trailer.
- **NEVER** commit images, videos, audio, or Remotion projects/renders; only extension icons and the flow-credits favicons are allowed. If the pre-commit hook refuses a file, unstage it; never bypass the hook with `--no-verify`.
