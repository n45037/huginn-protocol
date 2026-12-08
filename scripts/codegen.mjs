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

import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaRoot = path.join(root, 'schemas');
const outputRoot = path.join(root, 'dist', 'codegen');
const checkOnly = process.argv.includes('--check');

const header = `Huginn Protocol — the normative, versioned wire contract for the Huginn network.
Copyright (C) 2026 Artemii Fedotov (n45037)

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published
by the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.`;

const goInitialisms = new Set([
  'API',
  'DTLS',
  'HTTP',
  'HTTPS',
  'ICE',
  'ID',
  'JSON',
  'JWT',
  'RTP',
  'RTCP',
  'SDP',
  'STUN',
  'TTL',
  'TURN',
  'UI',
  'ULID',
  'URI',
  'URL',
  'UTC',
]);
const rustKeywords = new Set([
  'as',
  'async',
  'await',
  'break',
  'const',
  'continue',
  'crate',
  'dyn',
  'else',
  'enum',
  'extern',
  'false',
  'fn',
  'for',
  'if',
  'impl',
  'in',
  'let',
  'loop',
  'match',
  'mod',
  'move',
  'mut',
  'pub',
  'ref',
  'return',
  'self',
  'static',
  'struct',
  'super',
  'trait',
  'true',
  'type',
  'unsafe',
  'use',
  'where',
  'while',
  'yield',
]);

class CodegenError extends Error {}

function fail(location, message) {
  throw new CodegenError(`${location}: ${message}`);
}

async function listYamlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listYamlFiles(fullPath)));
    } else if (entry.isFile() && /\.ya?ml$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  return structuredClone(value);
}

function mergeSchemas(base, addition, location) {
  if (!isObject(addition)) {
    fail(location, 'allOf branch is not an object');
  }
  const merged = clone(base);
  for (const [key, value] of Object.entries(addition)) {
    if (key === 'required') {
      merged.required = [...new Set([...(merged.required ?? []), ...value])];
    } else if (key === 'properties') {
      merged.properties = { ...(merged.properties ?? {}) };
      for (const [name, schema] of Object.entries(value)) {
        merged.properties[name] = merged.properties[name]
          ? mergeSchemas(merged.properties[name], schema, `${location}.${name}`)
          : clone(schema);
      }
    } else if (key === 'type' && merged.type) {
      const left = Array.isArray(merged.type) ? merged.type : [merged.type];
      const right = Array.isArray(value) ? value : [value];
      const union = [...new Set([...left, ...right])];
      merged.type = union.length === 1 ? union[0] : union;
    } else if (key === 'items' && merged.items) {
      merged.items = mergeSchemas(merged.items, value, `${location}[]`);
    } else if (key === 'additionalProperties' && isObject(merged.additionalProperties) && isObject(value)) {
      merged.additionalProperties = mergeSchemas(
        merged.additionalProperties,
        value,
        `${location}.additionalProperties`,
      );
    } else if (key === 'if' || key === 'then' || key === 'else' || key === 'anyOf') {
      // Constraints only; the base shape is described by properties and type.
      if (!(key in merged)) {
        merged[key] = clone(value);
      }
    } else if (key === 'description') {
      if (!merged.description) {
        merged.description = value;
      }
    } else {
      merged[key] = clone(value);
    }
  }
  return merged;
}

