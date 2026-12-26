'use client';

import Image from 'next/image';
import earbuds from '../../../public/images/audio-lab-earbuds.webp';
import headphones from '../../../public/images/audio-lab-headphones.webp';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  ages, brands, neverBought, priorRanges, confidence, personalisation, switching, getSteps,
  optionsFor, proposedFeatures, headphoneNote, historyOf, interests, laptopChoice, money, occupations, marketplaceOutside, rounds, type Round,
  progressByStep, proof, purchasePeriods, recommendations, regions, stepIsComplete, version,
  reasonsFor, wiredUse, type Answers, type FollowUp, type Shelf, type Step,
} from '@/lib/audio-survey';

const draftKey = `dogs-and-dow-audio-lab-${version}`;
const heroPhoto = '/images/audio-lab-studio.webp';
const sections = ['Your next pair', 'The marketplace', 'Your decision', 'The details'];
type Session = {
  id: string; version: string; step: Step; answers: Answers; shelf?: Shelf;
  followUp?: FollowUp; done?: 'screened' | 'completed'; progress: number;
};

function Choices({ name, options, value, onChange, className = '' }: {
  name: string; options: ReadonlyArray<{ value: string; label?: ReactNode; detail?: ReactNode }>;
  value?: string; onChange: (value: string) => void; className?: string;
}) {
  return <div className={`lab-options ${className}`}>{options.map(option => <label className="lab-option" key={option.value}>
    <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
    <span className="lab-mark" aria-hidden="true"><Check size={13} /></span>
    <span className="lab-option-content"><strong>{option.label ?? option.value}</strong>{option.detail && <span className="lab-option-detail">{option.detail}</span>}</span>
  </label>)}</div>;
}

function SelectField({ label, options, value, onChange, optional = false }: {
  label: string; options: readonly string[]; value?: string; onChange: (value: string) => void; optional?: boolean;
}) {
  const id = useId();
  return <div className="lab-field"><label htmlFor={id}>{label}</label><select id={id} value={value ?? ''} onChange={event => onChange(event.target.value)}><option value="" disabled={!optional}>{optional ? 'Prefer to leave blank' : 'Select an option'}</option>{options.map(option => <option key={option}>{option}</option>)}</select></div>;
}

function TextField({ label, value, onChange, disabled }: { label: string; disabled: boolean; value?: string; onChange: (value: string) => void }) {
  return <label className="lab-field">{label}<input type="text" disabled={disabled} maxLength={100} value={value ?? ''} onChange={event => onChange(event.target.value)} /></label>;
}

function AmountField({ label, value, unknown, onChange }: { label: string; value?: number | string; unknown?: string; onChange: (value: number | undefined) => void }) {
  return <label className="lab-field">{label}<span className="lab-amount"><span aria-hidden="true">₹</span><input type="number" inputMode="numeric" min={1} max={9999999} step={1} value={typeof value === 'number' ? value : ''} disabled={!!unknown && value === unknown} onChange={event => onChange(event.target.value === '' ? undefined : event.target.valueAsNumber)} /></span></label>;
}

