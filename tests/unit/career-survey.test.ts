import { afterEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/career-survey/route';
import { markets, options, questions, responseRow } from '@/lib/career-survey';
const id = crypto.randomUUID();
const answers = questions.map((_, i) => [options(i, 'Singapore')[0]]);
const submit = (values: string[][], ageConfirmed = true) =>
  POST(
    new Request('http://localhost/api/career-survey', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, ageConfirmed, answers: values }),
    }),
  );
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
test.each(markets)('only accepts $name brackets and records currency', ({ name, currency, prices }) => {
  const a = answers.slice();
  a[0] = [name];
  a[3] = [options(3, name)[0]];
  for (const price of ['Free only', ...prices, 'Unsure']) {
    a[7] = [price];
    const row = responseRow(id, a);
    expect(row).toHaveLength(15);
    expect(row?.slice(-3)).toEqual([currency, price, a[8][0]]);
  }
  a[7] = [name === 'Vietnam' ? '2M+' : '5M+'];
  expect(responseRow(id, a)).toBeNull();
});
test('rejects ineligible or invalid entries and isolates previews', async () => {
  vi.stubEnv('VERCEL_ENV', 'preview');
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  expect((await submit(answers, false)).status).toBe(400);
  for (const country of ['India', 'Other'])
    expect((await submit([[country], ...answers.slice(1)])).status).toBe(400);
  for (const i of [2, 3, 5, 6, 9]) {
    const a = answers.slice();
    a[i] = options(i, 'Singapore').slice(0, (questions[i].max ?? 1) + 1);
    expect((await submit(a)).status).toBe(400);
    a[i] = [options(i, 'Singapore')[0], options(i, 'Singapore').at(-1)!];
    expect((await submit(a)).status).toBe(400);
    a[i] = [...answers[i], ...answers[i]];
    expect((await submit(a)).status).toBe(400);
  }
  expect(await (await submit(answers)).json()).toEqual({ ok: true, preview: true });
  expect(send).not.toHaveBeenCalled();
});
test('maps scenario confidence and payment to v4 without mixing country paths', () => {
  const a = answers.slice();
  a[5] = options(5).slice(0, 2);
  for (const confidence of options(9)) {
    a[9] = [confidence];
    expect(responseRow(id, a)).toEqual([
      id,
      'Singapore',
      'Career Transition',
      confidence,
      a[1][0],
      a[2][0],
      a[3][0],
      a[4][0],
      ...a[5],
      'v4',
      a[6][0],
      'SGD',
      'Free only',
      a[8][0],
    ]);
  }
  a[3] = [options(3, 'Indonesia')[0]];
  expect(responseRow(id, a)).toBeNull();
});
test('production requires confirmation and reuses the row ID on retry', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('CAREER_SHEETS_URL', 'https://script.google.com/macros/s/example/exec');
  vi.stubEnv('CAREER_SHEETS_KEY', 'example');
  const send = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ok: false }))
    .mockResolvedValueOnce(Response.json({ ok: true }));
  vi.stubGlobal('fetch', send);
  expect((await submit(answers)).status).toBe(503);
  expect((await submit(answers)).status).toBe(200);
  for (const [, init] of send.mock.calls) expect(JSON.parse(init.body).row).toEqual(responseRow(id, answers));
});
