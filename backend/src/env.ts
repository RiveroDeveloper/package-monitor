import { existsSync } from 'node:fs';

// Imported before anything else: other modules read process.env as they load
if (existsSync('.env')) process.loadEnvFile('.env');
