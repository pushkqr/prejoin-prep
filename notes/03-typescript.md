# TypeScript

TypeScript is JavaScript plus types that are checked before the code runs, then stripped. It doesn't change what runs; it catches the wrong shape of data, missing values and typos at compile time instead of in production.

The goal of this section was to set up a real TS project (Yarn, `tsconfig`, Vitest) and write `parseUploadEvent`: turn an untrusted S3 event into either a clean `UploadEvent` or a clear error, with tests for every edge case.

## Takeaways

- **`unknown` vs `any`:** `any` switches checking off, and anything goes, including bugs. `unknown` means "could be anything, prove it first": you can't use it until you've narrowed it. Untrusted input (events, JSON, API bodies) should come in as `unknown`.
- **Narrowing:** `typeof`, `in`, `Array.isArray` and equality checks tell TS what a value is inside that branch. A **type guard** (`function isRecord(x): x is Record<string, unknown>`) wraps a check so it can be reused.
- **Watch out:** `Array.isArray` narrows to `any[]`, so after that check everything is unchecked again. That's how my first draft "type-checked" with nothing actually checked.
- **Literal types and discriminated unions:** `ok: true` is a type, not just a value. `type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }` forces the caller to check `ok` before using `value`, and TS knows which shape it is in each branch.
- **Generics:** `Result<T, E>` is written once and reused for any value/error type.
- **`strict`** turns on, among others, `strictNullChecks` (can't use something that may be `undefined`) and `noImplicitAny` (no silent `any`). I also used `noUncheckedIndexedAccess` (`arr[0]` may be `undefined`) and `exactOptionalPropertyTypes`.
- **Versions:** `^1.4.2` allows `>=1.4.2 <2.0.0`. But `^0.5.2` only allows `<0.6.0`, because in 0.x the minor version counts as breaking. `yarn.lock` pins the exact versions that were installed, and CI uses `yarn install --immutable` so it fails instead of silently changing them.
- **devDependencies** (`-D`) are build and test tools; they aren't shipped. **Peer dependencies** are "the host project must provide this", e.g. a plugin needing a specific Vite.
- **Yarn 4** comes via Corepack, pinned by `"packageManager"` in `package.json`, so everyone uses the same Yarn. It doesn't run packages' install scripts by default, which is protection against supply-chain attacks.
- **Tests should assert the error reason**, not just `ok === false`. Otherwise a check that rejects for the wrong reason still passes.

## Explain-back

- **Why `unknown` for the event input:** the event comes from outside (S3 → SQS → Lambda), so its shape isn't guaranteed. `unknown` makes TS force me to check every field before using it, and that's what makes the parser safe.
- **What `strict` catches:** values that might be `undefined` or `null` being used as if present, and parameters or variables silently becoming `any`. These are the two most common sources of runtime crashes in JS.
- **Why `yarn.lock` + `--immutable` in CI:** the `^` range in `package.json` would let a fresh install pick newer versions. The lock file makes every machine install the same tree, and `--immutable` turns any mismatch into a failed build instead of an untested upgrade.

## Issues encountered

### Vitest wouldn't start ("Cannot find native binding")
- **Symptom:** `yarn test` failed before running any test; a Windows Defender popup appeared.
- **Cause:** **Windows Smart App Control** blocked Rolldown's native `.node` binary (found by loading it directly: `ERR_DLOPEN_FAILED … Application Control policy`).
- **Tried:** the WASM fallback (`supportedArchitectures: cpu: [current, wasm32]` + `NAPI_RS_FORCE_WASI=1`). Vitest started but couldn't resolve local imports on Windows.
- **Fix:** turned Smart App Control off. To do: check whether it can be turned back on.

### Import extension errors
- **Symptom:** TS error `TS5112` / module-not-found on the test's import.
- **Cause:** I imported `./parseUploadEvent.ts`, which needs `allowImportingTsExtensions`.
- **Fix:** import with `.js` (`../src/parseUploadEvent.js`). TS maps it to the `.ts` file.

### Nested `.git`
- **Symptom:** `yarn init -2` created a `.git` inside `upload-parser/`.
- **Fix:** deleted it before committing, so the folder stays part of `prejoin-prep`.
