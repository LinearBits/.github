# Python Engineering Standard (`3.12.16` + `uv`)

Applies to `linear-bits/ml`, `linear-erp/ml`, `docs-site`, and Python tooling/scripts across all
LinearBits repositories. See [CANONICAL-LIBRARIES.md](../CANONICAL-LIBRARIES.md) and
[LOGGING-ERRORS-AND-OBSERVABILITY.md](../LOGGING-ERRORS-AND-OBSERVABILITY.md).

## 1. Environment & Packaging (`uv`)

- Pin Python `3.12.16` (`requires-python = ">=3.12,<3.13"`) via `.python-version` and Dockerfiles
  (`python:3.12.16-slim`).
- Manage dependencies, workspaces, and lockfiles exclusively with **`uv`** (`pyproject.toml` +
  `uv.lock`). Do **not** introduce `poetry`, `pipenv`, `conda`, or unpinned `pip install` for
  service code.
- Keep **base runtime dependencies lightweight**. Place heavy optional stacks (TensorFlow,
  notebooks, HPO, monitoring, UI) in `[project.optional-dependencies]` extras or dev dependency
  groups so APIs/CLIs import and list tasks fast without heavy installs.
- Use `src/` package layout (`src/<package_name>/`) and `from __future__ import annotations`.

## 2. API Services, Validation & Extensibility

- Build HTTP services with **FastAPI** + `uvicorn[standard]`, validating request/response schemas
  with **Pydantic v2** and reading configuration once through **`pydantic-settings`** (never
  scatter `os.environ.get(...)` across handlers or domain code).
- Use **`httpx`** with explicit `timeout=` values for all outbound HTTP requests; propagate
  `X-Request-ID` headers.
- Register modular service features/tasks via `Protocol` + registry + `APIRouter` factory (template
  in [ARCHITECTURE-AND-EXTENSIBILITY.md](../ARCHITECTURE-AND-EXTENSIBILITY.md#33-python--registry--fastapi-router-plugin)).
- Keep pure ML/domain logic (feature extraction, scoring, transformations) decoupled from FastAPI
  routes and database sessions for fast unit tests.

## 3. Logging & Error Envelopes

- **Canonical logger:** stdlib `logging` + JSON formatter from
  `linearml_core.logging` (`configure_json_logging`, `bind_request_id`, `reset_request_id`,
  `RequestIdFilter`). Always reset contextvar tokens in `try / finally` or FastAPI middleware.
  - Do **not** add `structlog` or `loguru` to new services; `linear-erp/ml` migration is tracked in
    [DRIFT-REGISTRY.md](../DRIFT-REGISTRY.md).
  - Never use `print()` in service/library code.
- **Canonical error envelope:** `linearml_core.errors` (`error_body(code, message, **extra)` /
  `error_detail(code, message, **extra)`), emitting:
  ```json
  { "error": { "code": "validation_error", "message": "Human-safe explanation" } }
  ```
  Do **not** invent `{"ok": false, "error": ...}` for new endpoints (legacy `voice` exception is
  grandfathered until migrated).
- Apply the same PII/secret redaction rules from
  [LOGGING-ERRORS-AND-OBSERVABILITY.md](../LOGGING-ERRORS-AND-OBSERVABILITY.md#3-mandatory-redaction--never-log-list).
- Never catch bare `except:` or silently ignore exceptions (`S110`/`S112`); log once at the
  boundary with `exc_info` or raise a typed exception.

## 4. Database, Paths & Security

- Use `psycopg[binary]` with parameterized queries (`%s` placeholders) — never f-string SQL. Use
  SQLAlchemy 2.0 + `pgvector` only where ORM/vector features are genuinely needed.
- Use `pathlib.Path` instead of `os.path` string manipulation (`PTH` Ruff rule).
- Never use `pickle` on untrusted data (`S301`), `eval`/`exec` (`S307`), insecure hashes (`S324`),
  `yaml.load` without SafeLoader (`S506`), or `shell=True` subprocesses (`S602`/`S605`).

## 5. Linting, Typing & Formatting

Target config: [templates/configs/pyproject-ruff-mypy.toml](../templates/configs/pyproject-ruff-mypy.toml):

- **Ruff:** `line-length = 100`, `target-version = "py312"`, rules `E, F, I, UP, B, SIM, C4, PTH,
  RUF, S108, S110, S112, S113, S301, S307, S324, S506, S602, S605, S606` (ignore `S101`/`S108` in
  `tests/**` only). Do **not** add `black`, `flake8`, or standalone `isort`.
- **mypy:** `python_version = "3.12"`, `check_untyped_defs = true`, `warn_unused_ignores = true`,
  `warn_redundant_casts = true`. Add explicit type annotations on all new public functions,
  parameters, and return types.

## 6. Testing & Verification

- Use **`pytest`** (`--import-mode=importlib`) + `pytest-cov`. Use `httpx` / `TestClient` for
  FastAPI endpoint contract checks (including verifying error envelopes and `X-Request-ID`).
- Mock external APIs, paid models, and databases in unit tests; keep slow/GPU tests behind pytest
  markers.
- Focused iteration: `uv run ruff check <path> && uv run mypy <path> && uv run pytest <test-path>`.
