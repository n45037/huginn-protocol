# P08 — Stable release

Status: blocked on downstream adoption
Goal: publish the immutable `1.0.0` tag after all three implementations vendor
the `1.0.0-rc.1` snapshot, run the contract check in CI, and report no RC
defect that requires a schema or semantics change.
Prerequisites: P07 complete and pushed. `huginn-nest`, `huginn-flock`, and
`huginn-client` have vendored the RC snapshot and recorded its manifest hash
and source commit. Their contract checks pass.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`,
`docs/versioning.md`, `docs/compatibility.md`, `docs/adoption.md`, this file.

## Entry gate

Do not start P08 until the compatibility matrix shows:

- `huginn-nest`: RC snapshot, `SPEC_VERSION=1.0.0-rc.1`, contract check passing.
- `huginn-flock`: RC snapshot, `SPEC_VERSION=1.0.0-rc.1`, contract check
  passing.
- `huginn-client`: RC snapshot, `SPEC_VERSION=1.0.0-rc.1`, contract check
  passing, or an explicit documented exception approved by the maintainer.

If an implementation finds a real contract defect, do not proceed to `1.0.0`.
Fix the protocol, cut `1.0.0-rc.2`, and restart the adoption gate.

## Scope decisions

- P08 is protocol-repository work only; downstream fixes belong to their own
  sessions.
- Stable means the wire contract is frozen for v1. Additive changes after
  `1.0.0` require a minor version; breaking changes require v2.
- The `1.0.0-rc.1` tag and any `rc.2` tag are immutable.
- Generated types remain on demand.

## Tasks (5 max)

- [ ] **Task 1 — Adoption gate audit.** Verify the three downstream repositories
  vendor the RC snapshot, record the manifest hash and source commit, and run
  the contract check in CI. Update the implementation and snapshot matrices in
  `docs/compatibility.md`.
- [ ] **Task 2 — RC defect review.** Review every downstream gap report. Fix
  real protocol defects, or record accepted implementation guidance. If a wire
  change is required, cut `1.0.0-rc.2`, update the changelog and compatibility
  matrix, and return to the downstream adoption gate.
- [ ] **Task 3 — Stable version bump.** Set `SPEC_VERSION` and all five version
  sources to `1.0.0`. Promote the changelog, update the README and compatibility
  matrix, and remove RC-only wording.
- [ ] **Task 4 — Release validation.** Run `make check`, `make codegen-check`,
  `make snapshot-check`, and `make release-check`. Confirm the working tree is
  clean.
- [ ] **Task 5 — Tag, snapshot, and hand-off.** Record the snapshot hash, update
  `docs/PROGRESS.md`, commit, create the annotated `spec-v1.0.0` tag, push
  `main` and the tag, and mark the protocol release complete.

## Acceptance criteria

- All three downstream repositories are on the stable snapshot and their
  contract checks pass, or the compatibility matrix records an approved
  exception.
- No open wire question remains that would require a breaking v1 change.
- `SPEC_VERSION` and all five version sources report `1.0.0`.
- `make check`, `make codegen-check`, `make snapshot-check`, and
  `make release-check` pass.
- `spec-v1.0.0` is annotated, immutable, and pushed.
- `docs/PROGRESS.md` records the release, snapshot hash, downstream versions,
  and any deferred implementation guidance.

## Stop rule

P08 completes the v1 protocol release. Future wire changes start a new chunk and
follow the additive-only or v2 policy in `docs/versioning.md`.
