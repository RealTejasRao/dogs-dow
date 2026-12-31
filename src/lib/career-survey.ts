export const title = 'Career Development & Entrepreneurship in Asia';
export const description =
  'We are conducting academic research to understand the career development and entrepreneurship needs of individuals across Asia. This survey takes approximately 2–3 minutes. Responses will be used for research purposes only.';
export type Question = { title: string; options: string[]; hint?: string };
export const countryQuestion: Question = {
  title: 'Which country are you currently based in?',
  options: ['United Arab Emirates', 'Singapore', 'Vietnam', 'Indonesia', 'Other'],
};
export const interview: Question = {
  title: 'Would you be open to a short follow-up interview about your career or entrepreneurial experiences?',
  options: ['Yes', 'No'],
};
const career = {
  name: 'Career Transition Programme',
  duration: 'Proposed four-week, small-group programme',
  features: [
    'Guidance from an experienced industry mentor',
    'A personalised career transition plan',
    'A practical industry-relevant project',
    'Individual feedback on your work',
    'Assistance presenting your experience in your CV and interviews',
  ],
};
const startup = {
  name: 'Startup Growth & Validation Programme',
  duration: 'Proposed six-week, small-group programme',
  features: [
    'Guidance from experienced business mentors',
    'Practical customer and market research',
    'Assistance developing pricing and marketing strategies',
    'Support in testing a customer acquisition strategy',
    'Regular feedback on business progress',
  ],
};
const professionalQuestions: Question[] = [
  {
    title: 'How many years of full-time professional experience do you have?',
    options: [
      'No full-time professional experience',
      'Less than 2 years',
      '2–4 years',
      '5–7 years',
      '8 or more years',
    ],
  },
  {
    title: 'Which best describes your career plans over the next 12 months?',
    options: [
      'Transition into strategy or management consulting',
      'Transition into business analytics or a data-related role',
      'Move into another industry or professional function',
      'Progress into a more senior role within my current field',
      'I am not planning any significant career change',
      'I am unsure about my next career move',
    ],
  },
  {
    title: 'What is the biggest obstacle to achieving your next career goal?',
    options: [
      'Lack of relevant industry experience',
      'Lack of practical skills or projects to demonstrate my abilities',
      'Limited professional connections in my target industry',
      'Difficulty identifying a suitable career path',
      'Difficulty securing interviews or job opportunities',
      'Limited access to effective career guidance',
      'I do not face any major obstacles',
      'Other',
    ],
  },
  {
    title: 'Have you sought professional career development support in the past 12 months?',
    options: [
      'Yes, I used free or subsidised support and it met my needs.',
      'Yes, I used free or subsidised support, but it did not fully meet my needs.',
      'Yes, I paid for support and it met my needs.',
      'Yes, I paid for support, but it did not fully meet my needs.',
      'I explored available options but did not find a suitable programme.',
      'I have not looked for such support.',
    ],
  },
];
const businessQuestions: Question[] = [
  {
    title: 'Which best describes you?',
    options: [
      'University student',
      'Recent university graduate',
      'Working professional',
      'Full-time entrepreneur',
      'Other',
    ],
  },
  {
    title: 'What stage are you currently at in your entrepreneurial journey?',
    options: [
      'I intend to start a business within the next 12 months.',
      'I have a business idea but have not developed a product or service.',
      'I have developed a prototype or initial product.',
      'I have launched a business but have few or no paying customers.',
      'I have paying customers and am looking to grow.',
      'I have no current plans to start or grow a business.',
    ],
  },
  {
    title: 'What is your biggest current challenge in starting or growing a business?',
    options: [
      'Validating whether customers want my product or service',
      'Finding and acquiring paying customers',
      'Accessing funding',
      'Developing an effective marketing strategy',
      'Understanding pricing and business finances',
      'Finding experienced mentors',
      'Building a product or technology',
      'I do not face any major challenges',
      'Other',
    ],
  },
  {
    title: 'Have you used entrepreneurship support services in the past 12 months?',
    options: [
      'Yes, I used free support and it met my needs.',
      'Yes, I used free support, but it did not fully meet my needs.',
      'Yes, I paid for support and it met my needs.',
      'Yes, I paid for support, but it did not fully meet my needs.',
      'I looked for support but could not find or access a suitable programme.',
      'I have not looked for external support.',
    ],
    hint: 'Examples include university incubators, startup accelerators, government programmes and independent business mentors.',
  },
];
const professionalDecision: Question[] = [
  {
    title:
      'If you wanted to develop your career within the next 12 months, which option would you most likely choose?',
    options: [
      'Enrol in the described paid programme.',
      'Participate only if my employer covers the cost.',
      'Look for a free or subsidised career development programme instead.',
      'Develop my skills independently using online resources.',
      'I would need more information before deciding.',
      'I would not pursue any programme currently.',
    ],
  },
  {
    title: 'What would be your biggest hesitation about paying for this programme?',
    options: [
      'The price is too high.',
      'Free or subsidised alternatives are sufficient.',
      'I would be unsure about the quality of the mentors.',
      'I would prefer a provider with an established local reputation.',
      'I would need proof of successful career outcomes from previous participants.',
      'I would not have enough time to participate.',
      'The programme would not address my needs.',
      'I would have no major hesitation.',
    ],
  },
];
const businessDecision: Question[] = [
  {
    title:
      'Which of the following options would you most likely choose to develop your business within the next six months?',
    options: [
      'Enrol in the described paid programme.',
      'Participate only if my university or another institution covers the cost.',
      'Apply for a suitable free incubation or entrepreneurship programme instead.',
      'Develop my business independently without external support.',
      'I would need more information before deciding.',
      'I would not pursue any programme currently.',
    ],
  },
  {
    title: 'What would be your biggest hesitation about paying for this programme?',
    options: [
      'The price is too high.',
      'Existing free programmes are sufficient.',
      'I would be unsure about the quality of the mentors.',
      'I would prefer mentors with experience in my local market.',
      'I would need evidence of successful outcomes from previous founders.',
      'I would rather spend the money directly on developing my business.',
      'The programme would not address my needs.',
      'I would have no major hesitation.',
    ],
  },
];
export const markets = [
  {
    name: countryQuestion.options[0],
    programme: career,
    price: 'AED 399',
    local: {
      title:
        'If you have applied for roles in a different industry or professional function in the UAE, what has been your experience?',
      options: [
        'Employers expressed concerns about my lack of relevant experience.',
        'Employers expressed concerns about my qualifications or technical skills.',
        'I faced difficulties but received no specific feedback.',
        'I did not face significant difficulties.',
        'I have not applied for such roles.',
      ],
    },
  },
  {
    name: countryQuestion.options[1],
    programme: career,
    price: 'SGD 149',
    local: {
      title:
        'Which statement best describes your access to government-funded or subsidised career development programmes, such as SkillsFuture-supported programmes?',
      options: [
        'I am eligible and have used them.',
        'I am eligible but have not used them.',
        'I believe I am not eligible for them.',
        'I am unsure about my eligibility.',
        'I am unfamiliar with these programmes.',
      ],
    },
  },
  {
    name: countryQuestion.options[2],
    programme: startup,
    price: 'VND 990,000',
    local: {
      title:
        'During the past three months, have you had access to a mentor who personally helped you test your business idea, review customer feedback or improve your sales strategy?',
      options: [
        'Yes, I received regular practical guidance.',
        'Yes, but the guidance was limited or occasional.',
        'No, although I actively wanted such support.',
        'No, and I have not looked for such support.',
        'My business idea is not yet at that stage.',
      ],
    },
  },
  {
    name: countryQuestion.options[3],
    programme: startup,
    price: 'IDR 599,000',
    local: {
      title:
        'Which best describes your experience with university or government-supported entrepreneurship programmes, such as P2MW or similar initiatives?',
      options: [
        'I applied and received support.',
        'I applied but did not receive support.',
        'I am aware of these programmes but have not applied.',
        'I am aware of them but believe I am not eligible.',
        'I was previously unaware of these programmes.',
      ],
    },
  },
];
export function pathFor(country: string): Question[] {
  const market = markets.find((m) => m.name === country);
  if (!market) return [countryQuestion];
  const professional = market.programme === career;
  return [
    countryQuestion,
    ...(professional ? professionalQuestions : businessQuestions),
    market.local,
    ...(professional ? professionalDecision : businessDecision),
  ];
}
export function screenedOut(answers: string[]) {
  const market = markets.find((m) => m.name === answers[0]);
  if (!market) return true;
  return market.programme === career
    ? answers[1] === professionalQuestions[0].options[0]
    : answers[2] === businessQuestions[1].options.at(-1);
}
export function responseRow(id: string, answers: string[], followUp: string, email: string) {
  const market = markets.find((m) => m.name === answers[0]);
  const path = pathFor(answers[0]);
  if (
    !market ||
    screenedOut(answers) ||
    answers.length !== 8 ||
    !path.every((q, i) => q.options.includes(answers[i]))
  )
    return null;
  if (!['', 'Yes', 'No'].includes(followUp) || (email && followUp !== 'Yes')) return null;
  const [currency, price] = market.price.split(' ');
  return [
    id,
    market.name === 'United Arab Emirates' ? 'UAE' : market.name,
    market.programme.name,
    ...answers.slice(1),
    'v5',
    currency,
    price,
    followUp,
    email,
  ];
}
