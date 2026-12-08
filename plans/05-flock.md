# P05 — Flock API

Status: in progress
Goal: define the v1 public flock directory contract: the flock well-known
document, the Ed25519 challenge/signature registration, update, and delete flow,
listing search and detail, abuse reports, and admin moderation, with schemas,
fixtures, OpenAPI validation, and docs.
Prerequisites: P04 complete. `make check` green.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`,
`docs/conventions.md`, `docs/compatibility.md`, this file.

## Scope decisions

- The flock is a public, replaceable directory. It is never in the message or
  media path, never authenticates users, and never becomes an authority for nest
  identity. Clients treat listings as discovery hints and verify the nest
  directly over TLS.
- Flock REST lives under `/api/v1`, matching the network REST convention. The
  master-plan `/v1` sketch is descriptive only. The flock well-known document is
  `GET /.well-known/huginn-flock.json`.
- Listing metadata is derived from the nest's
  `/.well-known/huginn` document, not supplied by the registration request. The
  signed action authorizes the action and the URL; it does not carry editable
  listing fields that a malicious flock could rewrite.
- The challenge request includes the canonical nest `url` so the flock can bind
  the signature to the exact URL. The master-plan canonical string is kept, but
  the URL becomes a required, bound field rather than an unauthenticated one.
- Registration verification is synchronous. A valid signed registration fetches
  the well-known document, verifies the signature key, `nest_id`, and URL, and
  returns `201` with a `listed` record. Failure returns `422
  verification_failed` and creates no record. Update keeps the previous listing
  on failure.
- Listing status is `listed`, `unreachable`, or `delisted`. Public list and
  detail return `listed` and `unreachable`; `delisted` is a `404` publicly and is
  visible only through the admin API. Health checks move `listed` and
  `unreachable` in both directions and never override `delisted`.
- Delete is idempotent: a valid signed delete returns `204` whether or not a
  record existed. A challenge and signature are still required.
- Admin endpoints use operator-issued bearer tokens, not nest access tokens. A
  nest token MUST NOT authorize a flock admin operation. Admin responses are not
  public.
- Reports are unauthenticated, rate-limited per source, and never expose
  reporter identity. Report IDs use the new `rpt_` prefix; reporter hashes stay
  server-side.
- The nest well-known document gains optional additive fields needed by the
  directory: `public_key`, `tags`, and `software`. `public_key` is required when
  `features.flock_registration` is true.
- v1 flocks are independent directories. Federation is out of scope and is
  advertised as false. Multi-flock clients are a client concern, not a flock
  wire feature.
- Verification MUST enforce the SSRF, redirect, size, and timeout constraints
  documented in `docs/flock.md`.
- No published tag is moved. `SPEC_VERSION` stays `1.0.0-draft`.

## Tasks (5 max)

- [x] **Task 1 — Flock architecture and well-known.** Materialize this chunk
  file. Add `docs/flock.md` covering trust, registration, verification, status,
  search, reports, admin, SSRF, and versioning. Add
  `schemas/flock/well-known.yaml`, the shared `schemas/common/software.yaml`,
  the additive nest well-known fields (`public_key`, `tags`, `software`), golden
  and invalid fixtures, and version-lint coverage for the flock well-known.
- [ ] **Task 2 — Signed registration contract.** Add the challenge request,
  challenge response, and signed-action schemas. Add
  `POST /api/v1/challenges`, `POST /api/v1/nests`, `PUT
  /api/v1/nests/{nest_id}`, and `DELETE /api/v1/nests/{nest_id}` to
  `openapi/flock.v1.yaml`, with fixtures and the canonical signing bytes.
- [ ] **Task 3 — Directory search and detail.** Add the listing schema and list
  response, `GET /api/v1/nests` with text, tag, feature, API-version, sort,
  limit, and cursor filters, and `GET /api/v1/nests/{nest_id}`, with fixtures
  and visibility rules.
- [ ] **Task 4 — Reports and admin moderation.** Add the report create request,
  report, report list, report update, and admin listing update schemas, the
  report and admin operations, the `verification_failed` error, the `rpt_` ID
  prefix, and fixtures. Document moderation and privacy rules.
- [ ] **Task 5 — Coverage, validation, compatibility, and hand-off.** Cover
  every new schema in `fixtures/manifest.yaml`, add negative fixtures, update
  `package.json` and the lint version checks for both OpenAPI documents,
  update `CHANGELOG.md`, `docs/compatibility.md`, `docs/PLAN.md`, `README.md`,
  and `docs/PROGRESS.md`, run `make check`, and commit.

## Acceptance criteria

- `GET /.well-known/huginn-flock.json` validates against the flock well-known
  schema and advertises `spec_version`, flock metadata, API versions and base
  URL, and features.
- `POST /api/v1/challenges` binds `nest_id`, `action`, canonical `url`, and
  `challenge`, and returns a 43-character base64url challenge valid for 300
  seconds and single use.
- The canonical flock signing bytes are exactly
  `huginn-flock-v1\n{action}\n{nest_id}\n{url}\n{challenge}\n{timestamp}` with
  no trailing newline. Signature and key encodings match the auth conventions.
- Register, update, and delete require a valid signature, a live challenge, and
  an action matching the endpoint. The path `nest_id` must equal the body
  `nest_id`.
- Registration and update fetch `{url}/.well-known/huginn` over HTTPS, require
  `nest.id`, `nest.public_url`, and `public_key` to match the signed envelope,
  and reject mismatches with `422 verification_failed`.
- Search supports `q`, repeated `tag`, repeated `feature`, `api_version`,
  `sort`, `limit`, and `cursor`. Cursors are opaque and pagination uses the
  common `PageInfo` envelope.
- Public listing and detail never expose delisted records. Reports and admin
  endpoints are not available without an operator admin token.
- Reports carry no reporter identity and use `rpt_` IDs.
- Every new schema has at least one golden fixture in
  `fixtures/manifest.yaml`; security-sensitive shapes have negative fixtures.
- `make check` validates both OpenAPI documents, all fixtures, and the version
  match. `SPEC_VERSION` remains `1.0.0-draft`.
- No published tag is moved and no P01–P04 field, endpoint, event, or opcode is
  removed or renamed.

## Verification

- `make check`
- `node scripts/validate-fixtures.mjs` reports every new schema covered
- `npm run validate:openapi` validates `openapi/flock.v1.yaml`
- `git diff --check` is clean
- Search for `/.well-known/huginn-nest.json`; the normative path is
  `/.well-known/huginn`
- Search for `/v1/challenges`; the normative paths are under `/api/v1`
- Confirm every fixture key, signature, token, and hostname is test-only

## Stop rule

Do not start P06. Update `docs/PROGRESS.md` with a complete hand-off and stop.
