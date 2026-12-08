# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P04 (media signaling) end to end.
- **Current chunk:** P04 — complete. **Next chunk:** P05 — Flock API. The
  chunk file `plans/05-flock.md` is **not materialized**. Materialize it from
  `/Users/killer-whale/.opencode/plan/huginn-master-plan.md` or the chunk index
  before writing flock schemas.
- **Validation:** `make check` is green. It runs:
  - `make lint`: parses 86 YAML and 163 JSON files, checks relative Markdown
    links, verifies 4 AGPL source headers, and checks that `SPEC_VERSION`
    matches both specs and the well-known fixture.
  - `make validate`: Redocly OpenAPI lint and AsyncAPI parser validation.
  - `make fixtures`: 86 golden and 75 invalid fixtures across 81 schemas, with
    coverage enforcement.
- **What works:**
  - P01–P03 remain intact: conventions, discovery, auth, nest info, gateway
    lifecycle, REST auth/users/roles/members/settings/retention/rooms/channels/
    messages/embeds/reactions/attachments, and 22 dispatch event schemas.
  - P04 adds `docs/media.md`: voice session lifecycle, join/update/leave/
    roster/moderation, `VOICE_SIGNAL`, SDP/ICE/DTLS profile, Opus/video codec
    policy, permissions, security, failure handling, and versioning.
  - P04 adds 8 nest voice schemas: `voice-state`, `voice-session`,
    `voice-roster`, `voice-join-request`, `voice-update-request`,
    `voice-moderation-request`, `ice-server`, and `voice-media-policy`.
  - P04 adds the `voice.state` P03 event payload as the shared REST
    `VoiceState` object and three optional fields: `voice_session_id`,
    `self_video`, and `self_stream`.
  - P04 adds `schemas/gateway/voice-signal.yaml` with offer, answer, ICE, and
    error variants, plus five golden and six invalid fixtures.
  - `openapi/nest.v1.yaml` has 45 operations and a new `Voice` tag:
    `GET/POST/PATCH/DELETE /api/v1/channels/{channel_id}/voice` and `PATCH
    /api/v1/channels/{channel_id}/voice/{user_id}`.
  - `asyncapi/gateway.v1.yaml` has a `voiceSignal` message with send and
    receive operations.
  - `MUTE_MEMBERS` (bit 12) and `DEAFEN_MEMBERS` (bit 13) are documented in
    `docs/permissions.md` with endpoint rules.
  - `voice_unavailable` is in the error table and maps to `503`.
  - `docs/gateway.md` documents `VOICE_SIGNAL`, the rejected `VOICE_STATE` op,
    signaling limits, and the media versioning rule.
  - `docs/events.md` section 12 documents the shared `VoiceState` payload and
    the no-resume voice lifecycle.
  - `README.md`, `docs/PLAN.md`, `docs/compatibility.md`, and `CHANGELOG.md`
    describe the P04 surface.
  - Chunk file `plans/04-media.md` is materialized and all task boxes are
    checked.
  - Commits: `37af91b` (media architecture docs), `351e6d5` (voice REST
    contract), `1fa8835` (`VOICE_SIGNAL` and cross-links), `2d8b924`
    (hand-off), and a follow-up fix that allows an empty `ice_servers` list for
    loopback or LAN-only deployments.
