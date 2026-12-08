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

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaRoot = path.join(root, 'schemas');
const manifestPath = path.join(root, 'fixtures', 'manifest.yaml');

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath)));
    } else if (entry.isFile() && /\.ya?ml$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const schemaUris = new Map();
for (const file of await listFiles(schemaRoot)) {
  const relative = path.relative(root, file);
  const schema = YAML.parse(await readFile(file, 'utf8'));
  const uri = pathToFileURL(file).href;
  ajv.addSchema(schema, uri);
  schemaUris.set(relative, uri);
}

const manifest = YAML.parse(await readFile(manifestPath, 'utf8'));
const failures = [];
const usedSchemas = new Set();
let goldenCount = 0;
let invalidCount = 0;

for (const group of manifest.fixtures ?? []) {
  const { schema: schemaPath } = group;
  const schemaUri = schemaUris.get(schemaPath);
  if (!schemaUri) {
    failures.push(`${manifestPath}: unknown schema ${schemaPath}`);
    continue;
  }
  usedSchemas.add(schemaPath);

  for (const [kind, files] of [
    ['golden', group.golden ?? []],
    ['invalid', group.invalid ?? []],
  ]) {
    for (const fixturePath of files) {
      const validate = ajv.getSchema(schemaUri);
      if (!validate) {
        failures.push(`${schemaPath}: schema did not compile`);
        continue;
      }

      let data;
      try {
        data = JSON.parse(await readFile(path.join(root, fixturePath), 'utf8'));
      } catch (error) {
        failures.push(`${fixturePath}: cannot read fixture (${error.message})`);
        continue;
      }

      const actual = validate(data);
      const expected = kind === 'golden';
      if (actual !== expected) {
        const detail = actual
          ? 'validated but must fail'
          : ajv.errorsText(validate.errors, { separator: '\n  ' });
        failures.push(
          `${fixturePath}: expected ${expected ? 'valid' : 'invalid'} against ${schemaPath}\n  ${detail}`,
        );
      }

      if (kind === 'golden') {
        goldenCount += 1;
      } else {
        invalidCount += 1;
      }
    }
  }
}

for (const schemaPath of schemaUris.keys()) {
  if (!usedSchemas.has(schemaPath)) {
    failures.push(`${schemaPath}: no fixture in fixtures/manifest.yaml`);
  }
}

if (failures.length > 0) {
  console.error(`Fixture validation failed (${failures.length} problem(s)):`);
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Fixtures valid: ${goldenCount} golden, ${invalidCount} invalid, ${usedSchemas.size} schemas covered.`,
  );
}
