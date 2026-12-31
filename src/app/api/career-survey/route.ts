import { z } from 'zod';
import { responseRow } from '@/lib/career-survey';

const schema = z
  .object({
    id: z.uuidv4(),
    ageConfirmed: z.literal(true),
    answers: z.array(z.string().max(180)).length(8),
    followUp: z.enum(['', 'Yes', 'No']),
    email: z.union([
      z.literal(''),
      z
        .email()
        .max(254)
        .refine((v) => !/^[=+@-]/.test(v)),
    ]),
  })
  .strict();
const fail = (status: number) => Response.json({ ok: false }, { status });

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return fail(403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail(415);
  const size = Number(request.headers.get('content-length'));
  if (size > 8192) return fail(413);
  const reader = request.body?.getReader();
  if (!reader) return fail(400);
  let body = '';
  const decoder = new TextDecoder();
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 8192) {
        await reader.cancel();
        return fail(413);
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return fail(400);
  }
  let data: unknown;
  try {
    data = JSON.parse(body + decoder.decode());
  } catch {
    return fail(400);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) return fail(400);
  const row = responseRow(parsed.data.id, parsed.data.answers, parsed.data.followUp, parsed.data.email);
  if (!row) return fail(400);
  if (process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV !== 'production')
    return Response.json({ ok: true, preview: true });
  const url = process.env.CAREER_SHEETS_URL?.trim(),
    key = process.env.CAREER_SHEETS_KEY?.trim();
  if (!url || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) || !key) return fail(503);
  try {
    const result = await fetch(url, {
      method: 'POST',
      body: JSON.stringify({ action: 'submit', key, row }),
      signal: AbortSignal.timeout(18000),
      cache: 'no-store',
    });
    if (result.ok && (await result.json()).ok === true) return Response.json({ ok: true });
  } catch {
    /* Retrying with the same ID is safe. */
  }
  return fail(503);
}
