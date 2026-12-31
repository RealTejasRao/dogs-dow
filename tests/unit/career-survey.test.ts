import { afterEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/career-survey/route';
import { markets, pathFor, responseRow } from '@/lib/career-survey';
const id = crypto.randomUUID();
const valid = (country: string) =>
  pathFor(country).map((q, i) => (i === 0 ? country : q.options[i === 1 ? 1 : 0]));
const submit = (answers: string[], followUp = '', email = '', ageConfirmed = true) =>
  POST(
    new Request('http://localhost/api/career-survey', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, ageConfirmed, answers, followUp, email }),
    }),
  );
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
test.each(markets)('$name validates the full local path', ({ name, price, programme }) => {
  const a = valid(name);
  expect(a).toHaveLength(8);
  expect(responseRow(id, a, 'Yes', 'test@example.org')).toEqual([
    id,
    name === 'United Arab Emirates' ? 'UAE' : name,
    programme.name,
    ...a.slice(1),
    'v5',
    ...price.split(' '),
    'Yes',
    'test@example.org',
  ]);
  expect(responseRow(id, a, '', '')?.slice(-2)).toEqual(['', '']);
  const foreign = markets.find((m) => m.name !== name)!;
  a[5] = foreign.local.options[0];
  expect(responseRow(id, a, '', '')).toBeNull();
});
test('screens out ineligible answers and rejects wrong contact consent', async () => {
  const a = valid('Singapore');
  expect((await submit(a, '', '', false)).status).toBe(400);
  expect((await submit(['Other', ...a.slice(1)])).status).toBe(400);
  for (const m of markets) {
    const x = valid(m.name);
    const career = m.price.startsWith('SGD') || m.price.startsWith('AED');
    const i = career ? 1 : 2;
    x[i] = pathFor(m.name)[i].options[career ? 0 : 5];
    expect((await submit(x)).status).toBe(400);
  }
  for (const [choice, email] of [
    ['No', 'test@example.org'],
    ['', 'test@example.org'],
    ['Yes', 'invalid'],
    ['Yes', '=x@example.org'],
  ])
    expect((await submit(a, choice, email)).status).toBe(400);
});
test('preview never sends and contact is optional', async () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  vi.stubEnv('VERCEL_ENV', 'preview');
  for (const answer of ['Yes', 'No', ''])
    expect(await (await submit(valid('Indonesia'), answer)).json()).toEqual({ ok: true, preview: true });
  expect(send).not.toHaveBeenCalled();
});
test('live requires confirmation and reuses the ID', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('CAREER_SHEETS_URL', 'https://script.google.com/macros/s/example/exec');
  vi.stubEnv('CAREER_SHEETS_KEY', 'example');
  const send = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ok: false }))
    .mockResolvedValueOnce(Response.json({ ok: true }));
  vi.stubGlobal('fetch', send);
  const a = valid('Vietnam');
  expect((await submit(a)).status).toBe(503);
  expect((await submit(a)).status).toBe(200);
  for (const [, init] of send.mock.calls)
    expect(JSON.parse(init.body).row).toEqual(responseRow(id, a, '', ''));
});
