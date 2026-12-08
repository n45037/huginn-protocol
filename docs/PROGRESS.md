# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P06 (compatibility harness) end to
  end.
- **Current chunk:** P06 — complete. P06 is the last materialized protocol
  chunk. **Next work:** release review and downstream adoption, not a new
  chunk. Decide the release identifier, bump `SPEC_VERSION` plus the five
  version sources, promote the changelog, update `docs/compatibility.md`, then
  run `make release-check` and `make release` from a clean commit. After that,
  vendor the snapshot into `huginn-nest`, `huginn-flock`, and `huginn-client`.
- **Validation:** all green except the intentional release gate:
  - `make check`: 99 YAML, 195 JSON, 23 Markdown, 9 source headers, spec
    `1.0.0-draft`; both OpenAPI documents and the AsyncAPI document valid;
    99 golden, 94 invalid, 93 schemas covered.
  - `make codegen-check`: 143 types in 6 files, deterministic; Go builds; Rust
    compiles and all 99 generated fixture tests pass.
  - `make snapshot-check`: 305-file snapshot built and verified with manifest
    hashes.
  - `make release-check`: exits 1 because `spec-v1.0.0-draft` already exists.
    This is the intended gate until `SPEC_VERSION` is bumped for the next
    release.
- **What works:**
  - P01–P05 remain intact: conventions, discovery, auth, nest info, gateway
    lifecycle, REST auth/users/roles/members/settings/retention/rooms/channels/
    messages/embeds/reactions/attachments, 22 dispatch event schemas, voice
    sessions plus `VOICE_SIGNAL`, and the flock directory.
  - P06 adds `docs/versioning.md`: spec SemVer, draft versus released versions,
    tag immutability, changelog rules, release checklist, deprecation windows,
    and downstream pinning.
  - P06 adds `scripts/release-check.mjs` and `make release-check`. It verifies
    `SPEC_VERSION`, the five version sources, the changelog heading, tag
    grammar, and tag absence; `--require-clean` adds the clean-tree check.
    `make release` depends on it, re-checks the tree, and creates
    `spec-v<SPEC_VERSION>`.
  - P06 adds `scripts/codegen.mjs` and `docs/codegen.md`. It generates Go
    package `huginnwire` and Rust crate `huginn-wire` from every schema into
    gitignored `dist/codegen/`. The generator handles objects, refs, arrays,
    maps, nullable unions, `allOf` merging, object-or-null `oneOf`, and
    constraint-only `anyOf`/`if`/`then`; unsupported shapes fail with a file and
    JSON Pointer location.
  - The generated Rust crate includes `tests/fixtures.rs`, which deserializes
    every golden fixture in `fixtures/manifest.yaml` into its generated type.
    `make codegen-check` verifies deterministic output, builds Go, and runs the
    99 Rust tests.
  - P06 extracts `scripts/lib/fixtures.mjs` and keeps
    `scripts/validate-fixtures.mjs` behavior unchanged.
  - P06 adds `scripts/snapshot.mjs`, `scripts/contract-check.mjs`, and
    `docs/contracts.md`. `make snapshot` writes a deterministic
    `dist/spec-snapshot/` with `manifest.json` (`format: 1`, `spec_version`,
    sorted SHA-256 file map, no timestamps). `make snapshot-check` verifies it;
    `make contract-check SPEC_DIR=<path>` verifies a downstream vendored tree.
  - The contract check verifies manifest hashes, rejects unlisted files under
    `openapi/`, `asyncapi/`, `schemas/`, and `fixtures/`, checks all five
    version sources, and runs the full fixture suite through the shared engine.
  - `docs/compatibility.md` now has implementation, snapshot, and generated-type
    columns plus the downstream contract-check flow.
  - CI has three jobs: `check` (lint/validate/fixtures), `contract`
    (`make snapshot-check`), and `codegen` (Go and Rust setup plus
    `make codegen-check`).
  - Chunk file `plans/06-compatibility.md` is complete with all task boxes
    checked.
  - Commits: `77f24f6` (release/versioning policy), `aa0481a` (Go/Rust
    codegen), `c45b51a` (snapshot and contract checker), `e8a302d` (CI and
    compatibility matrix), and the hand-off commit.
