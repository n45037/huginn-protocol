# Huginn Protocol

The normative, versioned wire contract for the Huginn network. This repository
defines the REST API, WebSocket gateway, shared JSON Schemas, fixtures, and
compatibility rules that every Huginn implementation follows.

If this repository and an implementation disagree, this repository wins.

## Status

Release candidate `1.0.0-rc.1` (P01 foundation, P02 auth and nest API, P03
gateway events, P04 media signaling, P05 flock directory, P06 compatibility
tooling, and P07 release review). The contract is feature-complete for v1 and
ready for downstream adoption. v1 is additive-only: fields, opcodes, and events
are never removed or renamed within v1. The `spec-v1.0.0-draft` tag is a P01
snapshot; `spec-v1.0.0-rc.1` is the first vendorable release candidate. The
stable `1.0.0` tag is gated on all three implementations vendoring the RC and
passing the contract check.

## Contract surface

- Discovery, Ed25519 challenge-response authentication, registration, token
  rotation, and logout.
- Nest metadata, owner-only settings, and message retention.
- User profiles, roles, permission bitfields, and member lists.
- Rooms, channels, message pagination, edits, deletes, embeds, reactions, and
  authenticated attachments.
- The gateway lifecycle, dispatch envelope, and 22 concrete event types for
  messages, reactions, typing, retention, rooms, channels, members, roles,
  presence, and voice state.
- Voice sessions: join, roster, self-state, leave, moderator mute/deafen, ICE
  servers, Opus media policy, and `VOICE_SIGNAL` SDP/ICE signaling.
- The public flock directory: flock well-known document, Ed25519
  challenge/signature registration, listing update and delete, search and
  detail, abuse reports, and admin delist/relist moderation.

## Documentation

- [Protocol conventions](docs/conventions.md): IDs, timestamps, pagination,
  errors, authentication, idempotency, and version negotiation.
- [Errors](docs/errors.md): REST error envelope and catalog, gateway close
  codes, and `VOICE_SIGNAL` error codes.
- [Gateway](docs/gateway.md): WebSocket lifecycle, heartbeat, resume, and
  close codes.
- [Gateway events](docs/events.md): dispatch event catalog, sequencing,
  authorization, and per-event payload semantics.
- [Media](docs/media.md): voice sessions, `VOICE_SIGNAL`, SDP/ICE/DTLS
  profile, codec policy, permissions, and failure handling.
- [Flock](docs/flock.md): directory trust model, signed registration,
  well-known verification, SSRF rules, search, reports, and moderation.
- [Permissions](docs/permissions.md): role bitfield, resolution order, and
  endpoint requirements.
- [Messages](docs/messages.md): pagination, idempotent sends, edits, embeds,
  attachments, and reactions.
- [Retention](docs/retention.md): optional global message limit, eviction, and
  the owner-only API.
- [Compatibility](docs/compatibility.md): spec versions and downstream
  implementation status.
- [Versioning](docs/versioning.md): spec versions, release tags, changelog,
  deprecation, and the release checklist.
- [Codegen](docs/codegen.md): generated Go and Rust wire types, the supported
  schema subset, and the fixture conformance test.
- [Contracts](docs/contracts.md): spec snapshots, manifest hashes, and the
  downstream contract-check flow.
- [Adoption](docs/adoption.md): how the nest, flock, and client vendor the RC
  snapshot and join the stable-release gate.
- [Architecture decisions](docs/adr/README.md): the nine ADRs behind the v1
  wire model, identity, pagination, gateway, errors, compatibility, and media.
- [Plan](docs/PLAN.md): repository roadmap and chunk index.

## Repository layout

| Path | Purpose |
|---|---|
| `openapi/` | OpenAPI 3.1 documents for the nest and flock REST APIs |
| `asyncapi/` | AsyncAPI 3.1 document for the gateway |
| `schemas/` | Shared JSON Schema 2020-12 definitions |
| `fixtures/` | Golden and invalid examples used by contract tests |
| `docs/` | Conventions, compatibility, versioning, gateway lifecycle, events, media, flock, codegen, and contracts |
| `plans/` | Chunked implementation plan for this repository |
| `scripts/` | Validation, fixture, codegen, snapshot, contract, and release tooling |
| `dist/` | Generated code and snapshots (gitignored) |

## Prerequisites

- Node.js 22 or newer (Node 22 is used in CI)
- npm
- GNU Make
- Go and Cargo are required only for `make codegen-check`

Install the toolchain once, then run the full check:

```bash
npm ci
make check
```

`make check` runs linting, validates the OpenAPI and AsyncAPI documents, and
executes every fixture against its schema. The Makefile runs `npm ci`
automatically when dependencies are missing or out of date. CI runs `make
check`, `make snapshot-check`, and `make codegen-check` as separate jobs.

| Command | Purpose |
|---|---|
| `make install` | Install pinned tooling from `package-lock.json` |
| `make lint` | Parse YAML/JSON, check Markdown links, check license headers, check versions |
| `make validate` | Validate OpenAPI and AsyncAPI documents |
| `make fixtures` | Run fixture contract tests |
| `make check` | All of the above |
| `make codegen` | Generate Go and Rust wire types into `dist/codegen/` |
| `make codegen-check` | Verify deterministic output and compile both languages |
| `make snapshot` | Build a hash-manifested spec snapshot in `dist/spec-snapshot/` |
| `make snapshot-check` | Build and verify the snapshot with the contract runner |
| `make contract-check` | Verify a vendored spec with `SPEC_DIR=<path>` |
| `make release-check` | Verify versions, changelog, and tag availability |
| `make release` | Tag `SPEC_VERSION` after a reviewed, clean release |

## Downstream repositories

`huginn-nest`, `huginn-client`, and `huginn-flock` vendor a pinned snapshot of
this repository in `spec/` and record the spec version in `SPEC_VERSION`.
Protocol changes start here, then land in nest and flock, then in client.

Build a snapshot with `make snapshot`, or verify a vendored one with
`make contract-check SPEC_DIR=../nest/spec`. The contract check verifies the
manifest hashes, version sources, schema coverage, and every fixture. Generated
Go and Rust types are available from `make codegen` when an implementation
wants them; they are structural aids, not a replacement for the schemas. The
step-by-step downstream flow is in [Adoption](docs/adoption.md).

## Examples and secrets

Every key, token, signature, and hostname in fixtures and documentation is a
test-only value. Never commit real credentials or private data.

## License

AGPL-3.0-or-later. See `LICENSE`.
