const SPREADSHEET_ID = '1DNGlow0k0hLJdwQxEk-HPXQ3lPVrrv3h6ojGdCGcgTc';
const RESPONSE_TAB = 'Audio Purchase Lab responses';

function doPost(event) {
  const reply = (ok) => ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
  let body;
  try {
    if (!event.postData || event.postData.length > 60000) return reply(false);
    body = JSON.parse(event.postData.contents);
  } catch {
    return reply(false);
  }

  const expectedSecret = PropertiesService.getScriptProperties().getProperty('AUDIO_SURVEY_WEBHOOK_SECRET');
  if (!expectedSecret || !body || body.secret !== expectedSecret) return reply(false);
  if (body.action === 'session_v7') return handleMainSession(body);
  if (body.action === 'count' || body.action === 'count_v7') {
    const mode = body.mode;
    const version = body.action === 'count_v7' ? 'v7' : 'v6';
    if ((version === 'v7' || mode !== undefined) && !validMode(version, mode)) return reply(false);
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(mode ? 'Audio Lab ' + version + ' ' + mode : RESPONSE_TAB);
    const rows = sheet ? sheet.getLastRow() - 1 : 0;
    const count = rows > 0 ? sheet.getRange(2, 1, rows, 1).getValues().filter(([id]) => id !== '').length : 0;
    return ContentService.createTextOutput(JSON.stringify({ ok: true, count, mode, supportsV6: true })).setMimeType(ContentService.MimeType.JSON);
  }
  let { columns, values } = body;
  let tab = RESPONSE_TAB;
  if (body.action === 'append_v6' || body.action === 'append_v7') {
    const r = body.response;
    const version = body.action === 'append_v7' ? 'v7' : 'v6';
    if (!r || r.questionnaire_version !== version || r.state !== 'completed' ||
        (version === 'v7' && r.research_design_version !== version) ||
        !validMode(version, r.mode) || !r.assignment || !r.history ||
        !Array.isArray(r.rounds) || r.rounds.length !== 3) return reply(false);
    tab = 'Audio Lab ' + version + ' ' + r.mode;
    const row = {
      response_id: r.id, questionnaire_version: r.questionnaire_version,
      mode: r.mode, source: r.recruitment_source, category: r.assignment.category,
      round1: r.rounds[0].choice, round2: r.rounds[1].choice, round3: r.rounds[2].choice,
      round2_source: r.round2_source, switched_to_concept: r.switched_to_concept,
      round1_price: r.rounds[0].selectedPrice, round2_price: r.rounds[1].selectedPrice,
      round3_price: r.rounds[2].selectedPrice, confidence: r.confidence,
      purchased: r.history.purchased, prior_brand: r.history.priorBrand, prior_price: r.history.priorPrice,
      prior_range: r.history.priorRange, prior_period: r.history.priorPeriod,
      real_budget: r.stated_real_budget, reason: r.reason, wired_use: r.wiredUse,
      laptop_choice: r.laptopChoice, personalisation: r.personalisation, switching: r.switching,
      recommend: r.recommend, proof: r.proof, age: r.age, occupation: r.occupation, region: r.region,
      round2_clicks: JSON.stringify(r.rounds[1].clicks), round3_clicks: JSON.stringify(r.rounds[2].clicks)
    };
    if (version === 'v6') row.response_json = JSON.stringify(r);
    columns = Object.keys(row);
    values = columns.map(key => row[key] == null ? '' : row[key]);
  }
  if (!Array.isArray(columns) || !Array.isArray(values) || columns.length !== values.length ||
      columns[0] !== 'response_id' || !/^[0-9a-f-]{36}$/i.test(values[0]) ||
      !columns.every(column => typeof column === 'string' && /^[a-z0-9_]+$/.test(column))) return reply(false);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(12000)) return reply(false);
  try {
    const book = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = book.getSheetByName(tab) || book.insertSheet(tab);
    const lastRow = sheet.getLastRow();
    if (!lastRow) {
      const extra = columns.length - sheet.getMaxColumns();
      if (extra > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), extra);
      sheet.getRange(1, 1, 1, columns.length).setValues([columns]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    } else {
      const width = sheet.getLastColumn();
      // Existing v6 tabs may still have the old timestamp column during rollout.
      if (body.action === 'append_v6' && width === columns.length + 1) {
        columns.splice(1, 0, 'completed_at');
        values.splice(1, 0, '');
      }
      // Accept the previous v7 header until the owner removes the last column.
      if (body.action === 'append_v7' && width === columns.length + 1) {
        columns.push('response_json');
        values.push('');
      }
      if (width !== columns.length ||
          sheet.getRange(1, 1, 1, width).getValues()[0].some((column, index) => column !== columns[index])) {
        return reply(false);
      }
    }

    if (lastRow > 1 && sheet.getRange(2, 1, lastRow - 1, 1).createTextFinder(values[0]).matchEntireCell(true).findNext()) return reply(true);
    // Store formula-like respondent text literally in Google Sheets.
    const row = values.map(value => typeof value === 'string' && /^[\s]*[=+\-@]/.test(value) ? "'" + value : value);
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    return reply(true);
  } catch {
    return reply(false);
  } finally {
    lock.releaseLock();
  }
}

function validMode(version, mode) {
  return ['demo', 'pilot'].includes(mode) || (version === 'v7' && mode === 'main');
}

// Store only the assignment and immutable choices here. Only completed
// responses are appended to the separate 32-column research tab.
function handleMainSession(body) {
  const reply = session => ContentService.createTextOutput(JSON.stringify({ ok: !!session, session }))
    .setMimeType(ContentService.MimeType.JSON);
  const { id, field, value } = body;
  const fields = ['assignment', 'round1', 'round2', 'round3'];
  const index = fields.indexOf(field);
  if (!/^[0-9a-f-]{36}$/i.test(id) || (field !== 'read' && (index < 0 || !value))) return reply(null);
  if (index === 0 && (value.id !== id || value.mode !== 'main' || value.questionnaire_version !== 'v7')) return reply(null);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return reply(null);
  try {
    const book = SpreadsheetApp.openById(SPREADSHEET_ID);
    const name = 'Audio Lab v7 sessions';
    const sheet = book.getSheetByName(name) || book.insertSheet(name);
    if (!sheet.getLastRow()) sheet.appendRow(['response_id', ...fields]);
    const last = sheet.getLastRow();
    const match = last > 1 && sheet.getRange(2, 1, last - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
    if (!match) {
      if (index !== 0) return reply(null);
      sheet.appendRow([id, JSON.stringify(value)]);
      SpreadsheetApp.flush();
      return reply({ assignment: value });
    }
    const row = match.getRow();
    const cells = sheet.getRange(row, 2, 1, fields.length).getValues()[0];
    if (index > 0 && !cells[index - 1]) return reply(null);
    if (index >= 0 && !cells[index]) {
      cells[index] = JSON.stringify(value);
      sheet.getRange(row, index + 2).setValue(cells[index]);
      SpreadsheetApp.flush();
    }
    const session = {};
    fields.forEach((key, i) => { if (cells[i]) session[key] = JSON.parse(cells[i]); });
    return reply(session);
  } finally {
    lock.releaseLock();
  }
}
