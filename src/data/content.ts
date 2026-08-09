/**
 * All site copy lives here so the narrative can be rewritten without
 * touching the scene or the layout code.
 *
 * The structure mirrors the reference experience: a cinematic intro, then
 * three acts — the monolith, the descent into it, and the capabilities it
 * contains — closing on a manifesto and a contact plate.
 */

export const intro = {
  /** Lines revealed one at a time under the loading counter. */
  crawl: [
    'Every system rests on something.',
    'Most of it you never see.',
    'We build what holds.',
  ],
  enter: 'Enter',
  loading: 'Initialising',
} as const

export const hero = {
  eyebrow: 'Software Solutions',
  title: ['ASAS', 'THAKI'] as const,
  subtitle: 'The Intelligent Foundation',
  lede: 'We engineer the cloud platforms, custom software and intelligent systems that serious products are built on.',
  scrollCue: 'Scroll to descend',
} as const

export const descent = {
  chapter: 'I',
  label: 'The Foundation',
  heading: 'What you see is the surface.',
  body: [
    'A product is the visible edge of something much larger. Beneath it sits the architecture, the pipelines, the data model, the thousand decisions that decide whether it survives contact with real users.',
    'Asas Thaki builds that substructure. Not the demo — the thing that stays standing at scale, at load, at three in the morning when it matters.',
  ],
  stats: [
    { value: '99.98%', label: 'Platform uptime delivered' },
    { value: '40+', label: 'Systems shipped to production' },
    { value: '12', label: 'Countries served' },
  ],
} as const

export const capabilities = {
  chapter: 'II',
  label: 'Capabilities',
  heading: 'Six disciplines. One foundation.',
  intro:
    'Each capability is a load-bearing column. We rarely sell them alone — they compound.',
  items: [
    {
      id: 'cloud',
      index: '01',
      title: 'Cloud Architecture',
      short: 'Infrastructure that scales without drama.',
      body: 'Multi-region topologies, cost-modelled from day one, provisioned as code. We design for the traffic you will have, not the traffic you have today.',
      tags: ['AWS', 'Azure', 'GCP', 'Terraform', 'Kubernetes'],
    },
    {
      id: 'software',
      index: '02',
      title: 'Custom Software',
      short: 'Bespoke platforms, engineered to last.',
      body: 'Line-of-business systems, marketplaces, internal tooling. Written to be read — because the code you ship is the code someone maintains for the next decade.',
      tags: ['TypeScript', 'Go', 'Python', '.NET', 'PostgreSQL'],
    },
    {
      id: 'intelligence',
      index: '03',
      title: 'Applied Intelligence',
      short: 'AI that earns its place in the stack.',
      body: 'Retrieval systems, document understanding, forecasting and agentic workflows — evaluated against your data, not a benchmark, and shipped behind guardrails.',
      tags: ['LLM Systems', 'RAG', 'Vector Search', 'MLOps'],
    },
    {
      id: 'mobile',
      index: '04',
      title: 'Mobile Applications',
      short: 'Native-grade experiences on every device.',
      body: 'iOS, Android and cross-platform builds with offline-first data, biometric security and release pipelines that ship weekly instead of quarterly.',
      tags: ['Swift', 'Kotlin', 'React Native', 'Flutter'],
    },
    {
      id: 'platform',
      index: '05',
      title: 'Platform Engineering',
      short: 'The paved road your team ships on.',
      body: 'CI/CD, observability, secrets, environments and golden paths. We measure success in deploy frequency and how quickly a new engineer reaches production.',
      tags: ['CI/CD', 'Observability', 'SRE', 'IaC'],
    },
    {
      id: 'modernisation',
      index: '06',
      title: 'Modernisation',
      short: 'Legacy systems, brought forward — safely.',
      body: 'Strangler-fig migrations that move a running business off aging infrastructure without a big-bang cutover and without pausing the roadmap.',
      tags: ['Migration', 'Integration', 'API Layer', 'Data Sync'],
    },
  ],
} as const

export const process = {
  chapter: 'III',
  label: 'Method',
  heading: 'How the foundation gets poured.',
  steps: [
    {
      index: '01',
      title: 'Survey',
      body: 'We map the terrain before we pour anything — constraints, load, data gravity, the politics of the org chart.',
    },
    {
      index: '02',
      title: 'Architect',
      body: 'A written architecture with the trade-offs stated out loud, costed, and signed off before a line of production code exists.',
    },
    {
      index: '03',
      title: 'Build',
      body: 'Two-week increments, running software at the end of each one, deployed to an environment you can actually click on.',
    },
    {
      index: '04',
      title: 'Harden',
      body: 'Load tests, threat modelling, failure injection. We try to break it on purpose so nobody else gets the chance.',
    },
    {
      index: '05',
      title: 'Sustain',
      body: 'Handover with documentation and observability in place — or we stay on and run it. Both are real options.',
    },
  ],
} as const

export const manifesto = {
  chapter: 'IV',
  label: 'Manifesto',
  lines: [
    'We do not ship demos.',
    'We do not hide complexity behind a slide.',
    'We build the part that holds the weight.',
  ],
  signature: 'Asas Thaki — أساس ذكي',
} as const

export const contact = {
  chapter: 'V',
  label: 'Contact',
  heading: 'Start with the foundation.',
  body: 'Tell us what you are building. We will tell you honestly what it will take.',
  cta: 'Start a project',
  email: 'hello@asasthaki.dev',
  location: 'Baghdad · Dubai · Remote',
} as const

export const nav = [
  { id: 'foundation', label: 'Foundation' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'method', label: 'Method' },
  { id: 'manifesto', label: 'Manifesto' },
  { id: 'contact', label: 'Contact' },
] as const

export const social = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/asasthaki' },
  { label: 'GitHub', href: 'https://github.com/asasthaki' },
  { label: 'X', href: 'https://x.com/asasthaki' },
] as const
