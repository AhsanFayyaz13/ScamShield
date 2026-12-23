// Opens every official link the site shows and reports the ones that are gone.
// Run weekly by .github/workflows/link-check.yml. These are the site's own fixed
// links; nothing a user enters is ever opened.

import { readFileSync } from 'node:fs';

const FILES = ['src/report/content.ts', 'src/report/education.ts', 'src/report/reporting.ts', 'src/domain/directory.ts'];

const links = new Set();
for (const file of FILES) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  for (const match of source.matchAll(/'(https:\/\/[^'\s]+)'/g)) links.add(match[1]);
}

async function check(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(30_000),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-check)' },
    });
    await response.body?.cancel();
    return response.status;
  } catch (error) {
    return error.cause?.code ?? error.name;
  }
}

const results = await Promise.all([...links].map(async (url) => ({ url, status: await check(url) })));
// Only "this page does not exist" fails the run. Government sites often refuse
// automated visitors or time out, so those are listed to be checked by hand.
const gone = results.filter((r) => r.status === 404 || r.status === 410 || r.status === 'ENOTFOUND');
const unsure = results.filter((r) => !gone.includes(r) && r.status !== 200);

console.log(`${results.length} links checked: ${results.length - gone.length - unsure.length} fine.`);
if (unsure.length) console.log(`\nCheck these by hand:\n${unsure.map((r) => `  ${r.status}  ${r.url}`).join('\n')}`);
if (gone.length) {
  console.log(`\nBroken:\n${gone.map((r) => `  ${r.status}  ${r.url}`).join('\n')}`);
  process.exitCode = 1;
}
