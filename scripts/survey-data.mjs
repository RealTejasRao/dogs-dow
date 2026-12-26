import { get, list, put } from '@vercel/blob';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';

export function flatten(r) {
  const [a,b,c] = r.rounds;
  const h = r.history;
  return {
    response_id:r.id, questionnaire_version:r.questionnaire_version, mode:r.mode,
    source:r.recruitment_source, category:r.assignment.category,
    round1:a.choice, round2:b.choice, round3:c.choice, round2_source:r.round2_source,
    switched_to_concept:r.switched_to_concept, round1_price:a.selectedPrice,
    round2_price:b.selectedPrice, round3_price:c.selectedPrice, confidence:r.confidence,
    purchased:h.purchased, prior_brand:h.priorBrand, prior_price:h.priorPrice,
    prior_range:h.priorRange, prior_period:h.priorPeriod, real_budget:r.stated_real_budget,
    reason:r.reason, wired_use:r.wiredUse, laptop_choice:r.laptopChoice,
    personalisation:r.personalisation, switching:r.switching, recommend:r.recommend,
    proof:r.proof, age:r.age, occupation:r.occupation, region:r.region,
    round2_clicks:JSON.stringify(b.clicks), round3_clicks:JSON.stringify(c.clicks),
  };
}

export function parseArchive(text) {
  const lines = text.replace(/^\uFEFF/,'').replace(/\r/g,'').replace(/\n+$/,'').split('\n');
  const headings = lines[0].split('\t');
  const id = headings.indexOf('response_id');
  if (id < 0 || !headings.includes('round3') || !headings.includes('category') || lines.length < 2)
    throw Error('Copy the survey rows including the header row from Excel or Sheets.');
  const ids = new Set();
  for (const line of lines.slice(1)) {
    const cells = line.split('\t');
    if (cells.length !== headings.length || !cells[id] || ids.has(cells[id]))
      throw Error('Check for missing or duplicate IDs, uneven rows, or line breaks in cells.');
    ids.add(cells[id]);
  }
  return {count:ids.size, data:lines.join('\r\n')};
}

async function files(prefix) {
  const paths = [];
  let cursor;
  do {
    const page = await list({prefix,cursor,limit:1000});
    paths.push(...page.blobs.map(b=>b.pathname));
    cursor = page.cursor;
  } while (cursor);
  return paths;
}
async function read(path) {
  const blob = await get(path,{access:'private',useCache:false});
  if (blob?.statusCode !== 200) throw Error('Incomplete download. Please retry.');
  return new Response(blob.stream).text();
}
function quote(value) {
  const cell = String(value ?? '').replace(/^(?=\s*[=+@-])/,"'");
  return '"' + cell.replaceAll('"','""') + '"';
}
async function run() {
  const ui = createInterface({input:process.stdin,output:process.stdout});
  try {
    const choice = process.argv[2] ?? await ui.question('1  Export live CSV\n2  Archive copied rows separately\n3  Download archives\nChoose 1, 2 or 3 > ');
    const folder = '.tools/survey-exports';
    await mkdir(folder,{recursive:true});
    if (choice==='2') {
      await ui.question('Copy the spreadsheet including headers, then press Enter here. ');
      const text = execFileSync('powershell.exe',['-NoProfile','-Command','[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Console]::Write((Get-Clipboard -Raw))'],{encoding:'utf8',maxBuffer:16*1024*1024});
      const {count,data} = parseArchive(text);
      const key = 'audio/imports/' + createHash('sha256').update(data).digest('hex') + '.tsv';
      console.log(count + ' rows. This private archive stays separate from live responses and the public counter.');
      if ((await ui.question('Type SAVE to upload > ')).trim()!=='SAVE') return;
      if ((await files(key)).length) return console.log('Already archived.');
      await put(key,data,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'text/tab-separated-values'});
      console.log('Archived',count,'rows.');
    } else if (choice==='3') {
      for (const path of await files('audio/imports/')) {
        const name=folder+'/archive-'+path.split('/').pop();
        await writeFile(name,'\uFEFF'+await read(path));
        console.log(name);
      }
    } else if (choice==='1') {
      const paths = await files('audio/v7/main/responses/');
      if (!paths.length) return console.log('No completed live responses yet.');
      const rows=[];
      for(let i=0;i<paths.length;i+=6) {
        rows.push(...await Promise.all(paths.slice(i,i+6).map(async p=>flatten(JSON.parse(await read(p))))));
      }
      const table=[Object.keys(rows[0]),...rows.map(r=>Object.values(r))];
      const name=folder+'/live-'+Date.now()+'.csv';
      await writeFile(name,'\uFEFF'+table.map(row=>row.map(quote).join(',')).join('\r\n'));
      console.log('Exported',rows.length,'responses to',name);
    }
  } finally { ui.close(); }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  run().catch(error=>{console.error(error.message);process.exitCode=1;});
