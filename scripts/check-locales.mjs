import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../src/shared/i18n/locales');
const locales = ['en', 'ar', 'ur', 'id', 'tr', 'fr', 'bn'];

function keys(value, prefix = '') {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
  }
  return [prefix];
}

const english = keys(JSON.parse(readFileSync(join(root, 'en.json'), 'utf8'))).sort();
for (const locale of locales) {
  const current = keys(JSON.parse(readFileSync(join(root, `${locale}.json`), 'utf8'))).sort();
  if (current.join('\n') !== english.join('\n')) {
    console.error(`${locale} keys differ from en`);
    process.exit(1);
  }
}
console.log(`locale keys match (${english.length})`);
