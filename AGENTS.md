# AGENTS.md — Huginn Protocol

## Mission

Own the normative wire contract for Huginn. This repository defines the REST API, WebSocket gateway, media signaling, JSON Schemas, fixtures, and compatibility rules that `huginn-nest`, `huginn-client`, and `huginn-flock` implement.

If this repository and an implementation disagree, this repository wins. Implementations vendor a pinned snapshot and record its version in `SPEC_VERSION`.

## Repository boundary

This repo owns:

- OpenAPI documents for the nest and flock APIs.
- AsyncAPI document for the gateway.
- JSON Schema definitions and shared types.
- Golden and negative fixtures.
- Protocol conventions, versioning, compatibility, and deprecation policy.
- Codegen and contract-test tooling.

This repo does **not** own:

- Server, client, or flock implementation code.
- UI, deployment, packaging, or operations.
- A specific language's types as the source of truth.
- Private or undocumented extensions.

## Read order (every session)

1. `AGENTS.md`
2. `docs/PLAN.md`
3. `docs/PROGRESS.md` — read the **Hand-off** section first
4. `plans/<current-chunk>.md`

Do not read every file or all chunk files. Read only what the current chunk references.

## Hard rules

- Work **one chunk at a time**. A chunk has 3–5 tasks. Stop at the chunk boundary even if there is time left.
- Update the task checkboxes in the current chunk file as you complete them.
- Update `docs/PROGRESS.md` before ending every session, including a complete hand-off note.
- Do not start the next chunk.
- If the current chunk file does not exist, create it from the chunk index in `docs/PLAN.md` before writing spec changes.
- API v1 is additive-only. Never remove or rename a v1 field, opcode, or event. Breaking changes require v2.
- Every schema change needs a fixture, a changelog entry, and a compatibility note.
- Unknown fields and unknown events must be ignorable by clients.
- Do not change a published spec tag. Publish a new tag.
- No implementation code in this repo except validation, codegen, and fixture tooling.
- Example keys and tokens must be clearly marked test-only. Never commit real secrets.
- Every source file must start with the AGPL-3.0-or-later header defined in **License headers**. A file without the header is not done.
- Run `make check` before claiming a task is done.
- Commit after each task with a conventional commit message.
- If `.git` does not exist, initialize it in P01 and make the initial commit.

## Session protocol

1. Read the four files in the read order.
2. Check `docs/PROGRESS.md` for the exact next task and known traps.
3. Run `make check` to establish a green baseline.
4. Work tasks in order, checking boxes and committing after each task.
5. Stop at the chunk boundary.
6. Update `docs/PROGRESS.md` with status, what works, what is broken, next task, traps, and commands.
7. Push the branch if a remote exists.

## Commands

These commands are the maintained repository workflows.

```bash
make lint            # lint YAML, JSON, Markdown links, headers, and versions
make validate        # validate OpenAPI and AsyncAPI documents
make fixtures        # run the fixture contract tests
make check           # lint + validate + fixtures
make codegen         # generate Go and Rust types into dist/codegen/
make codegen-check   # verify deterministic output, compile, run fixture tests
make snapshot        # build dist/spec-snapshot/ with a SHA-256 manifest
make snapshot-check  # build and verify the snapshot with the contract runner
make contract-check  # verify a vendored spec via SPEC_DIR=<path>
make release-check   # verify versions, changelog, and tag availability
make release         # tag the current spec version (manual, after review)
```

## License headers

Every source file must begin with the AGPL-3.0-or-later header below. It is the
notice described by `LICENSE`; the license file contains the project notice and
the terms and conditions, without the how-to-apply appendix.

```text
Huginn Protocol — the normative, versioned wire contract for the Huginn network.
Copyright (C) 2026 Artemii Fedotov (n45037)

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published
by the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
```

Use the file's comment syntax: `//` for Go and Rust, `--` for SQL and Lua, and
`#` for shell scripts, Makefiles, and Dockerfiles. Put a shebang first when one
exists. Leave one blank line between the header and the first package comment
or code.

Scope: Go, Rust, SQL, shell, Makefile, Dockerfile, Lua, and any future source
language. Markdown, TOML, YAML, JSON, and compose files are exempt, as are
vendored or generated files that keep an upstream header. In a Dockerfile, keep
the `# syntax=...` parser directive on the first line and place the header after
it.

Rules:

- New files are not complete until the header is present.
- Keep the first line accurate for this repository; never change the copyright line.
- Never remove, shorten, or replace the header.
- If a generated or vendored file cannot carry the header, record the exception in `docs/PROGRESS.md`.

## Definition of done

A task is done only when:

- The spec, schema, or fixture is updated.
- `make check` is green.
- Every new or modified source file carries the AGPL header from **License headers**.
- The changelog and compatibility notes are updated if behavior changed.
- The chunk checkbox is checked.
- The commit is made with a conventional message.
- `docs/PROGRESS.md` is updated before the session ends.

## Architecture map (intended)

```text
protocol/
  AGENTS.md
  README.md
  LICENSE
  CHANGELOG.md
  SPEC_VERSION
  docs/
    PLAN.md
    PROGRESS.md
    conventions.md
    versioning.md
    compatibility.md
    gateway.md
    media.md
    errors.md
    adr/
  plans/
    01-spec-foundation.md
    ...
  openapi/
    nest.v1.yaml
    flock.v1.yaml
  asyncapi/
    gateway.v1.yaml
  schemas/
    common/
    nest/
    flock/
    gateway/
  fixtures/
    golden/
    invalid/
  scripts/
```

Rules:

- `openapi/` and `asyncapi/` are the entry points; shared shapes live in `schemas/`.
- `fixtures/golden/` contains valid examples; `fixtures/invalid/` contains examples that must fail.
- Every endpoint, opcode, and event has at least one golden fixture.
- Docs explain semantics; schemas define the bytes. Do not let them drift.
- Codegen output is not committed unless a downstream repo asks for a generated snapshot.

## Cross-repo contracts

- `huginn-nest`, `huginn-client`, and `huginn-flock` vendor a pinned snapshot in `spec/` and record `SPEC_VERSION`.
- Protocol changes start here, then land downstream in this order: nest and flock, then client.
- Do not change wire behavior in a downstream-only session; stop and record the gap.
- The compatibility matrix in `docs/compatibility.md` is updated with every release.
- A released spec tag is immutable.

## Security rules

- Treat every example as public. Never put real tokens, keys, or private data in fixtures.
- Authentication, signature, and canonicalization rules must be unambiguous.
- Document replay protection, token rotation, and rate-limit behavior.
- Document SSRF and upload constraints for implementations.
- Do not weaken a security requirement to make an example simpler.

## Hand-off note requirements

`docs/PROGRESS.md` must contain:

- Last session date and agent.
- Current chunk and exact next task.
- Validation status.
- What is complete.
- What is missing or inconsistent.
- Traps, tooling quirks, and commands that matter.
- Open questions or downstream gaps.

The hand-off is written for an agent with no memory of the previous session. If it would not be enough to continue, it is not complete.

## What not to do

- Do not add implementation code or a server.
- Do not make a breaking v1 change.
- Do not edit a released tag.
- Do not add a schema without a fixture.
- Do not document behavior that the schema does not enforce.
- Do not work on multiple chunks in one session.
- Do not add or edit a source file without the AGPL header.
