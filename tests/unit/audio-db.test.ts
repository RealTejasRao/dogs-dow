// @vitest-environment node
import { afterAll, expect, test, vi } from 'vitest';
import { GET, POST } from '@/app/api/audio-survey/route';

const state = vi.hoisted(() => ({fail:true, files:new Map<string,string>()}));
vi.mock('@vercel/blob', () => ({
  list: async ({prefix}:{prefix:string})=> {
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw Error('Missing storage');
    return {blobs:[...state.files.keys()].filter(key=>key.startsWith(prefix))};
  },
  put: async (key:string,body:string,options:object)=>{
    expect(options).toMatchObject({access:'private',allowOverwrite:false,addRandomSuffix:false});
    if(state.files.has(key) || (state.fail && key.includes('/responses/'))) throw Error('Write rejected');
    state.files.set(key,body);
  },
  get: async (key:string)=>state.files.has(key)?{statusCode:200,stream:state.files.get(key)}:null,
}));
afterAll(()=>vi.unstubAllEnvs());

test('production preserves locks and counts only confirmed responses', async () => {
  vi.stubEnv('NODE_ENV','production');
  vi.stubEnv('VERCEL_ENV','preview');
  expect((await GET()).status).toBe(404);
  vi.stubEnv('VERCEL_ENV','production');
  vi.stubEnv('BLOB_READ_WRITE_TOKEN','');
  expect((await GET()).status).toBe(503);
  vi.stubEnv('BLOB_READ_WRITE_TOKEN','local-test');
  const send=(input:object)=>POST(new Request('https://www.dogsanddow.com/api/audio-survey',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:'16e9b379-03a0-421c-92ac-7626e7cbdf21',version:'v7',...input}),
  }));
  expect(await (await GET()).json()).toEqual({count:0});
  const start={action:'assign',source:'direct',consent:true,selection:{interest:'Over-ear headphones'}};
  const first=await (await send(start)).json();
  expect(first.shelf.category).toBe('headphones');
  expect(await (await send(start)).json()).toEqual(first);
  for(const [i,choice] of ['sony','boat-eutopia-2-anc','boat-concept-headphones'].entries()){
    const lock={action:'lock',round:'round'+(i+1),choice};
    expect((await send(lock)).status).toBe(200);
    expect((await (await send({...lock,choice:'none'})).json()).locked.choice).toBe(choice);
  }
  const finish={action:'finish',history:{purchased:false},answers:{confidence:'Not sure at all',realBudget:8000,
    reason:'Additional functionality',wiredUse:'Never',laptopChoice:'Bluetooth',proof:'Not sure',age:'18–24',occupation:'Student'}};
  expect((await send(finish)).status).toBe(503);
  state.fail=false;
  expect((await send(finish)).status).toBe(200);
  expect((await send(finish)).status).toBe(200);
  expect(await (await GET()).json()).toEqual({count:1});
  expect(state.files.size).toBe(5);
  const raw = [...state.files.entries()].find(([key])=>key.includes('/responses/'))![1];
  expect(JSON.parse(raw)).toMatchObject({mode:'main',round2_source:'nirvana_in_band',switched_to_concept:true});
});
