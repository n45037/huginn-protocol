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

import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(root, 'dist', 'spec-snapshot');
const contractDirectories = ['openapi', 'asyncapi', 'schemas', 'fixtures'];
const contractRootFiles = ['SPEC_VERSION', 'CHANGELOG.md', 'LICENSE'];
const excludedDocs = new Set(['PLAN.md', 'PROGRESS.md']);

async function walk(directory, relativeBase) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const fullPath = path.join(directory, entry.name);
    const relative = path.join(relativeBase, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath, relative)));
    } else if (entry.isFile() && entry.name !== '.DS_Store' && !entry.name.startsWith('.')) {
      files.push(relative);
    }
  }
  return files;
}

const sourceFiles = [];
for (const file of contractRootFiles) {
  sourceFiles.push(file);
}
for (const directory of contractDirectories) {
  for (const file of await walk(path.join(root, directory), directory)) {
    sourceFiles.push(file);
  }
}
for (const entry of (await readdir(path.join(root, 'docs'), { withFileTypes: true })).sort((a, b) =>
  a.name.localeCompare(b.name),
)) {
  if (
    entry.isFile() &&
    entry.name.endsWith('.md') &&
    !excludedDocs.has(entry.name) &&
    !entry.name.startsWith('.')
  ) {
    sourceFiles.push(path.join('docs', entry.name));
  }
}
sourceFiles.sort();

const manifestFiles = {};
const contents = new Map();
for (const relative of sourceFiles) {
  const content = await readFile(path.join(root, relative));
  contents.set(relative, content);
  manifestFiles[relative] = createHash('sha256').update(content).digest('hex');
}

const specVersion = (await readFile(path.join(root, 'SPEC_VERSION'), 'utf8')).trim();
const manifest = {
  name: 'huginn-protocol-spec',
  format: 1,
  spec_version: specVersion,
  generator: 'scripts/snapshot.mjs',
  files: manifestFiles,
};

await rm(outputRoot, { recursive: true, force: true });
for (const [relative, content] of contents) {
  const target = path.join(outputRoot, relative);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}
await writeFile(path.join(outputRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  `Snapshot written to ${path.relative(root, outputRoot)}: ${contents.size} files, spec ${specVersion}.`,
);
