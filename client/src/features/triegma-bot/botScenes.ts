export type BotScene = {
  greets: string[]
  intro: string
  starters: string[]
}

/** Route-aware copy for hang bubbles + chat */
export function botSceneForPath(pathname: string): BotScene {
  if (pathname.startsWith('/board')) {
    return {
      greets: ['Nice board', 'Go inside?', 'Ask a tip', 'Versions →'],
      intro:
        "You're on a board. Ask about edges, versions, or Go inside — AI coaching lands soon.",
      starters: ['What should I add next?', 'Local vs Cloud?', 'Go inside an API?'],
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
