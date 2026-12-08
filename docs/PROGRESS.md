# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P01 (spec foundation): conventions,
  nest OpenAPI, gateway AsyncAPI, 18 schemas, 30 fixtures, validation tooling,
  CI, and the `spec-v1.0.0-draft` tag.
- **Current chunk:** P01 — complete. **Next chunk:** P02 — Auth and nest API.
  The chunk file `plans/02-auth-nest.md` is **not materialized**. Materialize it
  from the master plan or chunk index before writing spec changes, then work it
  one task at a time.
- **Validation:** `make check` is green from a clean install. It runs:
  - `make lint`: parses 23 YAML and 32 JSON files, checks relative Markdown
    links, verifies 4 AGPL source headers, and checks that `SPEC_VERSION`
    matches both specs and the well-known fixture.
  - `make validate`: Redocly OpenAPI lint and AsyncAPI parser validation.
  - `make fixtures`: 18 golden and 12 invalid fixtures across 18 schemas, with
    coverage enforcement.
- **What works:**
  - Repository skeleton: README, CHANGELOG, LICENSE, `SPEC_VERSION`,
    `.gitignore`, `.npmrc`, `package.json`, and `package-lock.json`.
  - `docs/conventions.md`: IDs and prefixes, millisecond timestamps, cursor
    pagination, error envelope, bearer auth, Ed25519 challenge-response and
    canonical signing bytes, token rotation, idempotency nonces, request IDs,
    unknown-field handling, version negotiation, rate limits, and security
    requirements.
  - `docs/gateway.md`: connection lifecycle, HELLO/IDENTIFY/READY/HEARTBEAT/
    DISPATCH semantics, sequence numbers, resume and reconnect, close codes,
    limits, and version negotiation.
  - `openapi/nest.v1.yaml`: well-known discovery, auth challenge/verify,
    refresh, logout, and nest info.
  - `asyncapi/gateway.v1.yaml`: AsyncAPI 3.1 document for the five gateway
    messages.
  - `schemas/common/`: error envelope, timestamp, feature flags.
  - `schemas/nest/`: nest summary, well-known, auth requests/responses, token
    pair, user summary, nest info.
  - `schemas/gateway/`: hello, identify, ready, heartbeat, dispatch.
  - `fixtures/manifest.yaml`: every schema mapped to golden and, where
    security-sensitive or meaningful, invalid fixtures.
  - Tooling: `scripts/lint.mjs`, `scripts/validate-fixtures.mjs`,
    `scripts/validate-asyncapi.mjs`, `redocly.yaml`, `Makefile`, and
    `.github/workflows/check.yml`.
  - `docs/compatibility.md`: spec version and downstream implementation matrix.
- **What is missing or inconsistent:**
  - P02 is not materialized. No user/profile, channel, message, membership, or
    gateway event payload endpoints/schemas exist yet.
  - `openapi/flock.v1.yaml` is missing (P05).
  - `docs/media.md`, `docs/errors.md`, `docs/versioning.md`, and the ADRs in
    `docs/adr/` are not written. Their behavior is partly covered by
    `docs/conventions.md`, but the planned files do not exist.
  - Codegen and the downstream compatibility harness are P06.
  - Downstream repositories have not vendored `spec-v1.0.0-draft`;
    `docs/compatibility.md` still shows `none`.
  - The gateway `DISPATCH` envelope exists, but concrete event payloads do not.
    P02/P03 must add event schemas and fixtures additively.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, or error code. Breaking changes require v2.
  - `spec-v1.0.0-draft` is immutable once published. Do not move, delete, or
    re-tag it. Publish a new `spec-vX.Y.Z` tag for any change after release.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `asyncapi/gateway.v1.yaml`, and `spec_version` in
    `fixtures/golden/nest/well-known.json`. `make lint` enforces this.
  - Every schema needs at least one golden fixture in
    `fixtures/manifest.yaml`. `make fixtures` fails on an uncovered schema.
  - JSON Schema files intentionally have no `$id`. Relative file refs are
    resolved against the file path by the fixture runner. Keep refs relative
    and keep the repository layout intact when vendoring.
  - OpenAPI `examples` must not `$ref` raw fixture JSON as an Example Object;
    Redocly validates the target as an Example Object. Use `externalValue`, an
    inline `value`, or no example.
  - The AsyncAPI License Object has no `identifier` field. Use `name` and
    `url`. The document is AsyncAPI 3.1; OpenAPI is 3.1; JSON Schema is
    2020-12.
  - `.npmrc` sets `ignore-scripts=true` for supply-chain hygiene. Do not depend
    on dependency install scripts.
  - The Makefile uses `node_modules/.stamp` and runs `npm ci` when
    `package.json`, `package-lock.json`, or the stamp changes. Removing
    `node_modules` is safe.
  - Canonical auth signing bytes are exactly
    `HUGINN-AUTH-V1\n<nest_id>\n<challenge>` with no trailing newline.
  - Gateway sequence numbers are per user within one nest. `READY.last_seq` is
    the replay cut-off, and `HEARTBEAT.ack_seq` is the resume point. Do not
    renumber replayed events.
  - `make release` refuses an existing tag or a dirty tree. Run it only after
    the final commit.
