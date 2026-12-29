#!/usr/bin/env node
/**
 * Validates the LinearBits/.github standards suite:
 *   1. All internal Markdown links and GitHub-exact `#anchors` resolve.
 *   2. Config templates parse cleanly (JSON, JS syntax, TOML, YAML).
 *   3. Every reusable skill SKILL.md has valid frontmatter (`name`, `description`).
 *   4. When sibling repos sit beside `.github`, every repo's thin LLM pointers are in sync.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncRepoWiring } from './sync-llm-wiring.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DOTGITHUB_ROOT = path.resolve(SCRIPT_DIR, '..', '..');

function walkMarkdown(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMarkdown(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

// Exact github-slugger rules: keep word chars/spaces/hyphens/underscores, map each space to `-`.
function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/ /g, '-');
}

const anchorCache = new Map();
function getAnchors(file) {
  if (!anchorCache.has(file)) {
    const anchors = new Set();
    let inFence = false;
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      if (line.startsWith('```')) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      const m = /^#{1,6}\s+(.+)$/.exec(line);
      if (m) anchors.add(slug(m[1]));
    }
    anchorCache.set(file, anchors);
  }
  return anchorCache.get(file);
}

const errors = [];
const mdFiles = walkMarkdown(DOTGITHUB_ROOT);
const linkRe = /\[[^\]]*\]\(([^)#\s]+)?(#[^)\s]+)?\)/g;
let linkCount = 0;

for (const file of mdFiles) {
  const rel = path.relative(DOTGITHUB_ROOT, file);
  let inFence = false;
  fs.readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, idx) => {
      if (line.startsWith('```')) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      for (const m of line.matchAll(linkRe)) {
        const target = m[1] || '';
        const hash = m[2] || '';
        if (/^https?:\/\//.test(target) || target.startsWith('mailto:')) continue;
        if (
          rel.startsWith('standards/templates/') &&
          (target.startsWith('../.github/') || target === 'AGENTS.md' || target === '../AGENTS.md')
        ) {
          continue;
        }
        const resolved = target ? path.resolve(path.dirname(file), target) : file;
        linkCount++;
        if (!fs.existsSync(resolved)) {
          errors.push(`[link] ${rel}:${idx + 1} missing target: ${target}${hash}`);
          continue;
        }
        if (hash && resolved.endsWith('.md') && fs.statSync(resolved).isFile()) {
          const anchor = hash.slice(1);
          if (!getAnchors(resolved).has(anchor)) {
            errors.push(
              `[anchor] ${rel}:${idx + 1} missing #${anchor} in ${path.relative(DOTGITHUB_ROOT, resolved)}`,
            );
          }
        }
      }
    });
}

// Validate JSON/JSONC templates (strip only line/block comments if ever added)
const oxfmtrc = path.join(DOTGITHUB_ROOT, 'standards/templates/configs/.oxfmtrc.jsonc');
JSON.parse(fs.readFileSync(oxfmtrc, 'utf8'));

// Validate JS/MJS syntax
const jsFiles = [
  'standards/templates/configs/check-arch.mjs',
  'standards/templates/configs/oxlint.config.mjs',
  'standards/scripts/sync-llm-wiring.mjs',
  'standards/scripts/check-standards.mjs',
];
for (const jsRel of jsFiles) {
  execFileSync(process.execPath, ['--check', path.join(DOTGITHUB_ROOT, jsRel)], {
    stdio: 'pipe',
  });
}

// Validate TOML and YAML templates (using Python stdlib tomllib + Ruby stdlib yaml)
execFileSync(
  'python3',
  [
    '-c',
    'import sys, tomllib, pathlib; tomllib.loads(pathlib.Path(sys.argv[1]).read_text())',
    path.join(DOTGITHUB_ROOT, 'standards/templates/configs/pyproject-ruff-mypy.toml'),
  ],
  { stdio: 'pipe' },
);
execFileSync(
  'ruby',
  [
    '-ryaml',
    '-e',
    'YAML.safe_load(File.read(ARGV[0]))',
    path.join(DOTGITHUB_ROOT, 'standards/templates/configs/.golangci.yml'),
  ],
  { stdio: 'pipe' },
);

// Validate SKILL.md frontmatter
const skillsDir = path.join(DOTGITHUB_ROOT, 'standards/templates/skills');
const skillNames = fs
  .readdirSync(skillsDir, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();
for (const name of skillNames) {
  const skillFile = path.join(skillsDir, name, 'SKILL.md');
  const text = fs.readFileSync(skillFile, 'utf8');
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!fm || !/^name:\s*\S+/m.test(fm[1]) || !/^description:\s*\S+/m.test(fm[1])) {
    errors.push(`[skill] ${name}/SKILL.md missing valid name/description frontmatter`);
  }
}

// Verify sibling repo LLM wiring when checked out beside .github
const wiring = syncRepoWiring({ write: false });
const presentWiring = wiring.filter((r) => r.status !== 'absent');
const badWiring = presentWiring.filter((r) => r.status !== 'ok');
for (const item of badWiring) {
  errors.push(`[wiring:${item.status}] ${item.repo}: ${item.file}`);
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(
  `check-standards: ok (${mdFiles.length} md files, ${linkCount} links/anchors, ${jsFiles.length} js scripts, ${skillNames.length} skills, ${presentWiring.length} sibling LLM entrypoints verified).`,
);
