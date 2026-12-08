# P07 — Release candidate

Status: in progress
Goal: close every protocol-internal release blocker, decide the remaining v1
questions, and publish the immutable `1.0.0-rc.1` specification tag with a
verified snapshot. The stable `1.0.0` tag remains gated on downstream adoption
in P08.
Prerequisites: P06 complete. `make check`, `make codegen-check`, and
`make snapshot-check` green.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`,
`docs/conventions.md`, `docs/versioning.md`, `docs/compatibility.md`, this file.

## Scope decisions

- This chunk is protocol-repository work only. Do not edit `huginn-nest`,
  `huginn-flock`, or `huginn-client`.
- The release identifier is `1.0.0-rc.1`. It covers P02–P06 and the P07
  documentation and decision work. The old `spec-v1.0.0-draft` tag remains an
  immutable P01 snapshot.
- The stable `1.0.0` tag is **not** cut in this chunk. It is gated on all three
  implementations vendoring the RC snapshot and passing the contract check.
- Draft-breaking corrections are allowed before the RC when review finds a real
  defect. The RC is the first candidate a downstream repository should vendor.
- Generated Go/Rust types remain build artifacts under `dist/codegen/`; no
  generated code is committed.
- Every open question becomes an explicit v1 decision in the relevant document.
  Proof-dependent media behavior becomes an RC validation criterion, not a
  silent promise.
- The RC tag is immutable. A defect found during downstream adoption produces
  `1.0.0-rc.2`; `rc.1` is never moved.

## Tasks (5 max)

- [ ] **Task 1 — Error contract.** Add `docs/errors.md` as the canonical REST,
  gateway close-code, and media-signaling error catalog. Move the REST code
  table out of `docs/conventions.md`, the close-code table out of
  `docs/gateway.md`, and the `VOICE_SIGNAL` code table out of `docs/media.md`;
  link each surface to `docs/errors.md`. Include request IDs, rate limits,
  `Retry-After`, `details` shapes, unknown-code handling, and the rule that v1
  never removes or renames a code.
- [ ] **Task 2 — Architecture decision records.** Add nine ADRs under
  `docs/adr/` with an index: wire model; schema toolchain; ULID IDs and
  prefixes; Ed25519 identity and token rotation; cursor pagination; gateway
  sequence, heartbeat, and resume; error envelope and request IDs;
  compatibility and deprecation; voice session state plus `VOICE_SIGNAL`.
  Update `docs/PLAN.md` and `README.md` to link the ADR index.
- [ ] **Task 3 — v1 decisions and adoption guide.** Document the accepted v1
  defaults: flock paths and well-known metadata, nest identity key rotation,
  health-check thresholds and search visibility, report retention and admin
  scope, presence aggregation, voice/video scope, mentions, attachment URLs,
  reaction encoding, registration split, and federation/audit scope. Add
  `docs/adoption.md` with the downstream snapshot, manifest, and contract-check
  flow. Replace stale P01-only tag references.
- [ ] **Task 4 — Release candidate.** Bump `SPEC_VERSION` and all five version
  sources to `1.0.0-rc.1`. Promote the changelog, update the compatibility
  matrix and README status, and run `make check`, `make codegen-check`,
  `make snapshot-check`, and `make release-check`.
- [ ] **Task 5 — Tag, snapshot, and hand-off.** Build and record the snapshot
  hash, update `docs/PROGRESS.md` with the RC status and the stable-release
  gate, commit, create the annotated `spec-v1.0.0-rc.1` tag, push `main` and
  the tag, and stop at the P07 boundary. P08 is not started.

## Acceptance criteria

- `docs/errors.md` is the single catalog for REST errors, gateway close codes,
  and `VOICE_SIGNAL` error codes; the surface documents link to it.
- Nine ADRs exist with an index and consistent status, context, decision, and
  consequences sections.
- Every open question listed in the P06 hand-off has an explicit decision,
  a documented deferral, or an RC validation criterion.
- `docs/adoption.md` tells a downstream maintainer exactly which snapshot to
  vendor, what to record, how to run `contract-check`, and which baseline
  differences remain in the current downstream repositories.
- Stale statements that the working tree is untagged or P01-only are replaced
  with accurate RC wording.
- `SPEC_VERSION` and the nest OpenAPI, flock OpenAPI, gateway AsyncAPI, and both
  well-known fixtures all report `1.0.0-rc.1`.
- `make check`, `make codegen-check`, `make snapshot-check`, and
  `make release-check` pass before tagging.
- `spec-v1.0.0-rc.1` is annotated, points at the hand-off commit, and is pushed
  to `origin`.
- `docs/PROGRESS.md` records the snapshot hash, the tag, the stable gate, and
  the exact P08 prerequisites.
- No downstream repository is modified and no generated code is committed.

## Verification

- `make check`
- `make codegen-check`
- `make snapshot-check`
- `node scripts/release-check.mjs`
- `git diff --check`
- `git tag -n99 spec-v1.0.0-rc.1`
- `git status --short` is clean
- `node scripts/contract-check.mjs --spec dist/spec-snapshot`

## Stop rule

Stop at the P07 boundary. P08 is blocked on downstream adoption and starts in a
separate session only after the RC has been vendored and contract-checked.
