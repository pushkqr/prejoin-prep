# Async Node

Node runs JavaScript outside the browser on a single thread, with an event loop that lets it wait on files, network and timers without blocking. Most of the backend code at work (Lambdas, scripts, CDK) is TypeScript running on Node, and nearly all of it is async.

The goal of this section was to refresh JavaScript, understand how the event loop orders work, handle many async operations at once, and know what happens when one of them fails.

## Takeaways

- **LTS vs Current:** even-numbered majors become LTS and get only bug and security fixes for ~30 months. Odd majors and fresh even majors are "Current" and change fast. Production (and Lambda runtimes) run LTS.
- **Event loop order:** synchronous code on the call stack runs to the end first. Then all **microtasks** (resolved promises, the code after an `await`). Then one **task** (`setTimeout`, I/O callbacks). Then microtasks again. A `setTimeout(fn, 0)` still waits for every pending microtask.
- **`await` doesn't block the process.** It pauses only that one function and gives the thread back to the event loop. Everything else keeps running.
- **`Promise.all`** rejects as soon as any one promise fails (the others' results are lost to you). **`Promise.allSettled`** waits for all of them and gives `{status, value | reason}` for each one. Use `allSettled` when one bad file shouldn't hide the results of the others.
- **Unhandled rejection = crash.** Node prints the error and exits with code 1. In a Lambda triggered by SQS, a thrown error means the message comes back after the visibility timeout and gets retried, and after too many tries it lands in the dead-letter queue. That's how failed uploads get noticed.
- **The real race in JS** isn't `count++` (one thread, it can't be interrupted mid-statement). It's **read → `await` → write**: something else runs during the `await`, so the value you read may be stale when you write it back.
- **Relative paths resolve from the cwd** (where you ran `node` from), not from the script's folder.
- **`process.exitCode = 1`** marks the run as failed but lets pending work finish, unlike `process.exit(1)`, which stops immediately.

## Explain-back

- **What `await` actually does:** it splits the function in two. The rest of the function becomes a microtask that runs once the promise settles. Meanwhile the event loop serves other work, so a server can handle many requests on one thread.
- **What happens on an unhandled rejection, and why it matters at work:** the process exits with code 1. For a Lambda, that's a failed invocation, so the SQS message is retried and eventually goes to the DLQ. Good: failures are loud. Bad, if one file can crash a whole batch: that's why per-item `allSettled` with clear failure lines is often better.
- **Why shared game state is fine in Node but not in Java:** Node handles one callback at a time on one thread, so two handlers can't modify an object at the same instant. Only `await` points open a gap. Java runs request threads in parallel, so it needs locks or concurrent collections.

## Issues encountered

### `out` not defined in `catch`
- **Symptom:** `read-folder.mjs` crashed with a `ReferenceError` instead of reporting the missing folder.
- **Cause:** `out` was declared with `const` inside the `try` block. `let`/`const` are block-scoped, so the `catch` block can't see it.
- **Fix:** the `catch` returns its own result (`out: []`) instead of touching the `try`'s variable.

### Wrong folder read
- **Symptom:** `./inbox` wasn't found when running the script from the repo root.
- **Cause:** relative paths resolve against the cwd, not the script's location.
- **Fix:** run it from the right folder, or set `INBOX_DIR`. For a script that must always find its own files, build the path from `import.meta.dirname`.
