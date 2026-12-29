# Shell, Makefile, CI & Infrastructure Standard

Applies to repository scripts, `Makefile`, GitHub Actions workflows, Dockerfiles, Cloudflare
Workers, and Railway operations across all LinearBits repositories.

## 1. Shell Scripts

- Use `#!/usr/bin/env bash` with `set -euo pipefail` (or strict POSIX `#!/bin/sh` with `set -eu`
  when portability matters).
- Quote **every** variable expansion (`"$var"`, `"${arr[@]}"`) and use `--` before positional file
  arguments where filenames could start with `-`.
- Never use `eval`, unquoted command substitutions, or `curl ... | sh` patterns in scripts or CI.
- Keep scripts idempotent, support dry-run flags (`--check` / `--explain`) where they mutate state,
  and never print secrets or env dumps (`env`, `set -x` around credential steps).
- Use Node (`.mjs`) or Python for non-trivial JSON/data manipulation rather than fragile `sed`/`awk`
  pipelines.

## 2. `Makefile` Conventions

- Every repository with build/check tasks **SHOULD** expose a root `Makefile` implementing standard
  predictable entrypoints (documented by `make help`):
  - `make help` — list documented targets.
  - `make arch` — run architecture, isolation, boundary, and ratchet checks.
  - `make check` — full local verification suite (arch, lint, typecheck, test).
  - `make build` — production artifact build.
- Keep Makefile commands copy-pasteable from the repo root, using tabs for indentation
  (`.editorconfig`).

## 3. GitHub Actions & CI Security

- Run **`zizmor`** (`zizmor.yml`) and keep `.github/workflows/` passing security audits:
  - Set least-privilege `permissions:` explicitly (default `contents: read`).
  - **Pin third-party actions to full commit SHAs**, not mutable tags (`@main` / `@v4`).
  - Never interpolate untrusted PR titles, branches, bodies, or issue text directly into `run:`
    shell strings — pass through `env:` variables.
  - Avoid `pull_request_target` with checkout of untrusted PR code.
- Keep CI aligned with `make check` so local verification predicts CI results.
- Enforce shrink-only ratchets in CI (fail if any baseline count or file-size limit rises).
- Include `validate-pr.yml` and `avoid-typos.yml` across active repos (gaps tracked in
  [DRIFT-REGISTRY.md](../DRIFT-REGISTRY.md)).

## 4. Docker & Deployment

- Pin base image versions explicitly matching `.nvmrc`, `go.mod`, and `.python-version`:
  - `golang:1.26.11-bookworm`
  - `node:24.19.0-bookworm-slim`
  - `python:3.12.16-slim`
- Use multi-stage builds, run as non-root user in runtime stages, include `.dockerignore`, and keep
  secrets out of image layers and build args.
- **Deployment rule:** Follow canonical `docs/DEPLOYMENT.md` and `linear-private` deploy tooling
  (`make ship-image` / `make ship-prod` running `../linear-private/linear-bits/scripts/ship.sh`).
  Never deploy ad-hoc from dashboards, modify production Railway variables, or touch production
  databases without explicit maintainer go-ahead.
- For email art version bumps (`EmailArtVersion`), never overwrite prior versions in place; verify
  new assets serve `200` with `Cross-Origin-Resource-Policy: cross-origin` before sending campaigns.

## 5. Secrets & Git/Worktree Hygiene

- **Never** print, log, or commit secrets, `.env` files, cookies, tokens, database URLs, or sealed
  Railway values. Run `check:secrets` in `linear-private` and secret checks before pushing.
- Stage commits by **explicit path** (never `git add -A`). Commit verified milestones frequently.
- Never push or publish packages without explicit maintainer approval.
- Delete temporary git worktrees (`git worktree remove <path> && git worktree prune`) and merged
  local topic branches promptly after landing.
- Keep `linear-bits/.github/workspace-revisions.json` synchronized after cross-repo commits that
  affect pinned sibling repositories.
