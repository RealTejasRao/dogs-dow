import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, expect, test, vi } from 'vitest';
import { getAudioResponseCount, syncAudioResponse } from '@/lib/audio-sheets.mjs';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test.each(['demo','pilot'])('v6 and v7 %s sync selects an isolated tab and deduplicates retries', async mode => {
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_URL','https://script.google.com/macros/s/test/exec');
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_SECRET','test-secret');
  const rows: unknown[][] = [];
  const sheet = {
    getLastRow: () => rows.length, getLastColumn: () => rows[0].length,
    getMaxColumns: () => 50, setFrozenRows: vi.fn(),
    getRange: (start: number) => ({
      setValues: (data: unknown[][]) => { rows.push(...data); return {setFontWeight: vi.fn()}; },
      getValues: () => rows.slice(start - 1),
      createTextFinder: (id: string) => ({matchEntireCell: () => ({findNext: () => rows.some(row => row[0] === id)})}),
    }),
    appendRow: (row: unknown[]) => rows.push(row),
  };
  const book = { getSheetByName: vi.fn(() => sheet) };
  const script = readFileSync('scripts/audio-survey-sheets.gs','utf8');
  const post = runInNewContext(script + '\ndoPost', {
    PropertiesService: {getScriptProperties: () => ({getProperty: () => 'test-secret'})},
    SpreadsheetApp: { openById: () => book, flush: vi.fn() },
    LockService: { getScriptLock: () => ({tryLock: () => true, releaseLock: vi.fn()}) },
    ContentService: { MimeType: {}, createTextOutput: (json: string) => ({setMimeType: () => new Response(json)}) },
  });
  const saved = { id: '16e9b379-03a0-421c-92ac-7626e7cbdf21', questionnaire_version:'v6',
    state:'completed',completedAt:'2026-12-26T00:00:00Z',mode,assignment:{category:'earbuds'},history:{purchased:false},
    rounds:[{choice:'sony'},{choice:'other',clicks:[]},{choice:'boat-concept-earbuds',clicks:[]}],
    switched_to_concept:true, round2_source:'other_product' };
  vi.stubGlobal('fetch', vi.fn(async (_, request) => post({postData:{contents:request.body,length:request.body.length}})));
  expect(await syncAudioResponse(saved)).toBe('synced');
  expect(await syncAudioResponse(saved)).toBe('synced');
  expect(book.getSheetByName.mock.calls).toEqual([[`Audio Lab v6 ${mode}`],[`Audio Lab v6 ${mode}`]]);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveLength(33);
  expect(rows[0].slice(0,2)).toEqual(['response_id','questionnaire_version']);
  expect(rows[0]).not.toContain('completed_at');
  expect(JSON.parse(String(rows[1].at(-1)))).toEqual(saved);
  rows.push(['']);
  expect(await getAudioResponseCount(mode,'v6')).toBe(1);
  expect(book.getSheetByName).toHaveBeenLastCalledWith(`Audio Lab v6 ${mode}`);
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_SECRET','incorrect');
  expect(await getAudioResponseCount(mode,'v6')).toBeNull();
  expect(await syncAudioResponse(saved)).toBe('pending');
  expect(rows).toHaveLength(3);

  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_SECRET','test-secret');
  rows.pop();
  rows[0].splice(1,0,'completed_at');
  rows[1].splice(1,0,saved.completedAt);
  const next = {...saved, id: '26e9b379-03a0-421c-92ac-7626e7cbdf21'};
  expect(await syncAudioResponse(next)).toBe('synced');
  expect(rows[1][1]).toBe(saved.completedAt);
  expect(rows[2].slice(0,3)).toEqual([next.id,'','v6']);
  rows[0][1] = 'unexpected';
  expect(await syncAudioResponse(next)).toBe('pending');
  for (const row of rows) row.splice(1,1);
  expect(await syncAudioResponse(next)).toBe('synced');
  expect(rows).toHaveLength(3);
  expect(await getAudioResponseCount(mode,'v6')).toBe(2);

  const original = rows.splice(0);
  const v7 = {...saved, questionnaire_version:'v7', research_design_version:'v7',
    assignment:{category:'headphones'}, round2_source:'nirvana_in_band',
    rounds:[{choice:'sony',selectedPrice:7999},{choice:'boat-eutopia-2-anc',selectedPrice:4999,clicks:[]},
      {choice:'boat-concept-headphones',selectedPrice:7999,clicks:[]}]};
  expect(await getAudioResponseCount(mode,'v7')).toBe(0);
  expect(book.getSheetByName).toHaveBeenLastCalledWith('Audio Lab v7 '+mode);
  expect(await syncAudioResponse(v7)).toBe('synced');
  expect(book.getSheetByName).toHaveBeenLastCalledWith('Audio Lab v7 '+mode);
  expect(rows[0]).toEqual(original[0].slice(0,-1));
  expect(rows[0]).toHaveLength(32);
  expect(rows[0]).not.toContain('response_json');
  expect(Object.fromEntries(rows[0].map((name,i)=>[name,rows[1][i]]))).toMatchObject({
    round2:'boat-eutopia-2-anc', round3:'boat-concept-headphones', round2_source:'nirvana_in_band',
    switched_to_concept:true, round1_price:7999, round2_price:4999, round3_price:7999,
  });
  expect(rows[1].at(-1)).toBe('[]');
  expect(await getAudioResponseCount(mode,'v7')).toBe(1);
  rows[0].push('response_json');
  rows[1].push('old record');
  const retry = {...v7, id:next.id};
  expect(await syncAudioResponse(retry)).toBe('synced');
  expect(rows[1].at(-1)).toBe('old record');
  expect(rows[2].at(-1)).toBe('');
  for (const row of rows) row.pop();
  expect(await syncAudioResponse(retry)).toBe('synced');
  expect(await syncAudioResponse({...v7,id:'36e9b379-03a0-421c-92ac-7626e7cbdf21'})).toBe('synced');
  expect(rows[3]).toHaveLength(32);
  expect(await getAudioResponseCount(mode,'v7')).toBe(3);
});

test('count accepts zero and rejects unrelated or invalid totals', async () => {
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_URL','https://script.google.com/macros/s/test/exec');
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_SECRET','test-secret');
  for (const result of [{mode:'demo',count:0}, {count:3}, {mode:'pilot',count:4}, {mode:'demo',count:-1}]) {
    vi.stubGlobal('fetch', async () => Response.json({ok:true,...result}));
    expect(await getAudioResponseCount('demo','v7')).toBe(result.count === 0 ? 0 : null);
  }
});
