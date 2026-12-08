# Changelog

All notable changes to the Huginn protocol are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Spec versions use `MAJOR.MINOR.PATCH`; release tags use `spec-vMAJOR.MINOR.PATCH`.
A published tag is immutable.

## [Unreleased]

### Added

- Explicit registration contract: `POST /api/v1/auth/register`, the
  registration request schema, and the `registration_closed`, `invalid_invite`,
  `not_registered`, `already_registered`, and `username_taken` error codes.
- User profile and self-update schemas plus `GET/PATCH /api/v1/users/@me` and
  `GET /api/v1/users/{user_id}`.
- Permission bitfield schema and `docs/permissions.md`; role and member schemas
  with list, create, update, and delete endpoints for roles.
- Owner-only nest metadata update and retention status/update endpoints, with
  `docs/retention.md`.
- Room and channel schemas and CRUD endpoints, including filtered channel
  listing and room deletion conflict rules.
- Message, message-create, message-update, embed, attachment, reaction, and
  message-list schemas; channel message CRUD with `before`/`after`/`around`
  cursors; reaction add/remove; authenticated attachment upload and download.
- `docs/messages.md` defining idempotent sends, pagination, edits, deletes,
  mentions, embed validation, attachments, and reactions.
- Optional `limits` on the discovery document and nest info.
- Golden and negative fixtures for every new schema, including registration,
  role, member, room, channel, message, embed, attachment, reaction, and
  retention shapes.

### Changed

- `POST /api/v1/auth/verify` now authenticates an existing account only.
  Unknown public keys return `404 not_registered`; clients create the account
  once with `/api/v1/auth/register`. This is a draft-only refinement made before
  the first non-draft release; no released field, endpoint, or error code was
  removed or renamed.

### Compatibility

- P02 is additive to the v1 REST surface. `SPEC_VERSION` stays
  `1.0.0-draft`.
- The `spec-v1.0.0-draft` tag remains an immutable P01 snapshot. It does not
  include P02. A new tag is published after review when the draft is released.

## [1.0.0-draft] - 2026-12-08

### Added

- Repository skeleton: README, changelog, `SPEC_VERSION`, and validation
  tooling layout.
- `docs/conventions.md` defining IDs, timestamps, pagination, errors,
  authentication, idempotency, unknown-field handling, version negotiation,
  rate limits, and security requirements.
- Nest OpenAPI 3.1 skeleton covering the well-known document, Ed25519
  challenge/verify, token refresh, logout, and nest info.
- Common schemas for errors, timestamps, and feature flags; nest schemas for
  summaries, auth requests and responses, token pairs, users, and nest info.
- Golden and invalid fixtures for every schema added so far.
- `docs/compatibility.md` to track spec and implementation versions.
- Gateway AsyncAPI 3.1 document with HELLO, IDENTIFY, READY, HEARTBEAT, and
  DISPATCH, plus `docs/gateway.md` lifecycle, heartbeat, resume, and close-code
  rules.
- Gateway schemas and golden/invalid fixtures.
- Pinned validation toolchain: Ajv 2020-12 fixture runner, AsyncAPI parser,
  Redocly OpenAPI lint, repository linting, `make check`, and GitHub Actions.
