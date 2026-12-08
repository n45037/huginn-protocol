# P06 — Compatibility harness

Status: complete
Goal: make downstream integration mechanically checkable. Define the spec
release and versioning policy, generate Go and Rust wire types from the JSON
Schemas, provide a deterministic vendored-snapshot builder and a contract
runner that verifies any snapshot, update the compatibility matrix, and run the
whole harness in CI.
Prerequisites: P05 complete. `make check` green.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`,
`docs/conventions.md`, `docs/compatibility.md`, this file.

## Scope decisions

- Codegen is a build artifact, not a committed source of truth. The generator
  reads every schema under `schemas/` and writes Go and Rust types under
  `dist/codegen/`, which is gitignored. Implementations may consume the output
  or run the generator themselves; the JSON Schema remains normative.
- Generated types are structural: required and optional objects, nullable
  unions, arrays, maps, references, and `allOf` composition. Validation
  keywords (`pattern`, `minLength`, `enum`, `const`, `if`/`then`) stay in the
  schema. String enums map to strings so additive values remain representable.
- Unsupported schema constructs fail codegen loudly instead of silently
  producing a wrong type. The only current `oneOf` is an object-or-null ICE
  candidate and is handled; constraint-only `anyOf` and `if`/`then` are ignored
  for shape.
- The generated Go package is `huginnwire`; the generated Rust crate is
  `huginn-wire` and uses `serde`. Both are emitted from one deterministic
  generator and compiled by `make codegen-check`.
- A spec snapshot is a directory, not an archive: `dist/spec-snapshot/`
  contains the contract files plus `manifest.json` with `spec_version` and a
  SHA-256 for every file. Directory snapshots are deterministic on macOS and
  Linux and avoid tar/gzip flag differences.
- `scripts/contract-check.mjs` runs against the repository, a built snapshot, or
  a downstream `spec/` checkout. When a manifest is present it verifies the
  hashes before running the fixtures. A downstream repository can therefore
  prove that its vendored snapshot is unmodified and internally consistent.
- `scripts/lib/fixtures.mjs` holds the fixture engine shared by
  `validate-fixtures.mjs` and `contract-check.mjs`; `make fixtures` behavior is
  unchanged.
- Release checking is separate from tagging. `make release-check` is safe on a
  dirty tree and verifies the version sources, changelog, and tag name.
  `make release` additionally requires a clean tree and creates the immutable
  tag.
- CI keeps the existing `Check` workflow and adds codegen and contract jobs.
  Codegen compiles with Go and Rust; the contract job builds a snapshot and
  verifies it with the same runner downstream repositories use.
- `SPEC_VERSION` stays `1.0.0-draft`. No tag is created or moved in this chunk.

## Tasks (5 max)

- [x] **Task 1 — Versioning and release policy.** Materialize this chunk file.
  Add `docs/versioning.md` covering spec SemVer, draft and released versions,
  tag immutability, changelog rules, deprecation windows, breaking changes, and
  the downstream pinning flow. Add `scripts/release-check.mjs` and the
  `make release-check` target; wire it into `make release`. Update README and
  PLAN links.
- [x] **Task 2 — Generated Go and Rust wire types.** Add
  `scripts/codegen.mjs` and `docs/codegen.md`. Generate a Go package and a
  Rust crate from every schema into `dist/codegen/`, with a support matrix,
  deterministic output, and loud failures for unsupported constructs. Add
  `make codegen` and `make codegen-check`; the check compiles both outputs.
- [x] **Task 3 — Snapshot and contract runner.** Extract the fixture engine
  into `scripts/lib/fixtures.mjs`. Add `scripts/snapshot.mjs` and
  `scripts/contract-check.mjs` with `make snapshot`, `make snapshot-check`, and
  `make contract-check SPEC_DIR=...` targets. Add `docs/contracts.md` covering
  vendoring, pinning, hash verification, and downstream CI.
- [x] **Task 4 — Compatibility matrix and CI.** Update
  `docs/compatibility.md` with the implementation matrix and the contract-check
  status. Add CI jobs for codegen compilation and snapshot contract checking.
  Update the README command table and repository layout.
- [x] **Task 5 — Coverage, validation, and hand-off.** Run `make check`,
  `make codegen-check`, and `make snapshot-check`. Update `CHANGELOG.md`,
  `docs/PLAN.md`, `docs/PROGRESS.md`, and the chunk boxes. Commit and push.

## Acceptance criteria

- `docs/versioning.md` is the single release policy: versions, tags,
  changelog, deprecation, and downstream pinning.
- `make release-check` validates `SPEC_VERSION`, all five version sources, the
  changelog section, and tag absence without modifying the repository.
- `make release` refuses a dirty tree or an existing tag and creates
  `spec-v<SPEC_VERSION>` only after `make check` and `make release-check`.
- `make codegen` writes deterministic Go and Rust types for every schema under
  `schemas/`; running it twice produces byte-identical output.
- `make codegen-check` fails on a schema construct the generator cannot
  represent, and compiles the generated Go package and Rust crate.
- `make snapshot` writes `dist/spec-snapshot/` with `manifest.json` containing
  `spec_version` and a SHA-256 per file, with no timestamps or machine-specific
  paths.
- `make snapshot-check` verifies the snapshot hashes, version, schema
  coverage, and fixtures through the same runner used for downstream specs.
- `make contract-check SPEC_DIR=<path>` verifies a downstream `spec/` tree; it
  fails on a missing file, a hash mismatch, a version mismatch, an uncovered
  schema, or a fixture that validates in the wrong direction.
- CI runs `make check`, the snapshot contract check, and codegen compilation.
- `SPEC_VERSION` remains `1.0.0-draft`; no tag is created, moved, or deleted.
- `make check` stays green and no P01–P05 field, endpoint, event, or opcode is
  removed or renamed.

## Verification

- `make check`
- `make codegen && make codegen-check`
- `make snapshot && make snapshot-check`
- `node scripts/release-check.mjs`
- Run `make codegen` twice and compare `dist/codegen/` byte for byte
- `git diff --check` is clean
- Confirm every generated file that is a source file carries the AGPL header;
  generated output is exempt and recorded in `docs/PROGRESS.md`
- Confirm no real key, token, signature, or hostname is introduced

## Stop rule

P06 is the last materialized chunk. Do not invent P07. Update
`docs/PROGRESS.md` with a complete hand-off and stop; the next unit of work is
release review and downstream adoption.
