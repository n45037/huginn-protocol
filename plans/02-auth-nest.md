# P02 — Auth and nest API

Status: in progress
Goal: complete the registration contract and define the users, roles, members, nest settings, rooms, channels, messages, embeds, reactions, and attachments that the nest REST API exposes, with fixtures and docs.
Prerequisites: P01 complete. `make check` green.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, `docs/conventions.md`, this file.

## Tasks (5 max)

- [ ] **Task 1 — Registration and auth contract.** Add the `auth/register` request and response schemas, the `POST /api/v1/auth/register` operation, explicit unknown-key behavior for `auth/verify`, and the new registration error codes. Add fixtures and document the flow in `docs/conventions.md`.
- [ ] **Task 2 — Identity and nest administration.** Add user profile and update schemas, the permission bitfield and `docs/permissions.md`, role and member schemas with list endpoints, nest update and retention schemas with `GET/PATCH /api/v1/nest/retention` and `PATCH /api/v1/nest`, and `docs/retention.md`.
- [ ] **Task 3 — Rooms and channels.** Add room and channel schemas, room and channel list envelopes, CRUD endpoints, and permission requirements. Update fixtures.
- [ ] **Task 4 — Messages and attachments.** Add message, message-create, message-update, embed, attachment, and reaction schemas; channel message CRUD and pagination; reaction endpoints; attachment upload and download contract. Update fixtures.
- [ ] **Task 5 — Fixtures, compatibility, and docs.** Add negative fixtures for security-sensitive shapes, ensure every schema is covered in `fixtures/manifest.yaml`, update `CHANGELOG.md`, `docs/compatibility.md`, `docs/PLAN.md`, and the README where the contract surface changed, then run `make check`.

## Acceptance criteria

- Every new endpoint has request and response schemas, documented permission requirements, and at least one golden fixture.
- Unknown keys, unknown event values, and additive enum growth remain compatible with v1.
- The registration flow is unambiguous: a new key registers once, then logs in through challenge/verify.
- Message pagination supports `before`, `after`, and `around`, and idempotency uses the documented `nonce`.
- Attachment upload limits and retention semantics are documented and do not conflict with `docs/conventions.md`.
- `make check` is green.
- `SPEC_VERSION` remains `1.0.0-draft`; no published tag is moved.

## Verification

- `make check`
- `node scripts/validate-fixtures.mjs` reports every new schema covered
- `git diff --check` is clean
- All new source files carry the AGPL header (none are expected in this chunk)

## Stop rule

Do not start P03. Update `docs/PROGRESS.md` with a complete hand-off and stop.
