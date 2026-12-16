import type { Model, Rival } from '../sim/types'

export const networks = ['Pulse', 'Frame', 'Loop', 'Streamly', 'Threadline', 'Connect'] as const
export type Network = (typeof networks)[number]
export const subjects = [
  'city',
  'mountains',
  'beach',
  'space',
  'fox',
  'panda',
  'cat',
  'garden',
  'robot',
] as const
export type Subject = (typeof subjects)[number]
export const creators = [
  ['Mara Sol', 'marasol', 'Scenic artist · Color studies'],
  ['Theo Kim', 'theobuilds', 'Indie developer · Building in public'],
  ['Aya Moss', 'ayainmotion', 'Motion designer · Daily loops'],
  ['Louis Cruz', 'louisreviews', 'Independent model reviewer'],
  ['Sana Park', 'datawithsana', 'Systems engineer · Research notes'],
  ['Izzy Bell', 'izzybell', 'Founder · Running a tiny studio'],
  ['Kojo Day', 'kojoday', 'Artist · Architecture and interiors'],
  ['Pia Flores', 'piaframes', 'Creative coding · Film experiments'],
  ['Sam Reid', 'samreid', 'Science teacher · Learning in public'],
  ['Nia James', 'niaplays', 'Making small games and big sounds'],
  ['Ezra Minh', 'ezraexplains', 'Tech journalism · Lab dispatches'],
  ['Jules Ren', 'julesren', 'Small business · Developer tools'],
] as const

const titles: Record<Subject, string> = {
  city: 'Midnight commute',
  mountains: 'Above the fog',
  beach: 'The last ferry',
  space: 'A moon of our own',
  fox: 'A visitor at dusk',
  panda: 'A bamboo picnic',
  cat: 'Nine lives',
  garden: 'Glasshouse',
  robot: 'A little helper',
}
const studies: Record<Subject, string> = {
  city: 'How many windows can you spot with the lights still on?',
  mountains: 'I wanted the peaks to look like layers of cut paper.',
  beach: 'This one takes me back to summers by the sea.',
  space: 'I asked for a quiet orbit, far from home.',
  fox: 'A new character study for my storybook.',
  panda: 'Reminds me of a picture book we had as kids.',
  cat: 'My little desk companion came to life.',
  garden: 'Practicing the greens I saw on my walk this morning.',
  robot: 'A little companion for my next puzzle game.',
}

// The same day and save always produce the same stories without consuming the
// simulator's randomness. Media is regenerated from a small subject + seed.
export function mix(seed: number) {
  const a = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b)
  const b = Math.imul(a ^ (a >>> 16), 0x45d9f3b)
  return (b ^ (b >>> 16)) >>> 0
}

export function pick<T>(list: readonly T[], seed: number) {
  return list[mix(seed) % list.length]
}

const hosts: Record<Network, number[]> = {
  Pulse: [10, 1, 5, 8, 11, 0, 6],
  Frame: [0, 6, 7, 2, 9, 5, 3],
  Loop: [2, 9, 7, 0, 6, 8, 1],
  Streamly: [3, 10, 9, 2, 7, 4, 8],
  Threadline: [4, 1, 8, 3, 11, 5, 10],
  Connect: [5, 11, 1, 4, 6, 10, 0],
}

