import { execSync } from 'node:child_process';

const status = execSync('git status --porcelain -- src/api/generated', { encoding: 'utf8' });
if (status.trim()) {
  console.error('generated API client drifted:\n' + status);
  process.exit(1);
}
console.log('generated API client matches git');
