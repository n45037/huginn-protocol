# P01 — Spec foundation

Status: not started
Goal: create the protocol repository skeleton, define conventions, and produce the first validated OpenAPI and AsyncAPI drafts for downstream repos to vendor.
Prerequisites: none. This is the first chunk.
Read first: `AGENTS.md`, `docs/PLAN.md`, this file.

## Tasks (5 max)

- [x] **Task 1 — Repo skeleton.** Add `README.md`, `LICENSE` (AGPL-3.0-or-later), `CHANGELOG.md`, `SPEC_VERSION`, `.gitignore`, `docs/`, `plans/`, `scripts/`, `openapi/`, `asyncapi/`, `schemas/`, and `fixtures/`. Initialize git and make the initial commit.
- [x] **Task 2 — Conventions.** Write `docs/conventions.md`: ID formats and prefixes, RFC 3339 timestamps, cursor pagination, error envelope, auth headers, idempotency nonces, request IDs, unknown-field handling, and version negotiation.
- [x] **Task 3 — Nest OpenAPI skeleton.** Write `openapi/nest.v1.yaml` covering the well-known document, auth challenge/verify, refresh/logout, and nest info. Use shared schemas from `schemas/common/` and `schemas/nest/`. Do not invent endpoints beyond the approved plan.
- [x] **Task 4 — Gateway AsyncAPI skeleton.** Write `asyncapi/gateway.v1.yaml` with HELLO, IDENTIFY, READY, HEARTBEAT, and DISPATCH, plus the heartbeat and reconnect semantics in `docs/gateway.md`.
- [ ] **Task 5 — Validation and CI.** Add JSON Schema validation, golden and invalid fixtures for every defined shape, a Makefile (`lint`, `validate`, `fixtures`, `check`), and GitHub Actions. Tag `spec-v1.0.0-draft` after `make check` passes.

## Acceptance criteria

- `make check` validates the OpenAPI and AsyncAPI documents and runs all fixtures.
- Every schema defined in P01 has at least one golden fixture; security-sensitive shapes have an invalid fixture.
- `docs/conventions.md` and `docs/gateway.md` are internally consistent with the schemas.
- `SPEC_VERSION` matches the draft tag.
- No implementation code, real secrets, or private data are committed.
- Downstream repos can vendor the draft as `spec/` without modification.

## Verification

- `make check`
- OpenAPI validator output is clean
- AsyncAPI validator output is clean
- `git tag` shows `spec-v1.0.0-draft`
- A fresh clone can run `make check` with only documented prerequisites

## Stop rule

Do not start P02. Update `docs/PROGRESS.md` with a complete hand-off and stop.
