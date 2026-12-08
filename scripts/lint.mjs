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

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skipDirectories = new Set(['.git', 'node_modules', 'dist', 'coverage']);
const sourceExtensions = new Set([
  '.bash',
  '.cjs',
  '.go',
  '.js',
  '.lua',
  '.mjs',
  '.rs',
  '.sh',
  '.sql',
  '.ts',
  '.tsx',
  '.zsh',
]);
const sourceNames = new Set(['Dockerfile', 'Makefile']);

const problems = [];
const counts = { yaml: 0, json: 0, markdown: 0, headers: 0 };

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirectories.has(entry.name)) {
        files.push(...(await walk(fullPath)));
      }
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function isSourceFile(file) {
  return sourceExtensions.has(path.extname(file)) || sourceNames.has(path.basename(file));
}

function checkHeader(file, relative, text) {
  const withoutShebang = text.replace(/^#![^\n]*\n/, '');
  const prefix = withoutShebang.slice(0, 2000);
  const hasTitle = /Huginn (Protocol|Nest|Flock|Client)/.test(prefix);
  const hasCopyright = /Copyright \(C\) 2026 Artemii Fedotov \(n45037\)/.test(prefix);
  const hasAgpl = /GNU Affero General Public License/.test(prefix);

  if (!hasTitle || !hasCopyright || !hasAgpl) {
    problems.push(`${relative}: missing or incomplete AGPL-3.0-or-later header`);
    return;
  }
  counts.headers += 1;
}

async function checkMarkdownLinks(file, relative, text) {
  const linkPattern = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = linkPattern.exec(text)) !== null) {
    let target = match[1].trim();
    if (target.startsWith('<') && target.includes('>')) {
      target = target.slice(1, target.indexOf('>'));
    }
    target = target.split(/\s+/)[0];
    if (!target || target.startsWith('#')) {
      continue;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      continue;
    }

    const withoutFragment = target.split('#')[0].split('?')[0];
    if (!withoutFragment) {
      continue;
    }

    let decoded = withoutFragment;
    try {
      decoded = decodeURIComponent(withoutFragment);
    } catch {
      problems.push(`${relative}: invalid percent-encoding in link ${target}`);
      continue;
    }

    const resolved = path.resolve(path.dirname(file), decoded);
    try {
      await stat(resolved);
    } catch {
      problems.push(`${relative}: broken relative link ${target}`);
    }
  }
}

const files = await walk(root);

for (const file of files) {
  const relative = path.relative(root, file);
  const extension = path.extname(file);

  if (extension === '.json') {
    try {
      JSON.parse(await readFile(file, 'utf8'));
      counts.json += 1;
    } catch (error) {
      problems.push(`${relative}: invalid JSON (${error.message})`);
    }
  } else if (extension === '.yaml' || extension === '.yml') {
    try {
      YAML.parse(await readFile(file, 'utf8'));
      counts.yaml += 1;
    } catch (error) {
      problems.push(`${relative}: invalid YAML (${error.message})`);
    }
  } else if (extension === '.md') {
    const text = await readFile(file, 'utf8');
    counts.markdown += 1;
    await checkMarkdownLinks(file, relative, text);
  }

  if (isSourceFile(file)) {
    checkHeader(file, relative, await readFile(file, 'utf8'));
  }
}

const specVersion = (await readFile(path.join(root, 'SPEC_VERSION'), 'utf8')).trim();
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(specVersion)) {
  problems.push(`SPEC_VERSION: invalid spec version ${JSON.stringify(specVersion)}`);
}

const versionSources = [
  ['openapi/nest.v1.yaml', YAML.parse(await readFile(path.join(root, 'openapi/nest.v1.yaml'), 'utf8'))?.info?.version],
  ['openapi/flock.v1.yaml', YAML.parse(await readFile(path.join(root, 'openapi/flock.v1.yaml'), 'utf8'))?.info?.version],
  ['asyncapi/gateway.v1.yaml', YAML.parse(await readFile(path.join(root, 'asyncapi/gateway.v1.yaml'), 'utf8'))?.info?.version],
  ['fixtures/golden/nest/well-known.json', JSON.parse(await readFile(path.join(root, 'fixtures/golden/nest/well-known.json'), 'utf8'))?.spec_version],
  ['fixtures/golden/flock/well-known.json', JSON.parse(await readFile(path.join(root, 'fixtures/golden/flock/well-known.json'), 'utf8'))?.spec_version],
];

for (const [source, version] of versionSources) {
  if (version !== specVersion) {
    problems.push(`${source}: version ${JSON.stringify(version)} does not match SPEC_VERSION ${specVersion}`);
  }
}

if (problems.length > 0) {
  console.error(`Lint failed (${problems.length} problem(s)):`);
  for (const problem of problems) {
    console.error(`- ${problem}`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Lint passed: ${counts.yaml} YAML, ${counts.json} JSON, ${counts.markdown} Markdown, ` +
      `${counts.headers} source headers, spec ${specVersion}.`,
  );
}
