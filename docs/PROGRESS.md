# PROGRESS.md — Huginn Protocol

Updated: 2026-12-08 by OpenCode

## Hand-off

- **Last session:** 2026-12-08 — completed P07 and published the
  `1.0.0-rc.1` release candidate.
- **Current chunk:** P07 — complete. **Next chunk:** P08 — Stable release. It is
  **blocked** on downstream adoption: `huginn-nest`, `huginn-flock`, and
  `huginn-client` must each vendor the `1.0.0-rc.1` snapshot, record its
  manifest hash and source commit, and pass the contract check. Do not start
  P08 until that is true or an explicit exception is recorded.
- **Validation:** green:
  - `make check`: 99 YAML, 195 JSON, 37 Markdown, 9 source headers, spec
    `1.0.0-rc.1`; both OpenAPI documents and the AsyncAPI document valid;
    99 golden, 94 invalid, 93 schemas covered.
  - `make codegen-check`: 143 types in 6 files, deterministic; Go builds; Rust
    compiles and all 99 generated fixture tests pass.
  - `make snapshot-check`: 317 content files plus `manifest.json`; manifest
    verified.
  - `make release-check`: passes; `spec-v1.0.0-rc.1` was available before
    tagging.
  - Snapshot manifest SHA-256:
    `6a09762d8d20739209ea94e11756774616f0623ee31f21b0957972ccbc153a5b`.
  - Source commit before tagging: `12c5091173c7c88151eb70a259e91901fda7bc2a`.
- **What works:**
  - P01–P06 remain intact: conventions, discovery, auth, nest info, gateway
    lifecycle, REST users/roles/members/settings/retention/rooms/channels/
    messages/embeds/reactions/attachments, 22 dispatch event schemas, voice
    sessions plus `VOICE_SIGNAL`, the flock directory, codegen, snapshots, and
    the contract runner.
  - P07 adds `docs/errors.md` as the single REST/gateway/media error catalog.
    `docs/conventions.md`, `docs/gateway.md`, and `docs/media.md` link to it;
    their duplicate tables were removed.
  - P07 adds nine ADRs under `docs/adr/` with an index: wire model, schema
    toolchain, identifiers, identity and token rotation, pagination, gateway
    sessions, errors and request IDs, compatibility, and media signaling.
  - P07 records the v1 decisions: flock paths and well-known metadata, nest key
    rotation, health-check interval and failure threshold, unreachable search
    visibility, report retention and admin scope, presence aggregation, voice
    and video scope, mentions, attachment URLs, reaction encoding, registration,
    and flock federation/audit scope.
  - P07 adds `docs/adoption.md` with the snapshot, manifest, CI, baseline-gap,
    and stable-release gate instructions.
  - P07 updates release-candidate policy in `docs/versioning.md`, the
    compatibility matrix, the changelog, README, and PLAN.
  - `1.0.0-rc.1` is published as the immutable `spec-v1.0.0-rc.1` tag. The
    snapshot has 317 content files and a verified SHA-256 manifest.
  - Chunk file `plans/07-release-candidate.md` is complete with all boxes
    checked. `plans/08-stable-release.md` is materialized and blocked.
  - Commits: `4ee0ff8` (error contract), `d4e9b72` (ADRs), `8397e5b` (v1
    decisions and adoption), `12c5091` (RC version bump), and the hand-off
    commit that carries the RC tag.
- **What is missing or incomplete:**
  - P08 is not started. Stable `1.0.0` is blocked on downstream adoption.
  - No downstream repository has vendored the RC, recorded its manifest hash,
    or run the contract check. The compatibility matrix still shows all three as
    not started.
  - The RC is internally consistent but has not been implemented end to end.
    `docs/media.md` section 6.1 lists the Pion/webrtc-rs validation criteria;
    those are the first behavioral checks downstream must perform.
  - Known downstream baseline gaps are recorded in `docs/adoption.md`: nest
    serves the wrong well-known path and provisional shapes, both Go repos use
    a non-protocol error envelope, both `sync-spec` scripts copy only contract
    directories, and the client has no spec or CI yet.
  - Generated Go/Rust types are still on demand. No generated code is committed.
  - GitHub Actions use version tags, not commit SHAs. This remains a supply-chain
    decision, not a release blocker.
  - P08 requires a version bump to `1.0.0` after adoption; do not reuse or move
    the RC tag.
