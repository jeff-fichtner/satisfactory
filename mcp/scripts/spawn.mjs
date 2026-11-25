import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

// Runs a command with this process's environment, so `node --env-file=.env` can hand the
// settings in .env to a program that does not read .env itself (dotnet test).
const [command, ...args] = process.argv.slice(2);
if (command === undefined) {
  console.error('usage: node scripts/spawn.mjs <command> [arguments...]');
  process.exit(2);
}
const result = spawnSync(command, args, { stdio: 'inherit', env: process.env });
if (result.error !== undefined) {
  console.error(`${command}: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
