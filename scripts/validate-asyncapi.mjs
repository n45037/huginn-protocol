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
import {
  DiagnosticSeverity,
  Parser,
  fromFile,
} from '@asyncapi/parser';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const documentPath = path.join(root, 'asyncapi', 'gateway.v1.yaml');

const parser = new Parser();
const { document, diagnostics } = await fromFile(parser, documentPath).parse();

const errors = diagnostics.filter(
  (diagnostic) => diagnostic.severity === DiagnosticSeverity.Error,
);

for (const diagnostic of diagnostics) {
  const location = diagnostic.path?.join('.') || '<document>';
  console.log(
    `${DiagnosticSeverity[diagnostic.severity] ?? diagnostic.severity} ${diagnostic.code} at ${location}: ${diagnostic.message}`,
  );
}

if (!document) {
  console.error('AsyncAPI validation failed: no document was produced.');
  process.exitCode = 1;
} else if (errors.length > 0) {
  console.error(`AsyncAPI validation failed with ${errors.length} error(s).`);
  process.exitCode = 1;
} else {
  console.log(`AsyncAPI valid: ${path.relative(root, documentPath)}.`);
}
