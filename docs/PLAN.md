# PLAN.md — Huginn Protocol

Status: P01–P06 complete; P07 release candidate in progress; P08 stable release blocked on downstream adoption
Updated: 2026-12-08
Repository: `huginn-protocol`

## 1. Vision

Own one normative, versioned, machine-readable wire contract for Huginn, so four independent repositories can evolve without breaking each other or old clients.

The protocol must:

- Describe every REST endpoint, WebSocket opcode, event, and media signal.
- Be specific enough to implement from, but not prescribe implementation details.
- Make additive evolution the default and breaking changes explicit.
- Ship fixtures that every implementation runs in CI.
- Keep old clients and unupdated nests working with roughly the same responses.

## 2. Non-goals

- Server, client, or flock implementation.
- UI, deployment, or packaging.
- A specific language's types as the source of truth.
- Private extensions that are not documented.
- Runtime services or hosted infrastructure.

## 3. Repository structure

```text
protocol/
  openapi/nest.v1.yaml
  openapi/flock.v1.yaml
  asyncapi/gateway.v1.yaml
  schemas/
    common/
    nest/
    flock/
    gateway/
  fixtures/
    golden/
    invalid/
  docs/
    conventions.md
    versioning.md
    compatibility.md
    gateway.md
    events.md
    media.md
    flock.md
    errors.md
    versioning.md
    codegen.md
    contracts.md
    adoption.md
    adr/
  plans/
  scripts/
  CHANGELOG.md
  SPEC_VERSION
```

## 4. Conventions

- **IDs:** ULID with type prefixes (`usr_`, `msg_`, `chn_`, `rm_`, `nst_`, `inv_`, `att_`, `role_`). IDs are opaque to clients.
- **Timestamps:** RFC 3339 in UTC with millisecond precision.
- **Pagination:** cursor-based; cursors are opaque. Messages support `before`, `after`, and `around`.
- **Errors:** one envelope: `{ "error": { "code", "message", "details", "request_id" } }`.
- **Auth:** `Authorization: Bearer <access_token>` for REST and the gateway IDENTIFY payload. Challenge signing uses Ed25519 over a canonical byte string.
- **Idempotency:** message create carries a client `nonce`; the server dedupes per author.
- **Versioning:** `/api/v1` in the URL; gateway version negotiated in HELLO/IDENTIFY; well-known documents advertise API versions, gateway versions, and feature flags.
- **Unknown data:** clients ignore unknown fields and events. Servers ignore unknown optional request fields where safe.
- **Rate limits:** documented headers and a `429` error with `retry_after`.

## 5. Versioning and compatibility

- Spec versions use `spec-vMAJOR.MINOR.PATCH`.
- v1 is additive-only.
- Breaking changes require v2 and a migration guide.
- Deprecations get at least two minor releases and twelve months.
- `docs/compatibility.md` tracks which client/nest/flock versions implement which spec version.
- `docs/versioning.md` defines versions, tags, changelog, deprecation, and the release checklist.
- Every schema has golden and negative fixtures; downstream CI runs them.
- Released tags are immutable; `make release-check` gates a release.

## 6. Chunk index

| Chunk | Status | File |
|---|---|---|
| P01 Spec foundation | complete | `plans/01-spec-foundation.md` |
| P02 Auth and nest API | complete | `plans/02-auth-nest.md` |
| P03 Gateway | complete | `plans/03-gateway.md` |
| P04 Media signaling | complete | `plans/04-media.md` |
| P05 Flock API | complete | `plans/05-flock.md` |
| P06 Compatibility harness | complete | `plans/06-compatibility.md` |
| P07 Release candidate | in progress | `plans/07-release-candidate.md` |
| P08 Stable release | blocked on downstream adoption | `plans/08-stable-release.md` |

Each chunk has 3–5 tasks and must fit in one session. See `AGENTS.md` for the stop rule. P06 ended the master-plan protocol section. P07 and P08 extend it with the release review and the stable release gate; P08 starts only after `huginn-nest`, `huginn-flock`, and `huginn-client` vendor the RC and pass the contract check.

