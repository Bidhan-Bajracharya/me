// ─────────────────────────────────────────────────────────────
//  All portfolio content lives here. Edit this file, not the components.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: 'Bidhan Bajracharya',
  handle: 'bidhan',
  tagline: 'A runner in tech world',
  about: [
    'Hey, I’m Bidhan. I build things at the intersection of software engineering and machine learning, from edge-optimized computer vision models to LLM-powered tools.',
    'I like shipping things that are fast, practical and a little bit fun. When I’m not at a keyboard, I’m probably out running.',
  ],
}

// Little fact cards under the about text.
export const facts = {
  location: {
    now: { city: 'Bangkok', country: 'Thailand', timeZone: 'Asia/Bangkok' },
    from: { city: 'Kathmandu', country: 'Nepal' },
  },
  // `native` is what the name morphs into on hover.
  languages: [
    { name: 'Nepali', native: 'नेपाली', lang: 'ne' },
    { name: 'English', native: 'hello', lang: 'en' },
    { name: 'Hindi', native: 'हिन्दी', lang: 'hi' },
  ],
  interests: ['Running', 'Photography', 'Art'],
}

export type Project = {
  slug: string // used by the `open <slug>` terminal command
  name: string
  summary: string // one-liner shown on the collapsed card
  description: string // shown when the card is expanded
  highlights?: string[]
  tech: string[]
  repo: string
  live?: string
}

export const projects: Project[] = [
  {
    slug: 'utod',
    name: 'UTOD-YOLOv10',
    summary: 'Edge-optimized underwater trash detection on YOLOv10n.',
    description:
      'Thesis project at the Asian Institute of Technology. YOLOv10n gets three targeted upgrades to cope with low visibility, blur, color shift and small, deformable objects, while staying light enough for ROVs/AUVs: DCNv4 in the backbone, BiFPN in the neck and WIoUv3 as the box loss.',
    highlights: [
      'Higher mAP@0.5 on all 5 benchmarks: TrashCan (material + instance), RUOD, DUO, UODD',
      'Up to +6.1% mAP under lighting variation, +4.1% under blur',
      'Still real-time: 106 FPS (9.4 ms latency), well above the 30 FPS target',
    ],
    tech: ['Python', 'PyTorch', 'YOLOv10', 'Computer Vision', 'Edge AI'],
    repo: 'https://github.com/Bidhan-Bajracharya/UTOD-YOLOv10',
  },
  {
    slug: 'adaptivecv',
    name: 'AdaptiveCV',
    summary: 'LLM-powered resumes tailored to any job description.',
    description:
      'An AI pipeline that generates new resumes or optimizes existing ones for a specific job posting. It produces ATS-friendly, recruiter-ready output and exports to LaTeX/Overleaf.',
    highlights: [
      'Resume generation and optimization from a job description',
      'Match metrics: personalization, job alignment, original match score',
      'Streamlit web app with PDF download and Overleaf editing',
    ],
    tech: ['Python', 'LLMs', 'Streamlit', 'LaTeX'],
    repo: 'https://github.com/Bidhan-Bajracharya/AdaptiveCV',
    live: 'https://adaptivecv.streamlit.app/',
  },
]

// Newest first.
export type Experience = {
  role: string
  company: string
  period: string
  points: string[]
  skills?: string[]
}

export const experience: Experience[] = [
  {
    role: 'Software Engineer (Part-time) & AI Intern',
    company: 'AIT Brain Lab',
    period: 'Jun 2025 — Apr 2026',
    points: [
      'Developed and experimented with AI models, including voice cloning and NLP-based applications, focusing on model performance and real-world usability.',
      'Handled data preprocessing and analysis for training pipelines: cleaning, structuring and optimizing datasets for machine learning tasks.',
      'Collaborated on end-to-end system development, integrating AI models into applications through REST APIs and backend services.',
      'Designed and managed SQL-backed data pipelines supporting model training and application features.',
    ],
    skills: ['Python', 'NLP', 'Voice Cloning', 'Data Preprocessing', 'REST APIs', 'SQL'],
  },
  {
    role: 'Jr. Software Engineer',
    company: 'Vurilo',
    period: 'Jun 2023 — Mar 2024',
    points: [
      'Built data-driven application features, supporting backend logic for processing and serving structured data.',
      'Worked with teams to integrate data pipelines and APIs, enabling seamless data flow across systems.',
      'Helped design and optimize SQL database schemas to improve data accessibility, consistency and query performance.',
    ],
    skills: ['Backend', 'REST APIs', 'Data Pipelines', 'SQL'],
  },
  {
    role: 'Software Engineering Intern',
    company: 'Level 9 Technology',
    period: 'Aug 2022 — Dec 2022', 
    points: [
      'Collaborated with the team to build and maintain uddum.com, a ticket booking website.',
    ],
    skills: ['Web Development', 'Teamwork'],
  },
]

// ── Stack ───────────────────────────────────────────────────
// Badges in the "stack" section. Hovering one shows where it was used, by matching
// its name (or `aka`) against project `tech` and experience `skills` above.
export type StackItem = { name: string; aka?: string[] }

export const stack: { group: string; items: StackItem[] }[] = [
  {
    group: 'languages',
    items: [{ name: 'TypeScript' }, { name: 'JavaScript' }, { name: 'Python' }, { name: 'C#' }],
  },
  {
    group: 'web & backend',
    items: [
      { name: 'React' },
      { name: 'Node.js', aka: ['Node'] },
      { name: 'Express' },
      { name: 'FastAPI' },
      { name: 'Django' },
      { name: '.NET' },
      { name: 'REST APIs' },
    ],
  },
  {
    group: 'ai / ml',
    items: [
      { name: 'PyTorch' },
      { name: 'Hugging Face' },
      { name: 'OpenCV', aka: ['Computer Vision'] },
      { name: 'OpenAI API' },
      { name: 'Gemini API' },
    ],
  },
  {
    group: 'databases',
    items: [{ name: 'SQL' }, { name: 'MongoDB' }, { name: 'Neo4j / Cypher', aka: ['Neo4j', 'Cypher'] }],
  },
  {
    group: 'cloud & devops',
    items: [{ name: 'Docker' }, { name: 'AWS' }, { name: 'Google Cloud', aka: ['GCP'] }, { name: 'GitHub Actions' }],
  },
  {
    group: 'tools',
    items: [{ name: 'Git' }, { name: 'Postman' }, { name: 'Figma' }, { name: 'Canva' }],
  },
]

export const contact = {
  email: 'bidhanbajracharya01@gmail.com',
  github: 'https://github.com/Bidhan-Bajracharya',
  linkedin: 'https://www.linkedin.com/in/bidhan-bajracharya-b87a5522a/',
}

// ── Resume ──────────────────────────────────────────────────
// Hidden for now. To "unhide":
//   1. Drop your PDF into /public (e.g. public/resume.pdf)
//   2. Set `visible: true` below
export const resume = {
  visible: false,
  file: 'resume.pdf', // path relative to /public
}
