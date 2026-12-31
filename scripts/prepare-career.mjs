import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
const dir = '.tools/career';
mkdirSync(dir, { recursive: true });
const file = dir + '/key';
if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
const template = readFileSync('scripts/skilled-sapiens.gs', 'utf8');
writeFileSync(
  dir + '/Skilled-Sapiens.gs',
  template.replace('REPLACE_WITH_PRIVATE_KEY', readFileSync(file, 'utf8')),
);
