# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P03 (gateway) end to end.
- **Current chunk:** P03 — complete. **Next chunk:** P04 — Media signaling. The
  chunk file `plans/04-media.md` is **not materialized**. Materialize it from
  `/Users/killer-whale/.opencode/plan/huginn-master-plan.md` or the chunk index
  before writing media schemas.
- **Validation:** `make check` is green. It runs:
  - `make lint`: parses 77 YAML and 134 JSON files, checks relative Markdown
    links, verifies 4 AGPL source headers, and checks that `SPEC_VERSION`
    matches both specs and the well-known fixture.
  - `make validate`: Redocly OpenAPI lint and AsyncAPI parser validation.
  - `make fixtures`: 72 golden and 60 invalid fixtures across 72 schemas, with
    coverage enforcement.
- **What works:**
  - P01 and P02 remain intact: conventions, discovery, auth, nest info, gateway
    lifecycle, REST auth/users/roles/members/settings/retention/rooms/channels/
    messages/embeds/reactions/attachments, and their fixtures.
  - P03 adds `READY.d.session_id`, a required opaque diagnostic identifier. It
    is not a credential and is not used for resume.
  - P03 adds 22 complete-dispatch event schemas under
    `schemas/gateway/events/`: `message.create`, `message.update`,
    `message.delete`, `reaction.add`, `reaction.remove`, `typing.start`,
    `messages.pruned`, `room.create`, `room.update`, `room.delete`,
    `channel.create`, `channel.update`, `channel.delete`, `member.add`,
    `member.update`, `member.remove`, `role.create`, `role.update`,
    `role.delete`, `presence.update`, `voice.state`, and `voice.speaking`.
  - Each event schema validates the complete `DISPATCH` message by combining the
    generic envelope with an event-name `const` and a typed `d.data`. Every
    event has a golden fixture and a negative fixture.
  - `docs/events.md` is the canonical event catalog: naming, sequencing,
    delivery, authorization, self-events, ephemeral events, the catalog table,
    the schema map, and per-event semantics.
  - `asyncapi/gateway.v1.yaml` now has a message for every known event, an
    `x-event-type` extension, and all events listed under the `sendDispatch`
    operation.
  - `docs/messages.md`, `docs/retention.md`, `docs/gateway.md`, `README.md`,
    `docs/compatibility.md`, `docs/PLAN.md`, and `CHANGELOG.md` describe the
    P03 surface.
  - Chunk file `plans/03-gateway.md` is materialized and all task boxes are
    checked.
  - Commits: `6bb9ef7` (lifecycle/catalog foundation), `ba14a48` (message,
    reaction, typing, prune events), `a3a4e10` (structure/member/presence/voice
    events), `1b006ee` (AsyncAPI/docs), and the hand-off commit.