export function story(
  app: Network,
  seed: number,
  model: Model | undefined,
  rival: Rival,
  issue: 'slow' | 'price' | 'trust' | 'quality' | null,
  previous: { author: number; subject: Subject | null; format?: number }[],
) {
  const unused = subjects.filter((subject) => !previous.some((p) => p.subject === subject))
  const subject =
    app === 'Frame' || app === 'Loop' || app === 'Streamly'
      ? pick(unused, seed + 3 + 4 * networks.indexOf(app))
      : null
  const title = subject && titles[subject]
  const m = model?.name ?? rival.model
  const author = pick(
    hosts[app].filter((index) => !previous.some((p) => p.author === index)),
    seed,
  )
  const tag =
    app === 'Threadline'
      ? 'AskLabs'
      : app === 'Connect'
        ? 'StartupLife'
        : app === 'Pulse'
          ? 'BuildInPublic'
          : 'MadeWithAI'
  const voice = model?.specialty || 'Language'
  const craft =
    voice === 'Image' || voice === 'Video' || voice === 'Multimodal'
      ? 'made with'
      : voice === 'Audio'
        ? 'scored with'
        : voice === 'Coding'
          ? 'coded with'
          : 'storyboarded with'
  const demo = {
    Science:'found patterns in a decade of climate data', Robotics:'taught my virtual rover to climb stairs',
    Coding: 'turned my spreadsheet into a working sales dashboard',
    Reasoning: 'worked through a logic puzzle in three different ways',
    Language: 'wrote a bedtime story with a twist ending',
    Image: 'made a complete set of album covers',
    Video: 'cut a tiny film from my sketches',
    Audio: 'composed a theme for my podcast',
    Multimodal: 'turned a notebook sketch into an interactive map',
    Agents: 'automated my entire weekly reporting routine',
  }[voice]
  const critique = {
    slow: [
      `Lost my connection to ${m} twice during a demo. Anyone else waiting on a response?`,
      `${m} took ages to answer today. I had to finish the last few pages by hand.`,
    ],
    price: [
      `I like ${m}, but that subscription costs more than my whole design budget.`,
      `I switched back to my old tools. I can't justify paying this much for ${m} yet.`,
    ],
    trust: [
      `I found invented quotes in a draft from ${m}. Please check the sources first.`,
      `The latest headlines about ${m} have me worried. How is the team handling safety?`,
    ],
    quality: [
      `Still getting mixed results from ${m} on longer prompts. Has anyone found a workaround?`,
      `I spent the morning correcting my results from ${m}. Hoping for a better next version.`,
    ],
  }
  const post = {
    Pulse: [
      `I just ${demo} using ${m}. All before my first meeting!`,
      `Gave ${m} a creative brief over lunch. Three revisions later, I have a prototype I can show my team.`,
      `I tested ${m} on my entire prompt library. Short instructions worked best. Happy to share the template.`,
      `${m} just made my morning. I ${demo} on the train.`,
      `I asked ${m} for feedback on my portfolio. It spotted the missing case study that three friends missed.`,
    ],
    Frame: [
      `“${title}” · ${craft} ${m}. ${subject && studies[subject]}`,
      `An early draft of “${title}”, ${craft} ${m}. I kept the very first version of the sky.`,
      `From my sketchbook, ${craft} ${m}. Would you hang this on your wall?`,
      `Today's color study, ${craft} ${m}. Which palette should I try next?`,
    ],
    Loop: [
      `Did you catch the tiny details? This was ${craft} ${m}. I played it six times already.`,
      `My new lock screen, ${craft} ${m}. Catch the moment it repeats!`,
      `A tiny moving postcard, ${craft} ${m}. ${subject && studies[subject]}`,
      `“${title}” · a short loop ${craft} ${m}. My favorite take so far.`,
    ],
    Streamly: [
      `Animating “${title}” with ${m} · A beginner’s guide`,
      `${m} in the studio · The making of “${title}”`,
      `One prompt, three revisions. Testing ${m} for my next short.`,
      `${m} review · What it took to make “${title}”`,
    ],
    Threadline: [
      `Here’s my weekend build! I ${demo} with ${m}. How should I improve it?`,
      `Has anyone tested ${m} with long documents? I’m comparing summaries across chapters and sharing my notes.`,
      `I ${demo} with ${m}. Which benchmark would you use to compare the results?`,
      `My setup for ${m} uses small batches and a second review pass. What are you all using?`,
    ],
    Connect: [
      `After a month of workshops, our interns are teaching the senior team how to use ${m}.`,
      `Our team tried ${m} this week. We cut our turnaround from three days to one and still kept a human review.`,
      `I ${demo} using ${m}. Looking for two more studios to test the workflow.`,
      `We just shipped our first client project using ${m}. Our biggest lesson was to keep the brief short.`,
    ],
  }
  // Avoid consecutive captions built from the same template, including when
  // the referenced model or art changes between two posts.
  const variants = issue ? critique[issue] : post[app]
  const recent = previous.slice(0, variants.length - 1).map((p) => p.format)
  const format = pick(
    variants.map((_, i) => i).filter((i) => !recent.includes(i)),
    seed + 5,
  )
  return { subject, author, format, text: variants[format], tag: issue ? 'LabFeedback' : tag }
}

export function fanReply(seed: number, critical: boolean, offset = 0) {
  const replies = critical
    ? [
        'I ran into this too. Have you tried a smaller batch?',
        'I sent the team a note this morning.',
        'Keeping an eye on this before I upgrade.',
        'Good catch. Would love a response from the lab.',
      ]
    : [
        'Would love to see the original prompt.',
        'Saving this for my next project!',
        'I showed this to my team. Everyone wants to try it.',
        'That was a fun experiment. What are you making next?',
        'Do you have a walkthrough for beginners?',
        'I have a workshop next week. Can I share this?',
      ]
  return replies[(mix(seed) + offset) % replies.length]
}

export function answer(text: string, m: string | undefined, price: number, seed: number) {
  if (/price|plan|cost/i.test(text))
    return m
      ? `Thanks! I’ll tell my team about the $${price} plan for ${m}.`
      : 'I’ll check back for pricing once you launch.'
  if (/feedback|review|test/i.test(text))
    return m
      ? `Happy to try ${m}. I’ll compare it with my usual workflow.`
      : 'I’d love to try an early preview!'
  if (/thank|hello|hey|^hi\b/i.test(text)) return 'Hi there! It’s great to hear from the team directly.'
  return pick(
    [
      'Thanks for getting back to me. I’ll pass this along.',
      'Great, I’ll watch for your next update!',
      'I appreciate the reply. Keep sharing your progress.',
    ],
    seed,
  )
}
