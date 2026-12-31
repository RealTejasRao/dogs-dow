'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { description, title, markets, pathFor, screenedOut, interview } from '@/lib/career-survey';
import photo from '../../../public/images/collaboration.jpg';

const sections = ['About you', 'Your goals', 'Previous support', 'Programme choice', 'Follow-up'];
const empty = (): string[] => [];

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
  const [email, setEmail] = useState('');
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
  const country = answers[0];
  const market = markets.find((m) => m.name === country);
  const selected = answers[step];
  const last = step === 8;
  const q = last ? interview : pathFor(country)[step];
  const end = step === 9;
  const screened = step === -2;
  const section = Math.floor(step / 2);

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
                : title}
          </h1>
          {end || screened ? (
            <>
              <p>
                {screened
                  ? 'This survey ends here for you. No answers were saved.'
                  : preview
                    ? 'Preview complete. No answers were saved.'
                    : 'Your response has been recorded.'}
              </p>
              <Link className="button lab-primary" href="/">
                Back to Dogs &amp; Dow <ArrowRight size={17} aria-hidden />
              </Link>
            </>
          ) : (
            <>
              <div className="lab-count">
                <p>{description}</p>
                <small>8 questions · Optional follow-up{preview ? ' · Preview only' : ''}</small>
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
    if (step === 0 && country !== value) {
      setAnswers([value]);
      setEmail('');
    } else {
      const next = answers.slice();
      next[step] = value;
      setAnswers(next);
      if (last) setEmail('');
    }
    setError('');
  }

  async function advance() {
    if (busy.current) return;
    if (!last && !selected) return setError('Choose an option to continue.');
    setError('');
    if (screenedOut(answers.slice(0, step + 1))) {
      setEmail('');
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
        body: JSON.stringify({
          id: id.current,
          ageConfirmed,
          answers: answers.slice(0, 8),
          followUp: selected || '',
          email: selected === 'Yes' ? email.trim() : '',
        }),
        signal: AbortSignal.timeout(24000),
      });
      if (!res.ok || !(await res.json()).ok) throw Error();
      setAnswers(empty());
      setEmail('');
      go(9);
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
          <span /> Research survey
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
          <span>{last ? 'Optional' : 'Question ' + (step + 1) + ' of 8'}</span>
          <progress value={Math.min(8, step + 1)} max={8} aria-label="Survey progress" />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void advance();
          }}
        >
          <div className="lab-question" key={step}>
            {step === 6 && market && (
              <div className="career-scenario" id="concept">
                <strong>{market.programme.name}</strong>
                <p>
                  {market.programme.duration} · <b>{market.price}</b>
                </p>
                <ul>
                  {market.programme.features.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
            <h1
              aria-describedby={step === 6 ? 'concept' : undefined}
              className={font}
              ref={heading}
              tabIndex={-1}
              id="career-title"
            >
              {q.title}
            </h1>
            <p className="lab-question-intro" id="career-help" aria-live="polite">
              {last ? 'You can submit without answering. ' : q.hint || 'Choose one option.'}
            </p>
            <fieldset
              className="lab-question-content"
              disabled={saving}
              aria-labelledby="career-title"
              aria-describedby="career-help"
            >
              <div className="lab-options">
                {q.options.map((value) => {
                  const checked = selected === value;
                  return (
                    <label className="lab-option" key={value}>
                      <input
                        type="radio"
                        name={'q' + step}
                        value={value}
                        checked={checked}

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
            {last && selected && (
              <button type="button" className="lab-back" disabled={saving} onClick={() => choose('')}>
                Clear answer
              </button>
            )}
            {last && selected === 'Yes' && (
              <label className="career-email">
                Email address (optional)
                <input
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  disabled={saving}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  pattern="[^=+@\-].*"
                  aria-describedby="contact-note"
                />
                <small id="contact-note">
                  If you provide an email, it will be stored with your answers and used only to arrange a
                  research interview.
                </small>
              </label>
            )}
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
