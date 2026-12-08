# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P05 (flock API) end to end.
- **Current chunk:** P05 — complete. **Next chunk:** P06 — Compatibility
  harness. The chunk file `plans/06-compatibility.md` is **not materialized**.
  Materialize it from `/Users/killer-whale/.opencode/plan/huginn-master-plan.md`
  or the chunk index before adding codegen, contract harnesses, or release
  tooling.
- **Validation:** `make check` is green. It runs:
  - `make lint`: parses 99 YAML and 195 JSON files, checks relative Markdown
    links, verifies 4 AGPL source headers, and checks that `SPEC_VERSION`
    matches the nest OpenAPI, flock OpenAPI, gateway AsyncAPI, nest well-known
    fixture, and flock well-known fixture.
  - `make validate`: Redocly OpenAPI lint for `openapi/nest.v1.yaml` and
    `openapi/flock.v1.yaml`, plus AsyncAPI parser validation.
  - `make fixtures`: 99 golden and 94 invalid fixtures across 93 schemas, with
    coverage enforcement.
- **What works:**
  - P01–P04 remain intact: conventions, discovery, auth, nest info, gateway
    lifecycle, REST auth/users/roles/members/settings/retention/rooms/channels/
    messages/embeds/reactions/attachments, 22 dispatch event schemas, and voice
    sessions plus `VOICE_SIGNAL`.
  - P05 adds `docs/flock.md`: flock trust boundary, well-known discovery, nest
    identity and canonical URL, the challenge/signature flow, register/update/
    delete, well-known verification and SSRF rules, listing status, search and
    detail, reports, admin moderation, failure handling, and versioning.
  - P05 adds `openapi/flock.v1.yaml` with 12 operations and `Discovery`,
    `Registration`, `Directory`, `Reports`, and `Admin` tags:
    `GET /.well-known/huginn-flock.json`, `POST /api/v1/challenges`,
    `POST/GET /api/v1/nests`, `GET/PUT/DELETE /api/v1/nests/{nest_id}`,
    `POST /api/v1/nests/{nest_id}/reports`, `GET /api/v1/admin/nests`,
    `PATCH /api/v1/admin/nests/{nest_id}`, `GET /api/v1/admin/reports`, and
    `PATCH /api/v1/admin/reports/{report_id}`.
  - P05 adds 11 flock schemas: `well-known`, `challenge-request`, `challenge`,
    `signed-action`, `listing`, `listing-list-response`,
    `report-create-request`, `report`, `report-list-response`,
    `report-update-request`, and `admin-listing-update-request`.
  - P05 adds the shared `schemas/common/software.yaml` and uses it in the nest
    and flock well-known documents and flock listings.
  - The nest well-known document gains optional additive `public_key`, `tags`,
    and `software`. `public_key` is required when
    `features.flock_registration` is true, enforced by an `if`/`then` in the
    schema.
  - Flock registration is Ed25519 over
    `huginn-flock-v1\n{action}\n{nest_id}\n{url}\n{challenge}\n{timestamp}` with
    no trailing newline. Challenges are 300-second, single-use, and bound to
    action, nest ID, and canonical URL.
  - Flock listing metadata is derived from the nest well-known document.
    Registration and update verify `nest.id`, `nest.public_url`, and
    `public_key`, fetch only the well-known document, and enforce SSRF,
    redirect, size, and timeout limits.
  - Listing status is `listed`, `unreachable`, or `delisted`. Public list and
    detail expose only the first two; delisted records are admin-only and block
    owner re-registration and owner delete.
  - Reports use the new `rpt_` prefix and never expose reporter identity. Admin
    endpoints use operator-issued bearer tokens and are separate from nest
    access tokens.
  - The `verification_failed` error code (`422`) and the `rpt_` ID prefix are in
    `docs/conventions.md`.
  - `package.json` lints both OpenAPI documents, and `scripts/lint.mjs` checks
    both well-known fixtures and both OpenAPI versions.
  - Chunk file `plans/05-flock.md` is materialized and all task boxes are
    checked.
  - Commits: `d98c48f` (flock well-known and architecture), `884a922` (signed
    registration contract), `8a1c360` (directory search and detail), `b58d333`
    (reports and admin), and the hand-off commit.
