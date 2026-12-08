# Compatibility

Status: draft. This document tracks which spec versions exist and which
implementations vendor them. It is updated with every release.

## Spec versions

| Spec version | Status | Tag | Notes |
|---|---|---|---|
| `1.0.0-draft` | draft | `spec-v1.0.0-draft` | First contract draft: conventions, discovery, auth, nest info, gateway skeleton |

A draft may change between commits. Once a release tag is published, the tag is
immutable and v1 is additive-only.

## Implementation matrix

| Implementation | Repository | Vendored spec | REST v1 | Gateway v1 | Status |
|---|---|---|---|---|---|
| Huginn Nest | `huginn-nest` | none | no | no | not started |
| Huginn Client | `huginn-client` | none | no | no | not started |
| Huginn Flock | `huginn-flock` | none | no | no | not started |

`none` means the repository has not vendored a snapshot yet. Downstream
repositories record the exact value of `SPEC_VERSION` in their vendored `spec/`
directory.

## Compatibility rules

- v1 is additive-only. Fields, endpoints, opcodes, events, and error codes are
  never removed or renamed within v1.
- Unknown fields, response headers, error codes, and gateway events are
  ignored by clients.
- A breaking change requires a new major version and a migration guide.
- Deprecations receive at least two minor releases and twelve months of notice.
- Published tags are immutable. A correction ships as a new patch version.
- Adding a required request field, removing a field, changing a field type, or
  changing the meaning of an existing value is breaking.

## Verification

Downstream repositories vendor this repository under `spec/` and run the
fixtures from `fixtures/` in their own CI. The mapping from fixture to schema is
recorded in `fixtures/manifest.yaml`; `make fixtures` in this repository runs
the same checks.
