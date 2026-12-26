import { randomInt } from 'node:crypto';
import { conceptPrices, interests, outside, marketplaceOutside, type Category, type Product } from './audio-survey';

const catalogue: Record<Category, Product[]> = {
  "earbuds": [
    {
      "id": "sony-wf-c710n",
      "name": "Sony",
      "model": "WF-C710N",
      "price": 7490,
      "noise": "Active noise cancellation",
      "battery": "Up to 12 h buds · 40 h with case (ANC off)",
      "connectivity": "Bluetooth · two devices",
      "feature": "Ambient sound mode · app equaliser",
      "warranty": "1 year",
      "image": "/images/audio-v5/sony-wf-c710n.webp",
      "url": "https://www.croma.com/sony-wf-c710n-tws-earbuds-with-active-noise-cancellation-ipx4-waterproof-crystal-clear-calls-black-/p/316451"
    },
    {
      "id": "oneplus-buds-4",
      "name": "OnePlus",
      "model": "Buds 4",
      "price": 6499,
      "noise": "Adaptive ANC",
      "battery": "Up to 11 h buds · 45 h with case (ANC off)",
      "connectivity": "Bluetooth · two devices",
      "feature": "Golden Sound uses a hearing test to adjust sound.",
      "warranty": "1 year",
      "image": "/images/audio-v5/oneplus-buds-4.webp",
      "url": "https://www.oneplus.in/product/oneplus-buds-4?sku=5481158906"
    },
    {
      "id": "cmf-buds-2-plus",
      "name": "CMF by Nothing",
      "model": "Buds 2 Plus",
      "price": 2699,
      "noise": "Hybrid ANC",
      "battery": "Up to 14 h buds · 61.5 h with case (ANC off)",
      "connectivity": "Bluetooth · two devices",
      "feature": "Audiodo tests each ear and saves your sound profile on the buds.",
      "warranty": "1 year",
      "image": "/images/audio-v5/cmf-buds-2-plus.webp",
      "url": "https://www.bigbasket.com/pd/40352307/nothing-buds-2-plus-light-grey-1-unit/"
    },
    {
      "id": "boat-zenith-pro",
      "name": "boAt",
      "model": "Nirvana Zenith Pro",
      "price": 3199,
      "noise": "Hybrid adaptive ANC",
      "battery": "Up to 80 h with case · buds alone unverified",
      "connectivity": "Bluetooth · two devices",
      "feature": "Mimi Adaptive EQ adjusts sound to your hearing.",
      "warranty": "1 year",
      "image": "/images/audio-v5/boat-zenith-pro.webp",
      "url": "https://www.boat-lifestyle.com/products/nirvana-zenith-pro-wireless-earphones"
    },
    {
      "id": "boat-ivy-pro",
      "name": "boAt",
      "model": "Nirvana Ivy Pro",
      "price": 5549,
      "noise": "Active noise cancellation up to 52 dB",
      "battery": "Up to 50 h with case (ANC off) · buds alone unverified",
      "connectivity": "Bluetooth 5.3",
      "feature": "Mimi Adaptive EQ · Dolby head tracking",
      "warranty": "1 year",
      "image": "/images/audio-v5/boat-ivy-pro.webp",
      "url": "https://www.boat-lifestyle.com/products/nirvana-ivy-pro-wireless-earbuds"
    }
  ],
  "headphones": [
    {
      "id": "sony-wh-ch720n",
      "name": "Sony",
      "model": "WH-CH720N",
      "price": 8490,
      "noise": "Active noise cancellation",
      "battery": "Up to 35 h ANC on · 50 h off",
      "connectivity": "Bluetooth · 3.5 mm cable",
      "feature": "Ambient sound mode · app equaliser",
      "warranty": "1 year",
      "image": "/images/audio-v5/sony-wh-ch720n.webp",
      "url": "https://www.croma.com/sony-wh-ch720n-bluetooth-headphone-with-mic-dual-noise-sensor-technology-over-ear-blue-/p/270321"
    },
    {
      "id": "jbl-live-770nc",
      "name": "JBL",
      "model": "Live 770NC",
      "price": 7999,
      "noise": "Adaptive ANC",
      "battery": "Up to 50 h ANC on · 65 h off",
      "connectivity": "Bluetooth · audio cable",
      "feature": "Personi-Fi hearing profile · spatial sound",
      "warranty": "1 year",
      "image": "/images/audio-v5/jbl-live-770nc.webp",
      "url": "https://in.jbl.com/LIVE770NC.html"
    },
    {
      "id": "realme-studio-h1",
      "name": "realme",
      "model": "TechLife Studio H1",
      "price": 3999,
      "noise": "Hybrid ANC",
      "battery": "Up to 70 h ANC off",
      "connectivity": "Bluetooth · USB-C cable for listening",
      "feature": "LDAC · spatial audio",
      "warranty": "1 year",
      "image": "/images/audio-v5/realme-studio-h1.webp",
      "url": "https://buy.realme.com/in/goods/729"
    },
    {
      "id": "boat-751-anc",
      "name": "boAt",
      "model": "Nirvana 751 ANC",
      "price": 2399,
      "noise": "Hybrid ANC",
      "battery": "Up to 54 h ANC on · 65 h off",
      "connectivity": "Bluetooth · AUX cable",
      "feature": "Ambient mode",
      "warranty": "1 year",
      "image": "/images/audio-v5/boat-751-anc.webp",
      "url": "https://www.boat-lifestyle.com/products/nirvana-751-anc-headphone"
    },
    {
      "id": "boat-eutopia-2-anc",
      "name": "boAt",
      "model": "Nirvana Eutopia 2 ANC",
      "price": 4999,
      "noise": "Adaptive hybrid ANC up to 45 dB",
      "battery": "Up to 80 h",
      "connectivity": "Bluetooth 5.4 · AUX cable",
      "feature": "Dual drivers (40 mm and 10 mm)",
      "warranty": "1 year",
      "image": "/images/audio-v5/boat-eutopia-2-anc.webp",
      "url": "https://www.boat-lifestyle.com/products/nirvana-eutopia-2-anc"
    }
  ]
};

