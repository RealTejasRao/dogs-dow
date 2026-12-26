import { z } from 'zod';

export const interests = ['Wireless earbuds', 'Over-ear headphones', 'Either of these', 'Neither of these'] as const;
export const purchasePeriods = ['Within the past 12 months', 'More than 12 months ago', "Don't remember"] as const;
export const neverBought = "I've never personally bought one.";
export const priorRanges = ['Nirvana', 'Another boAt range', "Don't remember"] as const;
export const brands = ['Apple', 'boAt', 'Bose', 'CMF / Nothing', 'JBL', 'OnePlus', 'realme', 'Samsung', 'Sennheiser', 'Sony', 'Other', 'I don’t remember'] as const;
export const confidence = ['Very confident — this is likely my actual decision', 'Fairly confident — I would still compare alternatives', 'Not very confident — I might change my mind', 'Not sure at all'] as const;
export const buyReasons = ['Price and value for money', 'Trust or preference for the brand', 'Additional functionality', 'Other / Not sure'] as const;
export const waitReasons = ["I wouldn't spend this much", 'I need to compare more options', "I don't need to purchase right now", 'Other / Not sure'] as const;
export const wiredUse = ['Several days', 'Once or twice', 'Never', 'Not applicable'] as const;
export const laptopChoice = ['Bluetooth', 'Wired USB-C audio', "Depends on what I'm doing", "I don't use headphones with a laptop / Not sure"] as const;
export const personalisation = ['Yes, using a listening test', 'Yes, by changing equaliser or sound settings', 'No', 'Not applicable'] as const;
export const switching = ['Often', 'Sometimes', 'I usually use only one device', 'Not applicable'] as const;
export const recommendations = ['Yes', 'Maybe', 'No', 'Not sure'] as const;
export const proof = [
  'Independent sound quality and noise-cancellation comparison',
  'Comfort and durability testing',
  'Clear warranty and after-sales service terms',
  'Long-term customer reviews',
  'Proof that the additional functionality works as described',
  'I would not consider it at this price',
  'No further information needed',
  'Not sure',
] as const;
export const ages = ['18–24', '25–34', '35–44', '45–54', '55 or older', 'Prefer not to say'] as const;
export const occupations = ['Student', 'Working professional', 'Both', 'Other'] as const;
export const regions = ['North India', 'South India', 'East India', 'West India', 'Central India', 'North-East India'] as const;

export type Category = 'earbuds' | 'headphones';

export const version = 'v7';
export const scenarioBudget = 9000;
export const conceptPrices = { earbuds: 5999, headphones: 7999 };
export const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const rounds = ['round1', 'round2', 'round3'] as const;
export type Round = typeof rounds[number];
export const outside = [
  { value: 'other', label: 'Another brand' },
  { value: 'no_preference', label: 'No preference' },
  { value: 'none', label: "I wouldn't buy any of these" },
];
export const headphoneNote = 'USB-C audio lets you listen through the cable, not just charge your headphones. Lossless audio keeps all the original audio data. Whether you notice a difference depends on the audio source, equipment and listening conditions.';
export const proposedFeatures = 'Active noise cancellation, upgraded materials and dedicated after-sales support. Exact warranty and service terms are not yet specified.';
export const marketplaceOutside = [
  { value: 'other', label: 'Another product or a cheaper pair.' },
  { value: 'undecided', label: "I'm undecided." },
  { value: 'none', label: "I wouldn't buy any of these." },
];
export const optionsFor = (round: Round) => round === 'round1' ? outside : marketplaceOutside;
export type Product = {
  id: string; name: string; price: number; model?: string; image?: string; url?: string;
  noise?: string; battery?: string; connectivity?: string; feature?: string; warranty?: string;
};
export type Shelf = { category: Category; products: Product[] };
export type FollowUp = { concept: Product };
const amount = z.number().int().positive().max(9999999);
const price = z.union([amount, z.literal('unknown')]);
export const selection = z.object({ interest: z.enum(interests) }).strict();
const description = z.string().trim().min(1).max(100).optional();
export const otherPurchase = z.object({ brand: description, range: description, price: price.optional() }).strict();
export type OtherPurchase = z.infer<typeof otherPurchase>;
export const historySchema = z.discriminatedUnion('purchased', [
  z.object({ purchased: z.literal(false) }).strict(),
  z.object({ purchased: z.literal(true), priorBrand: z.enum(brands), priorPrice: price, priorPeriod: z.enum(purchasePeriods).optional(), priorRange: z.enum(priorRanges).optional() }).strict(),
]).refine(h => !h.purchased || h.priorBrand === 'boAt' || !h.priorRange);
export const diagnostics = z.object({
  confidence: z.enum(confidence),
  realBudget: z.union([amount, z.enum(['unknown','decline','skipped'])]),
  reason: z.enum([...buyReasons, ...waitReasons]),
  wiredUse: z.enum(wiredUse).optional(), laptopChoice: z.enum(laptopChoice).optional(),

  personalisation: z.enum(personalisation).optional(), switching: z.enum(switching).optional(),
  recommend: z.enum(recommendations).optional(), proof: z.enum(proof),
  age: z.enum(ages), occupation: z.enum(occupations), region: z.enum(regions).optional(),
}).strict();

