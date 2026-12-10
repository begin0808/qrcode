// Date-based versions.
//
// package.json holds the release date as YEAR.MONTH.DAY (npm forbids leading
// zeros, so 5 January 2027 is 2027.1.5). A second release on the same day adds
// -2, -3, ... (2026.12.10-2). The site and git tags show it as v20261210 /
// v20261210-2.

import fs from 'node:fs';

const VERSION_RE = /^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:-(\d+))?$/;

export function readPackageVersion(packageJsonPath) {
    return JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')).version;
}

export function versionLabel(version) {
    const m = VERSION_RE.exec(version);
    if (!m) {
        throw new Error(`package.json version "${version}" is not a release date like 2026.12.10 (run "npm run version:today")`);
    }
    const [, year, month, day, suffix] = m;
    return `v${year}${month.padStart(2, '0')}${day.padStart(2, '0')}${suffix ? `-${suffix}` : ''}`;
}

// Today's date in Taiwan as a package.json version, continuing the same-day suffix
export function nextVersion(currentVersion, now = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric',
    }).formatToParts(now).map((p) => [p.type, p.value]));
    const today = `${Number(parts.year)}.${Number(parts.month)}.${Number(parts.day)}`;
    const m = VERSION_RE.exec(currentVersion || '');
    if (!m || `${m[1]}.${Number(m[2])}.${Number(m[3])}` !== today) {
        return today;
    }
    return `${today}-${m[4] ? Number(m[4]) + 1 : 2}`;
}
