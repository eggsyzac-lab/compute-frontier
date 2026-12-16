import type { Specialization } from '../sim/types'

// Entirely fictional game briefs. Audience, terms and prices are simulation inputs,
// unrelated to any real bid, endorsement, install base or customer relationship.
export const sectors = {
  phones: { label: 'Phone makers', unit: 'devices', rate: 620, load: 13 },
  cloud: { label: 'Cloud', unit: 'developers', rate: 4100, load: 117 },
  tech: { label: 'Big tech', unit: 'seats', rate: 720, load: 24 },
  government: { label: 'Government', unit: 'residents', rate: 850, load: 18 },
  telco: { label: 'Telecom', unit: 'lines', rate: 340, load: 9 },
  auto: { label: 'Automotive', unit: 'vehicles', rate: 1250, load: 20 },
  bank: { label: 'Banking', unit: 'accounts', rate: 1100, load: 29 },
  business: { label: 'Business', unit: 'seats', rate: 2300, load: 31 },
}
export type Sector = keyof typeof sectors
export type Customer = {
  id: string
  name: string
  sector: Sector
  need: string
  focus: Specialization
  tier: 0 | 1 | 2 | 3 | 4
  thousands: number
}

function buyer(sector: Sector) {
  return (
    id: string,
    name: string,
    need: string,
    focus: Specialization,
    tier: Customer['tier'],
    thousands: number,
  ): Customer => ({ id, name, sector, need, focus, tier, thousands })
}
const phone = buyer('phones')
const cloud = buyer('cloud')
const tech = buyer('tech')
const state = buyer('government')
const telco = buyer('telco')
const car = buyer('auto')
const bank = buyer('bank')
const firm = buyer('business')

export const customers = [
  phone('tecno', 'TECNO', 'Multilingual keyboard on entry phones', 'Language', 0, 12000),
  phone('infinix', 'Infinix', 'Camera captions and scene search', 'Image', 1, 23500),
  phone('samsung', 'Samsung', 'A system assistant for Galaxy phones', 'Multimodal', 4, 420000),
  phone('apple', 'Apple', 'Private writing tools for iPhone', 'Language', 4, 520000),
  phone('xiaomi', 'Xiaomi', 'HyperOS assistant and device controls', 'Agents', 3, 270000),
  phone('google', 'Google Pixel', 'Voice search and instant translation', 'Audio', 3, 36000),
  phone('oppo', 'OPPO', 'Portrait editing in the camera app', 'Image', 2, 125000),
  phone('vivo', 'vivo', 'Search through videos by description', 'Video', 2, 116000),
  phone('honor', 'HONOR', 'Screen context and smart shortcuts', 'Agents', 2, 77000),
  phone('oneplus', 'OnePlus', 'Meeting transcripts in system notes', 'Audio', 2, 44000),
  phone('realme', 'realme', 'Instant smart replies in messaging', 'Language', 1, 54000),
  phone('itel', 'itel', 'Low-bandwidth text assistance', 'Language', 0, 8200),
  phone('motorola', 'Motorola', 'Live call transcription', 'Audio', 2, 68000),
  phone('huawei', 'Huawei', 'Search across apps and files', 'Multimodal', 3, 160000),
  phone('nothing', 'Nothing', 'Voice notes and quick summaries', 'Audio', 1, 3200),
  phone('sony', 'Sony Xperia', 'Video highlights and automatic edits', 'Video', 2, 10900),
  state('lagos', 'Lagos public services', 'Translate city information for residents', 'Language', 1, 6500),
  state('accra', 'Accra digital library', 'A multilingual catalog assistant', 'Language', 0, 1700),
  state('canada', 'Canada public portal', 'Search multilingual public records', 'Reasoning', 2, 32000),
  state(
    'india',
    'India education network',
    'Classroom tutoring in regional languages',
    'Reasoning',
    4,
    240000,
  ),
  state('brazil', 'Brazil digital services', 'Government form accessibility tools', 'Multimodal', 3, 135000),
  state('eu', 'European library network', 'Scholar access to digitized collections', 'Multimodal', 4, 230000),
  cloud('aws', 'Amazon Web Services', 'Managed inference for developer accounts', 'Coding', 4, 56000),
  cloud('azure', 'Microsoft Azure', 'Cloud automation and build assistance', 'Agents', 4, 47500),
  cloud('gcp', 'Google Cloud', 'Code completion for enterprise projects', 'Coding', 4, 38500),
  cloud('oracle', 'Oracle Cloud', 'Database query assistant', 'Reasoning', 3, 14100),
  cloud('do', 'DigitalOcean', 'Developer troubleshooting chat', 'Coding', 1, 2200),
  telco('mtn', 'MTN', 'Local-language customer support', 'Language', 1, 61000),
  telco('airtel', 'Airtel', 'Real-time call translation', 'Audio', 2, 106000),
  telco('glo', 'Globacom', 'Prepaid plan recommendations', 'Reasoning', 1, 19000),
  telco('safari', 'Safaricom', 'Mobile money help desk', 'Agents', 2, 29000),
  telco('vodafone', 'Vodafone', 'Multilingual roaming assistant', 'Language', 3, 184000),
  telco('jio', 'Jio', 'Voice assistance for mobile customers', 'Audio', 4, 320000),
  tech('meta', 'Meta', 'Creator tools and smart captions', 'Video', 4, 660000),
  tech('adobe', 'Adobe', 'Generative editing and image search', 'Image', 3, 68000),
  tech('spotify', 'Spotify', 'Conversational music discovery', 'Audio', 3, 152000),
  tech('netflix', 'Netflix', 'Video chapter summaries', 'Video', 3, 117000),
  tech('bytedance', 'ByteDance', 'Video dubbing and subtitles', 'Multimodal', 4, 520000),
  tech('amazon', 'Amazon', 'Product discovery in multiple languages', 'Agents', 4, 286000),
  car('byd', 'BYD', 'Voice controls for cabin entertainment', 'Audio', 2, 13000),
  car('toyota', 'Toyota', 'Owner manual search and repair bookings', 'Language', 3, 42000),
  car('bmw', 'BMW', 'Multilingual cabin concierge', 'Agents', 3, 18400),
  car('tesla', 'Tesla', 'Conversational trip planning', 'Reasoning', 3, 12600),
  bank('access', 'Access Bank', 'Statement summaries and support', 'Language', 1, 18000),
  bank('gtco', 'GTBank', 'Customer service across languages', 'Audio', 1, 8700),
  bank('hsbc', 'HSBC', 'Bank policy and document search', 'Reasoning', 3, 31000),
  bank('jpm', 'JPMorgan Chase', 'Internal analyst research assistant', 'Reasoning', 4, 49000),
  firm('kiosk', 'Kiosk Studio', 'Draft product listings for small shops', 'Language', 0, 650),
  firm('shopify', 'Shopify', 'Storefront setup tools for merchants', 'Agents', 2, 8100),
  firm('salesforce', 'Salesforce', 'Account summaries for sales teams', 'Agents', 3, 28000),
  firm('zoom', 'Zoom', 'Cross-language meeting notes', 'Audio', 2, 15900),
  firm('canva', 'Canva', 'Image generation for design teams', 'Image', 2, 24000),
]

export const buyers = new Map(customers.map((c) => [c.id, c]))
export const stages = ['Pilot', 'Regional', 'Full rollout'] as const
export const delivery = ['Cloud', 'Hybrid', 'On device'] as const
export const levels = ['Standard', 'Priority', 'Premium'] as const
export type Package = 0 | 1 | 2
