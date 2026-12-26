import { get, list, put } from '@vercel/blob';

const prefix = 'audio/v7/main/';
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