- **Traps:**
  - v1 is additive-only. Never remove or rename a field, endpoint, opcode,
    event, close code, error code, permission bit, or ID prefix within v1.
  - `spec-v1.0.0-rc.1` is immutable. A defect found during adoption produces
    `1.0.0-rc.2`, never a moved `rc.1`.
  - `spec-v1.0.0-draft` is an immutable P01 snapshot. Never move, delete, or
    reuse it.
  - `make release-check` passes for `1.0.0-rc.1` now that the tag exists only
    because the tag was created after the check. A future release must bump
    `SPEC_VERSION` first; release-check will (correctly) fail if the current
    version's tag already exists.
  - `SPEC_VERSION` must match `info.version` in `openapi/nest.v1.yaml`,
    `openapi/flock.v1.yaml`, and `asyncapi/gateway.v1.yaml`, and
    `spec_version` in both well-known golden fixtures. `make lint` enforces it.
  - `docs/errors.md` is the canonical error catalog. Do not re-add duplicate
    code tables to conventions, gateway, or media; link instead.
  - The nine ADRs are accepted decisions. Do not rewrite an accepted ADR to hide
    a reversal; add a new ADR and supersede the old one.
  - The default flock health-check interval is 300 seconds, with three
    consecutive failures moving `listed` to `unreachable` and one success moving
    it back. The example now uses `300000`; the schema range is unchanged.
  - `unreachable` listings stay in public search and detail with their status;
    `delisted` records stay hidden. Do not "fix" search to hide unreachable
    records without a new decision.
  - Nest identity rotation order is fixed: publish the new `public_key`, sign
    the update with the new key, then reject the old key. A key absent from the
    well-known document is a `422 verification_failed`.
  - Presence is aggregated per user: offline if no devices, dnd if any device,
    else idle if any device, else online.
  - v1 keeps full `UserSummary` mention snapshots, prefers `/api/v1/` attachment
    paths while permitting absolute HTTPS, and compares decoded reaction emoji
    exactly up to 64 Unicode code points. Do not normalize emoji.
  - `voice.state` has no `connected_at`/`session_started_at` in v1; clients use
    receipt time. Adding it later is additive.
  - Video is not required for the first public release. `features.video` stays
    false in fixtures; the fields remain forward-compatible.
  - The SDP profile is normative, but Pion v4 / webrtc-rs 0.21 interop is an RC
    validation criterion. A failure is an RC defect, not a reason to silently
    change the profile.
  - Snapshots include `docs/adr/` now. `scripts/snapshot.mjs` walks `docs/`
    recursively and excludes only `PLAN.md` and `PROGRESS.md`. Adding an ADR
    changes the snapshot file list.
  - Snapshot determinism depends on sorted paths and no timestamps. Do not add
    generation times, absolute paths, environment identifiers, or a source
    commit to `manifest.json`; downstream records the commit separately.
  - The snapshot is 317 content files plus `manifest.json` at RC. The manifest
    hash above is the hash of `manifest.json`, not a single contract file.
  - `contract-check` rejects unlisted files under `openapi/`, `asyncapi/`,
    `schemas/`, and `fixtures/`. `--allow-unlisted` is local-only; never use it
    in downstream CI.
  - `docs/adoption.md` tells downstream to vendor the entire snapshot, including
    `manifest.json` and docs. The existing downstream `sync-spec` scripts copy
    only contract directories and must be changed by their own sessions.
  - Downstream baseline differences are observations, not permission to weaken
    the protocol. Protocol changes start here.
  - Generated types are structural only: no pattern, format, length, range,
    enum, const, or conditional enforcement. Schemas remain normative.
  - Codegen supports the documented subset and fails loudly otherwise.
    `oneOf` with multiple const alternatives is unsupported; extend the
    generator and add a fixture before introducing such a shape.
  - The Rust fixture test uses
    `include_str!("../../../../fixtures/...")`. Moving `dist/codegen/rust`
    breaks it; update `scripts/codegen.mjs` with the layout.
  - Every schema needs at least one golden fixture in
    `fixtures/manifest.yaml`. Event schemas validate the complete dispatch, not
    just `d.data`; adding an event also requires AsyncAPI messages,
    `sendDispatch`, docs, and fixtures.
  - Event wire names are lowercase dotted. Uppercase planning labels such as
    `MESSAGES_PRUNED` are never wire values.
  - P03 deliberately does not add `RESUME`, `RESUMED`, `HEARTBEAT_ACK`, or
    `INVALID_SESSION`. Resume is `IDENTIFY.d.resume_token`; acceptance is
    `READY.d.resumed`; heartbeat acknowledgement is a client `HEARTBEAT`;
    failures use close codes.
  - P04 deliberately does not add a `VOICE_STATE` gateway op. Voice state is
    REST and fans out as `voice.state`; `VOICE_SIGNAL` is SDP/ICE only.
  - `VOICE_SIGNAL` consumes no sequence number, is never replayed, and must not
    be queued unboundedly. It is gated by `features.media`,
    `features.voice`, and the `media.v1` capability.
  - The client is the polite peer and the server is impolite. v1 servers set
    `VoiceSession.polite` true; clients honor the field.
  - Voice sessions do not resume. A gateway reconnect, nest restart, or move
    ends the session; the client joins again.
  - A member has at most one voice session per nest. Joining another channel
    moves the member and invalidates the old `voice_session_id`.
  - TURN credentials and SDP bodies are sensitive. They must not appear in
    dispatches, logs, or fixtures with real values.
  - `ice-server.yaml` and `nest/well-known.yaml` repeat property definitions in
    `then` to satisfy Redocly. Do not remove the repetitions.
  - Voice endpoints return `404` for hidden channels, not `403`, and `DELETE`
    is idempotent after the visibility check.
  - `POST /voice` returns `201` for a new session and `200` for an unchanged
    rejoin; clients accept both.
  - Permission values are unsigned 64-bit integers encoded as decimal strings.
  - The default `@everyone` role cannot be deleted; role delete returns
    `409 conflict`. Room deletion returns `409 conflict` while channels remain.
  - Message creation needs a `nonce` (16–128 printable ASCII). A replay returns
    the original message with `200`; a new message returns `201`. Reusing a
    nonce with different content returns `409 nonce_conflict`.
  - Message pagination accepts at most one of `before`, `after`, or `around`.
    Cursors are opaque.
  - Embeds accept HTTPS URLs only. The nest must not download, proxy, cache, or
    re-host provider media.
  - Attachments are uploaded first, then attached with `attachment_ids`.
    Download requires bearer auth and `VIEW_CHANNEL`; storage keys are never
    exposed.
  - Retention is a soft global limit. `batch_size` must not exceed
    `max_messages`; enabling it triggers reconciliation and a drain.
  - Flock REST lives under `/api/v1`, not `/v1`; the flock well-known document
    is `/.well-known/huginn-flock.json`; the nest well-known path is
    `/.well-known/huginn`, not `/.well-known/huginn-nest.json`.
  - Flock canonical signing bytes are exactly
    `huginn-flock-v1\n{action}\n{nest_id}\n{url}\n{challenge}\n{timestamp}`,
    UTF-8, LF separators, no trailing newline. The URL is bound by the
    challenge.
  - Flock challenges are 300-second, single-use, and bound to action, nest ID,
    and URL. Verify the signature before consuming the challenge.
  - Flock registration verification is synchronous. `422 verification_failed`
    creates no record; an update failure leaves the previous listing unchanged.
  - `listed` and `unreachable` are public; `delisted` is admin-only and returns
    `404` publicly. A delisted record cannot be re-registered or owner-deleted.
  - Flock delete is idempotent (`204` after signature verification) but carries
    the signed action in the body; a delete without a body is invalid.
  - Flock admin tokens are operator-issued and valid only on that flock. They
    are never nest access tokens. Admin responses are not public.
  - Reports use `rpt_` IDs and never expose reporter identity. `reason` is an
    open lowercase snake_case token.
  - Flock verification must enforce the SSRF rules in `docs/flock.md`: public
    addresses only, no private redirect, at most two redirects, bounded time,
    64 KiB body, TLS validation.
  - `.npmrc` sets `ignore-scripts=true`. Do not depend on install scripts.
  - The Makefile uses `node_modules/.stamp` and runs `npm ci` when package
    files or the stamp change.
  - `make check` does not run codegen or snapshots. Run `make codegen-check`
    and `make snapshot-check` before a release.
  - `make release` refuses an existing tag or a dirty tree.
