import { link, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import { assign, classify } from '@/lib/audio-study';
import { commitMain, mainCount, pilotCount, readMain } from '@/lib/audio-db';
import { asksLoyalty, optionsFor, headphoneNote, proposedFeatures, otherPurchase, diagnostics, getSteps, historySchema, rounds, type Round, scenarioBudget, selection, stepIsComplete, version } from '@/lib/audio-survey';

const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('assign'), consent: z.literal(true), selection, source: z.enum(['direct','qr','campus','referral']) }),
  z.object({ action: z.literal('lock'), round: z.enum(rounds), choice: z.string().max(32), clicks: z.array(z.string().max(32)).max(100).default([]), other: otherPurchase.optional() }),
  z.object({ action: z.literal('finish'), history: historySchema, answers: diagnostics }),
]);
const invalid = () => Response.json({ error: 'Please check your answers and try again.' }, { status: 400 });
const now = () => new Date().toISOString();
type Assignment = NonNullable<ReturnType<typeof assign>>;
type Locked = {
  round: Round; choice: string; selectedBrand: string; selectedPrice: number | null;
  clicks: string[];
  other?: z.infer<typeof otherPurchase>;
  lockedAt: string;
};

async function read<T>(file: string): Promise<T | undefined> {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

// Publish a complete immutable record once, even for concurrent tabs or a lost response.
async function commit<T>(file: string, record: T): Promise<T> {
  const temp = file + '.' + randomUUID() + '.tmp';
  await writeFile(temp, JSON.stringify(record, null, 2), { flag: 'wx' });
  try { await link(temp, file); return record; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    return (await read<T>(file))!;
  } finally { await unlink(temp); }
}

const surveyMode = () => process.env.NODE_ENV === 'production'
  ? (process.env.VERCEL_ENV === 'production' ? 'main' : null)
  : process.env.AUDIO_SURVEY_MODE === 'pilot' ? 'pilot' : 'demo';

export async function GET() {
  const mode = surveyMode();
  if (!mode) return new Response(null, { status: 404 });
  let count: number | null = null;
  let pilot = 0;
  try {
    if (mode === 'main') {
      [count, pilot] = await Promise.all([mainCount(), pilotCount().catch(() => 0)]);
    } else {
      count = (await readdir(path.join(process.cwd(), '.tools', 'audio-survey', version, mode, 'responses')))
        .filter(name => name.endsWith('.json')).length;
    }
  } catch (error) {
    if (mode !== 'main' && (error as NodeJS.ErrnoException).code === 'ENOENT') count = 0;
  }
  return Response.json({ count, pilot }, { status: count === null ? 503 : 200, headers: {
    'Cache-Control': 'no-store',
    ...(mode === 'main' && count !== null ? { 'Vercel-CDN-Cache-Control': 'public, s-maxage=300' } : {}),
  } });
}

async function processSurvey(id: string, input: z.infer<typeof requestSchema>) {
  const mode = surveyMode();
  const live = mode === 'main';
  if (!mode) return new Response(null, { status: 404 });
  const root = path.join(process.cwd(), '.tools', 'audio-survey', version, mode);
  const directory = path.join(root, 'sessions', id);
  const assignmentFile = path.join(directory, 'assignment.json');
  const lockFile = (round: Round) => path.join(directory, round + '.json');
  const responseFile = path.join(root, 'responses', id + '.json');
  if (input.action === 'assign') {
    const assignment = assign(input.selection.interest);
    const proposed = {
      id, questionnaire_version: version, research_design_version: version, profile_version: version,
      mode, pilot: mode === 'pilot', recruitment_source: input.source, consent: true, adult_india: true,
      selection: input.selection, assignedAt: now(), scenario_budget: scenarioBudget, assignment,
      state: assignment ? 'assigned' : 'screened_out',
    };
    if (!live) await mkdir(directory, { recursive: true });
    const record: typeof proposed = live
      ? await commitMain('sessions/' + id + '/assignment.json', proposed)
      : await commit(assignmentFile, proposed);
    if (JSON.stringify(input.selection) !== JSON.stringify(record.selection)) return invalid();
    if (!record.assignment) return Response.json({ screenedOut: true });
    const { category, shelves } = record.assignment;
    return Response.json({ shelf: { category, products: shelves.round1 } });
  }

  type Stored = { assignment: Assignment | null };
  const record = live ? await readMain<Stored>('sessions/' + id + '/assignment.json') : await read<Stored>(assignmentFile);
  const previous = (round: Round) => live
    ? readMain<Locked>('sessions/' + id + '/' + round + '.json')
    : read<Locked>(lockFile(round));
  if (!record?.assignment) return invalid();
  const { category, shelves, concept } = record.assignment;
  if (input.action === 'lock') {
    const { round, choice, other } = input;
    if (other && (round === 'round1' || choice !== 'other')) return invalid();
    if (input.clicks.some(id => !shelves[round].some((p: {id:string; url?:string}) => p.id === id && p.url))) return invalid();
    const index = rounds.indexOf(round);
    if (index > 0 && !await previous(rounds[index - 1])) return invalid();
    const selected = shelves[round].find(p => p.id === choice);
    if (!selected && !optionsFor(round).some(p => p.value === choice)) return invalid();
    const proposed: Locked = {
      round, choice, selectedBrand: selected?.name ?? other?.brand ?? choice,
      selectedPrice: selected?.price ?? (typeof other?.price === 'number' ? other.price : null), other,
      clicks: input.clicks, lockedAt: now(),
    };
    const locked: Locked = live ? await commitMain('sessions/' + id + '/' + round + '.json', proposed) : await commit(lockFile(round), proposed);
    const next = rounds[index + 1];
    if (next) return Response.json({ locked, shelf: { category, products: shelves[next] } });
    return Response.json({ locked, followUp: { concept } });
  }

  const [first, second, third] = await Promise.all(rounds.map(previous));
  if (!first || !second || !third) return invalid();
  const a = input.answers;
  const answers = { ...a, ...input.history, round1: first.choice, round2: second.choice, round3: third.choice };
  const steps = getSteps(answers);
  const remaining = steps.slice(steps.indexOf('confidence'));
  if (asksLoyalty(answers) !== !!a.recommend ||
      !remaining.every(step => stepIsComplete(step, answers, { category, products: shelves.round3 }))) return invalid();

  const completed = {
    ...record, history: input.history, ...a, state: 'completed', completedAt: now(),
    rounds: [first, second, third], stated_real_budget: a.realBudget,
    switched_to_concept: third.choice === concept.id,
    round2_source: classify(second.choice, shelves.round2, record.assignment.nirvanaBand),
    transition: { from: second.choice, to: third.choice },
    displayed_profiles: {
      headphone_note: category === 'headphones' ? headphoneNote : undefined,
      proof: { ...concept, capabilities: proposedFeatures },
    },
  };
  if (live) {
    await commitMain('responses/' + id + '.json', completed);
  } else {
    await mkdir(path.dirname(responseFile), { recursive: true });
    await commit(responseFile, completed);
  }
  return Response.json({ ok: true });
}

export async function POST(request: Request) {
  if (!surveyMode()) return new Response(null, { status: 404 });
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return Response.json({ error: 'Unsupported request format.' }, { status: 415 });
  }
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'Open the survey to send a response.' }, { status: 403 });
  }

  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: 'Please check your answers.' }, { status: 400 });
  const decoder = new TextDecoder();
  let size = 0;
  let raw = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8000) {
        await reader.cancel();
        return Response.json({ error: 'The response is too long.' }, { status: 413 });
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return Response.json({ error: 'Please check your answers.' }, { status: 400 });
  } finally {
    reader.releaseLock();
  }

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return Response.json({ error: 'Please check your answers.' }, { status: 400 }); }

  const envelope = z.object({ id: z.uuidv4(), version: z.literal(version) }).safeParse(payload);
  const input = requestSchema.safeParse(payload);
  if (!envelope.success || !input.success) return invalid();
  try { return await processSurvey(envelope.data.id, input.data); }
  catch { return Response.json({ error: 'Could not save your response. Please retry.' }, { status: 503 }); }
}
