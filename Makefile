# Huginn Protocol — the normative, versioned wire contract for the Huginn network.
# Copyright (C) 2026 Artemii Fedotov (n45037)
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published
# by the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.

SHELL := /bin/sh
NODE ?= node
NPM ?= npm

.PHONY: install lint validate fixtures check codegen codegen-check snapshot snapshot-check contract-check release-check release

node_modules/.stamp: package.json package-lock.json
	$(NPM) ci --no-audit --no-fund
	@touch node_modules/.stamp

install: node_modules/.stamp

lint: node_modules/.stamp
	$(NODE) scripts/lint.mjs

validate: node_modules/.stamp
	$(NPM) run validate

fixtures: node_modules/.stamp
	$(NODE) scripts/validate-fixtures.mjs

check: lint validate fixtures

codegen: node_modules/.stamp
	$(NODE) scripts/codegen.mjs

codegen-check: codegen
	$(NODE) scripts/codegen.mjs --check
	cd dist/codegen/go && go build ./...
	cd dist/codegen/rust && cargo test --quiet

snapshot: node_modules/.stamp
	$(NODE) scripts/snapshot.mjs

snapshot-check: snapshot
	$(NODE) scripts/contract-check.mjs --spec dist/spec-snapshot

contract-check: node_modules/.stamp
	@if [ -z "$(SPEC_DIR)" ]; then \
		echo "contract-check: set SPEC_DIR to a vendored specification directory" >&2; \
		exit 1; \
	fi
	$(NODE) scripts/contract-check.mjs --spec "$(SPEC_DIR)"

release-check: node_modules/.stamp
	$(NODE) scripts/release-check.mjs

release: check release-check
	@version="$$(cat SPEC_VERSION)"; \
	tag="spec-v$$version"; \
	if git rev-parse -q --verify "refs/tags/$$tag" >/dev/null; then \
		echo "release: tag $$tag already exists; published tags are immutable" >&2; \
		exit 1; \
	fi; \
	if [ -n "$$(git status --porcelain)" ]; then \
		echo "release: working tree is not clean" >&2; \
		exit 1; \
	fi; \
	git tag -a "$$tag" -m "Huginn protocol spec $$version"; \
	echo "release: created $$tag"
