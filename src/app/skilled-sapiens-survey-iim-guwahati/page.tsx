import { pageMetadata } from '@/lib/seo';
import { title, description } from '@/lib/career-survey';
import { garet } from '../fonts';
import { CareerSurvey } from './career-survey';
import '../survey/audio-survey.css';
import './career.css';

export const metadata = {
  ...pageMetadata('/skilled-sapiens-survey-iim-guwahati', title, description),
  title: { absolute: title },
  robots: { index: false, follow: false },
};

export default function Page() {
  const production = process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV === 'production';
  return (
    <CareerSurvey
      font={garet.className}
      preview={!production}
      available={!production || Boolean(process.env.CAREER_SHEETS_URL && process.env.CAREER_SHEETS_KEY)}
    />
  );
}
