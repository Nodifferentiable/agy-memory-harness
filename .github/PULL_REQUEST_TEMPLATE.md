## Summary

<!-- Briefly explain what this PR changes and why. Link related issues (e.g. Fixes #123). -->

## Checklist

- [ ] Target branch is `dev` (only release PRs from `dev` or urgent `hotfix/*` PRs target `main`)
- [ ] Ran `npm test` (`typecheck`, `build`, `scripts/test.mjs`, and `test/privacy-and-integrity.test.mjs` all pass)
- [ ] If `src/` changed, committed the deterministic rebuilt `dist/` files (`git diff --exit-code -- dist/` is clean)
- [ ] Confirmed zero plaintext secrets, personal emails, or local machine paths in diff
