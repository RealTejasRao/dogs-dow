import { pageMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';
import { garet } from '../fonts';
import { AudioSurvey } from './audio-survey';
import './audio-survey.css';

export const metadata = {
  ...pageMetadata('/survey', 'The Audio Purchase Lab', 'Explore a simulated audio marketplace in an independent Dogs & Dow research study.'),
  title: { absolute: 'IITG Survey' },
  robots: { index: false, follow: true },
};

export default function AudioPurchaseLabPage() {
  const live = process.env.NODE_ENV === 'production';
  if (live && process.env.VERCEL_ENV !== 'production') notFound();
  return <AudioSurvey headingFont={garet.className} live={live} />;
}
