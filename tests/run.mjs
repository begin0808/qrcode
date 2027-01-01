// Browser test runner: npm test            (all tests)
//                      npm test -- 掃描     (only tests whose file or name contains the text)
//                      npm test -- app --skip 無障礙   (all of those except matching ones)
// Groups that do not overlap may run at the same time in separate terminals.
//
// Needs Google Chrome (or set CHROME_PATH). Run `npm run build` first if you
// changed index.html, js/app.js or css/app.css.

import path from 'node:path';
import { launchBrowser, startServer, takeRegisteredTests } from './lib.mjs';

const SUITES = ['generator', 'doodle', 'scanner', 'app', 'offline'];
const [filter, skip = ''] = process.argv.slice(2).join(' ').split('--skip').map((s) => s.trim());

const server = await startServer();
const browser = await launchBrowser();
let passed = 0;
const failed = [];
const started = Date.now();

try {
    for (const suite of SUITES) {
        await import(`./${suite}.test.mjs`);
        const tests = takeRegisteredTests().filter((t) => (!filter || suite.includes(filter) || t.name.includes(filter)) && !(skip && t.name.includes(skip)));
        if (!tests.length) continue;
        console.log(`\n${suite}.test.mjs`);
        for (const t of tests) {
            const t0 = Date.now();
            let timer;
            try {
                await Promise.race([
                    t.fn({ server, browser }),
                    new Promise((_, reject) => {
                        timer = setTimeout(() => reject(new Error(`逾時（超過 ${t.timeout / 1000} 秒）`)), t.timeout);
                    }),
                ]);
                passed++;
                console.log(`  ✓ ${t.name} (${Date.now() - t0} ms)`);
            } catch (err) {
                failed.push({ suite, name: t.name, err });
                console.log(`  ✗ ${t.name}`);
                console.log(`      ${String(err && err.message || err).split('\n').join('\n      ')}`);
            } finally {
                clearTimeout(timer);
            }
        }
    }
} finally {
    await browser.close();
    await server.close();
}

const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`\n通過 ${passed} 項，失敗 ${failed.length} 項（${seconds} 秒）`);
if (failed.length) {
    for (const f of failed) console.log(`  ✗ ${path.join(f.suite)}：${f.name}`);
    process.exitCode = 1;
} else if (passed === 0) {
    console.log(`沒有符合「${filter}」的測試。`);
    process.exitCode = 1;
}
