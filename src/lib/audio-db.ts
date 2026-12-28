import { get, list, put } from '@vercel/blob';

const prefix = 'audio/v7/main/';
// Only include verified pilot batches. Other imports can contain test data.
const pilotFiles = [
  'audio/imports/eb2b1fc4346af057b5ae9cc24873e0b87300de3cd082630543e5b1c366faea6f.tsv',
  'audio/imports/715a42bc12e8500b1751f71a05eb9aba000ed3a3b59c6db164041057b3b76491.tsv',
  'audio/imports/fd5d8e9fbb5476613527a580cb83b820d89cd7729d85fe1fe3cf7de5659646c4.tsv',
];
let pilotTotal: number | undefined;
async function pilotIds(pilotFile: string) {
  const result = await get(pilotFile, { access: 'private' });
  if (result?.statusCode !== 200) return null;
  const [header, ...rows] = (await new Response(result.stream).text()).split(/\r?\n/);
  const columns = header.split('\t');
  const id = columns.indexOf('response_id');
  const mode = columns.indexOf('mode');
  const version = columns.indexOf('questionnaire_version');
  const ids = new Set<string>();
  for (const row of rows) {
    const fields = row.split('\t');
    if (fields[id] && fields[mode] === 'pilot' && fields[version] === 'v7') ids.add(fields[id]);
  }
  return ids;
}

export async function pilotCount() {
  if (pilotTotal !== undefined) return pilotTotal;
  const batches = await Promise.all(pilotFiles.map(file => pilotIds(file).catch(() => null)));
  const ids = new Set<string>();
  for (const batch of batches) batch?.forEach(id => ids.add(id));
  if (batches.includes(null)) return ids.size;
  pilotTotal = ids.size;
  return pilotTotal;
}

export async function mainCount() {
  let total = 0;
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: prefix + 'responses/', limit: 1000, cursor });
    total += page.blobs.length;
    cursor = page.cursor;
  } while (cursor);
  return total;
}

export async function readMain<T>(file: string): Promise<T | undefined> {
  const result = await get(prefix + file, { access: 'private', useCache: false });
  if (!result) return undefined;
  if (result.statusCode !== 200) throw new Error('Storage unavailable');
  return new Response(result.stream).json();
}

export async function commitMain<T>(file: string, value: T): Promise<T> {
  try {
    await put(prefix + file, JSON.stringify(value), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false,
    });
    return value;
  } catch (error) {
    // Resolve concurrent first writes and lost acknowledgements from the immutable object.
    const existing = await readMain<T>(file);
    if (!existing) throw error;
    return existing;
  }
}