- **What is missing or inconsistent:**
  - P05 is not started. `openapi/flock.v1.yaml`, all flock schemas, flock
    fixtures, and the signed registration/search/admin contract are missing.
  - `docs/errors.md`, `docs/versioning.md`, and the ADRs in `docs/adr/` are
    still not written. Their behavior is partly covered by
    `docs/conventions.md` and `docs/compatibility.md`.
  - Codegen and the downstream compatibility harness are P06. Downstream
    repositories still have no vendored snapshot.
  - The `spec-v1.0.0-draft` tag points at the P01 snapshot and does **not**
    include P02, P03, or P04. The current working tree is untagged.
  - `SPEC_VERSION` remains `1.0.0-draft`; no new tag was published.
  - Video and screen-share codec behavior is documented for forward
    compatibility but `features.video` is false in the fixtures and no video
    endpoints exist. That is deliberate for the first release.
  - TURN deployment guidance is operator-facing prose only; there is no
    protocol field for relay region or provider policy beyond `ice_servers`.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, or error code. Breaking changes require v2.
  - `spec-v1.0.0-draft` is immutable. Do not move, delete, or re-tag it. A new
    tag must be published for the P04 working tree or any later release.
  - Because the published tag is P01-only, downstream repositories must vendor
    the P04 commit, not the tag, until a new tag is published. Do not point them
    at the old tag.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `info.version` in `asyncapi/gateway.v1.yaml`, and `spec_version` in
    `fixtures/golden/nest/well-known.json`. `make lint` enforces this.
  - The draft registration flow is explicit: `/auth/register` creates an
    account once; `/auth/verify` authenticates existing accounts and returns
    `404 not_registered` for an unknown key. This is a draft-only refinement.
  - Every schema needs at least one golden fixture in
    `fixtures/manifest.yaml`. `make fixtures` fails on an uncovered schema,
    including event and voice schemas.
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
  - P04 deliberately does **not** add a `VOICE_STATE` gateway op. Voice state
    is REST (`/api/v1/channels/{channel_id}/voice`) and fans out as the
    `voice.state` dispatch. `VOICE_SIGNAL` is SDP/ICE only and must not mutate
    roster state.
  - `VOICE_SIGNAL` is not a dispatch: it consumes no sequence number, is never
    replayed by resume, and must not be queued unboundedly. It is feature-gated
    by `features.media`/`features.voice` and the `media.v1` capability.
  - The client is the polite peer and the server is impolite in perfect
    negotiation. v1 `VoiceSession.polite` is true; clients honor the field.
  - Voice sessions do not resume. A gateway reconnect, nest restart, or session
    move ends the session; the client joins again.
  - A member has at most one voice session per nest in v1. Joining another
    channel moves the member and invalidates the old `voice_session_id`.
  - TURN credentials and SDP bodies are sensitive. They must not appear in
    `DISPATCH` events, logs, or fixtures with real values.
  - `ice-server.yaml` uses an `if`/`then` that repeats the `username` and
    `credential` property definitions inside `then`. Redocly warns if `then`
    requires properties that are not defined in the same subschema; do not
    remove the repeated definitions.
  - The voice endpoints return `404` for hidden channels, not `403`, and
    `DELETE` is idempotent after the visibility check.
  - `POST /voice` returns `201` for a new session and `200` for an unchanged
    rejoin; clients must accept both.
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
  - Decide the next release identifier. P02, P03, and P04 are additive, so
    `spec-v1.1.0-draft` is reasonable; alternatively keep drafting through P05
    and tag a larger draft. Do not reuse `spec-v1.0.0-draft`.
  - Materialize `plans/05-flock.md`. It must add the flock well-known document,
    the challenge/signature registration flow, listing and search, detail,
    reports, and admin moderation, without importing nest-only behavior.
  - Confirm the `voice_session_id` format, `VOICE_SIGNAL` `negotiation_id`
    length, and perfect-negotiation roles with nest and client implementers.
  - Decide whether video is required for the first public release. `features.video`
    is false in fixtures and the video codec policy is forward-compatible only.
  - Confirm the `MUTE_MEMBERS` and `DEAFEN_MEMBERS` bit assignments do not
    collide with any downstream draft.
  - Decide whether `voice.state` should gain a `session_started_at` or
    `connected_at` field for UI ordering. It is optional and additive.
  - Confirm the exact SDP profile requirements against Pion v4 and webrtc-rs
    before marking the media contract stable.
  - Confirm presence aggregation for multiple devices per user.
  - Should the nine ADRs listed in `docs/PLAN.md` be written during P05 or in a
    dedicated pass? `docs/adr/` is empty.
  - `docs/errors.md` and `docs/versioning.md` are planned but still missing. Do
    not invent behavior that belongs there in schemas.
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
| Git repository | `main`, commits through P04, pushed to `origin` |
| Spec version | `1.0.0-draft` |
| Draft tag | `spec-v1.0.0-draft` (P01 snapshot only) |
| OpenAPI nest spec | v1 draft: 45 operations across discovery, auth, users, roles, members, nest settings, retention, rooms, channels, messages, reactions, attachments, voice |
| OpenAPI flock spec | missing |
| AsyncAPI gateway spec | v1 draft: HELLO, IDENTIFY, READY, HEARTBEAT, VOICE_SIGNAL, DISPATCH, plus 22 event messages |
| JSON Schemas | 81: 5 common, 48 nest, 28 gateway |
| Fixtures | 161: 86 golden, 75 invalid |
| Validation | `make check` green from clean install |
| CI | GitHub Actions `Check` workflow |
| Current chunk | P04 complete |
| Next chunk | P05 flock API; `plans/05-flock.md` not materialized |

## Session log

### 2026-12-08 — P04 media signaling
- Materialized `plans/04-media.md` from the master plan.
- Added `docs/media.md` covering voice lifecycle, signaling, SDP/ICE/DTLS,
  codec policy, permissions, security, failure behavior, and versioning.
- Added `VOICE_SIGNAL` to `docs/gateway.md` and documented the decision not to
  add a `VOICE_STATE` gateway op.
- Added 8 voice REST schemas, the `Voice` tag, and 5 voice operations to
  `openapi/nest.v1.yaml`.
- Moved `voice.state` onto the shared `VoiceState` object and added optional
  `voice_session_id`, `self_video`, and `self_stream`.
- Added the `VOICE_SIGNAL` schema and AsyncAPI send/receive operations.
- Added `MUTE_MEMBERS` and `DEAFEN_MEMBERS`, the `voice_unavailable` error, and
  the media/voice/video feature flags.
- Added 13 golden and 15 invalid fixtures and updated the manifest.
- Updated `CHANGELOG.md`, `docs/compatibility.md`, `docs/PLAN.md`, and
  `README.md`.
- Commits: `37af91b` (media docs), `351e6d5` (voice REST), `1fa8835`
  (`VOICE_SIGNAL`), and the hand-off commit.
- Pushed `main` to `origin`.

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