- **Commands:**
  - `make install` or `npm ci` — install pinned tooling.
  - `make lint` — YAML/JSON parse, Markdown links, AGPL headers, versions.
  - `make validate` — nest/flock OpenAPI plus AsyncAPI validation.
  - `make fixtures` — fixture tests and schema coverage.
  - `make check` — all of the above.
  - `make codegen` / `make codegen-check` — generate and verify Go/Rust types.
  - `make snapshot` / `make snapshot-check` — build and verify the snapshot.
  - `make contract-check SPEC_DIR=../nest/spec` — verify a vendored snapshot.
  - `make release-check` / `make release` — gate and tag the current version.
  - `git tag -n99 spec-v1.0.0-rc.1` — inspect the RC tag.
  - `shasum -a 256 dist/spec-snapshot/manifest.json` — snapshot identity.
- **Open questions / downstream gaps:**
  - P08 stable `1.0.0` is blocked on adoption by all three repositories. The
    protocol repository must not cut it on their behalf.
  - The known downstream baseline gaps in `docs/adoption.md` must be fixed in
    their own sessions. In particular, do not vendor only `openapi/`,
    `asyncapi/`, `schemas/`, and `fixtures/`; vendor `manifest.json` and docs.
  - The media RC validation criteria in `docs/media.md` section 6.1 require a
    real Pion v4 / webrtc-rs 0.21 interop run before stable.
  - Do downstream repositories want committed generated types? Current decision
    is generation on demand; revisit only if they ask.
  - Should GitHub Actions be pinned to commit SHAs? Not a release blocker.
  - `spec-v1.0.0-rc.1` is the first tag downstream should vendor. If a real
    contract defect appears, cut `1.0.0-rc.2` and restart the adoption gate.
  - Flock federation, cross-flock search, cross-flock moderation, video/screen
    as a first-release requirement, TURN region policy, and a flock audit
    endpoint remain out of scope for v1.

