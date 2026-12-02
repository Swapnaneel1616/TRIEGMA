export const PROBLEM = {
  title: 'The problem we solve',
  body: `System design interviews and real architecture reviews still happen on whiteboards and slides. You sketch boxes, debate tradeoffs, then lose the thread when someone asks “what does Local look like vs Cloud?” or “how would you split this API into services?”`,
  points: [
    'Diagrams are static — they do not carry Local → Docker → Cloud versions',
    'Microservices live in people’s heads, not inside the API box you drew',
    'Tradeoffs for EC2, Redis, rate limiters stay tribal knowledge instead of living next to the node',
  ],
}

export const PILLARS = [
  {
    name: 'Draw',
    text: 'Compose architecture on a canvas with real service icons — clients, APIs, caches, queues, cloud primitives.',
  },
  {
    name: 'Develop',
    text: 'Open an API node and Design your way: microservices, classes, folders, custom rate limiters, Redis, retries.',
  },
  {
    name: 'Deploy',
    text: 'Switch versions on the same board — Local, Dockerized, Cloud — and see how the graph grows with the environment.',
  },
] as const

export const WALKTHROUGH = [
  {
    step: '01',
    title: 'Land on Home',
    detail:
      'You are here. Read the problem, skim demos, or jump straight into workspaces. No account required in v1.',
  },
  {
    step: '02',
    title: 'Open Workspaces',
    detail:
      'Create a blank board, or pick a Demo Board. Demos already include three versions: Local, Dockerized, and Cloud.',
  },
  {
    step: '03',
    title: 'Explore the board',
    detail:
      'Use the left palette to add services. Connect nodes with edges (http, sql, cache…). Hover a node and use ✕ to remove mistakes.',
  },
  {
    step: '04',
    title: 'Switch versions',
    detail:
      'Use the Version control to move Local → Dockerized → Cloud. Add your own version (e.g. “GCP”) and rename anytime.',
  },
  {
    step: '05',
    title: 'Configure infra nodes',
    detail:
      'Click Redis, EC2, rate limiter, load balancer, or a database. The right drawer explains when to use it, tradeoffs, and AWS / GCP / Azure alternatives.',
  },
  {
    step: '06',
    title: 'Design inside an API',
    detail:
      'Click a backend API → Add microservice → folders, files, classes, DB engine, and custom attachments with algorithms (no ALB/NLB inside — custom LB only). Save the microservice, then Save the board.',
  },
  {
    step: '07',
    title: 'Export or keep going',
    detail:
      'Export JSON for the active version, or keep iterating. Workspaces persist in your browser until the server ships.',
  },
] as const
