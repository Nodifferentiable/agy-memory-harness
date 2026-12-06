# Contributing to `agy-memory-harness`

Thanks for contributing! `agy-memory-harness` follows a **`main` + `dev`** branching model so `main` always carries verified, prebuilt `dist/` artifacts for one-command installers (`install.ps1` / `install.sh`) and direct `git clone` users.

## Branching Model

| Branch | Role | Protection |
| :--- | :--- | :--- |
| `main` | Stable released code & prebuilt `dist/` (`vX.Y.Z` tags) | Protected: PR + passing Linux/macOS/Windows CI required; no direct push or force-push |
| `dev` | Active integration branch for upcoming releases | Default target for feature/fix PRs |
| `feat/*`, `fix/*`, `docs/*` | Short-lived topic branches branched from `dev` | Deleted after PR merge |

## Submitting a Pull Request

1. Branch off `dev`:
   ```bash
   git checkout dev && git pull origin dev
   git checkout -b feat/your-topic
   ```
2. Install devDependencies (`typescript`, `esbuild`, `@types/node`) and run the full test suite locally:
   ```bash
   npm ci
   npm test
   ```
   This runs all four verification gates:
   - `npm run typecheck` (`tsc --noEmit`)
   - `npm run build` (rebuilds deterministic LF-normalized `dist/mcp-server.mjs`, `dist/hook.mjs`, and `dist/app.html`)
   - `node scripts/test.mjs` (unit & integration suites in `test/*.test.ts`)
   - `node --test ./test/privacy-and-integrity.test.mjs` (PII/secret/privacy scan, manifest & `hooks.json` invariants, SVG & Markdown link integrity, LF check)
3. Verify installer lifecycle safely against an isolated target directory:
   ```bash
   node scripts/install.mjs install --target-dir .tmp/smoke-plugin --no-ls
   node scripts/install.mjs doctor --target-dir .tmp/smoke-plugin --no-ls
   node scripts/install.mjs uninstall --target-dir .tmp/smoke-plugin
   ```
4. If you edited `src/`, commit the rebuilt `dist/` outputs alongside your changes (`git diff --exit-code -- dist/` must be clean after `npm run build` in CI).
5. Open a PR targeting **`dev`**.

## Release Flow (Maintainers)

1. Bump `version` consistently in `package.json`, `package-lock.json`, `plugin.json`, and `SERVER_VERSION` in `src/server/mcp-server.ts`, add `## [X.Y.Z] - YYYY-MM-DD` to `CHANGELOG.md`, run `npm test`, and commit.
2. Merge `dev` -> `main` via PR.
3. Tag `main` and push `vX.Y.Z`.
