import { afterEach, expect, test, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POST } from '@/app/api/audio-survey/route';
import * as study from '@/lib/audio-study';
import { assign, classify } from '@/lib/audio-study';
import { confidence, asksLoyalty, interests, getSteps, progressByStep, rounds } from '@/lib/audio-survey';

const lanes = ['earbuds','headphones'] as const;
test.each(lanes)('fixed prices, random order and all six concept positions in %s',category => {
  const index = Number(category === 'headphones');
  const prices = index ? [2399,3999,4999,7999,8490] : [2699,3199,5549,6499,7490];
  for (let pos=0; pos<6; pos++) {
    const {shelves,concept} = assign(interests[index], n=>n===6 ? pos : n-1)!;
    expect(shelves.round1).toHaveLength(4);
    expect(new Set(shelves.round1.map(p=>p.name)).size).toBe(4);
    expect(shelves.round1.every(p=>p.price===(index ? 7999 : 5999))).toBe(true);
    expect(shelves.round2.map(p=>p.price).sort()).toEqual(prices);
    expect(shelves.round2.every(p=>p.image && p.url && p.battery && p.warranty)).toBe(true);
    expect(shelves.round3[pos]).toEqual(concept);
    expect(concept.url).toBeUndefined();
    expect(shelves.round3.filter(p=>p.id!==concept.id)).toEqual(shelves.round2);
    expect(shelves.round2).not.toEqual(assign(interests[index],()=>0)!.shelves.round2);
  }
});

test('category routes and screened-out respondents', () => {
  expect(assign(interests[2],()=>0)?.category).toBe('earbuds');
  expect(assign(interests[2],n=>n-1)?.category).toBe('headphones');
  expect(assign(interests[3])).toBeNull();
});

test('recommendation only for confirmed boAt purchases through ₹5,000', () => {
  const history = { purchased:true, priorBrand:'boAt', priorPrice:5000 } as const;
  expect(asksLoyalty(history)).toBe(true);
  expect(asksLoyalty({...history,priorPrice:5001})).toBe(false);
  expect(asksLoyalty({...history,priorBrand:'Sony'})).toBe(false);
  expect(asksLoyalty({...history,priorPrice:'unknown'})).toBe(false);
});

let directory: string | undefined;
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});


