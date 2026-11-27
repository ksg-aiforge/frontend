import { mkdirSync, writeFileSync } from 'node:fs';
import { resolveDataMode } from './data-mode.mjs';

const mode = resolveDataMode(process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_DATA_MODE);
mkdirSync('public', { recursive: true });
writeFileSync('public/data-mode.json', JSON.stringify({ mode }) + '\n');
