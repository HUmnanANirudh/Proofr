# Prompts

## The one prompt (use it every time)

```
Read CLAUDE.md, then PROGRESS.md. Take the next unchecked stage in PLAN.md and build only
that stage, following ARCHITECTURE.md and DECISIONS.md. Run lint, typecheck and tests.
Update PROGRESS.md and DECISIONS.md, commit with the stage's commit message, push, and
give me a 5-line summary. If a decision is OPEN and blocks you, use its default and say so.
```

## Variants

**Start a specific stage:**
```
Same as the one prompt, but do stage S<N> only.
```

**Fix before moving on:**
```
Read PROGRESS.md. The last stage has this problem: <describe>. Fix only that, rerun
checks, update PROGRESS.md, commit as "fix(S<N>): <short>", push.
```

**Behind schedule (cut scope):**
```
Read PLAN.md "Cut lines" and PROGRESS.md. Apply the cut lines that fit the time left
(now: <time>). Record each cut in DECISIONS.md, update PLAN.md, commit, push.
```

**Fresh session or new tool taking over:**
```
Read README.md, CLAUDE.md, PROGRESS.md and DECISIONS.md. Tell me in 5 lines where the
project stands and which stage is next. Change nothing yet.
```
