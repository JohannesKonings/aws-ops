

## Agent skills

### Issue tracker

Issues live in GitHub Issues. Use the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### TypeScript

Type-check with `vp check` (`tsrs`). `@jaykingson/vite-plus-base` owns the `tsrs` version. `vp run bingo` writes it into root devDependencies or the pnpm catalog. See `docs/agents/typescript.md`.

### Checks

`vp check` is format, lint, and types. `test` is Vitest. `check-<thing>` is one CLI check in the owning package. Root `check-all` runs everything. See `docs/agents/checks.md`.

### GitHub Actions

CI runner images and action versions are pinned by `@jaykingson/vite-plus-base`. Renovate does not bump them. See `docs/agents/github-actions.md`.