- **What is missing or inconsistent:**
  - P06 is not started. Codegen, a downstream contract harness, and the release
    policy are missing.
  - `docs/errors.md`, `docs/versioning.md`, and the ADRs in `docs/adr/` are
    still not written. Error behavior is currently consolidated in
    `docs/conventions.md`; versioning behavior is split across
    `docs/conventions.md` and `docs/compatibility.md`.
  - The `spec-v1.0.0-draft` tag points at the P01 snapshot and does **not**
    include P02, P03, P04, or P05. The current working tree is untagged.
  - `SPEC_VERSION` remains `1.0.0-draft`; no new tag was published.
  - Downstream repositories still have no vendored snapshot.
  - Video and screen-share behavior is documented for forward compatibility but
    `features.video` is false in the fixtures and no video endpoints exist.
  - TURN deployment guidance is operator-facing prose only; there is no
    protocol field for relay region or provider policy beyond `ice_servers`.
  - Flock federation is out of scope in v1 and advertised as false.
  - The flock admin audit log is implementation guidance only; no audit
    endpoint is exposed.
  - Health-check failure thresholds are recommended (three consecutive
    failures) but not enforced by the wire contract.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, or error code. Breaking changes require v2.
  - `spec-v1.0.0-draft` is immutable. Do not move, delete, or re-tag it. A new
    tag must be published for the P05 working tree or any later release.
  - Because the published tag is P01-only, downstream repositories must vendor
    the P05 commit, not the tag, until a new tag is published. Do not point them
    at the old tag.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `info.version` in `openapi/flock.v1.yaml`, `info.version` in
    `asyncapi/gateway.v1.yaml`, `spec_version` in
    `fixtures/golden/nest/well-known.json`, and `spec_version` in
    `fixtures/golden/flock/well-known.json`. `make lint` enforces this.
  - The draft registration flow is explicit: `/auth/register` creates an
    account once; `/auth/verify` authenticates existing accounts and returns
    `404 not_registered` for an unknown key. This is a draft-only refinement.
  - Every schema needs at least one golden fixture in
    `fixtures/manifest.yaml`. `make fixtures` fails on an uncovered schema,
    including event, voice, and flock schemas.
  - JSON Schema files intentionally have no `$id`. Relative file refs are
    resolved against the file path by the fixture runner. Event schemas live in
    `schemas/gateway/events/`, so the envelope ref is `../dispatch.yaml` and
    nest refs are `../../nest/...`. Flock schemas use `../common/...` and
    `./listing.yaml`.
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
  - `ice-server.yaml` and `nest/well-known.yaml` use an `if`/`then` that repeats
    property definitions inside `then`. Redocly warns if `then` requires
    properties that are not defined in the same subschema; do not remove the
    repeated definitions.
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
  - P05 normalizes the master-plan flock sketch: flock REST is under
    `/api/v1`, not `/v1`, and the flock well-known document is
    `/.well-known/huginn-flock.json`. The normative nest well-known path is
    `/.well-known/huginn`, not `/.well-known/huginn-nest.json`.
  - The flock canonical signing bytes are exact:
    `huginn-flock-v1\n{action}\n{nest_id}\n{url}\n{challenge}\n{timestamp}`,
    UTF-8, LF separators, no trailing newline. The URL is bound by the
    challenge; do not drop it from the challenge request or canonical string.
  - The flock challenge is valid for 300 seconds, single-use, and bound to
    action, nest ID, and URL. Verify the signature before consuming the
    challenge; a failed signature must not consume it.
  - Flock listing metadata is derived from the nest well-known document. The
    signed action carries no editable listing fields; do not add arbitrary
    listing mutation without redesigning the signature to cover it.
  - Flock registration verification is synchronous. `422 verification_failed`
    creates no record; an update failure leaves the previous listing unchanged.
  - `listed` and `unreachable` are public; `delisted` is admin-only and returns
    `404` publicly. A delisted record cannot be re-registered or owner-deleted;
    only an admin may relist or purge it.
  - Flock delete is idempotent (`204` after signature verification) but the
    signed action is carried in the request body. Intermediaries must forward
    it; a delete without a body is invalid.
  - Flock admin bearer tokens are operator-issued and valid only on that flock.
    They are never nest access tokens. Admin responses are not public and must
    not be cached by shared caches.
  - Reports use `rpt_` IDs and must never expose reporter identity. `reason` is
    an open lowercase snake_case token; known values are descriptive.
  - Flock verification must enforce the SSRF rules in `docs/flock.md`: public
    addresses only, no redirect to a private address, at most two redirects,
    bounded time, 64 KiB body limit, and TLS validation.
  - `http` URLs remain allowed in schemas for loopback test flexibility; the
    normative requirement is HTTPS outside loopback. Do not change the pattern
    to `^https://` without considering the local test story.
  - `schemas/nest/well-known.yaml` requires `public_key` only when
    `features.flock_registration` is true. The conditional repeats the
    `public_key` property in `then` to satisfy Redocly; keep it.
  - `.npmrc` sets `ignore-scripts=true` for supply-chain hygiene. Do not depend
    on dependency install scripts.
  - The Makefile uses `node_modules/.stamp` and runs `npm ci` when
    `package.json`, `package-lock.json`, or the stamp changes.
  - `make release` refuses an existing tag or a dirty tree. Run it only after
    the final commit and only after deciding the next spec version.
