export type BotScene = {
  greets: string[]
  intro: string
  starters: string[]
  /** Home: click shows this — never opens chat */
  homeIntro?: string
}

/** Route-aware copy for hang bubbles + chat */
export function botSceneForPath(pathname: string): BotScene {
  if (pathname.startsWith('/board')) {
    return {
      greets: ['Need a tip?', 'LLD check', 'Ask away', 'Nice graph'],
      intro:
        "You're designing inside Triegma. Ask about microservices, edges, or versions — AI coaching lands soon.",
      starters: ['What should I add next?', 'Local vs Cloud?', 'Open codebase tips'],
    }
  }

  if (pathname.startsWith('/workspaces')) {
    return {
      greets: ['Pick a board', 'Try a demo', 'New workspace?', 'I follow you'],
      intro:
        "You're in Workspaces. Open a demo or create a blank board — I'll hang with you inside.",
      starters: ['Open a demo?', 'Blank board tips', 'What are demos?'],
    }
  }

  // Home / welcome — hang only; no chat panel
  return {
    greets: [
      'Hey User 👋',
      'Circuit-sidekick here',
      'Enter a workspace →',
      'I only chat inside',
    ],
    homeIntro:
      "Hey User — I'm TriegmaBot, your slightly over-caffeinated circuit-sidekick. Duck into a workspace (or smash Enter Triegma) and I'll hang with you for real tips. Chat stays closed out here — go inside first!",
    intro:
      "Hey User — enter or create a workspace and I'll open chat there. Home is just my hello wave.",
    starters: [],
  }
}

export function isBoardPath(pathname: string) {
  return pathname.startsWith('/board')
}

export function isHomePath(pathname: string) {
  return pathname === '/'
}