- **What is missing or inconsistent:**
  - P06 is complete and no P07 exists in the master plan. Do not invent a new
    chunk; the next unit is release review and downstream adoption.
  - `SPEC_VERSION` remains `1.0.0-draft`. The `spec-v1.0.0-draft` tag is still a
    P01 snapshot; the P02–P06 working tree is untagged.
  - The release identifier is undecided. P02–P05 are additive wire changes and
    P06 is tooling-only, so `1.1.0-draft` is reasonable; alternatively keep
    drafting until the first stable `1.0.0`. Do not reuse `1.0.0-draft`.
  - `docs/errors.md` and `docs/adr/` are still missing. Error behavior is
    consolidated in `docs/conventions.md`; versioning is now in
    `docs/versioning.md`.
  - No downstream repository has vendored a snapshot, recorded its hash, or run
    the contract check. The compatibility matrix still shows all three as not
    started.
  - Generated output is not committed. A downstream repository that wants a
    committed generated snapshot must run `make codegen` against its vendored
    spec and record that the file is generated.
  - GitHub Actions use version tags (`actions/checkout@v4`, `setup-go@v5`,
    `dtolnay/rust-toolchain@stable`), not commit SHAs. Decide whether to pin
    SHAs for supply-chain hardening.
  - `release-check` inspects local tags only. It does not check the remote or
    verify that a pushed tag matches the local one.
  - The snapshot's `manifest.json` intentionally has no source-commit field, so
    determinism does not depend on git. Downstream repositories record the
    source commit separately.
  - All prior P05 open questions about flock paths, nest well-known metadata,
    key rotation, health checks, report retention, and admin token scoping
    remain open. They are not regressions.
  - Video and screen-share remain forward-compatible only; TURN region policy,
    flock federation, and a flock audit endpoint remain out of scope for v1.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, error code, or permission bit. Breaking changes require
    v2 and a migration guide.
  - `spec-v1.0.0-draft` is immutable. Do not move, delete, or re-tag it. A new
    tag must be published for the current working tree or any later release.
  - Because the published tag is P01-only, downstream repositories must vendor
    the P06 commit or its snapshot, not the P01 tag.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `openapi/flock.v1.yaml`, and `asyncapi/gateway.v1.yaml`, and `spec_version`
    in both well-known golden fixtures. `make lint` and the contract check
    enforce this.
  - `make release-check` fails on the current version because its tag already
    exists. That is correct. Bump the version before trying to release; do not
    weaken the check.
  - The release check accepts an exact `## [<version>]` changelog heading for
    stable releases and `## [Unreleased]` for drafts. Promote the entries when
    releasing.
  - Codegen output lives under `dist/`, which is gitignored and skipped by the
    linter. Do not commit it unless a downstream repository explicitly asks for
    a generated snapshot; if committed, keep the AGPL header.
  - `make codegen-check` requires Go and Cargo. CI installs stable toolchains.
    `setup-go` caching is disabled because the generated `go.mod` has no
    committed `go.sum`.
  - The Rust fixture test uses
    `include_str!("../../../../fixtures/...")`. Moving the generated crate
    breaks those paths; update `scripts/codegen.mjs` if the output layout
    changes.
  - Generated types are structural. They do not enforce `pattern`, `format`,
    lengths, ranges, `enum`, `const`, or conditional requirements. The JSON
    Schemas remain normative.
  - String enums are generated as strings so additive values still deserialize.
    Do not "optimize" them into closed enums without revisiting the additive
    compatibility rule.
  - `oneOf` with multiple non-object or multiple const alternatives is
    unsupported and fails codegen. Extend the generator and add a schema case
    before introducing such a shape. Constraint-only `anyOf` and `if`/`then`
    are ignored for shape; a conditional that changes an existing field's type
    is not representable.
  - Go optional scalars and structs are pointers; optional slices and maps are
    nilable with `omitempty`. Rust optional fields use `Option<T>` with
    `skip_serializing_if`. Required nullable fields do not skip, so `null` is
    preserved.
  - Snapshots contain `SPEC_VERSION`, `CHANGELOG.md`, `LICENSE`, the contract
    directories, and `docs/*.md` except `PLAN.md` and `PROGRESS.md`. Adding a
    contract document changes the snapshot file list; regenerate before
    pinning.
  - Snapshot determinism depends on sorted paths and no timestamps. Do not add
    generation times, absolute paths, or environment identifiers to
    `manifest.json`.
  - `contract-check` rejects unlisted files under the contract directories.
    `--allow-unlisted` is for local experiments only; do not use it in
    downstream CI.
  - Manifest verification hashes listed files and rejects additions; it does
    not hash `manifest.json` itself. A corrupt manifest fails parsing or the
    version check.
  - Fixtures may use `http` URLs for loopback testing; the normative
    requirement outside loopback is HTTPS. Do not tighten the pattern without
    considering the local test story.
  - Every schema needs at least one golden fixture in
    `fixtures/manifest.yaml`. `make fixtures` fails on an uncovered schema,
    including event, voice, and flock schemas.
  - JSON Schema files intentionally have no `$id`. Relative file refs are
    resolved against the file path. Event schemas live in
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
  - `VOICE_SIGNAL` consumes no sequence number, is never replayed by resume,
    and must not be queued unboundedly. It is feature-gated by
    `features.media`/`features.voice` and the `media.v1` capability.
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
    properties that are not defined in the same subschema; keep the repeated
    definitions.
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
  - `schemas/nest/well-known.yaml` requires `public_key` only when
    `features.flock_registration` is true. The conditional repeats the
    `public_key` property in `then` to satisfy Redocly; keep it.
  - `.npmrc` sets `ignore-scripts=true` for supply-chain hygiene. Do not depend
    on dependency install scripts.
  - The Makefile uses `node_modules/.stamp` and runs `npm ci` when
    `package.json`, `package-lock.json`, or the stamp changes.
  - `make check` does not run codegen or snapshots. Run `make codegen-check` and
    `make snapshot-check` separately before a hand-off or release.
  - `make release` refuses an existing tag or a dirty tree. Run it only after
    the final commit and only after deciding the next spec version.
