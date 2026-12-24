import type { Sector } from '../enterprise/catalog'

// Synthetic simulation coefficients. No real tariffs, political scores,
// infrastructure measurements or currency quotes are used here.
export interface MarketProfile {
  id: string
  currency: string
  temperature: number
  land: number
  talent: number
  fiber: number
  stability: number
  demand: number
  grid: number
}

function region(
  id: string,
  currency: string,
  temperature: number,
  land: number,
  talent: number,
  fiber: number,
  stability: number,
  demand: number,
  grid: number,
): MarketProfile {
  return { id, currency, temperature, land, talent, fiber, stability, demand, grid }
}

export const regions = [
  // id, quote, cooling design temperature, land cost factor, talent,
  // network quality, regulatory stability, demand factor, grid quality
  region('us', 'USD', 18, 1.31, 98, 94, 90, 1.34, 89),
  region('ca', 'CAD', 9, 1.08, 82, 89, 97, 1.05, 93),
  region('br', 'BRL', 24, 0.86, 79, 78, 74, 1.15, 75),
  region('gb', 'GBP', 13, 1.35, 92, 97, 92, 1.26, 92),
  region('de', 'EUR', 11, 1.13, 94, 96, 96, 1.18, 95),
  region('ng', 'NGN', 29, 0.62, 81, 71, 65, 1.28, 59),
  region('za', 'ZAR', 21, 0.76, 75, 80, 72, 1.05, 66),
  region('ae', 'AED', 34, 1.17, 87, 96, 86, 1.21, 94),
  region('in', 'INR', 26, 0.72, 99, 86, 76, 1.37, 73),
  region('sg', 'SGD', 29, 1.52, 91, 99, 98, 1.28, 97),
  region('jp', 'JPY', 18, 1.39, 96, 98, 94, 1.27, 93),
  region('au', 'AUD', 22, 1.12, 83, 89, 93, 1.07, 89),
  region('gh', 'GHS', 28, 0.58, 73, 72, 79, 1.07, 67),
  region('ke', 'KES', 20, 0.73, 82, 82, 77, 1.15, 75),
  region('eg', 'EGP', 27, 0.7, 77, 81, 71, 1.11, 76),
  region('et', 'ETB', 17, 0.49, 68, 66, 64, 0.94, 61),
  region('sn', 'XOF', 26, 0.57, 69, 73, 75, 0.98, 69),
  region('ma', 'MAD', 20, 0.75, 76, 84, 80, 1.03, 78),
  region('ao', 'AOA', 26, 0.54, 66, 69, 66, 0.98, 65),
  region('mg', 'MGA', 19, 0.47, 61, 64, 64, 0.88, 61),
  region('mx', 'MXN', 19, 0.81, 85, 80, 75, 1.2, 81),
  region('cl', 'CLP', 17, 0.82, 81, 87, 84, 1.09, 84),
  region('es', 'EUR', 19, 1.03, 88, 94, 90, 1.13, 88),
  region('se', 'SEK', 9, 1.08, 90, 97, 96, 1.1, 98),
  region('kr', 'KRW', 15, 1.2, 97, 99, 91, 1.23, 95),
  region('id', 'IDR', 30, 0.69, 78, 79, 76, 1.23, 70),
  region('ph', 'PHP', 29, 0.7, 82, 76, 73, 1.18, 71),
  region('cn', 'CNY', 16, 1.07, 98, 93, 82, 1.42, 94),
]
export const places = new Map(regions.map((p) => [p.id, p]))

