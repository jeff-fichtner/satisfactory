// The real-data suite runs against this machine's own saves, blueprints and game install.
// Its locations come from `.env` (loaded by `npm run test:real`); a missing or wrong one
// stops the suite here with the setting's name.
import { loadConfig } from '../../src/config.js';

loadConfig();