- **Commands:**
  - `make install` or `npm ci` — install pinned tooling.
  - `make lint` — YAML/JSON parse, Markdown links, AGPL headers, versions.
  - `make validate` — OpenAPI and AsyncAPI validation.
  - `make fixtures` — fixture contract tests and schema coverage.
  - `make check` — all of the above.
  - `make release` — tag `SPEC_VERSION`; manual after review.
  - `git tag -l` — confirm published spec tags.
- **Open questions / downstream gaps:**
  - Materialize `plans/02-auth-nest.md`. The chunk index only names the chunk;
    the cross-repo master plan is at
    `/Users/killer-whale/.opencode/plan/huginn-master-plan.md` on this machine.
  - Should the nine ADRs listed in `docs/PLAN.md` be written during P02 or in a
    dedicated pass? `docs/adr/` is empty.
  - Do downstream repositories want committed generated types (P06) or local
    generation?
  - Confirm the logout contract with implementers: refresh token only in the
    body, idempotent `204`, no bearer access token required.
  - Confirm the gateway sequence scope and heartbeat defaults with nest and
    client implementers before they implement against the draft.

## Current state

| Item | State |
|---|---|
| Git repository | `main`, commits through P01, local only until pushed |
| Spec version | `1.0.0-draft` |
| Draft tag | `spec-v1.0.0-draft` |
| OpenAPI nest spec | v1 draft: well-known, auth, nest info |
| OpenAPI flock spec | missing |
| AsyncAPI gateway spec | v1 draft: HELLO, IDENTIFY, READY, HEARTBEAT, DISPATCH |
| JSON Schemas | 18 across common, nest, gateway |
| Fixtures | 30: 18 golden, 12 invalid |
| Validation | `make check` green from clean install |
| CI | GitHub Actions `Check` workflow |
| Current chunk | P01 complete |
| Next chunk | P02 not materialized |

## Session log

### 2026-12-08 — P01 spec foundation
- Added the repository skeleton, `CHANGELOG.md`, and `SPEC_VERSION`.
- Wrote `docs/conventions.md` and `docs/gateway.md`.
- Wrote `openapi/nest.v1.yaml` with discovery, auth challenge/verify, token
  refresh, logout, and nest info.
- Wrote `asyncapi/gateway.v1.yaml` with HELLO, IDENTIFY, READY, HEARTBEAT, and
  DISPATCH.
- Added 18 JSON Schemas and 30 golden/invalid fixtures, all mapped in
  `fixtures/manifest.yaml`.
- Added the pinned Node toolchain, Ajv fixture runner, AsyncAPI parser
  validation, Redocly lint, repository linting, `Makefile`, and GitHub
  Actions.
- Added `docs/compatibility.md` and the `spec-v1.0.0-draft` tag.

### 2026-12-08 — bootstrap docs
- Wrote `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, and
  `plans/01-spec-foundation.md`.
- No spec files, tests, or commits.

### 2026-12-08 — license headers
- Removed the AGPL "How to Apply" appendix from `LICENSE`; the file now
  carries the project notice and the AGPL terms only.
- Documented the required AGPL header for every future source file in
  `AGENTS.md`.
- No source files existed yet to update.

### 2026-12-08 — git init
- Initialized the repository on `main`.
- Committed the planning docs, `AGENTS.md`, and `LICENSE` as the initial
  commit.
