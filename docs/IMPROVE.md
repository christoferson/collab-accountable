# Improve the harness

Run this at Deploy, after the review fixes and before the merge. It changes only the harness: `AGENTS.md`, the harness docs, the checks and hooks. If review findings are still open, or the fixes have not been reviewed again, say so first and leave that to the review.

"This change" means everything since the branch left `main`.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Look in:
   - the review's report and the review sections of docs/STATUS.md
   - the person's own messages in the coding agent's session logs, for anything they had to correct or say more than once. Claude Code keeps one `.jsonl` file per session in `~/.claude/projects/`, in the folder named after this project's path
   - the hook results and failed checks in those logs, and anything the agent says it got wrong

   The logs are large and private. Do not read them whole: use a script to pull out the person's messages, the failed tool results (grouped, with a count) and the places where the agent admits a mistake. A message typed while the agent was working is stored as an attachment of type `queued_command`, with the text in `prompt`, so include those. Leave out subagent lines (`isSidechain`) and summaries of earlier context (`isCompactSummary`). On Windows the folder name can start with `c--` or `C--`, so read both. Do not copy quotes or personal details from the logs into the repository.
2. Check each row of Seen once against this change first. For a mistake that has happened twice, in this change or across changes, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead, and see the new check fail on the mistake. Check Seen once below for earlier times. Put each rule in one place.
3. Add each mistake that has happened only once to Seen once, with the change it came from and the fix you'd make if it comes back. Take out any that became a rule.
4. Remove anything out of date, in the harness docs and in docs/STATUS.md, such as a finding still marked open after it was fixed.
5. Say in docs/STATUS.md what this run changed. When this runs on a change's branch, also name the harness changes in that change's intent.md.
6. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

| Mistake | Change | Fix if it comes back |
|---|---|---|
| A harness change (the end-of-turn hook) travelled on a feature branch that did not mention it | dark-mode | Rule in AGENTS.md: a harness change gets its own branch, or a line in the change's intent.md |
| A unit test looked for a color class name and broke when the class was renamed (STANDARDS T1) | dark-mode | Line in docs/REVIEW.md: flag tests that assert class names |
| `docs/REVIEW.md` and `docs/STANDARDS.md` disagree: unsure findings are questions in one and dropped in the other, and the report format has no rule ID | harness | Suggest the person settles it in docs/STANDARDS.md |
| A script wrote a file in the default Windows encoding and failed | mvp | Line in AGENTS.md: set `PYTHONUTF8=1` for Python scripts |
| The end-of-turn hook could not find a newly installed tool until the agent was restarted | harness | Line in AGENTS.md: restart the agent after installing a tool |
| `render.yaml` left out the region, which Render can't change after the service exists | multi-user | Line in docs/REVIEW.md: check deploy files for settings that are fixed at creation |
| Reference images are 1440 px wide, so tables that did not fit at 1280 px passed | multi-user | Compare the screens at 1280 px too |
| Prettier run from `frontend/` missed the root ignore file and rewrote generated types | multi-user | Line in AGENTS.md: run the tools through the npm scripts, from the repo root |
| A script that edited files missed its text because of Windows line endings, and stopped halfway | multi-user | Line in AGENTS.md: edit with the editing tool, not with scripts |
| The end-of-turn check started while a full check was still running, and they collided over the coverage folder | multi-user | The hook skips when a check is already running |
