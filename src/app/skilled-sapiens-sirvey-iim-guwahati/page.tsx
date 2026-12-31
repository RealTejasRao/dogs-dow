import { pageMetadata } from '@/lib/seo';
import { description } from '@/lib/career-survey';
import { garet } from '../fonts';
import { CareerSurvey } from './career-survey';
import '../survey/audio-survey.css';
import './career.css';

export const metadata = {
  ...pageMetadata(
    '/skilled-sapiens-sirvey-iim-guwahati',
    'Career & Entrepreneurship Development',
    description,
  ),
  title: { absolute: 'Skilled Sapiens | Career & Entrepreneurship Development' },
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