## Current state

| Item | State |
|---|---|
| Git repository | `main`, P07 hand-off commit, pushed to `origin` |
| Spec version | `1.0.0-rc.1` |
| Release tag | `spec-v1.0.0-rc.1` (immutable; first vendorable snapshot) |
| Historical tag | `spec-v1.0.0-draft` (P01 fragment only) |
| OpenAPI nest spec | v1 RC: 45 operations |
| OpenAPI flock spec | v1 RC: 12 operations |
| AsyncAPI gateway spec | v1 RC: HELLO, IDENTIFY, READY, HEARTBEAT, VOICE_SIGNAL, DISPATCH, 22 events |
| JSON Schemas | 93: 6 common, 48 nest, 28 gateway, 11 flock |
| Fixtures | 193: 99 golden, 94 invalid |
| Generated types | 143 Go/Rust types in 6 files, on demand |
| Snapshot | 317 content files plus `manifest.json`; manifest SHA-256 `6a09762d8d20739209ea94e11756774616f0623ee31f21b0957972ccbc153a5b` |
| Validation | `make check`, `make codegen-check`, `make snapshot-check`, `make release-check` green |
| CI | check, contract, and codegen jobs |
| Current chunk | P07 complete |
| Next chunk | P08 stable release — blocked on downstream adoption |

## Session log

### 2026-12-08 — P07 release candidate
- Materialized `plans/07-release-candidate.md` and
  `plans/08-stable-release.md`; added P07/P08 to the PLAN chunk index.
- Added `docs/errors.md` and linked the REST, gateway, and media surfaces to
  it; removed the duplicate code tables.
- Added nine ADRs under `docs/adr/` with an index.
- Recorded the v1 decisions for key rotation, flock health checks, reports,
  presence, voice/video, mentions, attachments, reactions, registration, and
  federation/audit scope.
- Added `docs/adoption.md` and updated versioning, compatibility, README, and
  PLAN.
- Bumped all version sources to `1.0.0-rc.1`, promoted the changelog, and
  updated the snapshot builder to include `docs/adr/`.
- Published the immutable `spec-v1.0.0-rc.1` tag with a 317-file snapshot
  (manifest SHA-256
  `6a09762d8d20739209ea94e11756774616f0623ee31f21b0957972ccbc153a5b`).
- Commits: `4ee0ff8` (errors), `d4e9b72` (ADRs), `8397e5b` (decisions and
  adoption), `12c5091` (RC version bump), and the hand-off commit that carries
  the RC tag.
- Pushed `main` and `spec-v1.0.0-rc.1` to `origin`.
- P08 is blocked on downstream adoption.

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
