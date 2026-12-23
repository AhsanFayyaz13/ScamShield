// Tells ml/ which rules match each message, using the site's own TypeScript rules,
// so training and the website can never disagree about what a rule means.
// Reads a JSON array of messages on stdin; writes a JSON array of rule-id arrays.

import { runnerImport } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { module } = await runnerImport('/src/rules/score.ts', { root, configFile: false, logLevel: 'silent' });

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;

const features = JSON.parse(input).map((text) => module.analyze(text).flags.map((flag) => flag.id));
process.stdout.write(JSON.stringify(features));
