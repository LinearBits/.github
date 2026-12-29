## Cross-repo engineering standards

Follow the canonical [LinearBits cross-repo standards](https://github.com/LinearBits/.github/blob/main/standards/INDEX.md) (local sibling path: `../.github/standards/INDEX.md`).

- Before any non-trivial change or refactor (>1 file, core/shared code, public contract, DB schema, or dependency), read `LLM-PLAYBOOK.md` and write the pre-refactor Change Contract.
- Follow the matching `languages/*.md` guide, `ARCHITECTURE-AND-EXTENSIBILITY.md`, `LOGGING-ERRORS-AND-OBSERVABILITY.md`, and `CANONICAL-LIBRARIES.md`.
- Repo-specific rules in this file narrow or override org defaults only where explicitly stated. Never add unapproved libraries, bypass extension points, or drive-by rewrite unrelated files.
