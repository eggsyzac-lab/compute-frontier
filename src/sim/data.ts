import type { Role, HardwareKind, Research, Size, Tier, Contract, Rival, Specialization } from './types'

export const catalog = {
  rig: {
    name: 'Consumer rig',
    description: 'Air-cooled GPUs · 48 GB',
    cost: 54000,
    power: 0.04,
    compute: 10,
    cooling: 0,
    capacity: 0,
    memory: 48,
  },
  h100: {
    name: 'H100 NVLink',
    description: 'Accelerated training · 640 GB',
    cost: 310000,
    power: 0.155,
    compute: 145,
    cooling: 0,
    capacity: 0,
    memory: 640,
  },
  b200: {
    name: 'B200 NVLink',
    description: 'Liquid-cooled GPUs · 1,440 GB',
    cost: 755000,
    power: 0.31,
    compute: 480,
    cooling: 0,
    capacity: 0,
    memory: 1440,
  },
  crac: {
    name: 'CRAC unit',
    description: 'Circulates cold aisle air',
    cost: 45000,
    power: 0.029,
    compute: 0,
    cooling: 0.22,
    capacity: 0,
    memory: 0,
  },
  chiller: {
    name: 'Liquid chiller',
    description: 'High-density cooling for B200s',
    cost: 175000,
    power: 0.095,
    compute: 0,
    cooling: 0.98,
    capacity: 0,
    memory: 0,
  },
  switch: {
    name: 'InfiniBand switch',
    description: 'Links clusters · 8% throughput per switch up to 3',
    cost: 83000,
    power: 0.018,
    compute: 0,
    cooling: 0,
    capacity: 0,
    memory: 0,
  },
  transformer: {
    name: 'Grid transformer',
    description: 'Adds 0.85 MW of grid capacity',
    cost: 129000,
    power: 0,
    compute: 0,
    cooling: 0,
    capacity: 0.85,
    memory: 0,
  },
  solar: {
    name: 'Solar array',
    description: 'Offsets up to 0.15 MW of grid draw',
    cost: 116000,
    power: 0,
    compute: 0,
    cooling: 0,
    capacity: 0.15,
    memory: 0,
  },
  backup: {
    name: 'Backup generator',
    description: 'Adds 0.55 MW on demand at higher fuel cost',
    cost: 94000,
    power: 0,
    compute: 0,
    cooling: 0,
    capacity: 0.55,
    memory: 0,
  },
} satisfies Record<
  HardwareKind,
  {
    name: string
    description: string
    cost: number
    power: number
    compute: number
    cooling: number
    capacity: number
    memory: number
  }
>