- **What is missing or inconsistent:**
  - P04 is not started. Media signaling, the client voice-signal operation,
    SDP/ICE payloads, codec policy, and speaking/voice-state integration are
    still undefined. P03 defines only the `voice.state` and `voice.speaking`
    dispatches.
  - There is no `nest.update` gateway event. The owner-only
    `PATCH /api/v1/nest` changes nest metadata but clients learn about it only
    through REST. Add an additive event later if the client needs live updates.
  - `READY` does not include initial room/channel/role/member/presence/voice
    snapshots. Clients fetch REST state after `READY`; the gateway sends
    post-`READY` `presence.update` and `voice.state` events as initial state.
    Decide whether a future additive READY snapshot is worth the duplication.
  - `voice.state` has no `voice_session_id`, device, or media fields. P04 may
    add them additively.
  - `openapi/flock.v1.yaml` and all flock schemas are missing (P05).
  - `docs/media.md`, `docs/errors.md`, `docs/versioning.md`, and the ADRs in
    `docs/adr/` are still not written. Their behavior is partly covered by
    `docs/conventions.md`.
  - Codegen and the downstream compatibility harness are P06. Downstream
    repositories still have no vendored snapshot.
  - The `spec-v1.0.0-draft` tag points at the P01 snapshot and does **not**
    include P02 or P03. The current working tree is untagged.
  - `SPEC_VERSION` remains `1.0.0-draft`; no new tag was published.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, or error code. Breaking changes require v2.
  - `spec-v1.0.0-draft` is immutable. Do not move, delete, or re-tag it. A new
    tag must be published for the P03 working tree or any later release.
  - Because the published tag is P01-only, downstream repositories must vendor
    the P03 commit, not the tag, until a new tag is published. Do not point them
    at the old tag.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `info.version` in `asyncapi/gateway.v1.yaml`, and `spec_version` in
    `fixtures/golden/nest/well-known.json`. `make lint` enforces this.
  - The draft registration flow is explicit: `/auth/register` creates an
    account once; `/auth/verify` authenticates existing accounts and returns
    `404 not_registered` for an unknown key. This is a draft-only refinement.
  - Every schema needs at least one golden fixture in
    `fixtures/manifest.yaml`. `make fixtures` fails on an uncovered schema,
    including event schemas.
  - JSON Schema files intentionally have no `$id`. Relative file refs are
    resolved against the file path by the fixture runner. Event schemas live in
    `schemas/gateway/events/`, so the envelope ref is `../dispatch.yaml` and
    nest refs are `../../nest/...`.
  - Event schemas validate the complete dispatch, not just `d.data`. When
    adding an event add the schema, a golden fixture, an invalid fixture, the
    manifest entry, the AsyncAPI channel message, the `components.messages`
    entry, the `sendDispatch` operation entry, the `docs/events.md` catalog and
    schema map, and the changelog.
  - Event wire names are lowercase dotted and must match
    `^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$`. Uppercase planning labels such as
    `MESSAGES_PRUNED` are descriptive only and must never be sent as `d.event`.
  - P03 deliberately does **not** add `RESUME`, `RESUMED`, `HEARTBEAT_ACK`, or
    `INVALID_SESSION` opcodes. Resume is `IDENTIFY.d.resume_token`; acceptance
    is `READY.d.resumed`; heartbeat acknowledgement is a client `HEARTBEAT`;
    failures use close codes.
  - Every dispatch consumes a per-user sequence number, including typing,
    presence, and voice. `READY` and heartbeats do not. Clients must ignore
    unknown events and still advance their sequence.
  - `messages.pruned` is one event per affected channel per retention batch. A
    null `before_message_id` clears the channel cache; otherwise it is the
    oldest surviving message after the batch. Clients must not sort by message
    ID to find the boundary.
  - Presence and voice events that establish initial state are sent after
    `READY`. A member with no `presence.update` is offline. A null
    `voice.state.channel_id` means the member left voice.
  - `member.update` also covers embedded user-profile changes such as display
    name and avatar, so there is no separate `user.update` event in P03.
  - OpenAPI `examples` must not `$ref` raw fixture JSON as an Example Object;
    use `externalValue`, an inline `value`, or no example.
  - The AsyncAPI License Object has no `identifier` field. Use `name` and
    `url`. The document is AsyncAPI 3.1; OpenAPI is 3.1; JSON Schema is
    2020-12.
  - Permission values are unsigned 64-bit integers encoded as **decimal
    strings**. Do not send them as JSON numbers.
  - The default `@everyone` role cannot be deleted; role delete returns
    `409 conflict`. Room deletion returns `409 conflict` while the room still
    has channels. Channel deletion is destructive and queues attachment files.
  - Message creation needs a `nonce` (16–128 printable ASCII). A replay returns
    `200` with the original message; a new message returns `201`. Reusing a
    nonce with different content returns `409 nonce_conflict`.
  - Message pagination accepts at most one of `before`, `after`, or `around`.
    Cursors are opaque.
  - Embeds accept HTTPS URLs only. The nest must not download, proxy, cache, or
    re-host provider media.
  - Attachments are uploaded first (`message_id` is null), then attached via
    `attachment_ids` on message create. Download requires bearer auth and
    `VIEW_CHANNEL`; storage keys are never exposed.
  - Retention is a soft global limit. `batch_size` must not exceed
    `max_messages`; enabling it triggers reconciliation and a drain.
  - `.npmrc` sets `ignore-scripts=true` for supply-chain hygiene. Do not depend
    on dependency install scripts.
  - The Makefile uses `node_modules/.stamp` and runs `npm ci` when
    `package.json`, `package-lock.json`, or the stamp changes.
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
  - Decide the next release identifier. P02 and P03 are additive, so
    `spec-v1.1.0-draft` is reasonable; alternatively keep drafting through P05
    and tag a larger draft. Do not reuse `spec-v1.0.0-draft`.
  - Materialize `plans/04-media.md`. It must add the voice join/leave REST
    contract, the client-to-server voice-signal operation, SDP/ICE payloads,
    codec policy, and any `voice_session_id` or device fields without
    redefining the P03 `voice.state` event.
  - Confirm the P03 event names, `session_id` format, presence status values,
    and voice-state fields with nest and client implementers before they
    implement against the draft.
  - Decide whether to add a `nest.update` gateway event for owner metadata
    changes.
  - Decide whether `READY` should carry an initial state snapshot or whether
    post-`READY` events plus REST remain the model.
  - Confirm `messages.pruned` boundary semantics against client cache design.
  - Confirm presence aggregation for multiple devices per user.
  - Should the nine ADRs listed in `docs/PLAN.md` be written during P04 or in a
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

