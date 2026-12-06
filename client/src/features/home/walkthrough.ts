export const PROBLEM = {
  title: 'Diagrams go stale the moment you draw them',
  body: 'Whiteboards and slides lose Local vs Cloud, and the microservices inside an API stay in someone’s head.',
} as const

export type WalkSection = {
  id: string
  kicker: string
  title: string
  line: string
  /** Which animated reel to show */
  reel: 'board' | 'versions' | 'inside' | 'palette' | 'bot'
  /** Visual on left (true) or right */
  visualFirst?: boolean
}

/** One capability per section — visual first, copy after */
export const WALK_SECTIONS: WalkSection[] = [
  {
    id: 'draw',
    kicker: 'Draw',
    title: 'Drop services. Edges flow.',
    line: 'Palette → canvas. Compact nodes, labeled paths that move like traffic.',
    reel: 'board',
    visualFirst: true,
  },
  {
    id: 'versions',
    kicker: 'Deploy',
    title: 'Local → Docker → Cloud on one board',
    line: 'Flip versions. Watch the graph grow without starting over.',
    reel: 'versions',
    visualFirst: false,
  },
  {
    id: 'inside',
    kicker: 'Develop',
    title: 'Go inside the API',
    line: 'Open a service. Design microservices, folders, and calls as a live graph.',
    reel: 'inside',
    visualFirst: true,
  },
  {
    id: 'configure',
    kicker: 'Tradeoffs',
    title: 'Click a box. Get the why.',
    line: 'Redis, ALB, DBs — when to use them, and cloud alternatives, beside the node.',
    reel: 'palette',
    visualFirst: false,
  },
  {
    id: 'coach',
    kicker: 'Coach',
    title: 'TriegmaBot hangs with you',
    line: 'From workspaces to Go inside — poke the hanging coach for tips. Real AI coaching comes next.',
    reel: 'bot',
    visualFirst: true,
  },
]

export const PILLARS = [
  { name: 'Draw', text: 'Compose with real icons.' },
  { name: 'Develop', text: 'Design the codebase inside.' },
  { name: 'Deploy', text: 'Version Local → Cloud.' },
] as const
