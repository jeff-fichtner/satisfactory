import { loadConfig, type Config } from '../../src/config.js';

/** The real-data suite's configuration, from `.env`. */
export function realConfig(): Config {
  return loadConfig();
}

/** The settings as an environment for building a server. */
export function realEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith('SATISFACTORY_') && value !== undefined) env[key] = value;
  }
  return env;
}
