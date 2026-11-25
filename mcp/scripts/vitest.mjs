// Runs the Vitest CLI with the working directory's drive letter in upper case.
// On Windows a working directory of `c:\...` makes Vitest load two copies of itself
// (one per drive-letter spelling), and every test file then fails with
// "Vitest failed to find the runner".
import { join } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const cwd = process.cwd();
if (/^[a-z]:/.test(cwd)) {
  process.chdir(cwd.charAt(0).toUpperCase() + cwd.slice(1));
}
await import(pathToFileURL(join(process.cwd(), 'node_modules', 'vitest', 'vitest.mjs')).href);
