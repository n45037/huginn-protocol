# P03 — Gateway

Status: not started
Goal: complete the v1 gateway event contract with concrete, fixture-backed dispatch schemas for message, reaction, typing, retention, room, channel, member, role, presence, and voice state, so nest and client can implement the same sequenced stream.
Prerequisites: P02 complete. `make check` green.
Read first: `AGENTS.md`, `docs/PLAN.md`, `docs/PROGRESS.md`, `docs/gateway.md`, `docs/conventions.md`, `docs/messages.md`, `docs/retention.md`, this file.

## Scope decisions

- The P01 lifecycle is normative: `HELLO` → `IDENTIFY` (with optional `resume_token`) → `READY` (`resumed` boolean) → `DISPATCH`/`HEARTBEAT`. Do **not** add the master-plan sketch opcodes `RESUME`, `RESUMED`, `HEARTBEAT_ACK`, or `INVALID_SESSION`; they would duplicate the shipped flow. Record the decision in `docs/gateway.md` and the changelog.
- Event names are lowercase dotted and namespaced: `message.create`, `reaction.add`, `messages.pruned`, and so on. The master-plan uppercase labels such as `MESSAGES_PRUNED` are descriptive, not wire values.
- `DISPATCH.d.data` stays an open object. Each known event gets its own schema that validates the complete dispatch envelope, and clients still ignore unknown event types.
- Every dispatch consumes a per-user sequence number, including typing, presence, and voice. Events are authorized when queued and again when replayed.
- P04 owns media signaling. P03 defines only the `voice.state` and `voice.speaking` dispatches; ICE/SDP payloads and the client `VOICE_SIGNAL` operation are P04.

## Tasks (5 max)

- [x] **Task 1 — Lifecycle and event catalog foundation.** Add `READY.session_id`, document the canonical opcode set and the decision not to add redundant resume opcodes, point `DISPATCH` at the event catalog, and add `docs/events.md` with envelope, sequencing, authorization, and event-name rules.
- [x] **Task 2 — Message, reaction, typing, and retention events.** Add complete-dispatch schemas and golden/invalid fixtures for `message.create`, `message.update`, `message.delete`, `reaction.add`, `reaction.remove`, `typing.start`, and `messages.pruned`. Document fan-out, self-events, the `messages.pruned` boundary, and stale typing.
- [ ] **Task 3 — Structure, member, presence, and voice events.** Add complete-dispatch schemas and golden/invalid fixtures for `room.*`, `channel.*`, `member.*`, `role.*`, `presence.update`, `voice.state`, and `voice.speaking`. Document audience, authorization, and leave semantics.
- [ ] **Task 4 — AsyncAPI and documentation.** Add the known event messages and operations to `asyncapi/gateway.v1.yaml`, update `docs/gateway.md`, `docs/messages.md`, and `docs/retention.md` to point at the catalog, and include realistic test-only examples.
- [ ] **Task 5 — Coverage, compatibility, and hand-off.** Cover every new schema in `fixtures/manifest.yaml`, add negative fixtures for malformed event names and payloads, update `CHANGELOG.md`, `docs/compatibility.md`, `docs/PLAN.md`, and `README.md` where the surface changed, run `make check`, and update `docs/PROGRESS.md`.

## Acceptance criteria

- Every event schema validates a complete `DISPATCH` message and has at least one golden fixture.
- Event names match exactly across `docs/events.md`, the AsyncAPI document, the schemas, and the fixtures.
- `message.create` and `message.update` carry the same `Message` object used by REST; they do not fork the representation.
- `messages.pruned` uses `{channel_id, before_message_id, deleted_count}`. A null `before_message_id` clears the channel cache; otherwise the boundary is the oldest surviving message after the batch.
- No P01 opcode or field is removed or renamed. `READY.session_id` is additive and opaque.
- Unknown event types, unknown fields, and unknown presence/voice values remain ignorable.
- `make check` is green, no published tag is moved, and `SPEC_VERSION` remains `1.0.0-draft`.
- Every new or modified source file carries the AGPL header (none are expected in this chunk).

## Verification

- `make check`
- `node scripts/validate-fixtures.mjs` reports every new schema covered
- `node scripts/validate-asyncapi.mjs` accepts the event messages and operations
- `git diff --check` is clean
- Search for uppercase wire event names such as `MESSAGES_PRUNED`; they may appear only as historical or descriptive prose, never as a `d.event` value.

## Stop rule

Do not start P04. Update `docs/PROGRESS.md` with a complete hand-off and stop.