function resolveSchema(schema, location, fromFile) {
  if (!isObject(schema)) {
    fail(location, 'schema is not an object');
  }
  if (typeof schema.$ref === 'string') {
    const target = refTarget(schema, fromFile, location);
    const resolvedTarget = resolveSchema(target.schema, target.relative, target.file);
    const { $ref, ...siblings } = schema;
    if (Object.keys(siblings).length === 0) {
      return resolvedTarget;
    }
    return mergeSchemas(resolvedTarget, siblings, location);
  }
  let resolved = clone(schema);
  if (Array.isArray(resolved.allOf)) {
    let base = {};
    for (const [index, branch] of resolved.allOf.entries()) {
      const resolvedBranch = resolveSchema(branch, `${location}.allOf[${index}]`, fromFile);
      base = mergeSchemas(base, resolvedBranch, `${location}.allOf[${index}]`);
    }
    const { allOf, ...rest } = resolved;
    resolved = mergeSchemas(base, rest, location);
  }
  if (Array.isArray(resolved.anyOf)) {
    const { anyOf, ...rest } = resolved;
    resolved = rest;
  }
  if (resolved.if || resolved.then || resolved.else) {
    const conditionalProperties = {
      ...(isObject(resolved.then?.properties) ? resolved.then.properties : {}),
      ...(isObject(resolved.else?.properties) ? resolved.else.properties : {}),
    };
    const { if: ignoredIf, then: ignoredThen, else: ignoredElse, ...rest } = resolved;
    resolved = rest;
    for (const [name, conditionalSchema] of Object.entries(conditionalProperties)) {
      if (!resolved.properties?.[name]) {
        resolved.properties = { ...(resolved.properties ?? {}), [name]: conditionalSchema };
      }
    }
  }
  if (Array.isArray(resolved.oneOf)) {
    const branches = resolved.oneOf.map((branch, index) =>
      resolveSchema(branch, `${location}.oneOf[${index}]`, fromFile),
    );
    const nullBranches = branches.filter((branch) => branch.type === 'null');
    const nonNull = branches.filter((branch) => branch.type !== 'null');
    if (nonNull.length === 1) {
      const { oneOf, ...rest } = resolved;
      const merged = mergeSchemas(rest, nonNull[0], location);
      merged.nullable = nullBranches.length > 0;
      resolved = merged;
    } else if (
      nonNull.length > 1 &&
      nonNull.every((branch) => branch.type === 'object' || branch.properties)
    ) {
      let merged = { ...resolved };
      delete merged.oneOf;
      for (const branch of nonNull) {
        merged = mergeSchemas(merged, branch, location);
      }
      merged.nullable = nullBranches.length > 0;
      resolved = merged;
    } else {
      fail(location, 'oneOf with multiple non-object alternatives is not supported');
    }
  }
  return resolved;
}

function typeList(schema) {
  if (!schema.type) {
    return [];
  }
  return Array.isArray(schema.type) ? schema.type : [schema.type];
}

function inferScalar(schema, location) {
  if (schema.const !== undefined) {
    if (typeof schema.const === 'boolean') {
      return 'boolean';
    }
    if (typeof schema.const === 'number') {
      return Number.isInteger(schema.const) ? 'integer' : 'number';
    }
    if (typeof schema.const === 'string') {
      return 'string';
    }
  }
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    const first = schema.enum.find((value) => value !== null);
    if (typeof first === 'boolean') {
      return 'boolean';
    }
    if (typeof first === 'number') {
      return Number.isInteger(first) ? 'integer' : 'number';
    }
    if (typeof first === 'string') {
      return 'string';
    }
  }
  fail(location, 'cannot infer a scalar type');
}

