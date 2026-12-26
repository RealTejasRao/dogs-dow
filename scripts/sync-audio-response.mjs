import { readFile } from 'node:fs/promises';
import { syncAudioResponse } from '../src/lib/audio-sheets.mjs';

const [mode, id, version = 'v7'] = process.argv.slice(2);
if (!['v6', 'v7'].includes(version) || !['demo', 'pilot'].includes(mode) || !/^[a-f0-9-]{36}$/i.test(id)) {
  throw new Error('Usage: node --env-file=.env.local scripts/sync-audio-response.mjs <demo|pilot> <response-id> [v7|v6]');
}
const saved = JSON.parse(await readFile(`.tools/audio-survey/${version}/${mode}/responses/${id}.json`, 'utf8'));
if (saved.id !== id || saved.mode !== mode || saved.state !== 'completed' || saved.questionnaire_version !== version) {
  throw new Error('Record does not match the requested version and response.');
}
const result = await syncAudioResponse(saved);
console.log('Google Sheets', result);
if (result !== 'synced') process.exitCode = 1;
