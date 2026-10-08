// Shapes shared by the chat engine, the HTTP routes and the MCP server.

export interface CardAction {
  label: string;
  href: string;
  kind?: 'book' | 'call' | 'email' | 'page' | 'external';
}

export interface AgentCard {
  kind: string;
  title: string;
  subtitle?: string;
  image?: string | null;
  badge?: string;
  tone?: 'vfr' | 'mvfr' | 'ifr' | 'lifr' | 'gold' | 'blue' | 'neutral';
  fields?: { label: string; value: string }[];
  bullets?: string[];
  body?: string;
  actions?: CardAction[];
  footnote?: string;
}

export interface AgentState {
  lastKind?: string;
  lastId?: string;
  lastIntent?: string;
  /** Action to run if the user answers "yes" (e.g. "book:discovery-flight"). */
  pending?: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AgentReply {
  reply: string;
  speech?: string;
  cards: AgentCard[];
  suggestions: string[];
  state: AgentState;
  mode: 'local' | 'ai';
  intent?: string;
}
