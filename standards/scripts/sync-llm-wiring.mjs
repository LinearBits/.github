#!/usr/bin/env node
/**
 * Idempotently syncs thin LLM discovery entrypoints across all in-scope
 * LinearBits sibling repositories without duplicating standards rules.
 *
 * Usage:
 *   node standards/scripts/sync-llm-wiring.mjs --check
 *   node standards/scripts/sync-llm-wiring.mjs --write
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DOTGITHUB_ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const WORKSPACE_ROOT = path.resolve(DOTGITHUB_ROOT, '..');
const STANDARDS_URL = 'https://github.com/LinearBits/.github/blob/main/standards/INDEX.md';
const STANDARDS_MARKER = 'LinearBits/.github/blob/main/standards/INDEX.md';

export const REPOS = [
  'linear-bits',
  'linear-browser-extension',
  'linear-courses',
  'linear-encyclopedia',
  'linear-erp',
  'linear-job',
  'linear-mcp',
  'linear-memory-language',
  'linear-mobile',
  'linear-private',
  'linear-runtime',
  'linear-video',
];

// Repos whose GEMINI.md is a user-facing product/extension manifest rather than coding rules.
const SKIP_GEMINI = new Set(['linear-mcp']);

function readTemplate(name) {
  return fs.readFileSync(path.join(DOTGITHUB_ROOT, 'standards', 'templates', name), 'utf8').trim();
}

function makePointerFile(templateName, repo) {
  return `${readTemplate(templateName).replace('<Repository Name>', repo)}\n`;
}

function ensureSection(filePath, sectionText, write) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing-base', file: filePath };
  }
  const current = fs.readFileSync(filePath, 'utf8');
  if (current.includes(STANDARDS_MARKER)) {
    return { status: 'ok', file: filePath };
  }
  if (write) {
    const sep = current.endsWith('\n') ? '\n' : '\n\n';
    fs.writeFileSync(filePath, `${current}${sep}${sectionText}\n`, 'utf8');
  }
  return { status: write ? 'updated' : 'drift', file: filePath };
}

function ensureFile(filePath, content, write, { appendIfExists = false } = {}) {
  if (fs.existsSync(filePath)) {
    const current = fs.readFileSync(filePath, 'utf8');
    if (current.includes(STANDARDS_MARKER)) {
      return { status: 'ok', file: filePath };
    }
    if (!appendIfExists) {
      if (write) fs.writeFileSync(filePath, content, 'utf8');
      return { status: write ? 'updated' : 'drift', file: filePath };
    }
    const extra = `\nFollow the canonical [LinearBits cross-repo standards](${STANDARDS_URL}) (local sibling path: \`../.github/standards/INDEX.md\`).\n`;
    if (write) {
      const sep = current.endsWith('\n') ? '' : '\n';
      fs.writeFileSync(filePath, `${current}${sep}${extra}`, 'utf8');
    }
    return { status: write ? 'updated' : 'drift', file: filePath };
  }
  if (write) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
  }
  return { status: write ? 'created' : 'missing', file: filePath };
}

export function syncRepoWiring({ write = false, workspaceRoot = WORKSPACE_ROOT } = {}) {
  const agentsStub = readTemplate('AGENTS.stub.md');
  const copilotStub = `${readTemplate('copilot-instructions.stub.md')}\n`;
  const cursorStub = `${readTemplate('cursor-rule.stub.mdc')}\n`;

  const results = [];
  for (const repo of REPOS) {
    const repoDir = path.join(workspaceRoot, repo);
    if (!fs.existsSync(repoDir)) {
      results.push({ repo, status: 'absent', file: repoDir });
      continue;
    }
    results.push({
      repo,
      ...ensureSection(path.join(repoDir, 'AGENTS.md'), agentsStub, write),
    });
    results.push({
      repo,
      ...ensureFile(
        path.join(repoDir, 'CLAUDE.md'),
        makePointerFile('CLAUDE.stub.md', repo),
        write,
        { appendIfExists: true },
      ),
    });
    if (!SKIP_GEMINI.has(repo)) {
      results.push({
        repo,
        ...ensureFile(
          path.join(repoDir, 'GEMINI.md'),
          makePointerFile('GEMINI.stub.md', repo),
          write,
          { appendIfExists: true },
        ),
      });
    }
    results.push({
      repo,
      ...ensureFile(path.join(repoDir, '.github', 'copilot-instructions.md'), copilotStub, write, {
        appendIfExists: true,
      }),
    });
    results.push({
      repo,
      ...ensureFile(
        path.join(repoDir, '.cursor', 'rules', 'linearbits-standards.mdc'),
        cursorStub,
        write,
        { appendIfExists: false },
      ),
    });
  }
  return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = new Set(process.argv.slice(2));
  const write = args.has('--write');
  const check = args.has('--check') || !write;
  if (args.has('--write') && args.has('--check')) {
    console.error('Pass either --check or --write, not both.');
    process.exit(2);
  }
  const results = syncRepoWiring({ write });
  const issues = results.filter((r) => ['missing', 'drift', 'missing-base'].includes(r.status));
  const changed = results.filter((r) => ['created', 'updated'].includes(r.status));
  for (const r of results) {
    if (r.status !== 'ok' && r.status !== 'absent') {
      console.log(`[${r.status}] ${path.relative(WORKSPACE_ROOT, r.file)}`);
    }
  }
  const absentCount = new Set(results.filter((r) => r.status === 'absent').map((r) => r.repo)).size;
  if (check) {
    if (issues.length > 0) {
      console.error(`sync-llm-wiring: ${issues.length} entrypoint(s) missing or drifted.`);
      process.exit(1);
    }
    console.log(
      `sync-llm-wiring: ok (${results.filter((r) => r.status === 'ok').length} checked, ${absentCount} sibling repo(s) absent).`,
    );
  } else {
    console.log(
      `sync-llm-wiring: wrote ${changed.length} file(s) (${absentCount} sibling repo(s) absent).`,
    );
  }
}