type Policy = 'Scale' | 'Efficiency' | 'Premium' | 'Science' | 'Renewable'
function chief(
  leader: string,
  home: string,
  strategy: Policy,
  sector: Sector,
  risk: number,
  research: number,
  chip: string,
) {
  return { leader, home, strategy, sector, risk, research, chip }
}
export const chiefs = [
  chief('Alex Hart', 'us', 'Premium', 'phones', 58, 21, 'Matrix engines'),
  chief('Noa Lee', 'kr', 'Science', 'tech', 47, 31, 'Research GPUs'),
  chief('Tess Morin', 'ca', 'Renewable', 'government', 33, 23, 'Low-power cores'),
  chief('Ren Kato', 'jp', 'Scale', 'auto', 82, 13, 'Matrix engines'),
  chief('Gemma Liu', 'sg', 'Efficiency', 'cloud', 69, 14, 'Edge ASICs'),
  chief('Dilara Nour', 'ae', 'Premium', 'bank', 63, 18, 'Research GPUs'),
  chief('Efe Okoro', 'ng', 'Efficiency', 'phones', 80, 12, 'Edge ASICs'),
  chief('Selma Berg', 'se', 'Renewable', 'cloud', 26, 20, 'Low-power cores'),
  chief('Mateo Luna', 'br', 'Scale', 'telco', 91, 11, 'Edge ASICs'),
  chief('Indira Patel', 'in', 'Science', 'business', 65, 27, 'Research GPUs'),
  chief('María Flores', 'mx', 'Scale', 'business', 73, 15, 'Matrix engines'),
  chief('Kwame Sowa', 'gh', 'Efficiency', 'telco', 53, 16, 'Low-power cores'),
  // Invented executives, balance sheets, models and scores, including for
  // real company names. Index order persists in an Advanced company.
  chief('Jael Adisa', 'us', 'Premium', 'tech', 73, 31, 'Research GPUs'),
  chief('Robin Silas', 'gb', 'Science', 'cloud', 58, 34, 'Research GPUs'),
  chief('Niko Singh', 'us', 'Scale', 'business', 74, 24, 'Matrix engines'),
  chief('Eva Cross', 'ca', 'Science', 'business', 40, 29, 'Research GPUs'),
  chief('Yan Lu', 'cn', 'Efficiency', 'tech', 81, 24, 'Edge ASICs'),
  chief('Olivia Wu', 'kr', 'Premium', 'phones', 55, 20, 'Matrix engines'),
  chief('Osei Kumi', 'gh', 'Premium', 'tech', 85, 32, 'Matrix engines'),
  chief('Lena Dahl', 'de', 'Science', 'government', 32, 36, 'Research GPUs'),
  chief('Pedro Ortiz', 'cl', 'Efficiency', 'cloud', 90, 16, 'Edge ASICs'),
  chief('Irene Cruz', 'es', 'Scale', 'bank', 67, 20, 'Matrix engines'),
  chief('Ray Sato', 'jp', 'Renewable', 'phones', 48, 18, 'Low-power cores'),
  chief('Jules Shaw', 'au', 'Science', 'auto', 59, 26, 'Matrix engines'),
  chief('Nancy Li', 'sg', 'Science', 'tech', 77, 31, 'Research GPUs'),
  chief('Sefu Kariuki', 'ke', 'Renewable', 'telco', 50, 21, 'Low-power cores'),
]

export const entrants = [
  ['Boreal Grid', 'Lichen'],
  ['Vento Compute', 'Viola'],
  ['Monsoon', 'Tamarind'],
  ['Mesa Logic', 'Azul'],
  ['Gulf Foundry', 'Kora'],
]

export const strategies = {
  Premium: 'Protects margin with premium plans and high-touch support.',
  Scale: 'Cuts the expansion threshold to capture customers early.',
  Efficiency: 'Bids low and buys suppliers to trim serving costs.',
  Science: 'Diverts more revenue to training and technical bids.',
  Renewable: 'Seeks cool locations and hedges electricity costs.',
}

export const acquisitions = [
  'routing startup',
  'maintenance supplier',
  'support team',
  'compiler studio',
  'fiber exchange',
  'chip designer',
]

// Specialization affects real seat capacity, electricity and prototype time.
export function chipPolicy(chip: string) {
  switch (chip) {
    case 'Matrix engines':
      return { capacity: 1.16, power: 1.14, research: 1 }
    case 'Research GPUs':
      return { capacity: 1, power: 1.08, research: 1.24 }
    case 'Edge ASICs':
      return { capacity: 1.1, power: 0.86, research: 0.9 }
    default:
      return { capacity: 0.96, power: 0.7, research: 1 }
  }
}