function pascalCase(name) {
  return name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function goFieldName(name) {
  return name
    .split('_')
    .filter(Boolean)
    .map((part) => {
      const upper = part.toUpperCase();
      if (goInitialisms.has(upper)) {
        return upper;
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('');
}

function rustFieldName(name) {
  const safe = name.replace(/[^A-Za-z0-9_]/g, '_');
  return rustKeywords.has(safe) ? `r#${safe}` : safe;
}

function docLines(description, indent, prefix) {
  if (!description) {
    return [];
  }
  const text = String(description).replace(/\s+/g, ' ').trim();
  if (!text) {
    return [];
  }
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    if (current.length > 0 && current.length + word.length + 1 > 76 - indent.length - prefix.length) {
      lines.push(`${indent}${prefix} ${current}`);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) {
    lines.push(`${indent}${prefix} ${current}`);
  }
  return lines;
}

function indentBlock(lines, indent) {
  return lines.map((line) => (line ? `${indent}${line}` : line));
}

const registry = new Map();
const definitions = new Map();
const definitionLocations = new Map();

async function loadRegistry() {
  for (const file of await listYamlFiles(schemaRoot)) {
    const relative = path.relative(root, file);
    const schema = YAML.parse(await readFile(file, 'utf8'));
    if (!isObject(schema)) {
      fail(relative, 'schema root is not an object');
    }
    if (typeof schema.title !== 'string' || schema.title.length === 0) {
      fail(relative, 'schema has no title');
    }
    registry.set(file, { file, relative, schema });
  }
}

function refTarget(schema, fromFile, location) {
  const ref = schema.$ref;
  if (typeof ref !== 'string') {
    fail(location, '$ref is not a string');
  }
  if (ref.includes('#')) {
    fail(location, 'fragment references are not supported');
  }
  const target = path.resolve(path.dirname(fromFile), ref);
  const entry = registry.get(target);
  if (!entry) {
    fail(location, `reference ${ref} does not resolve to a schema in this repository`);
  }
  return entry;
}

function addDefinition(name, definition, location) {
  const existing = definitions.get(name);
  if (existing) {
    if (JSON.stringify(existing) !== JSON.stringify(definition)) {
      fail(location, `generated type name ${name} collides with ${definitionLocations.get(name)}`);
    }
    return;
  }
  definitions.set(name, definition);
  definitionLocations.set(name, location);
}

function normalize(schema, context) {
  const { name, location, fromFile } = context;
  if (!isObject(schema)) {
    fail(location, 'schema is not an object');
  }
  if (typeof schema.$ref === 'string') {
    const target = refTarget(schema, fromFile, location);
    return { kind: 'ref', name: target.schema.title };
  }

  const resolved = resolveSchema(schema, location, fromFile);
  const types = typeList(resolved);
  const nullableFromType = types.includes('null');
  const nonNullTypes = types.filter((type) => type !== 'null');
  const nullable = Boolean(resolved.nullable) || nullableFromType;

  if (nonNullTypes.length > 1) {
    fail(location, `multiple non-null types are not supported: ${nonNullTypes.join(', ')}`);
  }
  let type = nonNullTypes[0];
  if (!type && resolved.properties) {
    type = 'object';
  }
  if (!type && resolved.items) {
    type = 'array';
  }
  if (!type && resolved.additionalProperties !== undefined) {
    type = 'object';
  }
  if (!type && (resolved.const !== undefined || resolved.enum)) {
    type = inferScalar(resolved, location);
  }

  if (!type) {
    return { kind: 'any', nullable };
  }

  if (type === 'object') {
    const properties = isObject(resolved.properties) ? resolved.properties : {};
    const propertyNames = Object.keys(properties);
    const additional = resolved.additionalProperties;

    if (propertyNames.length === 0) {
      if (additional === false || additional === undefined) {
        return { kind: 'any', nullable };
      }
      if (additional === true) {
        return { kind: 'map', value: null, nullable };
      }
      const value = normalize(additional, {
        name: `${name}Value`,
        location: `${location}.additionalProperties`,
        fromFile,
      });
      return { kind: 'map', value, nullable };
    }

    if (definitions.has(name)) {
      return { kind: 'ref', name, nullable };
    }

    const required = new Set(Array.isArray(resolved.required) ? resolved.required : []);
    const fields = [];
    addDefinition(name, { kind: 'struct', description: resolved.description, fields }, location);
    for (const [propertyName, propertySchema] of Object.entries(properties)) {
      const propertyType = normalize(propertySchema, {
        name: `${name}${pascalCase(propertyName)}`,
        location: `${location}.properties.${propertyName}`,
        fromFile,
      });
      fields.push({
        jsonName: propertyName,
        goName: goFieldName(propertyName),
        rustName: rustFieldName(propertyName),
        required: required.has(propertyName),
        description: propertySchema.description ?? propertyType.description,
        type: propertyType,
      });
    }
    return { kind: 'ref', name, nullable };
  }

  if (type === 'array') {
    const item = resolved.items
      ? normalize(resolved.items, {
          name: `${name}Item`,
          location: `${location}.items`,
          fromFile,
        })
      : { kind: 'any' };
    return { kind: 'array', item, nullable };
  }

  if (type === 'string') {
    return { kind: 'scalar', go: 'string', rust: 'String', nullable };
  }
  if (type === 'integer') {
    return { kind: 'scalar', go: 'int64', rust: 'i64', nullable };
  }
  if (type === 'number') {
    return { kind: 'scalar', go: 'float64', rust: 'f64', nullable };
  }
  if (type === 'boolean') {
    return { kind: 'scalar', go: 'bool', rust: 'bool', nullable };
  }
  if (type === 'null') {
    return { kind: 'any', nullable: true };
  }
  return fail(location, `unsupported type ${JSON.stringify(type)}`);
}

function goType(type) {
  switch (type.kind) {
    case 'ref':
      return type.name;
    case 'scalar':
      return type.go;
    case 'array':
      return `[]${goType(type.item)}`;
    case 'map':
      return type.value ? `map[string]${goType(type.value)}` : 'map[string]any';
    case 'any':
      return 'any';
    default:
      throw new Error(`unknown type kind ${type.kind}`);
  }
}

function goFieldType(field) {
  const base = goType(field.type);
  if (field.type.kind === 'array' || field.type.kind === 'map') {
    return base;
  }
  if (field.type.nullable) {
    return `*${base}`;
  }
  if (!field.required) {
    return `*${base}`;
  }
  return base;
}

function rustType(type) {
  switch (type.kind) {
    case 'ref':
      return type.name;
    case 'scalar':
      return type.rust;
    case 'array':
      return `Vec<${rustType(type.item)}>`;
    case 'map':
      return type.value
        ? `BTreeMap<String, ${rustType(type.value)}>`
        : 'BTreeMap<String, serde_json::Value>';
    case 'any':
      return 'serde_json::Value';
    default:
      throw new Error(`unknown type kind ${type.kind}`);
  }
}

function rustFieldType(field) {
  const base = rustType(field.type);
  if (field.type.nullable || !field.required) {
    return `Option<${base}>`;
  }
  return base;
}

function renderGo(types) {
  const lines = [
    ...header.split('\n').map((line) => (line ? `// ${line}` : '//')),
    '',
    '// Code generated by scripts/codegen.mjs; DO NOT EDIT.',
    '',
    '// Package huginnwire contains structural Go types generated from the',
    '// Huginn JSON Schemas. The schemas, not these types, are normative.',
    'package huginnwire',
    '',
  ];
  const names = [...types.keys()].sort();
  for (const name of names) {
    const definition = types.get(name);
    if (definition.kind === 'struct') {
      lines.push(...docLines(definition.description, '', '//'));
      lines.push(`type ${name} struct {`);
      for (const field of definition.fields) {
        lines.push(...indentBlock(docLines(field.description, '', '//'), '  '));
        const omitempty = field.required ? '' : ',omitempty';
        lines.push(`  ${field.goName} ${goFieldType(field)} \`json:"${field.jsonName}${omitempty}"\``);
        lines.push('');
      }
      if (definition.fields.length > 0 && lines.at(-1) === '') {
        lines.pop();
      }
      lines.push('}');
    } else if (definition.kind === 'alias') {
      lines.push(...docLines(definition.description, '', '//'));
      lines.push(`type ${name} ${definition.go}`);
    } else {
      throw new Error(`unknown definition kind ${definition.kind}`);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

function renderRust(types) {
  const lines = [
    ...header.split('\n').map((line) => (line ? `// ${line}` : '//')),
    '',
    '// Code generated by scripts/codegen.mjs; DO NOT EDIT.',
    '',
    '#![allow(clippy::module_name_repetitions)]',
    '',
    'use std::collections::BTreeMap;',
    '',
  ];
  const names = [...types.keys()].sort();
  for (const name of names) {
    const definition = types.get(name);
    if (definition.kind === 'struct') {
      lines.push(...docLines(definition.description, '', '///'));
      lines.push('#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]');
      lines.push(`pub struct ${name} {`);
      for (const field of definition.fields) {
        if (field.description) {
          lines.push(...indentBlock(docLines(field.description, '', '///'), '    '));
        }
        if (!field.required) {
          lines.push('    #[serde(default, skip_serializing_if = "Option::is_none")]');
        }
        lines.push(`    pub ${field.rustName}: ${rustFieldType(field)},`);
      }
      lines.push('}');
    } else if (definition.kind === 'alias') {
      lines.push(...docLines(definition.description, '', '///'));
      lines.push(`pub type ${name} = ${definition.rust};`);
    } else {
      throw new Error(`unknown definition kind ${definition.kind}`);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

await loadRegistry();

for (const [file, entry] of registry) {
  const type = normalize(entry.schema, {
    name: entry.schema.title,
    location: entry.relative,
    fromFile: file,
  });
  if (type.kind === 'ref' && type.name === entry.schema.title) {
    continue;
  }
  if (type.kind === 'scalar') {
    addDefinition(
      entry.schema.title,
      {
        kind: 'alias',
        description: entry.schema.description,
        go: type.go,
        rust: type.rust,
      },
      entry.relative,
    );
    continue;
  }
  if (type.kind === 'map') {
    addDefinition(
      entry.schema.title,
      {
        kind: 'alias',
        description: entry.schema.description,
        go: type.value ? `map[string]${goType(type.value)}` : 'map[string]any',
        rust: type.value
          ? `BTreeMap<String, ${rustType(type.value)}>`
          : 'BTreeMap<String, serde_json::Value>',
      },
      entry.relative,
    );
    continue;
  }
  fail(
    entry.relative,
    `root schema ${entry.schema.title} normalized to ${type.kind}; only objects, scalars, and maps are supported as roots`,
  );
}

function renderRustFixtureTests(manifest) {
  const lines = [
    ...header.split('\n').map((line) => (line ? `// ${line}` : '//')),
    '',
    '// Code generated by scripts/codegen.mjs; DO NOT EDIT.',
    '',
    '//! Structural conformance: every golden fixture must deserialize into its',
    '//! generated Rust type. Validation constraints stay in the JSON Schema.',
    '',
    'use huginn_wire::*;',
    '',
  ];
  for (const group of manifest.fixtures ?? []) {
    const schemaPath = String(group.schema ?? '');
    const entry = registry.get(path.join(root, schemaPath));
    if (!entry) {
      fail('fixtures/manifest.yaml', `unknown schema ${schemaPath}`);
    }
    const typeName = entry.schema.title;
    for (const fixture of group.golden ?? []) {
      const testName = `golden_${String(fixture)
        .replace(/^fixtures\/golden\//, '')
        .replace(/\.json$/, '')
        .replace(/[^A-Za-z0-9]+/g, '_')}`;
      lines.push('#[test]');
      lines.push(`fn ${testName}() {`);
      lines.push(`    let value: ${typeName} = serde_json::from_str(`);
      lines.push(`        include_str!("../../../../${fixture}"),`);
      lines.push('    )');
      lines.push(`    .expect("golden fixture ${fixture} must deserialize as ${typeName}");`);
      lines.push('    let _ = value;');
      lines.push('}');
      lines.push('');
    }
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

const manifest = YAML.parse(await readFile(path.join(root, 'fixtures', 'manifest.yaml'), 'utf8'));
const goFile = renderGo(definitions);
const rustFile = renderRust(definitions);
const rustFixtureTests = renderRustFixtureTests(manifest);
const files = new Map([
  [
    'go/go.mod',
    'module huginn.local/wire\n\ngo 1.21\n',
  ],
  ['go/huginnwire/types_gen.go', goFile],
  [
    'rust/Cargo.toml',
    [
      '[package]',
      'name = "huginn-wire"',
      'version = "0.0.0"',
      'edition = "2021"',
      'publish = false',
      '',
      '[dependencies]',
      'serde = { version = "1", features = ["derive"] }',
      'serde_json = "1"',
      '',
    ].join('\n'),
  ],
  ['rust/src/lib.rs', rustFile],
  ['rust/tests/fixtures.rs', rustFixtureTests],
  [
    'README.md',
    [
      '# Generated Huginn wire types',
      '',
      'Generated by `scripts/codegen.mjs`. Do not edit.',
      '',
      'The JSON Schemas under `schemas/` are normative. These types are a',
      'structural convenience and do not enforce patterns, lengths, enums, or',
      'conditional requirements.',
      '',
      `- Go: \`go/huginnwire\` (${definitions.size} named types)`,
      `- Rust: \`rust\` crate \`huginn-wire\` (${definitions.size} named types)`,
      '',
    ].join('\n'),
  ],
]);

async function writeOutput(directory) {
  for (const [relative, content] of files) {
    const target = path.join(directory, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
}

async function listOutputFiles(directory) {
  const result = new Map();
  async function walk(current) {
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        result.set(path.relative(directory, fullPath), await readFile(fullPath, 'utf8'));
      }
    }
  }
  await walk(directory);
  return result;
}

if (checkOnly) {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'huginn-codegen-'));
  try {
    await writeOutput(temp);
    const actual = await listOutputFiles(outputRoot);
    const expected = await listOutputFiles(temp);
    const problems = [];
    for (const [relative, content] of expected) {
      if (!actual.has(relative)) {
        problems.push(`missing ${relative}`);
      } else if (actual.get(relative) !== content) {
        problems.push(`stale ${relative}`);
      }
    }
    for (const relative of actual.keys()) {
      if (!expected.has(relative)) {
        problems.push(`unexpected ${relative}`);
      }
    }
    if (problems.length > 0) {
      console.error('Codegen check failed:');
      for (const problem of problems) {
        console.error(`- ${problem}`);
      }
      console.error('Run `make codegen` to refresh dist/codegen.');
      process.exitCode = 1;
    } else {
      console.log(`Codegen check passed: ${expected.size} files, ${definitions.size} types.`);
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
} else {
  await rm(outputRoot, { recursive: true, force: true });
  await writeOutput(outputRoot);
  console.log(
    `Generated ${definitions.size} types in ${files.size} files under ${path.relative(root, outputRoot)}.`,
  );
}