export function assign(interest: string, draw: (max: number) => number = randomInt) {
  if (interest === interests[3]) return null;
  const category: Category = interest === interests[0] ? 'earbuds' : interest === interests[1] ? 'headphones' : draw(2) ? 'headphones' : 'earbuds';
  function shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  // Shuffle brands separately so a second boAt model cannot bias brand position.
  const brands = new Set(catalogue[category].map(p => p.name));
  const round1 = shuffle([...brands].map(name => ({
    id: name.toLowerCase().split(' ')[0], name, price: conceptPrices[category],
  })));
  const round2 = shuffle([...catalogue[category]]);
  const concept: Product = {
    id: 'boat-concept-' + category, name: 'boAt', model: 'Hypothetical concept', price: conceptPrices[category],
    image: '/images/audio-v5/concept-' + category + '.svg', noise: 'Active noise cancellation',
    battery: 'Battery life unspecified', warranty: 'Upgraded materials · Dedicated after-sales support. Warranty and measured performance unspecified.',
    connectivity: category === 'earbuds' ? 'Wireless earbuds' : 'Bluetooth · USB-C cable for listening',
    feature: category === 'earbuds'
      ? 'An in-app listening test adjusts each ear separately. Both profiles stay on the earbuds across devices.'
      : 'Wired USB-C lossless audio on compatible phones and laptops.',
  };
  const round3 = [...round2];
  round3.splice(draw(round3.length + 1), 0, concept);
  return { category, nirvanaBand: nirvanaBands[category], shelves: { round1, round2, round3 }, outside, marketplaceOutside, concept };
}

export const nirvanaBands = {
  earbuds: { min: 1800, max: 3700 },
  headphones: { min: 3100, max: 5100 },
};

export function classify(choice: string, products: Product[], band: { min: number; max: number }) {
  if (choice === 'none') return 'no_purchase';
  if (choice === 'undecided') return 'undecided';
  const product = products.find(p => p.id === choice);
  if (!product) return 'other_product';
  if (product.name === 'boAt') {
    return product.price >= band.min && product.price <= band.max
      ? 'nirvana_in_band' : 'nirvana_outside_band';
  }
  return product.price > 5000 ? 'competitor_above_5000' : 'competitor_up_to_5000';
}
