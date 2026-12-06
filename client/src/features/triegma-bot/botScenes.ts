export type BotScene = {
  greets: string[]
  intro: string
  starters: string[]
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

  // Home / welcome
  return {
    greets: ['Enter a workspace', 'Create a board', 'Try a demo', 'Poke me'],
    intro:
      'Welcome! Enter or create a workspace to start designing — then ask me anything along the way.',
    starters: ['Enter a workspace', 'Create a board', 'What is Triegma?'],
  }
}
