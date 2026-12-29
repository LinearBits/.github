#!/usr/bin/env node
/**
 * Minimal starter architecture gate for LinearBits JS/TS repositories.
 * Enforces:
 *   1. Shrink-only max file size (default 600 lines; legacy files live in BASELINE_MAX_LINES).
 *   2. Forbidden cross-boundary imports (configure BOUNDARY_RULES per repo).
 *
 * For full cycle/dead-css/server-state checks inside the monorepo, reuse
 * `linear-bits/packages/arch-tools` instead of extending this script.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SCAN_DIRS = ['src'];
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const IGNORE_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git']);
const DEFAULT_MAX_LINES = 600;

/** @type {Record<string, number>} shrink-only legacy allowances */
const BASELINE_MAX_LINES = {};

/** @type {Array<{ name: string; match: RegExp; denyImport: RegExp }>} */
const BOUNDARY_RULES = [
  // Example: { name: 'modules-no-shell', match: /^src\/modules\//, denyImport: /^(\.\.\/)+shell\// },
];

const IMPORT_RE =
  /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\(['"]([^'"]+)['"]\)/g;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXTENSIONS.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

const failures = [];
for (const scanDir of SCAN_DIRS) {
  for (const file of walk(path.join(ROOT, scanDir))) {
    const rel = path.relative(ROOT, file).replaceAll(path.sep, '/');
    const source = fs.readFileSync(file, 'utf8');
    const lines = source.split('\n').length;
    const limit = BASELINE_MAX_LINES[rel] ?? DEFAULT_MAX_LINES;
    if (lines > limit) {
      failures.push(`[file-size] ${rel}: ${lines} lines exceeds limit ${limit}`);
    }
    for (const rule of BOUNDARY_RULES) {
      if (!rule.match.test(rel)) continue;
      for (const m of source.matchAll(IMPORT_RE)) {
        const spec = m[1] ?? m[2] ?? '';
        if (rule.denyImport.test(spec)) {
          failures.push(`[boundary:${rule.name}] ${rel} must not import "${spec}"`);
        }
      }
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('check-arch: ok');
