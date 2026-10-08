import { AgentReply, AgentState, ChatMessage } from './types';

export async function askCopilot(message: string, state: AgentState, history: ChatMessage[]): Promise<AgentReply> {
  const res = await fetch('/api/copilot/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      state,
      history: history
        .filter((m) => !m.error)
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text })),
    }),
  });
  let data: (Partial<AgentReply> & { error?: string }) | null = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok || !data || typeof data.reply !== 'string') {
    throw new Error((data && data.error) || 'Darcy Copilot is unavailable right now. Please try again, or call (203) 617-0645.');
  }
  return {
    reply: data.reply,
    speech: data.speech,
    cards: data.cards || [],
    suggestions: data.suggestions || [],
    state: data.state || {},
    mode: data.mode || 'local',
    intent: data.intent,
  };
}