test.each(lanes)('locked choices, click logs and all switching classes for %s',async category=>{
  directory = await mkdtemp(path.join(tmpdir(),'audio-v7-'));
  vi.spyOn(process,'cwd').mockReturnValue(directory);
  const index = Number(category==='headphones');
  const interest = interests[index];
  const mode = index ? 'pilot' : 'demo';
  vi.stubEnv('AUDIO_SURVEY_MODE',mode);
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_URL','');
  vi.stubEnv('AUDIO_SURVEY_WEBHOOK_SECRET','');
  const products = assign(interest)!.shelves.round2;
  const cases: [string,string,{brand?:string;range?:string;price?:number|string}?][] = [
    [index?'boat-751-anc':'boat-zenith-pro',index?'nirvana_outside_band':'nirvana_in_band'],
    [index?'boat-eutopia-2-anc':'boat-ivy-pro',index?'nirvana_in_band':'nirvana_outside_band'],
    [products.find(p=>p.name==='Sony')!.id,'competitor_above_5000'],
    [products.find(p=>p.price<5000 && p.name!=='boAt')!.id,'competitor_up_to_5000'],
    ['other','other_product',{brand:'boAt',range:'Rockerz',price:3000}],
    ['other','other_product',{brand:'Unknown',price:'unknown'}],
    ['other','other_product'],['undecided','undecided'],['none','no_purchase'],
  ];
  const band=study.nirvanaBands[category];
  for(const price of [band.min-1,band.min,band.max,band.max+1]){
    expect(classify('test',[{id:'test',name:'boAt',price}],band)).toBe(price<band.min||price>band.max?'nirvana_outside_band':'nirvana_in_band');
  }
  for (const [choice,source,other] of cases) {
    const id = randomUUID();
    const post = (body:object)=>POST(new Request('http://localhost/api/audio-survey',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,version:'v7',...body}),
    }));
    const start={action:'assign',selection:{interest},consent:true,source:'direct'};
    expect((await post({...start,version:'v6'})).status).toBe(400);
    const first = await (await post(start)).json();
    expect(await (await post(start)).json()).toEqual(first);
    const history = index ? {purchased:true,priorBrand:'boAt',priorPrice:5000,priorRange:'Nirvana'} : {purchased:false};
    const lock={action:'lock',round:'round1',choice:'sony'};
    expect((await post({action:'lock',round:'round2',choice})).status).toBe(400);
    const second = await (await post(lock)).json();
    expect(await (await post({...lock,choice:'boat'})).json()).toEqual(second);
    const clicks=[second.shelf.products[0].id];
    const middle = {action:'lock',round:'round2',choice,other,clicks};
    expect((await post({...middle,clicks:['invented']})).status).toBe(400);
    const third = await (await post(middle)).json();
    expect(await (await post({...middle,choice:'none',other:undefined,clicks:[]})).json()).toEqual(third);
    const final = {action:'lock',round:'round3',choice:'boat-concept-'+category};
    expect((await post({...final,clicks:[final.choice]})).status).toBe(400);
    const result=await (await post(final)).json();
    expect(await (await post({...final,choice:'none'})).json()).toEqual(result);
    const steps=getSteps({round3:final.choice});
    expect(steps[steps.indexOf('confidence')+1]).toBe('history');
    expect(steps.every((step,i)=>!i||progressByStep[step]>progressByStep[steps[i-1]])).toBe(true);
    const answers={confidence:confidence[0],realBudget:2000,reason:'Additional functionality',
      ...(index ? {wiredUse:'Never',laptopChoice:'Bluetooth',recommend:'Yes'} : {personalisation:'No',switching:'Often'}),
      proof:'Not sure',age:'18–24',occupation:'Student'};
    expect((await post({action:'finish',history,answers:{...answers,proof:undefined}})).status).toBe(400);
    expect((await post({action:'finish',history,answers})).status).toBe(200);
    const file=path.join(directory,'.tools','audio-survey','v7',mode,'responses',id+'.json');
    const saved=JSON.parse(await readFile(file,'utf8'));
    expect(saved).toMatchObject({mode,history,...answers,questionnaire_version:'v7',research_design_version:'v7',round2_source:source,switched_to_concept:true});
    expect(saved.rounds.map((r:{choice:string})=>r.choice)).toEqual(['sony',choice,final.choice]);
    expect(saved.transition).toEqual({from:choice,to:final.choice});
    expect(saved.assignment.nirvanaBand).toEqual(band);
    if(source.startsWith('nirvana_')) expect(saved.rounds[1].selectedPrice).toBe(products.find(p=>p.id===choice)!.price);
    expect(saved.rounds[1].clicks).toEqual(clicks);
    expect(saved.rounds[1].other).toEqual(other);
    expect(saved.rounds[2].selectedPrice).toBe(index?7999:5999);
    expect(rounds.map(round=>saved.assignment.shelves[round])).toEqual([first,second,third].map(r=>r.shelf.products));
  }
  vi.stubEnv('NODE_ENV','production');
  expect((await POST(new Request('http://localhost/api/audio-survey',{method:'POST'}))).status).toBe(404);
});
test('repeated assignment keeps the original draw, isolates modes and omits request identifiers', async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'audio-modes-'));
  vi.spyOn(process, 'cwd').mockReturnValue(directory);
  const id = randomUUID();
  const original = assign;
  let high = false;
  vi.spyOn(study, 'assign').mockImplementation(interest => original(interest, max => high ? max - 1 : 0));
  const start = () => POST(new Request('http://localhost/api/audio-survey', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'user-agent': 'private-browser', 'x-forwarded-for': '192.0.2.1' },
    body: JSON.stringify({ id, version:'v7', action:'assign', consent:true, source:'direct',
      selection:{interest:interests[0]}, email:'private@example.com' }),
  })).then(response => response.json());
  vi.stubEnv('AUDIO_SURVEY_MODE','demo');
  const initial = await start();
  high = true;
  expect(await start()).toEqual(initial);
  vi.stubEnv('AUDIO_SURVEY_MODE','pilot');
  expect(await start()).not.toEqual(initial);
  for (const mode of ['demo','pilot']) {
    const raw = await readFile(path.join(directory,'.tools','audio-survey','v7',mode,'sessions',id,'assignment.json'),'utf8');
    expect(raw).not.toMatch(/private-browser|192\.0\.2\.1|private@example\.com/);
    expect(JSON.parse(raw).assignment.shelves.round3[mode==='demo'?0:5].id).toBe('boat-concept-earbuds');
  }
});