- **Commands:**
  - `make install` or `npm ci` — install pinned tooling.
  - `make lint` — YAML/JSON parse, Markdown links, AGPL headers, versions.
  - `make validate` — nest and flock OpenAPI plus AsyncAPI validation.
  - `make fixtures` — fixture contract tests and schema coverage.
  - `make check` — all of the above.
  - `make codegen` — write Go/Rust types to `dist/codegen/`.
  - `make codegen-check` — determinism, Go build, Rust compile, 99 fixture
    tests.
  - `make snapshot` — write `dist/spec-snapshot/`.
  - `make snapshot-check` — build and verify the snapshot.
  - `make contract-check SPEC_DIR=../nest/spec` — verify a vendored snapshot.
  - `node scripts/contract-check.mjs --spec <dir>` — direct contract check.
  - `make release-check` — version, changelog, and tag gate.
  - `make release` — tag `SPEC_VERSION`; manual after review.
  - `git tag -l` — confirm published spec tags.
- **Open questions / downstream gaps:**
  - Decide the next release identifier and publish a new tag. `1.1.0-draft` is
    reasonable for the additive P02–P05 surface plus tooling; a stable `1.0.0`
    is also defensible after downstream verification.
  - Have `huginn-nest`, `huginn-flock`, and `huginn-client` vendor the P06
    snapshot, record the manifest hash, and run the contract check in CI.
  - Do downstream repositories want committed generated Go/Rust types, local
    generation, or no generated types? P06 provides the generator but commits
    nothing.
  - Confirm the snapshot contents: should it include `AGENTS.md`, tooling, or
    the plan, or stay contract-only? Current scope is contract files plus
    docs.
  - Confirm whether the snapshot needs a source-commit field. It is omitted for
    reproducibility; downstream records the commit separately.
  - Pin GitHub Actions to commit SHAs? Current workflows use major-version tags.
  - Write `docs/errors.md` and the nine ADRs before or after the first release?
    They are planned but not blocking the wire contract.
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
  - Confirm presence aggregation for multiple devices per user.
  - Confirm the `voice_session_id` format, `VOICE_SIGNAL` `negotiation_id`
    length, and perfect-negotiation roles with nest and client implementers.
  - Decide whether video is required for the first public release.
    `features.video` is false in fixtures and the video codec policy is
    forward-compatible only.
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
| Git repository | `main`, commits through P06, pushed to `origin` |
| Spec version | `1.0.0-draft` |
| Draft tag | `spec-v1.0.0-draft` (P01 snapshot only) |
| OpenAPI nest spec | v1 draft: 45 operations across discovery, auth, users, roles, members, nest settings, retention, rooms, channels, messages, reactions, attachments, voice |
| OpenAPI flock spec | v1 draft: 12 operations across discovery, registration, directory, reports, admin |
| AsyncAPI gateway spec | v1 draft: HELLO, IDENTIFY, READY, HEARTBEAT, VOICE_SIGNAL, DISPATCH, plus 22 event messages |
| JSON Schemas | 93: 6 common, 48 nest, 28 gateway, 11 flock |
| Fixtures | 193: 99 golden, 94 invalid |
| Generated types | 143 Go/Rust types in 6 files under `dist/codegen/` |
| Snapshot | 305 files, `manifest.json` verified by `make snapshot-check` |
| Validation | `make check`, `make codegen-check`, and `make snapshot-check` green |
| Release gate | `make release-check` intentionally red until the version is bumped |
| CI | GitHub Actions: check, contract, and codegen jobs |
| Current chunk | P06 complete |
| Next work | release review and downstream snapshot adoption |

## Session log

### 2026-12-08 — P06 compatibility harness
- Materialized `plans/06-compatibility.md` from the master plan.
- Added `docs/versioning.md`, `scripts/release-check.mjs`, and
  `make release-check`; `make release` now depends on it.
- Added `scripts/codegen.mjs` and `docs/codegen.md`; generated 143 Go/Rust
  types in 6 files and a 99-fixture Rust conformance test; added
  `make codegen` and `make codegen-check`.
- Extracted `scripts/lib/fixtures.mjs`; added `scripts/snapshot.mjs`,
  `scripts/contract-check.mjs`, `docs/contracts.md`, and the snapshot and
  contract Make targets.
- Updated `docs/compatibility.md`, `README.md`, `docs/PLAN.md`,
  `AGENTS.md` commands, and `CHANGELOG.md`.
- Added CI contract and codegen jobs.
- Commits: `77f24f6` (release policy), `aa0481a` (codegen), `c45b51a`
  (snapshots and contract checker), `e8a302d` (CI and matrix), and the
  hand-off commit.
- Pushed `main` to `origin`.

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
