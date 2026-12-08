# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P02 (auth and nest API): explicit
  registration, user profiles, permissions, roles, members, nest settings,
  retention, rooms, channels, messages, embeds, reactions, attachments, and
  fixtures/docs for all of them.
- **Current chunk:** P02 — complete. **Next chunk:** P03 — Gateway. The chunk
  file `plans/03-gateway.md` is **not materialized**. Materialize it from
  `/Users/killer-whale/.opencode/plan/huginn-master-plan.md` or the chunk index
  before writing gateway schemas.
- **Validation:** `make check` is green from a clean install. It runs:
  - `make lint`: parses 55 YAML and 90 JSON files, checks relative Markdown
    links, verifies 4 AGPL source headers, and checks that `SPEC_VERSION`
    matches both specs and the well-known fixture.
  - `make validate`: Redocly OpenAPI lint and AsyncAPI parser validation.
  - `make fixtures`: 50 golden and 38 invalid fixtures across 50 schemas, with
    coverage enforcement.
- **What works:**
  - P01 remains intact: conventions, discovery, auth, nest info, gateway
    lifecycle, 5 gateway schemas, validation tooling, CI, and the
    `spec-v1.0.0-draft` tag.
  - `openapi/nest.v1.yaml` now has 40 operations across discovery, auth,
    registration, nest metadata/settings, users, roles, members, retention,
    rooms, channels, messages, reactions, and attachments.
  - `POST /api/v1/auth/register` creates an account once with a challenge
    signature, profile, optional display name, and optional invite.
  - User profile read/update, role CRUD, member list/detail/nickname update,
    owner-only nest update, and owner-only retention status/update.
  - Room and channel list/create/read/update/delete. Room deletion requires an
    empty room; channel deletion removes messages and queues files.
  - Message list/create/read/edit/delete with `before`/`after`/`around` cursors,
    required `nonce` idempotency, mention parsing, GIF embeds, attachment
    attachment, and reaction add/remove.
  - Attachment upload (`multipart/form-data`) and authenticated download.
  - `docs/permissions.md`, `docs/messages.md`, and `docs/retention.md` define
    the behavior schemas cannot express.
  - Discovery and nest info expose optional `limits` (`message_length`,
    `attachment_mb`).
  - New error codes: `registration_closed`, `invalid_invite`,
    `not_registered`, `already_registered`, `username_taken`.
  - Chunk file `plans/02-auth-nest.md` is materialized and all task boxes are
    checked after the final commit.
- **What is missing or inconsistent:**
  - P03 is not started. Concrete gateway event schemas (`message.*`,
    `channel.*`, `member.*`, presence, typing, voice, `MESSAGES_PRUNED`) do not
    exist yet. `DISPATCH.data` is still an open object.
  - `openapi/flock.v1.yaml` and all flock schemas are missing (P05).
  - `docs/media.md`, `docs/errors.md`, `docs/versioning.md`, and the ADRs in
    `docs/adr/` are still not written. Their behavior is partly covered by
    `docs/conventions.md`.
  - Codegen and the downstream compatibility harness are P06. Downstream
    repositories still have no vendored snapshot.
  - The `spec-v1.0.0-draft` tag points at the P01 snapshot and does **not**
    include P02. The current P02 working tree is untagged.
  - `SPEC_VERSION` remains `1.0.0-draft`; no new tag was published for P02.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, or error code. Breaking changes require v2.
  - `spec-v1.0.0-draft` is immutable. Do not move, delete, or re-tag it. A new
    tag must be published for the P02 working tree or any later release.
  - Because the published tag is P01-only, downstream repositories must vendor
    the P02 commit, not the tag, until a new tag is published. Do not point them
    at the old tag.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `asyncapi/gateway.v1.yaml`, and `spec_version` in
    `fixtures/golden/nest/well-known.json`. `make lint` enforces this.
  - The draft registration flow is explicit: `/auth/register` creates an
    account once; `/auth/verify` authenticates existing accounts and returns
    `404 not_registered` for an unknown key. This is a draft-only refinement;
    downstream implementers must be told, because older P01 text said verify
    created the account.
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
  - Permission values are unsigned 64-bit integers encoded as **decimal
    strings**. Do not send them as JSON numbers; values above 2^53 lose
    precision. Unknown bits are preserved and ignored.
  - The default `@everyone` role cannot be deleted; role delete returns
    `409 conflict`. Role hierarchy prevents changing roles at or above your
    highest role.
  - Room deletion returns `409 conflict` while the room still has channels.
    Channel deletion is destructive and queues attachment files.
  - Message creation needs a `nonce` (16–128 printable ASCII). A replay returns
    `200` with the original message; a new message returns `201`. Reusing a
    nonce with different content returns `409 nonce_conflict`.
  - Message pagination accepts at most one of `before`, `after`, or `around`.
    Cursors are opaque; do not use message IDs as cursors.
  - `MessageCreateRequest` allows empty content only when at least one embed or
    attachment ID is present. Empty arrays do not count as payload.
  - Embeds accept HTTPS URLs only. The nest must not download, proxy, cache, or
    re-host provider media.
  - Attachments are uploaded first (`message_id` is null), then attached via
    `attachment_ids` on message create. Download requires bearer auth and
    `VIEW_CHANNEL`; storage keys are never exposed.
  - Channel `type` is intentionally an open string so future types are
    additive. Servers must reject unknown types on create with
    `400 invalid_request`.
  - Retention is a soft global limit. `batch_size` must not exceed
    `max_messages`; enabling it triggers reconciliation and a drain. The
    `MESSAGES_PRUNED` payload is not schema-defined until P03.
  - `.npmrc` sets `ignore-scripts=true` for supply-chain hygiene. Do not depend
    on dependency install scripts.
  - The Makefile uses `node_modules/.stamp` and runs `npm ci` when
    `package.json`, `package-lock.json`, or the stamp changes. Removing
    `node_modules` is safe.
  - `make release` refuses an existing tag or a dirty tree. Run it only after
    the final commit and only after deciding the next spec version.
