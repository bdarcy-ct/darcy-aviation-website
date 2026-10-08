export type CardTone = 'vfr' | 'mvfr' | 'ifr' | 'lifr' | 'gold' | 'blue' | 'neutral';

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
  tone?: CardTone;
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
  pending?: string;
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

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  cards?: AgentCard[];
  suggestions?: string[];
  speech?: string;
  error?: boolean;
}
