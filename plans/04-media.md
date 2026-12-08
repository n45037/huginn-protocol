# P04 — Media signaling

Status: not started
Goal: define the v1 voice join/leave REST contract, the `VOICE_SIGNAL` gateway
operation for SDP/ICE, ICE server and codec policy, and the media lifecycle
around the P03 `voice.state` and `voice.speaking` dispatches, with fixtures and
docs.
Prerequisites: P03 complete. `make check` green.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, `docs/gateway.md`,
`docs/events.md`, `docs/permissions.md`, `docs/conventions.md`, this file.

## Scope decisions

- Voice state changes are REST: `POST`, `PATCH`, and `DELETE` on
  `/api/v1/channels/{channel_id}/voice`, plus `GET` for the roster. The server
  fans out `voice.state` dispatches. Do **not** add a client `VOICE_STATE`
  gateway op; it would duplicate REST and the P03 dispatch. Record the decision
  in `docs/gateway.md` and `docs/media.md`.
- `VOICE_SIGNAL` is the only new gateway op. It carries SDP offers and answers,
  trickle ICE candidates, and server-only errors. It is not a dispatch, does not
  consume a sequence number, and is gated by the `media`/`voice` feature flags.
- Media is WebRTC: DTLS-SRTP over UDP with ICE-TCP fallback. The SFU forwards
  RTP without transcoding. SDP is opaque to the gateway schema; the SDP and ICE
  profile is normative in `docs/media.md`.
- v1 voice is Opus-only for audio. Video codecs and simulcast are defined for
  forward compatibility but remain gated by `features.video` and are out of
  scope for the first release.
- `voice.state` keeps its P03 fields and gains only optional additive fields:
  `voice_session_id`, `self_video`, and `self_stream`. The event still means
  roster state; `voice.speaking` remains advisory.
- A user has at most one voice session per nest in v1. Joining another channel
  moves the user. A new join invalidates the previous `voice_session_id`.
- `VOICE_SIGNAL` is additive but feature-gated: old servers do not advertise
  media, so old clients never send it. The gateway version stays `1`.
- No published tag is moved. `SPEC_VERSION` stays `1.0.0-draft`.

## Tasks (5 max)

- [x] **Task 1 — Media architecture and gateway signaling docs.** Materialize
  this chunk file. Add `docs/media.md` covering transport, join/update/leave/
  roster, signaling, SDP/ICE/codec policy, permissions, lifecycle, security, and
  test-only examples. Update `docs/gateway.md` with `VOICE_SIGNAL`, the
  no-`VOICE_STATE` decision, and signaling limits.
- [ ] **Task 2 — Voice REST contract and schemas.** Add
  `voice-join-request`, `voice-update-request`, `voice-moderation-request`,
  `voice-state`, `voice-session`, `voice-roster`, `ice-server`, and
  `voice-media-policy` schemas; add the voice operations and tag to
  `openapi/nest.v1.yaml`; add permission bits 12 and 13 and endpoint rules; add
  golden and invalid fixtures.
- [ ] **Task 3 — Gateway `VOICE_SIGNAL` operation.** Add
  `schemas/gateway/voice-signal.yaml` for offer, answer, ICE, and error
  payloads, golden and invalid fixtures, the AsyncAPI channel message plus send
  and receive operations, and update the voice section in `docs/events.md`.
- [ ] **Task 4 — Feature flags, errors, and cross-links.** Document
  `features.media`, `features.voice`, and `features.video`; add
  `voice_unavailable` to the error table; update the well-known and nest-info
  fixtures; update `docs/conventions.md`, `docs/permissions.md`, `README.md`,
  and `docs/PLAN.md`.
- [ ] **Task 5 — Coverage, compatibility, and hand-off.** Cover every new
  schema in `fixtures/manifest.yaml`, add negative fixtures for malformed
  sessions, signals, and codecs, update `CHANGELOG.md`,
  `docs/compatibility.md`, and `docs/PROGRESS.md`, run `make check`, and commit.

## Acceptance criteria

- `POST /api/v1/channels/{channel_id}/voice` returns a `VoiceSession` with
  `voice_session_id`, `ice_servers`, `media`, and the current `participants`;
  `GET` returns the roster; `PATCH` updates self state; `DELETE` is idempotent.
- `VOICE_SIGNAL` validates offer, answer, ICE, and server error payloads.
  Offers and answers require `negotiation_id` and `sdp`; ICE requires
  `candidate`; error requires `code`, `message`, and `fatal`.
- `voice.state` remains the P03 roster event and gains only optional fields.
  `voice.speaking` is unchanged.
- Opus is the mandatory v1 audio codec; the media policy advertises sample
  rate, channels, frame duration, bitrate, DTX, and FEC.
- ICE servers use `stun:`, `stuns:`, `turn:`, or `turns:` URLs; TURN entries
  require ephemeral username and credential.
- Unknown fields, codecs, and candidate fields remain ignorable where the
  schemas allow them. Unknown `VOICE_SIGNAL` types are rejected.
- `make check` is green, every new schema has a golden fixture, and
  `SPEC_VERSION` remains `1.0.0-draft`.
- No published tag is moved and no P03 field is removed or renamed.

## Verification

- `make check`
- `node scripts/validate-fixtures.mjs` reports every new schema covered
- `node scripts/validate-asyncapi.mjs` accepts the `VOICE_SIGNAL` message and
  operations
- `git diff --check` is clean
- Search for `VOICE_STATE` and confirm it appears only as a documented rejected
  or duplicate opcode, never as a wire op in a schema.

## Stop rule

Do not start P05. Update `docs/PROGRESS.md` with a complete hand-off and stop.
