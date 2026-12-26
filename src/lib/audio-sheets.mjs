// Server only. The old Apps Script rejects this envelope because it has no
// top-level columns/values, so versioned records cannot land in the legacy tab.
async function requestSheets(payload) {
  const url = process.env.AUDIO_SURVEY_WEBHOOK_URL;
  const secret = process.env.AUDIO_SURVEY_WEBHOOK_SECRET;
  if (!secret || !url || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return null;
  try {
    const result = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, secret }),
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    });
    if (result.ok) return await result.json();
  } catch {
    // The original response remains available locally for a retry.
  }
  return null;
}

export async function syncAudioResponse(response) {
  if (!process.env.AUDIO_SURVEY_WEBHOOK_URL && !process.env.AUDIO_SURVEY_WEBHOOK_SECRET) return 'local';
  if (!['v6', 'v7'].includes(response.questionnaire_version)) return 'pending';
  const result = await requestSheets({ action: 'append_' + response.questionnaire_version, response });
  return result?.ok === true ? 'synced' : 'pending';
}

export async function getAudioResponseCount(mode, version) {
  const result = await requestSheets({ action: version === 'v7' ? 'count_v7' : 'count', mode });
  return result?.ok === true && result.mode === mode && Number.isSafeInteger(result.count) && result.count >= 0
    ? result.count : null;
}

// The production server filesystem is ephemeral. Apps Script owns the first
// assignment and each immutable round choice across instances and retries.
export async function mainSession(id, field, value) {
  const result = await requestSheets({ action: 'session_v7', id, field, value });
  if (result?.ok !== true || !result.session) throw new Error('Survey session unavailable');
  return result.session;
}
