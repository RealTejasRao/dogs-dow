'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { description, questions, markets, options } from '@/lib/career-survey';
import photo from '../../../public/images/collaboration.jpg';

const sections = ['About you', 'Goals and support', 'Programme preferences', 'Your decision'];
const empty = () => questions.map((): string[] => []);

export function CareerSurvey({
  font,
  preview,
  available,
}: {
  font: string;
  preview: boolean;
  available: boolean;
}) {
  const [step, go] = useState(-1);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [answers, setAnswers] = useState(empty);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const id = useRef('');
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step !== -1) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [step]);
  const country = answers[0][0];
  const market = markets.find((m) => m.name === country);
  const selected = answers[step];
  const q = questions[step];
  const end = step === questions.length;
  const screened = step === -2;
  const section = step < 2 ? 0 : step < 4 ? 1 : step < 7 ? 2 : 3;
  const last = step === questions.length - 1;

  if (step < 0 || end)
    return (
      <section className={'audio-lab career ' + (end || screened ? 'lab-thanks' : 'lab-hero')}>
        <div className="lab-hero-copy">
          {end && (
            <span className="lab-confirmation">
              <Check size={30} aria-hidden />
            </span>
          )}
          <h1 ref={heading} tabIndex={-1} className={font}>
            {end
              ? 'Time is precious. Thank you for sharing yours :)'
              : screened
                ? 'Thanks for your time.'
                : 'Career & Entrepreneurship Development'}
          </h1>
          {end || screened ? (
            <>
              <p>
                {screened
                  ? 'This study is for people aged 18 or older living in Singapore, the UAE, Vietnam or Indonesia. No answers were saved.'
                  : preview
                    ? 'Preview complete. No answers were saved.'
                    : 'Your anonymous response has been recorded.'}
              </p>
              <Link className="button lab-primary" href="/">
                Back to Dogs &amp; Dow <ArrowRight size={17} aria-hidden />
              </Link>
            </>
          ) : (
            <>
              <div className="lab-count">
                <p>{description}</p>
                <small>
                  {questions.length} questions · Anonymous{preview ? ' · Preview only' : ''}
                </small>
              </div>
              {available ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!ageConfirmed) return;
                    id.current ||= crypto.randomUUID();
                    go(0);
                  }}
                >
                  <label className="career-consent">
                    <input
                      type="checkbox"
                      required
                      checked={ageConfirmed}
                      onChange={(e) => setAgeConfirmed(e.target.checked)}
                    />
                    I’m 18 or older and agree to participate.
                  </label>
                  <button className="button lab-primary">
                    Start <ArrowRight size={17} aria-hidden />
                  </button>
                </form>
              ) : (
                <p role="status">This survey isn’t open yet.</p>
              )}
            </>
          )}
        </div>
        <div className="lab-hero-image">
          <Image src={photo} fill sizes="(max-width:660px) 86vw, 40vw" preload alt="" />
        </div>
      </section>
    );

  function choose(value: string) {
    const updated = !q.max
      ? [value]
      : selected.includes(value)
        ? selected.filter((x) => x !== value)
        : value === q.exclusive
          ? [value]
          : [...selected.filter((x) => x !== q.exclusive), value];
    if (updated.length > (q.max ?? 1)) return;
    const next = answers.slice();
    next[step] = updated;
    if (step === 0 && country !== value) next.fill([], 1);
    setAnswers(next);
    setError('');
  }

  async function advance() {
    if (busy.current) return;
    if (!selected.length) return setError('Choose an option to continue.');
    setError('');
    if (step === 0 && country === 'Other') {
      setAnswers(empty());
      go(-2);
      return;
    }
    if (!last) {
      go(step + 1);
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      const res = await fetch('/api/career-survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.current, ageConfirmed, answers }),
        signal: AbortSignal.timeout(24000),
      });
      if (!res.ok || !(await res.json()).ok) throw Error();
      setAnswers(empty());
      go(questions.length);
    } catch {
      setError('We couldn’t confirm your submission. Your answers are still here. Please try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="audio-lab lab-experience career">
      <aside className="lab-sidebar">
        <p className="eyebrow lab-kicker">
          <span /> Skilled Sapiens
        </p>
        <ol>
          {sections.map((label, i) => (
            <li key={label} aria-current={i === section ? 'step' : undefined}>
              <span>{i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
      </aside>
      <div className="lab-workspace">
        <div className="lab-progress">
          <span>{sections[section]}</span>
          <span>
            Question {step + 1} of {questions.length}
          </span>
          <progress value={step + 1} max={questions.length} aria-label="Survey progress" />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void advance();
          }}
        >
          <div className="lab-question" key={step}>
            {step === 1 && market && (
              <div className="career-scenario" id="scenario">
                <strong>
                  {market.name} - {market.scenario}
                </strong>
                <p>{market.text}</p>
                <p>Please answer the following questions considering this scenario.</p>
              </div>
            )}
            <h1
              aria-describedby={step === 1 ? 'scenario' : undefined}
              className={font}
              ref={heading}
              tabIndex={-1}
              id="career-title"
            >
              {q.title}
            </h1>
            <p className="lab-question-intro" id="career-help" aria-live="polite">
              {q.max
                ? `Select up to two. ${selected.length} selected.`
                : step === 7
                  ? `Choose one amount in ${market?.currency}.`
                  : 'Choose one option.'}
            </p>
            <fieldset
              className="lab-question-content"
              disabled={saving}
              aria-labelledby="career-title"
              aria-describedby="career-help"
            >
              <div className="lab-options">
                {options(step, country).map((value) => {
                  const checked = selected.includes(value);
                  return (
                    <label className="lab-option" key={value}>
                      <input
                        type={q.max ? 'checkbox' : 'radio'}
                        name={'q' + step}
                        value={value}
                        checked={checked}
                        disabled={!checked && value !== q.exclusive && selected.length === q.max}
                        onChange={() => choose(value)}
                      />
                      <span className="lab-mark" aria-hidden>
                        <Check size={13} />
                      </span>
                      <span className="lab-option-content">
                        <strong>{value}</strong>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
          {error && (
            <p role="alert" className="lab-error">
              {error}
            </p>
          )}
          <div className="lab-actions">
            <button
              className="lab-back"
              type="button"
              disabled={saving}
              onClick={() => {
                setError('');
                go(step - 1);
              }}
            >
              <ArrowLeft size={17} aria-hidden /> Back
            </button>
            <button className="button lab-primary" disabled={saving}>
              {saving ? 'Saving…' : last ? 'Submit response' : 'Continue'}{' '}
              <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