- **Commands:**
  - `make install` or `npm ci` — install pinned tooling.
  - `make lint` — YAML/JSON parse, Markdown links, AGPL headers, versions.
  - `make validate` — nest and flock OpenAPI plus AsyncAPI validation.
  - `make fixtures` — fixture contract tests and schema coverage.
  - `make check` — all of the above.
  - `make release` — tag `SPEC_VERSION`; manual after review.
  - `git tag -l` — confirm published spec tags.
- **Open questions / downstream gaps:**
  - Confirm the flock `/api/v1` paths and
    `/.well-known/huginn-flock.json` with flock implementers. The master-plan
    `/v1` and `huginn-nest.json` sketches are not normative.
  - Confirm whether `public_key`, `tags`, and `software` should live in the nest
    well-known document or in a separate directory-metadata document. They are
    additive in v1 either way, but moving them later would be breaking in
    practice.
  - Confirm nest identity key rotation. A rotated key must be advertised in the
    well-known document and the update must be signed with the new key. The
    flock must not accept a key that does not match the document.
  - Confirm the health-check failure threshold and whether `unreachable`
    listings should remain in public search or only in detail. v1 currently
    returns them in both.
  - Confirm report retention, admin token scoping, and whether an audit-log
    endpoint is needed. v1 leaves audit storage to implementations.
  - Decide the next release identifier. P02–P05 are additive, so
    `spec-v1.1.0-draft` is reasonable; alternatively keep drafting through P06
    and tag a larger draft. Do not reuse `spec-v1.0.0-draft`.
  - Materialize `plans/06-compatibility.md`. It must cover generated or
    hand-written Go/Rust types, a contract test runner for fixtures, the
    compatibility matrix, a CI job for all fixtures, and the release policy.
  - Should the nine ADRs listed in `docs/PLAN.md` be written during a dedicated
    pass? `docs/adr/` is empty.
  - `docs/errors.md` and `docs/versioning.md` are planned but still missing. Do
    not invent behavior that belongs there in schemas.
  - Do downstream repositories want committed generated types (P06) or local
    generation?
  - Confirm presence aggregation for multiple devices per user.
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
  - Confirm the explicit registration split and `404 not_registered` behavior
    with nest and client implementers before they implement against the draft.
  - Confirm that message `mentions` as full `UserSummary` objects is acceptable,
    or switch to user IDs in a future additive field.
  - Confirm the reaction emoji path encoding and max length with client
    implementers.
  - Confirm attachment URLs as absolute API paths (`/api/v1/...`) versus
    absolute HTTPS URLs. The schema permits both.
  - Flock federation, cross-flock search, and cross-flock moderation remain
    out of scope for v1.

## Current state

| Item | State |
|---|---|
| Git repository | `main`, commits through P05, pushed to `origin` |
| Spec version | `1.0.0-draft` |
| Draft tag | `spec-v1.0.0-draft` (P01 snapshot only) |
| OpenAPI nest spec | v1 draft: 45 operations across discovery, auth, users, roles, members, nest settings, retention, rooms, channels, messages, reactions, attachments, voice |
| OpenAPI flock spec | v1 draft: 12 operations across discovery, registration, directory, reports, admin |
| AsyncAPI gateway spec | v1 draft: HELLO, IDENTIFY, READY, HEARTBEAT, VOICE_SIGNAL, DISPATCH, plus 22 event messages |
| JSON Schemas | 93: 6 common, 48 nest, 28 gateway, 11 flock |
| Fixtures | 193: 99 golden, 94 invalid |
| Validation | `make check` green from clean install |
| CI | GitHub Actions `Check` workflow |
| Current chunk | P05 complete |
| Next chunk | P06 compatibility harness; `plans/06-compatibility.md` not materialized |

## Session log

### 2026-12-08 — P05 flock API
- Materialized `plans/05-flock.md` from the master plan.
- Added `docs/flock.md` covering the trust model, flock well-known discovery,
  nest identity and canonical URLs, challenge/signature registration, update
  and delete, well-known verification and SSRF rules, listing status, search,
  detail, reports, admin moderation, failure handling, and versioning.
- Added `openapi/flock.v1.yaml` with 12 operations and the Discovery,
  Registration, Directory, Reports, and Admin tags.
- Added 11 flock schemas and the shared `SoftwareInfo` schema.
- Added additive nest well-known fields `public_key`, `tags`, and `software`;
  `public_key` is required when `features.flock_registration` is true.
- Added the `verification_failed` error code and the `rpt_` report ID prefix.
- Added 13 golden and 19 invalid fixtures and updated the manifest.
- Updated `package.json` to lint both OpenAPI documents, and `scripts/lint.mjs`
  to check both well-known fixtures and both OpenAPI versions.
- Updated `CHANGELOG.md`, `docs/compatibility.md`, `docs/PLAN.md`, and
  `README.md`.
- Commits: `d98c48f` (flock well-known and architecture), `884a922` (signed
  registration contract), `8a1c360` (directory search and detail), `b58d333`
  (reports and admin), and the hand-off commit.
- Pushed `main` to `origin`.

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
