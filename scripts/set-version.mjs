// npm run version:today
// Sets package.json (and package-lock.json) to today's date in Taiwan, e.g.
// 2026.12.10 (shown as v20261210), or 2026.12.10-2 for a second release that day.
// Then run `npm run build`, update CHANGELOG.md, commit and tag.

import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nextVersion, readPackageVersion, versionLabel } from './version.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const current = readPackageVersion(path.join(root, 'package.json'));
const next = nextVersion(current);

// One command string (not file + args): Node warns about args with shell: true, and
// npm on Windows is npm.cmd, which needs a shell. `next` is only digits, dots and a dash.
execSync(`npm version ${next} --no-git-tag-version --allow-same-version`, { cwd: root, stdio: 'inherit' });

const label = versionLabel(next);
console.log(`\nVersion ${current} -> ${next} (${label})`);
console.log('Next: npm run build, add a CHANGELOG.md entry, commit, then:');
console.log(`  git tag -a ${label} -m "${label}" && git push origin main ${label}`);
