import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const category of ['earbuds','headphones']) {
  for (const last of ['concept','undecided','other','none','sony']) {
    test(category+' shopping and completion via '+last, async ({page,context})=>{
      test.setTimeout(60000);
      await page.goto('/survey');
      const click=(name='Continue')=>page.getByRole('button',{name,exact:true}).click();
      const pick=(name:RegExp)=>page.getByRole('radio',{name}).check();
      const lock=()=>click('Lock in my choice');
      const screen=(step:string)=>page.locator('form[data-step='+step+']').waitFor();
      const ids=()=>page.locator('.lab-product input').evaluateAll(nodes=>nodes.map(n=>(n as HTMLInputElement).value));
      const checkPrices = async () => {
        await expect(page.locator('.lab-research-note')).toContainText('Please use the prices shown here for this exercise. Retailer prices and availability may change.');
        const expected = category === 'headphones'
          ? { 'boat-eutopia-2-anc':4999, 'boat-751-anc':2399, 'realme-studio-h1':3999, 'sony-wh-ch720n':8490, 'jbl-live-770nc':7999 }
          : { 'boat-zenith-pro':3199, 'boat-ivy-pro':5549, 'cmf-buds-2-plus':2699, 'oneplus-buds-4':6499, 'sony-wf-c710n':7490 };
        for (const [id, price] of Object.entries(expected)) {
          await expect(page.locator('.lab-product:has(input[value="'+id+'"]) b')).toHaveText('₹'+price.toLocaleString('en-IN'));
        }
      };
      await click('Start');
      await pick(/18 or older/);
      await click();
      await pick(category==='earbuds'?/Wireless earbuds/:/Over-ear headphones/);
      await click();
      await screen('round1');
      await expect(page.locator('.lab-price')).toHaveCount(4);
      await pick(/Sony/);
      await lock();
      await screen('round2');
      await checkPrices();
      const order=await ids();
      expect(order).toHaveLength(5);
      await expect(page.locator('input:checked')).toHaveCount(0);
      await pick(/Sony/);
      if(last==='concept'){
        const incumbent = category==='headphones' ? /Eutopia 2 ANC/ : /Zenith Pro/;
        await pick(incumbent);
        const links=page.locator('.lab-product a');
        await expect(links).toHaveCount(5);
        await context.route('https://**/*',r=>r.fulfill({body:'Listing'}));
        for(const link of await links.all()){
          const popup=page.waitForEvent('popup');
          await link.click();
          const tab=await popup;
          await tab.waitForLoadState();
          expect(tab.url()).toBe(await link.getAttribute('href'));
          await tab.close();
          await expect(page.getByRole('radio',{name:incumbent})).toBeChecked();
        }
        expect((await new AxeBuilder({page}).include('.audio-lab').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
      }
      const submitted = page.waitForRequest(r=>r.url().endsWith('/api/audio-survey') && r.method()==='POST');
      await lock();
      expect((await submitted).postDataJSON().clicks ?? []).toEqual(last==='concept'?order:[]);
      await screen('round3');
      await checkPrices();
      await expect(page.locator('.lab-product:has(input[value^="boat-concept"]) b')).toHaveText(category==='headphones'?'₹7,999':'₹5,999');
      const finalOrder=await ids();
      expect(finalOrder).toHaveLength(6);
      expect(finalOrder.filter(x=>!x.startsWith('boat-concept'))).toEqual(order);
      await expect(page.locator('.lab-product a')).toHaveCount(5);
      await expect(page.locator('input:checked')).toHaveCount(0);
      await page.reload();
      await click('Resume survey');
      await screen('round3');
      expect(await ids()).toEqual(finalOrder);
      await expect(page.getByRole('button',{name:'Back'})).toHaveCount(0);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.locator('.lab-product img').evaluateAll(async images=>Promise.all(images.map(img=>(img as HTMLImageElement).decode())));
      await pick(last==='concept'?/Hypothetical concept/:last==='other'?/Another product/:last==='undecided'?/undecided/:last==='none'?/wouldn't buy/:/Sony/);
      if(last==='other'){
        await page.getByLabel('Brand (optional)').fill('Example');
        await page.getByLabel('Unknown range').check();
        await page.getByLabel('Unknown price').check();
      }
      await lock();
      await pick(/Very confident/);
      await click();
      await screen('history');
      const brand=page.getByLabel('Brand',{exact:true});
      await brand.selectOption('boAt');
      await page.getByLabel('Which boAt range?').selectOption('Nirvana');
      if(last==='concept'){
        await page.getByLabel('Approximate amount').fill('5000');
      } else if(last==='sony'){
        await brand.selectOption('Sony');
        await expect(page.getByLabel('Which boAt range?')).toHaveCount(0);
        await page.getByLabel("Don't remember",{exact:true}).check();
      } else {
        await brand.selectOption("I've never personally bought one.");
        await expect(page.getByLabel('Approximate amount')).toHaveCount(0);
        await expect(page.getByLabel('When did you buy it?')).toHaveCount(0);
      }
      await click();
      await screen('decision');
      await pick(['undecided','none'].includes(last)?/compare more options/:/Additional functionality/);
      await click();
      await pick(category==='earbuds'?/Often/:/Several days/);
      await pick(category==='earbuds'?/Yes, using a listening test/:/^Bluetooth$/);
      await click();
      if(last==='concept'){
        await expect(page.getByText(/₹5,000/)).toBeVisible();
        await pick(/^Yes$/);
        await click();
      }
      await pick(/No further information needed/);
      await click();
      await page.getByLabel('Age group').selectOption('25–34');
      await page.getByLabel('Which best describes you?').selectOption('Other');
      await click('Submit response');
      await expect(page.getByText(/Time is precious/)).toBeVisible();
    });
  }
}

test('declining or selecting neither category ends without a shopping task', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const decline of [true,false]) {
    await page.goto('/survey');
    await page.getByRole('button',{name:'Start',exact:true}).click();
    const next = () => page.getByRole('button',{name:'Continue'}).click();
    await page.getByRole('radio',{name:decline ? /prefer to leave/ : /18 or older/}).check();
    await next();
    if (!decline) {
      await page.getByRole('radio',{name:'Neither of these'}).check();
      await next();
    }
    await expect(page.getByText('Thanks for your time.')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('Start creates a fresh run while Resume recovers a locked round', async ({ page }) => {
  const ids = new Set<string>();
  page.on('request', request => {
    if (request.url().endsWith('/api/audio-survey') && request.method() === 'POST') {
      ids.add(request.postDataJSON().id);
    }
  });
  await page.goto('/survey');
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  for (const stage of ['round1', 'round2', 'consent']) {
    await expect(page.getByText('A little help goes a long way.')).toBeVisible();
    await click('Start');
    await expect(page.locator('form[data-step=consent]')).toBeVisible();
    await expect(page.locator('input:checked')).toHaveCount(0);
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '0');
    if (stage === 'consent') break;
    await page.getByRole('radio', {name:/18 or older/}).check();
    await click('Continue');
    await page.getByRole('radio', {name:/Wireless earbuds/}).check();
    await click('Continue');
    await expect(page.locator('form[data-step=round1]')).toBeVisible();
    await expect(page.locator('input:checked')).toHaveCount(0);
    if (stage === 'round2') {
      await page.getByRole('radio', {name:/CMF by Nothing/}).check();
      await click('Lock in my choice');
      await expect(page.locator('form[data-step=round2]')).toBeVisible();
    }
    await page.reload();
    if (stage === 'round2') {
      await click('Resume survey');
      await expect(page.locator('form[data-step=round2]')).toBeVisible();
      await expect(page.getByRole('button',{name:'Back'})).toHaveCount(0);
      await page.reload();
    }
  }
  expect(ids.size).toBe(2);
});
