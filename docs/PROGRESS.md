# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode (bootstrap, license headers, git init)

## Hand-off

- **Last session:** 2026-12-08 — wrote the repository docs, applied the AGPL headers, and initialized git. No spec files.
- **Current chunk:** P01 — Spec foundation. Status: not started.
- **Validation:** no OpenAPI, AsyncAPI, schemas, fixtures, or tooling yet. `make check` does not exist.
- **What works:** `AGENTS.md`, `LICENSE`, `docs/PLAN.md`, `plans/01-spec-foundation.md`, and this hand-off define the repo contract and the first chunk. The git repository exists on `main`.
- **What is missing:** everything else. No `openapi/`, `asyncapi/`, `schemas/`, `fixtures/`, and no `SPEC_VERSION`.
- **Next task:** P01 task 1 — create the repo skeleton, changelog, and `SPEC_VERSION`; the git repository and `LICENSE` already exist.
- **Traps:**
  - v1 is additive-only. Do not remove or rename a v1 field, opcode, or event.
  - Every schema change needs a golden fixture, a negative fixture where meaningful, and a changelog entry.
  - Do not edit a published tag. Publish a new `spec-vX.Y.Z` tag.
  - Do not put implementation code in this repo.
  - Example keys and tokens must be clearly test-only.
  - Downstream repos vendor a pinned snapshot; changing the draft is fine before release, but released tags are immutable.
- **Commands:** none yet. P01 adds `make lint`, `make validate`, `make fixtures`, and `make check`.
- **Open questions:**
  - Which validator stack to use for OpenAPI 3.1 + AsyncAPI 3? Choose in P01 and record it.
  - Do downstream repos want committed generated types, or generate them locally in P06?

## Current state

| Item | State |
|---|---|
| Git repository | initialized on `main`, local commits only |
| OpenAPI nest spec | missing |
| OpenAPI flock spec | missing |
| AsyncAPI gateway spec | missing |
| JSON Schemas | missing |
| Fixtures | missing |
| CI | missing |
| First chunk file | `plans/01-spec-foundation.md` |

## Session log

### 2026-12-08 — bootstrap docs
- Wrote `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, and `plans/01-spec-foundation.md`.
- No spec files, tests, or commits.

### 2026-12-08 — license headers
- Removed the AGPL "How to Apply" appendix from `LICENSE`; the file now carries the project notice and the AGPL terms only.
- Documented the required AGPL header for every future source file in `AGENTS.md`.
- No source files exist yet to update.

### 2026-12-08 — git init
- Initialized the repository on `main`.
- Committed the planning docs, `AGENTS.md`, and `LICENSE` as the initial commit.