export type Answers = Partial<z.infer<typeof diagnostics>> & {
  consent?: boolean; interest?: typeof interests[number]; other?: OtherPurchase; clicks?: string[];
  purchased?: boolean; priorRange?: typeof priorRanges[number]; priorBrand?: typeof brands[number];
  priorPrice?: number | 'unknown'; priorPeriod?: typeof purchasePeriods[number]; round1?: string; round2?: string; round3?: string;
};
export const progressByStep = {
  consent: 0, category: 8, round1: 16, round2: 24, round3: 32,
  confidence: 42, history: 51, decision: 60, usage: 70, loyalty: 80, proof: 90, profile: 100,
};
export type Step = keyof typeof progressByStep;
export function asksLoyalty(a: Answers) {
  return a.purchased === true && a.priorBrand === 'boAt' && typeof a.priorPrice === 'number' && a.priorPrice <= 5000;
}
export function reasonsFor(choice?: string) {
  return choice === 'none' || choice === 'undecided' ? waitReasons : buyReasons;
}
export function getSteps(a: Answers): Step[] {
  const steps: Step[] = ['consent','category',...rounds,'confidence','history'];
  steps.push('decision','usage');
  if (asksLoyalty(a)) steps.push('loyalty');
  return [...steps,'proof','profile'];
}
export function historyOf(a: Answers) {
  const { purchased, priorBrand, priorPrice, priorPeriod, priorRange } = a;
  return purchased ? { purchased, priorBrand, priorPrice, priorPeriod, priorRange } : { purchased };
}
export function stepIsComplete(step: Step, a: Answers, shelf: Shelf) {
  switch (step) {
    case 'consent': return a.consent !== undefined;
    case 'category': return !!a.interest;
    case 'history': return historySchema.safeParse(historyOf(a)).success;
    case 'round1': case 'round2': case 'round3':
      return shelf.products.some(p => p.id === a[step]) || optionsFor(step).some(o => o.value === a[step]);
    case 'confidence': return !!a.confidence;
    case 'decision': return reasonsFor(a.round3).some(r => r === a.reason);
    case 'usage': return shelf.category === 'headphones'
      ? !!a.wiredUse && !!a.laptopChoice && !a.personalisation && !a.switching
      : !!a.personalisation && !!a.switching && !a.wiredUse && !a.laptopChoice;
    case 'loyalty': return !!a.recommend;
    case 'proof': return !!a.proof;
    case 'profile': return !!a.age && !!a.occupation;
  }
}