## Current state

| Item | State |
|---|---|
| Git repository | `main`, commits through P03, pushed to `origin` |
| Spec version | `1.0.0-draft` |
| Draft tag | `spec-v1.0.0-draft` (P01 snapshot only) |
| OpenAPI nest spec | v1 draft: 40 operations across discovery, auth, users, roles, members, nest settings, retention, rooms, channels, messages, reactions, attachments |
| OpenAPI flock spec | missing |
| AsyncAPI gateway spec | v1 draft: HELLO, IDENTIFY, READY, HEARTBEAT, DISPATCH, plus 22 event messages |
| JSON Schemas | 72: 5 common, 40 nest, 27 gateway |
| Fixtures | 132: 72 golden, 60 invalid |
| Validation | `make check` green from clean install |
| CI | GitHub Actions `Check` workflow |
| Current chunk | P03 complete |
| Next chunk | P04 media signaling; `plans/04-media.md` not materialized |

## Session log

### 2026-12-08 — P03 gateway
- Materialized `plans/03-gateway.md` from the master plan.
- Added `READY.d.session_id` and documented that the P01 resume/heartbeat flow
  is canonical; no redundant `RESUME`, `RESUMED`, `HEARTBEAT_ACK`, or
  `INVALID_SESSION` opcodes.
- Added `docs/events.md` with sequencing, authorization, delivery, ephemeral
  event, catalog, schema-map, and per-event rules.
- Added 22 complete-dispatch event schemas and golden/negative fixtures for
  messages, reactions, typing, retention pruning, rooms, channels, members,
  roles, presence, and voice state.
- Added AsyncAPI event messages, `x-event-type` metadata, and `sendDispatch`
  operation entries for every event.
- Updated `docs/messages.md`, `docs/retention.md`, `docs/gateway.md`,
  `README.md`, `docs/compatibility.md`, `docs/PLAN.md`, and `CHANGELOG.md`.
- Commits: `6bb9ef7` (lifecycle/catalog foundation), `ba14a48` (message,
  reaction, typing, prune events), `a3a4e10` (structure/member/presence/voice
  events), `1b006ee` (AsyncAPI/docs), and the hand-off commit.
- Pushed `main` to `origin`.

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