function ResponseCount({ onReady }: { onReady: (ready: boolean) => void }) {
  const [count, setCount] = useState<number | null>();
  const [pilot, setPilot] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/audio-survey', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (controller.signal.aborted) return;
        const value = data?.count;
        setPilot(Number.isSafeInteger(data?.pilot) && data.pilot > 0 ? data.pilot : 0);
        const valid = Number.isSafeInteger(value) && value >= 0;
        setCount(valid ? value : null);
        onReady(valid);
      })
      .catch(() => { if (!controller.signal.aborted) { setCount(null); onReady(false); } });
    return () => controller.abort();
  }, [onReady]);

  if (count != null && pilot > 0) return <div className="lab-count" role="status">
    <p><strong>{(pilot + count).toLocaleString('en-IN')}</strong> survey records</p>
    <small>{pilot.toLocaleString('en-IN')} archived pilot records · {count.toLocaleString('en-IN')} live {count === 1 ? 'response' : 'responses'}</small>
  </div>;

  const next = (count ?? 0) + 1;
  const rule = new Intl.PluralRules('en', { type: 'ordinal' }).select(next);
  const suffix = rule === 'one' ? 'st' : rule === 'two' ? 'nd' : rule === 'few' ? 'rd' : 'th';
  return <div className="lab-count" role="status">
    <p>{count === undefined ? 'Counting responses…' : count === null ? 'Response count unavailable' :
      <><strong>{count.toLocaleString('en-IN')}</strong> {count === 1 ? 'person has' : 'people have'} filled out the survey.</>}</p>
    <small>{count == null ? 'Be the next to take part.' : `Be the ${next.toLocaleString('en-IN')}${suffix} to take part.`}</small>
  </div>;
}

