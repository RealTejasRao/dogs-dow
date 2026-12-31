export const description =
  'We are conducting academic research to understand how professional development and entrepreneurship programmes can better address customer needs. This survey takes approximately 3 minutes and is intended for respondents aged 18 or above.';
const career = [
  'Finding mentors from my target industry',
  'Gaining practical industry experience',
  'Building a relevant professional network',
  'Understanding local employer requirements',
  'Affording professional development programmes',
  'Lack of personalised guidance',
];
const startup = [
  'Finding experienced startup mentors',
  'Validating my business idea',
  'Accessing customers and business networks',
  'Developing a viable business strategy',
  'Affording entrepreneurship support',
  'Accessing funding opportunities',
];
export const markets = [
  {
    ...{
      scenario: 'Career Transition',
      text: 'Imagine you are planning to enter or transition into a role in consulting or fintech within the next six months. You want to develop relevant skills, gain industry exposure and improve your chances of securing your desired role.',
    },
    challenges: career,
    name: 'Singapore',
    currency: 'SGD',
    prices: ['1–99', '100–249', '250–499', '500–999', '1,000+'],
  },
  {
    ...{
      scenario: 'MNC Career Development',
      text: 'Imagine you are seeking an internship or a better professional role at a multinational company. You want to strengthen your professional profile, gain practical experience and improve your competitiveness in the UAE job market.',
    },
    challenges: career,
    name: 'United Arab Emirates',
    currency: 'AED',
    prices: ['1–249', '250–499', '500–999', '1,000–1,999', '2,000+'],
  },
  {
    ...{
      scenario: 'Startup Development',
      text: 'Imagine you have a business idea and want to turn it into a viable startup. You need to validate customer demand, develop a business model and prepare for launch or potential investment.',
    },
    challenges: startup,
    name: 'Vietnam',
    currency: 'VND',
    prices: ['1–499K', '500K–999K', '1M–1.99M', '2M–4.99M', '5M+'],
  },
  {
    ...{
      scenario: 'Entrepreneurship',
      text: 'Imagine you want to start your own business. You need to understand your customers, build a sustainable business model and launch your venture while managing limited initial resources.',
    },
    challenges: startup,
    name: 'Indonesia',
    currency: 'IDR',
    prices: ['1–249K', '250K–499K', '500K–999K', '1M–1.99M', '2M+'],
  },
];

export const questions = [
  {
    title: 'Which country do you currently live in?',
    options: ['Singapore', 'United Arab Emirates', 'Vietnam', 'Indonesia', 'Other'],
  },
  {
    title: 'How closely does this scenario relate to your actual situation?',
    options: [
      'I am actively pursuing a similar goal',
      'I am considering a similar goal within the next 12 months',
      'I have pursued a similar goal previously',
      'I am answering purely hypothetically',
    ],
  },
  {
    title: 'What is your current professional status?',
    options: [
      'University student',
      'Recent graduate',
      'Working professional',
      'Entrepreneur / Business owner',
      'Other',
    ],
  },
  {
    title: 'If you were pursuing this goal, where would you first seek support?',
    options: [
      'Free online content and courses',
      'University career services or incubation centres',
      'Friends, alumni and personal networks',
      'Independent professional mentors',
      'Paid training or coaching companies',
      'Professional associations or industry networks',
    ],
  },
  { title: 'What would be your biggest challenge in this scenario?', options: [] },
  {
    title: 'Assuming the same price and duration, which four-week programme would you prefer?',
    options: [
      'Self-paced courses with weekly expert Q&A',
      'Live group workshops led by industry experts',
      'Personalised one-on-one mentoring',
      'Practical project-based learning with group workshops and individual expert feedback',
      'None of the above',
    ],
  },
  {
    title: 'What would most convince you to pay for a programme instead of using free alternatives?',
    options: [
      'A tangible outcome, such as a professional portfolio or validated business idea',
      'Mentors with experience in my target industry and country',
      'Personalised feedback and accountability',
      'Access to professional or entrepreneurial networks',
      'Recognised certification',
      'Nothing — I would prefer free alternatives',
    ],
    max: 2,
    exclusive: 'Nothing — I would prefer free alternatives',
  },
  {
    title:
      'If the programme and price were identical, through which organisation would you feel most comfortable enrolling?',
    options: [
      'My university or educational institution',
      'A recognised local professional or entrepreneurship organisation',
      'An international mentorship company directly',
      'My employer',
      'No preference',
      'I would not enrol',
    ],
  },
  {
    title:
      'What is the maximum amount you would pay for a four-week programme offering three live group workshops, one individual expert session and feedback on a practical project relevant to your goal?',
    options: [],
  },
  {
    title: 'Which payment arrangement would you most likely consider?',
    options: [
      'Paying the full programme fee myself',
      'Paying in instalments',
      'Paying a reduced fee with institutional sponsorship',
      'Participating only if fully funded by a university, employer or sponsor',
      'I would not participate',
      'Unsure',
    ],
  },
];
export function options(index: number, country?: string) {
  const market = markets.find((m) => m.name === country);
  if (index === 4) return market?.challenges ?? [];
  if (index === 8) return market ? ['Free only', ...market.prices, 'Unsure'] : [];
  return questions[index].options;
}
export function responseRow(id: string, answers: string[][]) {
  const market = markets.find((m) => m.name === answers[0]?.[0]);
  if (!market || answers.length !== questions.length) return null;

  for (const [index, values] of answers.entries()) {
    const { max: limit = 1, exclusive } = questions[index];
    if (exclusive && values.includes(exclusive) && values.length > 1) return null;
    const allowed = options(index, market.name);
    if (
      !values.length ||
      values.length > limit ||
      new Set(values).size !== values.length ||
      !values.every((value) => allowed.includes(value))
    )
      return null;
  }

  const [
    [country],
    [relevance],
    [status],
    [support],
    [challenge],
    [programme],
    benefits,
    [channel],
    [price],
    [payment],
  ] = answers;
  // Preserve the deployed writer's 15 fields and the version marker in K.
  return [
    id,
    country === 'United Arab Emirates' ? 'UAE' : country,
    market.scenario,
    relevance,
    status,
    support,
    challenge,
    programme,
    benefits[0],
    benefits[1] ?? '',
    'v3',
    channel,
    market.currency,
    price,
    payment,
  ];
}