## 7. Cross-repo contracts

- `huginn-nest` vendors `spec/` and implements the nest OpenAPI + gateway.
- `huginn-client` vendors `spec/` and implements the client side of both.
- `huginn-flock` vendors `spec/` and implements the flock OpenAPI.
- Protocol changes start here, then land in nest/flock, then client.
- Downstream repos must not invent endpoints, opcodes, fields, or events.
- Direct nest connections and invites must work without a flock.

## 8. Risks

| Risk | Mitigation |
|---|---|
| Spec drift across four repos | Vendored snapshots, fixtures, contract tests, compatibility matrix |
| Over-specification blocks implementation | Specify bytes and semantics, not internals |
| Fixture rot | Fixtures are part of `make check`; every schema change needs one |
| Codegen mismatch | Generated types are checked against fixtures in P06 |
| Breaking-change pressure | Additive-only v1; v2 requires a migration guide and a new tag |
| Security ambiguity | Canonical signing bytes, replay rules, token rotation, SSRF and upload constraints documented |
| Published tag edited | Tags are immutable; publish a new version |

## 9. Decisions and ADRs

Create ADRs in `docs/adr/` for:

- REST + WebSocket + JSON as the wire model.
- OpenAPI 3.1, AsyncAPI 3, and JSON Schema 2020-12.
- ULID IDs and type prefixes.
- Ed25519 challenge-response and token rotation.
- Cursor pagination and message `before`/`after`/`around`.
- Gateway sequence numbers, heartbeat, and resume.
- Error envelope and request IDs.
- Compatibility and deprecation policy.
- REST voice session state plus `VOICE_SIGNAL` signaling, with no `VOICE_STATE` opcode.

## 10. Current state

- P01 is complete: conventions, nest OpenAPI, gateway AsyncAPI, schemas,
  fixtures, validation tooling, CI, and the `spec-v1.0.0-draft` tag.
- P02 is complete: explicit registration, users, permissions, roles, members,
  nest settings, retention, rooms, channels, messages, embeds, reactions, and
  attachments, with fixtures and docs.
- P03 is complete: the `docs/events.md` catalog, 22 complete-dispatch event
  schemas, `READY.session_id`, AsyncAPI event messages, fixtures, and the
  retained P01 resume/heartbeat flow.
- P04 is complete: `docs/media.md`, the voice session REST contract and
  schemas, the `VOICE_SIGNAL` gateway operation and schema, `MUTE_MEMBERS` and
  `DEAFEN_MEMBERS`, `voice_unavailable`, and the media feature flags.
- P05 is complete: `docs/flock.md`, the flock well-known document, the shared
  `SoftwareInfo` schema, the signed registration/update/delete contract, listing
  search and detail, public reports, admin moderation, the `verification_failed`
  error, the `rpt_` ID prefix, and the additive nest well-known fields
  `public_key`, `tags`, and `software`.
- P06 is complete: `docs/versioning.md`, `docs/codegen.md`, `docs/contracts.md`,
  the release-check gate, generated Go and Rust wire types with a golden-fixture
  conformance test, deterministic snapshots with SHA-256 manifests, the
  contract runner, and CI jobs for snapshots and codegen.
- P07 is in progress: the consolidated error catalog, the nine ADRs, the v1
  decision record, the adoption guide, and the `1.0.0-rc.1` release candidate.
- The `spec-v1.0.0-draft` tag remains a P01 snapshot. `SPEC_VERSION` is now
  `1.0.0-rc.1`, and the immutable RC tag is created after the final checks.
- No downstream snapshot exists yet. Downstream repositories should vendor the
  `1.0.0-rc.1` snapshot, not the P01 tag or an intermediate commit.
- Stable `1.0.0` is blocked on the P08 adoption gate: all three implementations
  vendor the RC snapshot and pass the contract check.
- `docs/errors.md` and `docs/adr/` are complete. No planned documentation gap
  remains; any future gap is implementation feedback and starts a new chunk.
