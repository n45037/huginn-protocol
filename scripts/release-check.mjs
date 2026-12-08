#!/usr/bin/env node
// Huginn Protocol — the normative, versioned wire contract for the Huginn network.
// Copyright (C) 2026 Artemii Fedotov (n45037)
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published
// by the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requireClean = process.argv.includes('--require-clean');
const problems = [];

function parseJson(text, source) {
  try {
    return JSON.parse(text);
  } catch (error) {
    problems.push(`${source}: invalid JSON (${error.message})`);
    return null;
  }
}

function parseYaml(text, source) {
  try {
    return YAML.parse(text);
  } catch (error) {
    problems.push(`${source}: invalid YAML (${error.message})`);
    return null;
  }
}

const specVersion = (await readFile(path.join(root, 'SPEC_VERSION'), 'utf8')).trim();
const semverPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
if (!semverPattern.test(specVersion)) {
  problems.push(`SPEC_VERSION: ${JSON.stringify(specVersion)} is not a valid spec version`);
}
const isDraft = specVersion.includes('-');

const versionSources = [
  ['openapi/nest.v1.yaml', 'yaml', (document) => document?.info?.version],
  ['openapi/flock.v1.yaml', 'yaml', (document) => document?.info?.version],
  ['asyncapi/gateway.v1.yaml', 'yaml', (document) => document?.info?.version],
  ['fixtures/golden/nest/well-known.json', 'json', (document) => document?.spec_version],
  ['fixtures/golden/flock/well-known.json', 'json', (document) => document?.spec_version],
];

for (const [source, kind, read] of versionSources) {
  const text = await readFile(path.join(root, source), 'utf8');
  const document = kind === 'yaml' ? parseYaml(text, source) : parseJson(text, source);
  if (!document) {
    continue;
  }
  const version = read(document);
  if (version !== specVersion) {
    problems.push(
      `${source}: version ${JSON.stringify(version)} does not match SPEC_VERSION ${specVersion}`,
    );
  }
}

const changelog = await readFile(path.join(root, 'CHANGELOG.md'), 'utf8');
const escapedVersion = specVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
if (new RegExp(`^## \\[${escapedVersion}\\]`, 'm').test(changelog)) {
  // Released or explicitly staged version section.
} else if (isDraft && /^## \[Unreleased\]/m.test(changelog)) {
  // Drafts may accumulate under Unreleased until the release commit.
} else {
  problems.push(
    `CHANGELOG.md: no "## [${specVersion}]" section${isDraft ? ' and no "## [Unreleased]" section' : ''}`,
  );
}

let tags = [];
try {
  tags = execFileSync('git', ['tag', '-l'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .map((tag) => tag.trim())
    .filter(Boolean);
} catch (error) {
  problems.push(`git tag -l failed: ${error.message}`);
}

const releaseTag = `spec-v${specVersion}`;
if (tags.includes(releaseTag)) {
  problems.push(`tag ${releaseTag} already exists; published tags are immutable`);
}
const malformed = tags.filter((tag) => /^spec-v/.test(tag) && !/^spec-v\d+\.\d+\.\d+/.test(tag));
for (const tag of malformed) {
  problems.push(`tag ${tag} does not follow spec-vMAJOR.MINOR.PATCH`);
}

if (requireClean) {
  const status = execFileSync('git', ['status', '--porcelain'], {
    cwd: root,
    encoding: 'utf8',
  }).trim();
  if (status) {
    problems.push('working tree is not clean');
  }
}

if (problems.length > 0) {
  console.error(`Release check failed (${problems.length} problem(s)):`);
  for (const problem of problems) {
    console.error(`- ${problem}`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Release check passed: spec ${specVersion}, tag ${releaseTag} is available` +
      `${requireClean ? ', working tree clean' : ''}.`,
  );
}
