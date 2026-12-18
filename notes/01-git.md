# Git Fundamentals

Git is a version control tool. It records snapshots (commits) of a project's files over time, so you can go back to any earlier state, work on separate branches, and combine work from several people. PRs, reviews and the merge button are GitHub features built on top of Git, not part of Git itself.

The goal of this section was to understand branches, opening PRs and the different ways to merge them, conflicts and how to resolve them, and rebase and how it works.

## Takeaways

- A branch is just a label pointing at a commit. `git switch -c <new> <start-point>` creates one; with no start point it starts from wherever you are.
- A commit's ID is a hash of its content, its parent, author, date and message. Change any of these (`--amend`, rebase) and you get a new commit with a new ID.
- Uncommitted changes live in the working tree, not on a branch. `git switch` carries them along, or refuses if switching would overwrite them.
- A conflict happens when two branches change the same lines since their common starting point (merge base). Resolving can mean combining both sides, not just picking one.
- During a rebase, "current"/HEAD is `main` and the incoming change is my own commit. This is the reverse of a merge.
- After a squash merge, the branch's commits are not on `main` by ID, so `git branch -d` refuses. Check that the change is on `main`, then use `-D`.

## Explain-back

- **Rebase vs merge:** rebase when the commits are only mine (local work or my own feature branch) and I want a straight history. Never rebase commits others already have: rebasing rewrites the IDs, so a teammate's next pull merges the old and new copies, which gives duplicates and conflicts.
- **What makes a PR easy to review:** a description covering what, why and how to review it, which matches what the diff actually contains. Small and focused (one concern per PR), clear commit messages, green CI, and a linked ticket.
- **Why `.env` must never be committed:** it holds secrets (API keys, passwords). Deleting it in a later commit doesn't help, because the commit history keeps it. On a public repo, bots scan pushes for keys within minutes. So a leaked key must be revoked and rotated, not just removed. Prevent it with `.gitignore` (`.env*` plus `!.env.example`). `.gitignore` doesn't affect files that are already tracked.

## Issues encountered

### Git commands hanging
- **Symptom:** every command, even `git status`, hung with no output.
- **Cause:** Git and the repo were on an HDD running at 100% disk usage. A `git push` was also stuck waiting for a GitHub sign-in window from Git Credential Manager.
- **Fix:** reinstalled Git and moved the repo to the SSD (`C:`).

### Stale `index.lock`
- **Symptom:** `git add` failed with `Unable to create '.git/index.lock': File exists`.
- **Cause:** a `git status` on the slow drive was killed partway through, so it never deleted its lock. The repo was then copied to the SSD with the lock inside.
- **Fix:** confirmed no Git process was running (`Get-Process git`), then deleted `.git/index.lock`.

### Stale credential helper
- **Symptom:** `'credential-manager-core' is not a git command` on push.
- **Cause:** the global `~/.gitconfig` still used the helper's old name from the previous install.
- **Fix:** `git config --global --unset credential.helper`, leaving the system-level `manager`.

### Conflict that never happened
- **Symptom:** both conflict-drill PRs merged cleanly.
- **Cause:** `git switch -c conf/test2` was run while on `conf/test1`, so test2 was built on top of test1 (one straight line, no competing edits).
- **Fix:** recreated both branches from the same `main` commit.
