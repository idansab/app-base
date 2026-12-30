// Raises the site's version (shown in Settings and About) by one step: npm run bump
import { readFileSync, writeFileSync } from 'node:fs';
import { nextVersion } from '../src/lib/nextVersion.js';

const at = (file) => new URL(`../${file}`, import.meta.url);
const { version: from } = JSON.parse(readFileSync(at('package.json'), 'utf8'));
const to = nextVersion(from);

// package-lock.json repeats the version twice at its top, before any dependency
for (const [file, times] of [['package.json', 1], ['package-lock.json', 2]]) {
  let text = readFileSync(at(file), 'utf8');
  for (let i = 0; i < times; i += 1) text = text.replace(`"version": "${from}"`, `"version": "${to}"`);
  writeFileSync(at(file), text);
}
console.log(`${from} -> ${to}`);
