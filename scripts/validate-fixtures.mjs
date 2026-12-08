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

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFixtures } from './lib/fixtures.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { failures, goldenCount, invalidCount, usedSchemas } = await validateFixtures({ root });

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