export const roleNames: Record<Role, string> = {
  research: 'ML research scientist',
  cuda: 'CUDA engineer',
  tech: 'Data center technician',
  safety: 'Alignment specialist',
  sales: 'Enterprise sales',
}
export const roles = Object.keys(roleNames) as Role[]
export const salaries = { research: 15600, cuda: 12800, tech: 7200, safety: 10900, sales: 9800 }
export const profiles = {
  research: [
    'Designed sparse attention for a multilingual lab.',
    'Led reasoning benchmarks for two model launches.',
    'Trained vision and language models at scale.',
  ],
  cuda: [
    'Rewrote GPU kernels for a low-latency API.',
    'Shipped quantized inference for edge devices.',
    'Optimized a distributed GPU memory allocator.',
  ],
  tech: [
    'Maintained a 4 MW liquid-cooled facility.',
    'Certified in coolant and power distribution.',
    'Rebuilt damaged accelerator trays on site.',
  ],
  safety: [
    'Designed hallucination and bias evaluations.',
    'Led an independent AI compliance review.',
    'Audited licensed training datasets.',
  ],
  sales: [
    'Negotiated multi-year enterprise API deals.',
    'Grew a developer ecosystem to 50k users.',
    'Managed cloud contracts with strict SLAs.',
  ],
}
export const given = [
  'Maya',
  'Niko',
  'Luis',
  'Yuki',
  'Eli',
  'Chen',
  'Priya',
  'Zoë',
  'Noah',
  'Hugo',
  'Sam',
  'Ivy',
  'Alex',
  'Omar',
  'Ari',
  'Jae',
  'Ava',
  'Eva',
  'Fatima',
  'Sasha',
  'Theo',
  'Noor',
  'Zara',
  'Diego',
]
export const family = [
  'Patel',
  'Nakamura',
  'Park',
  'Ortiz',
  'Silva',
  'Banerjee',
  'Clarke',
  'Nguyen',
  'Fischer',
  'Adeyemi',
  'Novak',
  'Martin',
  'Khan',
  'Ali',
  'Dubois',
  'Rivera',
  'Torres',
  'Zhang',
  'Kim',
  'Rossi',
  'Baker',
  'Cruz',
  'Berg',
  'Roy',
]
export const traitEffect: Record<string, string> = {
  Focused: '+10% effective skill',
  Loyal: 'Lower poaching risk',
  Mentor: '+4 team morale each month',
  Efficient: '15% lower salary',
  Ambitious: '+18% skill, raises morale demands',
}
export const sizes: Size[] = ['7B', '70B', '400B', '1.8T', '5T', '10T', '50T', '100T', '250T', '500T', '1Q']
export const parameters = { '7B': 7, '70B': 70, '400B': 400, '1.8T': 1800, '5T': 5000, '10T': 10000, '50T': 50000, '100T': 100000, '250T': 250000, '500T': 500000, '1Q': 1000000 }
export const trainingWork = { '7B': 2200, '70B': 12000, '400B': 61000, '1.8T': 162000, '5T': 750000, '10T': 3000000, '50T': 24000000, '100T': 125000000, '250T': 360000000, '500T': 900000000, '1Q': 2500000000 }
export const science = { '7B': 0, '70B': 180, '400B': 270, '1.8T': 355, '5T': 425, '10T': 490, '50T': 565, '100T': 650, '250T': 900, '500T': 1450, '1Q': 2100 }
export const licenses = { '7B': 36000, '70B': 120000, '400B': 338000, '1.8T': 890000, '5T': 4000000, '10T': 18000000, '50T': 200000000, '100T': 1000000000, '250T': 3e9, '500T': 7e9, '1Q': 16e9 }
export const technologies: Record<Research, { name: string; description: string; cost: number }> = {
  fp8: { name: 'FP8 quantization', description: 'Halves VRAM use and boosts tokens by 40%.', cost: 95000 },
  int4: {
    name: 'INT4 quantization',
    description: 'Halves FP8 VRAM use and adds 50% throughput.',
    cost: 165000,
  },
  speculative: {
    name: 'Speculative decoding',
    description: 'Predicts token blocks for 80% more throughput.',
    cost: 260000,
  },
}
export const prices: Record<Tier, number> = { free: 0.36, pro: 20, ultra: 200 }
export const contracts: Contract[] = [
  { id: 1, name: 'Orbit Docs', fee: 68000, sla: 97, demand: 1100, penalty: 48000, skill: 45 },
  { id: 2, name: 'Helix Health', fee: 172000, sla: 99, demand: 4000, penalty: 210000, skill: 85 },
  { id: 3, name: 'Cobalt Cloud', fee: 440000, sla: 99.9, demand: 12100, penalty: 565000, skill: 140 },
  { id: 4, name: 'Relay Global', fee: 990000, sla: 99.99, demand: 26500, penalty: 1320000, skill: 205 },
]
export const rivals: Rival[] = [
  { name: 'Meridian AI', model: 'Apex', scores: { mmlu: 86, swe: 57, gpqa: 66, elo: 1375 } },
  { name: 'Citrine Labs', model: 'Saffron', scores: { mmlu: 79, swe: 65, gpqa: 50, elo: 1303 } },
  { name: 'Polaris', model: 'Aurora', scores: { mmlu: 76, swe: 46, gpqa: 68, elo: 1254 } },
  { name: 'Vector Forge', model: 'Prism', scores: { mmlu: 70, swe: 38, gpqa: 47, elo: 1155 } },
]

export const challengers: Rival[] = [
  { name: 'Torchlight', model: 'Lumen', scores: { mmlu: 71, swe: 37, gpqa: 49, elo: 1136 } },
  { name: 'Oasis ML', model: 'Wadi', scores: { mmlu: 59, swe: 32, gpqa: 42, elo: 1097 } },
  { name: 'Lattice Works', model: 'Muse', scores: { mmlu: 58, swe: 24, gpqa: 29, elo: 993 } },
]
export const specialties: Specialization[] = [
  'Language',
  'Reasoning',
  'Coding',
  'Image',
  'Video',
  'Audio',
  'Multimodal',
  'Agents',
  'Science',
  'Robotics',
]

// Different workloads trade server capacity for scores and audience.
export const workloads: Record<
  Specialization,
  {
    general: number
    coding: number
    science: number
    demand: number
    reach: number
  }
> = {
  Language: { general: 3, coding: 0, science: 0, demand: 1, reach: 1 },
  Reasoning: { general: 2, coding: 0, science: 8, demand: 1.25, reach: 1.02 },
  Coding: { general: 0, coding: 10, science: 0, demand: 1.12, reach: 1.03 },
  Image: { general: 0, coding: 0, science: 1, demand: 1.35, reach: 1.3 },
  Video: { general: 0, coding: 0, science: 2, demand: 1.8, reach: 1.52 },
  Audio: { general: 2, coding: 0, science: 0, demand: 1.08, reach: 1.14 },
  Multimodal: { general: 4, coding: 3, science: 3, demand: 1.55, reach: 1.27 },
  Science: {general:0,coding:2,science:12,demand:1.47,reach:.93},
  Robotics: {general:2,coding:5,science:6,demand:1.38,reach:1.06},
  Agents: { general: 1, coding: 6, science: 3, demand: 1.27, reach: 1.1 },
}
