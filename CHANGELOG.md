# Changelog

All notable changes to the Huginn protocol are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Spec versions use `MAJOR.MINOR.PATCH`; release tags use `spec-vMAJOR.MINOR.PATCH`.
A published tag is immutable.

## [Unreleased]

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