export function AudioSurvey({ headingFont, live }: { headingFont: string; live: boolean }) {
  const [ready, setReady] = useState<boolean>();
  const [session, showSession] = useState<Session>();
  const [draft, setDraft] = useState<Session>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);
  const currentStep = session?.step;
  const done = session?.done;

  useEffect(() => {
    if (currentStep) heading.current?.focus();
  }, [currentStep, done]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(draftKey);
      if (saved) {
        const parsed: Session = JSON.parse(saved);
        if (parsed.version === version && parsed.id && parsed.answers && parsed.step in progressByStep) {
          parsed.progress = Math.max(parsed.progress, progressByStep[parsed.step]);
          queueMicrotask(() => setDraft(parsed));
        }
      }
    } catch { /* Storage is optional for a single uninterrupted visit. */ }
  }, []);

  function setSession(next: Session) {
    showSession(next);
    try {
      if (next.done) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify(next));
    } catch { /* Continue in memory when storage is unavailable. */ }
  }

  function start() {
    setSession({ id: crypto.randomUUID(), version, step: 'consent', answers: {}, progress: 0 });
  }

  if (!session) return <section className="audio-lab lab-hero">
      <div className="lab-hero-copy">
        <h1 className={headingFont}>A little help goes a long way.</h1>
        <ResponseCount onReady={setReady} />
        {live && ready === false && <p role="alert">The survey is temporarily unavailable. Please refresh to try again.</p>}
        <button className="button lab-primary" type="button" disabled={live && !ready} onClick={start}>Start <ArrowRight size={17} aria-hidden="true" /></button>
        {draft && (!live || ready) && <button type="button" className="lab-back" onClick={() => setSession(draft)}>Resume survey <ArrowRight size={16} aria-hidden="true" /></button>}
      </div>
      <div className="lab-hero-image"><Image src={heroPhoto} alt="Over-ear headphones and wireless earbuds" fill sizes="(max-width: 660px) 80vw, 44vw" preload /></div>
    </section>;

  const { answers: a, id, step, followUp } = session;
  const shelf = session.shelf;
  const category = shelf?.category ?? 'earbuds';
  const selectedProduct = shelf?.products.find(p => p.id === a.round3);
  const steps = getSteps(a);
  const index = steps.indexOf(step);
  const stage = progressByStep[step];
  const section = stage < 16 ? 0 : stage < 42 ? 1 : stage < 69 ? 2 : 3;
  const current = session;
  const isRound = step === 'round1' || step === 'round2' || step === 'round3';

  function update<K extends keyof Answers>(key: K, value: Answers[K]) {
    const answers = { ...a, [key]: value };
    if (key === 'priorPrice') delete answers.recommend;
    if ((key === 'round2' || key === 'round3') && value !== 'other') delete answers.other;
    setSession({ ...current, answers });
    setError('');
  }

  function go(next: Step, patch: Partial<Session> = {}) {
    setSession({ ...current, ...patch, step: next, progress: Math.max(current.progress, progressByStep[next]) });
    setError('');
  }

  async function send(body: object) {
    const response = await fetch('/api/audio-survey', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, version, ...body }), signal: AbortSignal.timeout(live ? 30000 : 15000),
    });
    if (!response.ok) throw new Error('Save failed');
    return response.json();
  }

  async function advance() {
    if (inFlight.current) return;
    if (!stepIsComplete(step, a, { category, products: shelf?.products ?? [] })) {
      setError('Please answer the required fields to continue.');
      return;
    }
    if (step === 'consent' && !a.consent) {
      setSession({ ...current, done: 'screened', answers: {} });
      return;
    }
    const assigning = step === 'category';
    if (!assigning && !isRound && step !== 'profile') {
      go(steps[index + 1]);
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      if (assigning) {
        const source = new URLSearchParams(location.search).get('source') ?? '';
        const result = await send({
          action: 'assign', consent: a.consent,
          source: ['qr','campus','referral'].includes(source) ? source : 'direct',
          selection: { interest: a.interest },
        });
        if (result.screenedOut) setSession({ ...current, done: 'screened', answers: {} });
        else go('round1', { shelf: result.shelf });
      } else if (isRound) {
        const result = await send({
          action: 'lock', round: step, choice: a[step],
          other: step !== 'round1' && a[step] === 'other' ? a.other : undefined,
          clicks: a.clicks,
        });
        go(steps[index + 1], {
          shelf: result.shelf ?? shelf,
          followUp: result.followUp,
          answers: { ...a, clicks: undefined, other: undefined, [step]: result.locked.choice },
        });
      } else {
        const { confidence, realBudget, reason, wiredUse, laptopChoice,
          personalisation, switching, recommend, proof, age, occupation, region } = a;
        const result = await send({ action: 'finish', history: historyOf(a), answers: {
          confidence, realBudget: realBudget ?? 'skipped',
          reason, wiredUse, laptopChoice, personalisation, switching, recommend, proof, age, occupation, region,
        } });
        if (result.ok) setSession({ ...current, done: 'completed', answers: {} });
      }
    } catch {
      setError('We couldn’t save this step. Your answers are still here. Please try again.');
    } finally { setSaving(false); inFlight.current = false; }
  }

  function choice<K extends keyof Answers>(key: K, options: ReadonlyArray<NonNullable<Answers[K]> & string>) {
    return <Choices name={key} options={options.map(value => ({ value }))} value={typeof a[key] === 'string' ? a[key] : undefined} onChange={value => update(key, value as Answers[K])} />;
  }

  function market(key: Round) {
    const products = shelf!.products;
    if (key === 'round1') return <Choices className="lab-market" name={key} value={a[key]}
      options={[...products.map(p => ({ value:p.id, label:p.name, detail:<span className="lab-price">{money.format(p.price)}</span> })), ...optionsFor(key)]}
      onChange={id => update(key, id)} />;

    const recordClick = (id: string) => update('clicks', [...(a.clicks ?? []), id].slice(-100));
    return <>
      <p className="lab-research-note">Please use the prices shown here for this exercise. Retailer prices and availability may change. Opening a listing is optional. We record which links you open.</p>
      <div className="lab-catalogue">
        {products.map(p => <div className="lab-product" key={p.id}>
          <label className="lab-option">
            <input type="radio" name={key} value={p.id} checked={a[key] === p.id} onChange={() => update(key, p.id)} />
            <span className="lab-mark" aria-hidden="true"><Check size={13} /></span>
            <Image src={p.image!} width={72} height={72} alt="" unoptimized />
            <span className="lab-item-copy">
              <span className="lab-item-brand"><strong>{p.name}</strong><b>{money.format(p.price)}</b></span>
              <span className="lab-model">{p.model}</span>
              <span>{p.noise}</span>
              <span>{p.battery}</span>
              <span>{p.connectivity}</span>
              <span>{p.feature}</span>
              <span>{p.url ? 'Warranty · ' + p.warranty : p.warranty}</span>
            </span>
          </label>
          {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`View actual product ↗ — ${p.name} ${p.model}`}
            onClick={() => recordClick(p.id)} onAuxClick={event => { if (event.button === 1) recordClick(p.id); }}>View actual product ↗</a>}
        </div>)}
      </div>
      <Choices className="lab-more" name={key} options={optionsFor(key)} value={a[key]} onChange={id => update(key, id)} />
      {a[key] === 'other' && <div className="lab-fields">
        {(['brand','range'] as const).map(field => <div key={field}>
          <TextField label={field === 'brand' ? 'Brand (optional)' : 'Range or model (optional)'}
            value={a.other?.[field] === 'Unknown' ? '' : a.other?.[field]} disabled={a.other?.[field] === 'Unknown'}
            onChange={value => update('other', { ...a.other, [field]: value.trim() ? value : undefined })} />
          <label className="lab-inline-check"><input type="checkbox" checked={a.other?.[field] === 'Unknown'}
            onChange={e => update('other', { ...a.other, [field]: e.target.checked ? 'Unknown' : undefined })} />Unknown {field}</label>
        </div>)}
        <div>
          <AmountField label="Approximate price (optional)" value={a.other?.price} unknown="unknown" onChange={price => update('other', { ...a.other, price })} />
          <label className="lab-inline-check"><input type="checkbox" checked={a.other?.price === 'unknown'}
            onChange={e => update('other', { ...a.other, price: e.target.checked ? 'unknown' : undefined })} />Unknown price</label>
        </div>
      </div>}
    </>;
  }

  function renderStep(): { title: string; intro?: string; content: ReactNode } {
    switch (step) {
      case 'consent': return {
        title: 'Before we begin.',
        intro: 'This independent academic study is voluntary and anonymous. You can stop at any time. Product profiles and prices are illustrative. No purchases or payments are involved.',
        content: <Choices name="consent" value={a.consent === undefined ? undefined : String(a.consent)}
          options={[{ value: 'true', label: 'I’m 18 or older, live in India and agree to participate' },
            { value: 'false', label: 'I’m ineligible or prefer to leave' }]}
          onChange={value => update('consent', value === 'true')} />,
      };
      case 'category': return { title: 'What would you shop for?', intro: 'If you needed a new pair, which would you consider?', content: <Choices name="interest" className="lab-category-options" options={interests.map((value, index) => ({ value, detail: index < 2 ? <Image src={index === 0 ? earbuds : headphones} alt="" fill sizes="(max-width: 520px) 45vw, 260px" /> : undefined }))} value={a.interest} onChange={value => update('interest', value as Answers['interest'])} /> };
      case 'history': return {
        title: `Tell us about the last pair of ${category} you personally purchased.`,
        content: <div className="lab-fields">
          <SelectField label="Brand" options={[neverBought, ...brands]} value={a.purchased === false ? neverBought : a.priorBrand}
            onChange={value => {
              const purchased = value !== neverBought;
              setSession({ ...current, answers: {
                ...a, purchased, priorBrand: purchased ? value as Answers['priorBrand'] : undefined,
                priorRange: undefined, recommend: undefined,
                priorPrice: purchased ? a.priorPrice : undefined, priorPeriod: purchased ? a.priorPeriod : undefined,
              } });
              setError('');
            }} />
          {a.purchased && <>
            <div>
              <AmountField label="Approximate amount actually paid" value={a.priorPrice} unknown="unknown" onChange={value => update('priorPrice', value)} />
              <label className="lab-inline-check"><input type="checkbox" checked={a.priorPrice === 'unknown'} onChange={e => update('priorPrice', e.target.checked ? 'unknown' : undefined)} />Don&apos;t remember</label>
            </div>
            {a.priorBrand === 'boAt' && <SelectField optional label="Which boAt range? (optional)" options={priorRanges} value={a.priorRange} onChange={value => update('priorRange', (value || undefined) as Answers['priorRange'])} />}
            <SelectField optional label="When did you buy it? (optional)" options={purchasePeriods} value={a.priorPeriod} onChange={value => update('priorPeriod', (value || undefined) as Answers['priorPeriod'])} />
          </>}
        </div>,
      };
      case 'round1': return {
        title: 'Which brand would you feel most comfortable buying?',
        intro: "Imagine these brands each offer a pair at the same price, with similar advertised specifications. You haven't personally tested them. Which brand would you feel most comfortable buying?",
        content: market(step),
      };
      case 'round2': return {
        title: 'Which would you buy?',
        intro: "Imagine you need a new pair and have up to ₹9,000 to spend. Compare the following products and choose the one you would buy.",
        content: market(step),
      };
      case 'round3': return {
        title: 'Would you change your choice?',
        intro: "Imagine boAt introduces the following new product. You now have one additional option, while your budget and all existing options remain unchanged. Which would you choose?",
        content: market(step),
      };
      case 'confidence': return { title: 'Would you make the same choice in real life?', intro: 'Imagine spending your own money if you needed to replace your pair. Choosing to buy nothing is valid too.', content: choice('confidence', confidence) };
      case 'decision': return {
        title: 'In reality, what would you spend?',
        intro: `If you actually needed to buy or replace your ${category} using your own money, what is the maximum amount you would realistically spend?`,
        content: <div className="lab-paired">
          <div>
            <AmountField label="Maximum amount (optional)" value={a.realBudget} onChange={value => update('realBudget', value)} />
            <Choices name="realBudget" value={String(a.realBudget)} options={[
              { value: 'unknown', label: 'Not sure' }, { value: 'decline', label: 'I wouldn’t buy this type of product' },
              { value: 'skipped', label: 'Skip this question' },
            ]} onChange={value => update('realBudget', value as Answers['realBudget'])} />
          </div>
          <fieldset>
            <legend>What was the main reason for your choice in Round 3?</legend>
            <p>Your choice · {selectedProduct ? selectedProduct.name + ' ' + selectedProduct.model : marketplaceOutside.find(o => o.value === a.round3)?.label}</p>
            {choice('reason', reasonsFor(a.round3))}
          </fieldset>
        </div>,
      };
      case 'usage': return {
        title: category === 'headphones' ? 'How do you use your headphones?' : 'How do you use your earbuds?',
        content: <div className="lab-paired">{category === 'headphones' ? <>
          <fieldset>
            <legend>In the past seven days, did you use a cable to listen through headphones, rather than just charge them?</legend>
            {choice('wiredUse', wiredUse)}
          </fieldset>
          <fieldset>
            <legend>At your laptop, assuming Bluetooth and USB-C audio both worked, which would you normally use?</legend>
            {choice('laptopChoice', laptopChoice)}
          </fieldset>
        </> : <>
          <fieldset>
            <legend>Have you ever personalised your earbuds&apos; sound using an app?</legend>
            {choice('personalisation', personalisation)}
          </fieldset>
          <fieldset>
            <legend>How often do you switch your earbuds between different devices, such as your phone and laptop?</legend>
            {choice('switching', switching)}
          </fieldset>
        </>}</div>,
      };
      case 'loyalty': return { title: 'Would you recommend boAt to a friend?', intro: `Imagine they’re shopping around the ${money.format(a.priorPrice as number)} you paid for your last pair.`, content: choice('recommend', recommendations) };
      case 'proof': {
        const concept = followUp!.concept;
        return { title: "What would you need to see before seriously considering boAt's proposed product at this price?", content: <>
          <div className="lab-proof-concept"><div><small>Hypothetical boAt concept</small><strong>{concept.name} · {money.format(concept.price)}</strong><p>{proposedFeatures}</p><p>{concept.feature} {category === 'headphones' && headphoneNote}</p></div></div>
          <Choices name="proof" className="lab-proof" value={a.proof} options={proof.map(value => ({ value }))} onChange={value => update('proof', value as Answers['proof'])} />
        </> };
      }
      case 'profile': return { title: 'A little about you.', intro: 'These details help us understand who took part.', content: <div className="lab-fields lab-profile"><SelectField label="Age group" options={ages} value={a.age} onChange={value => update('age', value as Answers['age'])} /><SelectField label="Which best describes you?" options={occupations} value={a.occupation} onChange={value => update('occupation', value as Answers['occupation'])} /><SelectField label="Broad region (optional)" options={regions} value={a.region} onChange={value => update('region', (value || undefined) as Answers['region'])} /></div> };
    }
  }

  if (done === 'screened') return <div className="audio-lab lab-thanks"><div>
    <h1 className={headingFont} ref={heading} tabIndex={-1}>Thanks for your time.</h1>
    <p>There are no more questions for you.</p>
    <Link className="button lab-primary" href="/">Back to Dogs &amp; Dow</Link>
  </div></div>;

  if (done) return <div className="audio-lab lab-thanks"><div>
    <span className="lab-confirmation"><Check size={30} strokeWidth={3} aria-hidden="true" /></span>
    <h1 className={headingFont} ref={heading} tabIndex={-1}>Time is precious. Thank you for sharing <span>yours :)</span></h1>
    <p>{live ? 'Your response has been recorded.' : 'Your preview response has been recorded separately.'} This independent study explores how price, brand and features influence audio purchases. The new boAt range was hypothetical.</p>
    <Link className="button lab-primary" href="/">Back to Dogs &amp; Dow <ArrowRight size={18} aria-hidden="true" /></Link>
  </div><div className="lab-thanks-image"><Image src={heroPhoto} alt="" fill sizes="(max-width: 760px) 100vw, 48vw" /></div></div>;

  const { title, intro, content } = renderStep();
  const progress = session.progress;
  return <div className="audio-lab lab-experience" aria-label="The Audio Purchase Lab">
    <aside className="lab-sidebar">
      <p className="eyebrow lab-kicker"><span /> The Audio Purchase Lab</p>
      <ol>{sections.map((label, position) => <li key={label} aria-current={position === section ? 'step' : undefined}><span>{position + 1}</span>{label}</li>)}</ol>
    </aside>
    <div className="lab-workspace">
      <div className="lab-progress"><span>{isRound ? `Round ${rounds.indexOf(step) + 1} of 3` : sections[section]}</span><span>{step === 'profile' ? 'Final step' : `${progress}% complete`}</span><progress value={progress} max={100} aria-label="Survey progress" /></div>
      <form autoComplete="off" data-step={step} onSubmit={event => { event.preventDefault(); void advance(); }}>
        <div className="lab-question" key={step} role="group" aria-labelledby="lab-question-title">
          <h1 className={headingFont} id="lab-question-title" ref={heading} tabIndex={-1}>{title}</h1>
          {intro && <p className="lab-question-intro">{intro}</p>}
          <fieldset className="lab-question-content" disabled={saving}>{content}</fieldset>
        </div>
        {error && <p className="lab-error" role="alert">{error}</p>}
        <div className="lab-actions">
          {index > 0 && !['round1', 'round2', 'round3', 'confidence'].includes(step) && <button className="lab-back" type="button" onClick={() => go(steps[index - 1])} disabled={saving}><ArrowLeft size={17} aria-hidden="true" /> Back</button>}
          <button className="button lab-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : step === 'profile' ? 'Submit response' : isRound ? 'Lock in my choice' : 'Continue'} <ArrowRight size={18} aria-hidden="true" /></button>
        </div>
      </form>
    </div>
  </div>;
}