- **Commands:**
  - `make install` or `npm ci` — install pinned tooling.
  - `make lint` — YAML/JSON parse, Markdown links, AGPL headers, versions.
  - `make validate` — OpenAPI and AsyncAPI validation.
  - `make fixtures` — fixture contract tests and schema coverage.
  - `make check` — all of the above.
  - `make release` — tag `SPEC_VERSION`; manual after review.
  - `git tag -l` — confirm published spec tags.
- **Open questions / downstream gaps:**
  - Decide the next release identifier. P02 is additive, so `spec-v1.1.0-draft`
    is a reasonable next tag; alternatively keep drafting through P05 and tag
    a larger draft. Do not reuse `spec-v1.0.0-draft`.
  - Materialize `plans/03-gateway.md`. It must add concrete event schemas for
    messages (including embeds/attachments/reactions), channels, members,
    presence, typing, voice, and `MESSAGES_PRUNED`, plus AsyncAPI updates.
  - Should the nine ADRs listed in `docs/PLAN.md` be written during P03 or in a
    dedicated pass? `docs/adr/` is empty.
  - `docs/errors.md`, `docs/versioning.md`, and `docs/media.md` are planned but
    still missing. Do not invent behavior that belongs there in schemas.
  - Do downstream repositories want committed generated types (P06) or local
    generation?
  - Confirm the explicit registration split and `404 not_registered` behavior
    with nest and client implementers before they implement against the draft.
  - Confirm that message `mentions` as full `UserSummary` objects is acceptable,
    or switch to user IDs in a future additive field.
  - Confirm the reaction emoji path encoding and max length with client
    implementers.
  - Confirm attachment URLs as absolute API paths (`/api/v1/...`) versus
    absolute HTTPS URLs. The schema permits both.
  - Confirm the gateway sequence scope and heartbeat defaults with nest and
    client implementers before they implement against the draft.

## Current state

| Item | State |
|---|---|
| Git repository | `main`, commits through P02, pushed to `origin` |
| Spec version | `1.0.0-draft` |
| Draft tag | `spec-v1.0.0-draft` (P01 snapshot only) |
| OpenAPI nest spec | v1 draft: 40 operations across discovery, auth, users, roles, members, nest settings, retention, rooms, channels, messages, reactions, attachments |
| OpenAPI flock spec | missing |
| AsyncAPI gateway spec | v1 draft: HELLO, IDENTIFY, READY, HEARTBEAT, DISPATCH envelope |
| JSON Schemas | 50: 5 common, 40 nest, 5 gateway |
| Fixtures | 88: 50 golden, 38 invalid |
| Validation | `make check` green from clean install |
| CI | GitHub Actions `Check` workflow |
| Current chunk | P02 complete |
| Next chunk | P03 not materialized |

## Session log

### 2026-12-08 — P02 auth and nest API
- Materialized `plans/02-auth-nest.md` from the master plan.
- Added explicit registration (`POST /api/v1/auth/register`) and the
  registration error codes; clarified that `/auth/verify` is login-only.
- Added user profiles and self-update, the permission bitfield,
  `docs/permissions.md`, roles, members, nest update, retention schemas, and
  owner-only retention endpoints with `docs/retention.md`.
- Added rooms, channels, and their CRUD contract with list envelopes.
- Added messages, message create/update/list, embeds, attachments, reactions,
  `docs/messages.md`, authenticated attachment upload/download, and message
  pagination.
- Added optional discovery `limits`.
- Added 50 schemas/fixtures total coverage and 38 invalid fixtures, including
  negative cases for auth, roles, members, rooms, channels, messages, embeds,
  attachments, reactions, and retention.
- Updated `CHANGELOG.md`, `docs/compatibility.md`, `docs/PLAN.md`, and the
  README for the new surface.
- Commits: `67bb7de` (chunk file), `17fa80e` (registration),
  `3cc1cf2` (profiles/roles/members/retention), `3747227` (rooms/channels),
  `9184358` (messages/attachments), and `c6c1f7d` (fixtures/hand-off).
- Pushed `main` to `origin`.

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
