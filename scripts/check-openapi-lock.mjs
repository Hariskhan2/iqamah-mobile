import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const spec = readFileSync('openapi/openapi.json');
const lock = JSON.parse(readFileSync('openapi.lock.json', 'utf8'));
const sha256 = createHash('sha256').update(spec).digest('hex');
if (sha256 !== lock.sha256) {
  console.error(`openapi lock mismatch\nexpected ${lock.sha256}\nactual   ${sha256}`);
  process.exit(1);
}
const document = JSON.parse(spec.toString());
if (document.info?.version !== lock.version) {
  console.error(`spec version ${document.info?.version} != lock ${lock.version}`);
  process.exit(1);
}
console.log(`openapi lock ok ${lock.version}`);
