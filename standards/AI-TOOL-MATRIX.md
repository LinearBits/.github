# AI / LLM Tool Discovery Matrix

Every AI coding assistant reads a different entrypoint file. This matrix guarantees **every major
LLM automatically discovers** the LinearBits cross-repo standards — inside any repo, inside a
worktree, or from the workspace root — without duplicating the actual rules.

## 1. Entrypoints by Tool

| AI / LLM Tool | Repo-level file(s) auto-loaded | User-global file (local dev machine) | How LinearBits wires it |
| --- | --- | --- | --- |
| **Antigravity** | `AGENTS.md`, `GEMINI.md`, `.agents/skills/*/SKILL.md` | `~/.gemini/config/skills/` | `AGENTS.md` pointer in all 12 repos + 4 symlinked global skills in `~/.gemini/config/skills/` |
| **Claude Code** | `CLAUDE.md` (supports `@AGENTS.md` import) | `~/.claude/CLAUDE.md` | Thin `CLAUDE.md` (`@AGENTS.md` + standards link) in all 12 repos + conditional LinearBits section in `~/.claude/CLAUDE.md` |
| **OpenAI Codex** | `AGENTS.md` | `~/.codex/AGENTS.md` | `AGENTS.md` pointer in all 12 repos + conditional LinearBits section in `~/.codex/AGENTS.md` |
| **Gemini CLI** | `GEMINI.md` (and `AGENTS.md` when configured) | `~/.gemini/` | `AGENTS.md` in all 12 repos; thin `GEMINI.md` in 11 repos (`linear-mcp/GEMINI.md` is intentionally kept as the user-facing MCP extension manifest) |
| **GitHub Copilot** | `.github/copilot-instructions.md` | GitHub org settings | Thin `.github/copilot-instructions.md` in all 12 repos + `LinearBits/.github/.github/copilot-instructions.md` |
| **Cursor** | `.cursor/rules/linearbits-standards.mdc` (`alwaysApply: true`) and `AGENTS.md` | Cursor settings | Thin `.cursor/rules/linearbits-standards.mdc` in all 12 repos |
| **Windsurf / Zed / OpenCode / Factory / others** | `AGENTS.md` | Tool-specific | `AGENTS.md` pointer in all 12 repos |

> **Single source of truth rule:** Entrypoint files (`CLAUDE.md`, `GEMINI.md`,
> `.github/copilot-instructions.md`, `.cursor/rules/linearbits-standards.mdc`) contain **only** thin
> pointers to `AGENTS.md` and `standards/INDEX.md`. Never copy coding rules into them.

## 2. Repository Coverage Matrix

| Repo / Project | `AGENTS.md` | `CLAUDE.md` | `GEMINI.md` | `.github/copilot-instructions.md` | `.cursor/rules/linearbits-standards.mdc` |
| --- | :---: | :---: | :---: | :---: | :---: |
| `LinearBits/.github` | — *(hosts standards)* | — | — | Yes | — |
| `linear-bits` | Yes *(+ `backend/`, `web/`, `packages/`)* | Yes | Yes | Yes | Yes |
| `linear-browser-extension` | Yes | Yes | Yes | Yes | Yes |
| `linear-courses` | Yes | Yes | Yes | Yes | Yes |
| `linear-encyclopedia` | Yes | Yes | Yes | Yes | Yes |
| `linear-erp` | Yes | Yes | Yes | Yes | Yes |
| `linear-job` | Yes | Yes | Yes | Yes | Yes |
| `linear-mcp` | Yes | Yes | *Extension doc* | Yes | Yes |
| `linear-memory-language` | Yes | Yes | Yes | Yes | Yes |
| `linear-mobile` | Yes | Yes | Yes | Yes | Yes |
| `linear-private` | Yes | Yes | Yes | Yes | Yes |
| `linear-runtime` | Yes | Yes | Yes | Yes | Yes |
| `linear-video` *(non-git)* | Yes | Yes | Yes | Yes | Yes |

## 3. Keeping Everything in Sync

Run from `LinearBits/.github`:

```bash
# Verify links, anchors, templates, skill frontmatter, and every sibling repo's LLM entrypoints
node standards/scripts/check-standards.mjs

# Dry-run or apply thin LLM pointers across all 12 sibling repos
node standards/scripts/sync-llm-wiring.mjs --check
node standards/scripts/sync-llm-wiring.mjs --write
```

### Onboarding a new repository

1. Add the repo name to `REPOS` in `standards/scripts/sync-llm-wiring.mjs` and
   `standards/scripts/check-standards.mjs`.
2. Run `node standards/scripts/sync-llm-wiring.mjs --write` and commit the generated pointer files.
3. Add the repo to `INDEX.md` scope and to the matrix above.
