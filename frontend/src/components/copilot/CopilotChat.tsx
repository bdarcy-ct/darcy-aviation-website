import { FormEvent, KeyboardEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { askCopilot } from './api';
import { AgentState, ChatMessage } from './types';
import RichText from './RichText';
import CardView from './CardView';
import { CaptureHandle, VoiceError, canListen, canRecord, canSpeak, capture, reportVoice, speak, stopSpeaking, voiceMessage } from './voice';
import { useWeather } from '../../contexts/WeatherContext';
import { SantaHat } from '../../holiday/icons';
import { holidayNow } from '../../holiday/season';

const STORE = 'darcy-copilot-v1';
const SPEAK_PREF = 'darcy-copilot-speak';
const HOLIDAY = holidayNow();
export const DEFAULT_SUGGESTIONS = HOLIDAY
  ? ['Gift a Discovery Flight', 'Book a Discovery Flight', 'Weather at Danbury', 'How do I become a pilot?']
  : ['Book a Discovery Flight', 'Weather at Danbury', 'How do I become a pilot?', 'VFR weather minimums'];

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: HOLIDAY
    ? 'Happy holidays! I’m **Darcy Copilot**. Shopping for a gift? I can set you up with a Discovery Flight for someone special. You can also ask me about flights and training, the live weather at Danbury, or the FARs. Tap the headset to just talk.'
    : 'Hi, I’m **Darcy Copilot**. Ask me about flights and training, the live weather at Danbury, or the FARs — or tell me what you’d like to book. Tap the headset to just talk.',
  suggestions: DEFAULT_SUGGESTIONS,
};

type VoiceState = 'off' | 'listening' | 'thinking' | 'speaking';

interface Props {
  variant?: 'panel' | 'page';
  onClose?: () => void;
  onNavigate?: () => void;
  initialMessage?: string | null;
  onInitialConsumed?: () => void;
}

function loadSession(): { messages: ChatMessage[]; state: AgentState } {
  try {
    const raw = sessionStorage.getItem(STORE);
    if (raw) {
      const s = JSON.parse(raw);
      if (Array.isArray(s.messages) && s.messages.length) return { messages: s.messages.slice(-40), state: s.state || {} };
    }
  } catch {
    /* private mode or bad JSON */
  }
  return { messages: [WELCOME], state: {} };
}

let seq = 0;
const newId = () => Date.now().toString(36) + (seq++).toString(36);

const P = {
  plane: 'M6 12 3.27 3.13A59.77 59.77 0 0 1 21.49 12 59.77 59.77 0 0 1 3.27 20.88L6 12Zm0 0h7.5',
  mic: 'M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z',
  headset: 'M3 14v-2a9 9 0 0 1 18 0v2M3 14a2 2 0 0 1 2-2h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2v-3Zm18 0a2 2 0 0 0-2-2h-1a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h1a2 2 0 0 0 2-2v-3Z',
  speakerOn: 'M19.11 4.89a9.75 9.75 0 0 1 0 14.22m-2.65-11.57a6 6 0 0 1 0 8.92M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.7-.51-1.95-1.36a9.01 9.01 0 0 1 0-5.06c.25-.85 1.07-1.36 1.95-1.36h2.24Z',
  speakerOff: 'M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.7-.51-1.95-1.36a9.01 9.01 0 0 1 0-5.06c.25-.85 1.07-1.36 1.95-1.36h2.24Z',
  refresh: 'M16.02 9.35h4.99v-.01M2.99 19.64v-5m0 0h5m-5 0 3.18 3.19a8.25 8.25 0 0 0 13.8-3.7M4.03 9.87a8.25 8.25 0 0 1 13.8-3.7l3.18 3.18m0-4.99v4.99',
  expand: 'M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15',
  close: 'M6 18 18 6M6 6l12 12',
  send: 'M6 12 3.27 3.13A59.77 59.77 0 0 1 21.49 12 59.77 59.77 0 0 1 3.27 20.88L6 12Zm0 0h7.5',
};

function Icon({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

function HeaderButton({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={'grid h-8 w-8 place-items-center rounded-md transition-colors ' + (active ? 'bg-gold/15 text-gold' : 'text-slate-400 hover:bg-white/5 hover:text-white')}
    >
      {children}
    </button>
  );
}

function Typing() {
  return (
    <div className="flex items-center gap-2 text-slate-500" aria-label="Darcy Copilot is typing">
      <div className="flex gap-1 rounded-lg rounded-bl-sm border border-white/10 bg-white/[0.04] px-3 py-3">
        {[0, 150, 300].map((d) => (
          <span key={d} className="h-1.5 w-1.5 rounded-full bg-gold/70 motion-safe:animate-bounce" style={{ animationDelay: d + 'ms' }} />
        ))}
      </div>
    </div>
  );
}

function VoiceOverlay({ state, caption, onStop }: { state: VoiceState; caption: string; onStop: () => void }) {
  const label = state === 'listening' ? 'Listening' : state === 'thinking' ? 'Thinking' : 'Speaking';
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-[#050b14]/95 p-6 text-center backdrop-blur-sm" role="status" aria-live="polite">
      <div className="relative grid h-44 w-44 place-items-center">
        {state === 'listening' && (
          <>
            <span className="absolute inset-0 rounded-full border border-gold/40 motion-safe:animate-ping" />
            <span className="absolute inset-3 rounded-full border border-gold/25" />
          </>
        )}
        {state === 'thinking' && (
          <span
            className="absolute inset-0 rounded-full motion-safe:animate-spin"
            style={{ background: 'conic-gradient(from 0deg, transparent 0deg, rgba(212,175,55,0.5) 70deg, transparent 140deg)', animationDuration: '1.6s' }}
          />
        )}
        {state === 'speaking' && (
          <>
            <span className="absolute inset-1 rounded-full border-2 border-aviation-blue/50 motion-safe:animate-pulse" />
            <span className="absolute inset-5 rounded-full border border-aviation-blue/30 motion-safe:animate-ping" style={{ animationDuration: '2s' }} />
          </>
        )}
        <span className="absolute inset-9 rounded-full border border-white/10 bg-navy-900 shadow-inner shadow-black/60" />
        <span className={'relative ' + (state === 'speaking' ? 'text-aviation-blue' : 'text-gold')}>
          <Icon d={state === 'speaking' ? P.speakerOn : P.mic} className="h-10 w-10" />
        </span>
      </div>
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-gold">{label}…</p>
        <p className="mx-auto mt-3 min-h-[3.5rem] max-w-xs text-sm leading-relaxed text-slate-300">{caption}</p>
      </div>
      <button type="button" onClick={onStop} className="btn-blue !px-5 !py-2 text-sm">
        End voice chat
      </button>
      <p className="text-[11px] text-slate-500">Say “stop” anytime.</p>
    </div>
  );
}

export default function CopilotChat({ variant = 'panel', onClose, onNavigate, initialMessage, onInitialConsumed }: Props) {
  const initial = useRef(loadSession());
  const [messages, setMessages] = useState<ChatMessage[]>(initial.current.messages);
  const [agentState, setAgentState] = useState<AgentState>(initial.current.state);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState<VoiceState>('off');
  const [interim, setInterim] = useState('');
  const [micNote, setMicNote] = useState('');
  const [listeningOnce, setListeningOnce] = useState(false);
  const [speakReplies, setSpeakReplies] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SPEAK_PREF) === '1';
    } catch {
      return false;
    }
  });
  const voiceOn = useRef(false);
  const listenHandle = useRef<CaptureHandle | null>(null);
  const [stt, setStt] = useState(false);
  const [voicePhase, setVoicePhase] = useState<'' | 'listening' | 'transcribing'>('');
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const stateRef = useRef(agentState);
  stateRef.current = agentState;
  const speakRef = useRef(speakReplies);
  speakRef.current = speakReplies;
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { weather } = useWeather();
  const ttsOk = canSpeak();
  const micOk = canListen() || (stt && canRecord());

  useEffect(() => {
    fetch('/api/copilot/info')
      .then((r) => r.json())
      .then((d) => setStt(!!(d && d.stt)))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ messages: messages.slice(-40), state: agentState }));
    } catch {
      /* storage full or blocked */
    }
  }, [messages, agentState]);

  useEffect(() => {
    try {
      localStorage.setItem(SPEAK_PREF, speakReplies ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [speakReplies]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, busy, interim]);

  useEffect(() => {
    if (variant === 'panel' && window.matchMedia('(min-width: 640px)').matches) inputRef.current?.focus();
  }, [variant]);

  useEffect(
    () => () => {
      voiceOn.current = false;
      listenHandle.current?.stop();
      stopSpeaking();
    },
    [],
  );

  const send = useCallback(async (raw: string, spoken = false): Promise<ChatMessage | null> => {
    const text = raw.trim();
    if (!text) return null;
    const history = messagesRef.current.filter((m) => m.id !== 'welcome');
    setMessages((prev) => [...prev, { id: newId(), role: 'user', text }]);
    setInput('');
    if (inputRef.current) inputRef.current.style.height = '';
    setBusy(true);
    try {
      const r = await askCopilot(text, stateRef.current, history);
      const reply: ChatMessage = { id: newId(), role: 'assistant', text: r.reply, cards: r.cards, suggestions: r.suggestions, speech: r.speech };
      setAgentState(r.state || {});
      setMessages((prev) => [...prev, reply]);
      if (!voiceOn.current && (spoken || speakRef.current) && canSpeak()) void speak(r.speech || r.reply);
      return reply;
    } catch (err) {
      const reply: ChatMessage = { id: newId(), role: 'assistant', text: (err as Error).message, error: true, suggestions: DEFAULT_SUGGESTIONS };
      setMessages((prev) => [...prev, reply]);
      return reply;
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!initialMessage) return;
    void send(initialMessage);
    if (onInitialConsumed) onInitialConsumed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMessage]);

  const stopVoice = useCallback(() => {
    voiceOn.current = false;
    listenHandle.current?.stop();
    listenHandle.current = null;
    stopSpeaking();
    setVoice('off');
    setInterim('');
  }, []);

  const micProblem = (err: unknown) => voiceMessage(err);
  const noSpeech = 'I didn’t hear anything — tap the mic and start talking right away.';

  const startVoice = useCallback(async () => {
    if (!canListen() && !(stt && canRecord())) {
      reportVoice('unsupported', 'voice chat');
      setMicNote(voiceMessage(new VoiceError('unsupported')));
      return;
    }
    stopSpeaking();
    setMicNote('');
    voiceOn.current = true;
    let misses = 0;
    while (voiceOn.current) {
      setVoice('listening');
      setInterim('');
      let heard = '';
      try {
        const h = capture({ stt, onInterim: setInterim, onPhase: (p) => setVoice(p === 'transcribing' ? 'thinking' : 'listening') });
        listenHandle.current = h;
        heard = await h.promise;
      } catch (err) {
        setMicNote(micProblem(err));
        stopVoice();
        return;
      }
      if (!voiceOn.current) return;
      if (!heard) {
        misses += 1;
        if (misses >= 2) {
          stopVoice();
          setMicNote(noSpeech);
          return;
        }
        continue;
      }
      misses = 0;
      if (/^(stop|cancel|end|exit|that'?s all|goodbye|bye)\b/i.test(heard)) {
        stopVoice();
        return;
      }
      setInterim('');
      setVoice('thinking');
      const reply = await send(heard, true);
      if (!voiceOn.current) return;
      if (reply && canSpeak()) {
        setVoice('speaking');
        await speak(reply.speech || reply.text);
      }
    }
  }, [send, stopVoice, stt]);

  const listenOnce = useCallback(async () => {
    if (listeningOnce) {
      listenHandle.current?.stop();
      return;
    }
    if (!canListen() && !(stt && canRecord())) {
      reportVoice('unsupported', 'mic button');
      setMicNote(voiceMessage(new VoiceError('unsupported')));
      return;
    }
    stopSpeaking();
    setMicNote('');
    setListeningOnce(true);
    setVoicePhase('listening');
    try {
      const h = capture({ stt, onInterim: (t) => setInput(t), onPhase: setVoicePhase });
      listenHandle.current = h;
      const heard = await h.promise;
      setListeningOnce(false);
      setVoicePhase('');
      if (heard) await send(heard, true);
      else setMicNote(noSpeech);
    } catch (err) {
      setListeningOnce(false);
      setVoicePhase('');
      setMicNote(micProblem(err));
    }
  }, [listeningOnce, send, stt]);

  const reset = () => {
    stopVoice();
    setMessages([WELCOME]);
    setAgentState({});
    setMicNote('');
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!busy) void send(input);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!busy) void send(input);
    }
  };

  const last = messages[messages.length - 1];
  const chips = !busy && last && last.role === 'assistant' ? (last.suggestions || []).slice(0, 4) : [];
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const caption = voice === 'listening' ? interim || 'Ask me anything — booking, weather, FARs…' : voice === 'thinking' ? lastUser?.text || '' : (lastAssistant?.speech || lastAssistant?.text || '').slice(0, 220);
  const tempF = weather && typeof weather.temp_c === 'number' ? Math.round((weather.temp_c * 9) / 5 + 32) : null;
  const wx = weather ? [weather.flight_category, tempF !== null ? tempF + '°F' : ''].filter(Boolean).join(' · ') : '';

  return (
    <div
      role="dialog"
      aria-label="Darcy Copilot"
      className={
        'relative flex flex-col overflow-hidden border border-white/10 bg-[linear-gradient(180deg,#0c1828_0%,#07101c_100%)] shadow-2xl shadow-black/60 ' +
        (variant === 'panel' ? 'h-full sm:rounded-xl' : 'h-[min(680px,80vh)] min-h-[520px] rounded-xl')
      }
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-md border border-gold/40 bg-gold/10 text-gold">
          <Icon d={P.plane} className="h-4.5 h-[18px] w-[18px] -rotate-45" />
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-navy-900 bg-emerald-400" />
          {HOLIDAY && <SantaHat className="pointer-events-none absolute -left-[9px] -top-[11px] h-[21px] w-[25px] -rotate-[22deg] drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[15px] font-bold leading-tight text-white">Darcy Copilot</p>
          <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">KDXR{wx ? ' · ' + wx : ''} · Online</p>
        </div>
        {ttsOk && (
          <HeaderButton
            label={speakReplies ? 'Stop reading replies aloud' : 'Read replies aloud'}
            active={speakReplies}
            onClick={() => {
              if (speakReplies) stopSpeaking();
              setSpeakReplies(!speakReplies);
            }}
          >
            <Icon d={speakReplies ? P.speakerOn : P.speakerOff} className="h-[18px] w-[18px]" />
          </HeaderButton>
        )}
        <HeaderButton label="Start a new chat" onClick={reset}>
          <Icon d={P.refresh} className="h-[18px] w-[18px]" />
        </HeaderButton>
        {variant === 'panel' && (
          <Link to="/copilot" onClick={onNavigate} aria-label="Open the full Copilot page" title="Open full page" className="hidden h-8 w-8 place-items-center rounded-md text-slate-400 transition-colors hover:bg-white/5 hover:text-white sm:grid">
            <Icon d={P.expand} className="h-[18px] w-[18px]" />
          </Link>
        )}
        {onClose && (
          <HeaderButton label="Close Darcy Copilot" onClick={onClose}>
            <Icon d={P.close} className="h-[18px] w-[18px]" />
          </HeaderButton>
        )}
      </div>

      <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
        {messages.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-lg rounded-br-sm border border-gold/25 bg-gold/15 px-3 py-2 text-sm text-slate-100">{m.text}</div>
            </div>
          ) : (
            <div key={m.id} className="space-y-2">
              <div
                className={
                  'max-w-[94%] rounded-lg rounded-bl-sm border px-3 py-2 text-sm leading-relaxed ' +
                  (m.error ? 'border-red-400/30 bg-red-400/10 text-red-100' : 'border-white/10 bg-white/[0.04] text-slate-300')
                }
              >
                <RichText text={m.text} onNavigate={onNavigate} />
              </div>
              {m.cards && m.cards.length > 0 && (
                <div className="grid gap-2">
                  {m.cards.map((c, i) => (
                    <CardView key={i} card={c} onNavigate={onNavigate} />
                  ))}
                </div>
              )}
            </div>
          ),
        )}
        {busy && <Typing />}
      </div>

      {chips.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {chips.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void send(s)}
              className="shrink-0 rounded-full border border-white/15 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-gold/60 hover:text-gold"
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {voicePhase && (
        <p className="flex items-center gap-2 px-4 pb-1 text-xs text-slate-300" role="status">
          <span className={'h-2 w-2 rounded-full ' + (voicePhase === 'listening' ? 'bg-red-400 motion-safe:animate-pulse' : 'bg-gold motion-safe:animate-pulse')} />
          {voicePhase === 'listening' ? 'Listening — speak now (tap the mic again to stop)' : 'Transcribing…'}
        </p>
      )}
      {micNote && <p className="px-4 pb-1 text-xs text-amber-300">{micNote}</p>}

      <form onSubmit={onSubmit} className="flex items-end gap-2 border-t border-white/10 p-3">
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={1200}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          onInput={(e) => {
            const t = e.currentTarget;
            t.style.height = 'auto';
            t.style.height = Math.min(t.scrollHeight, 120) + 'px';
          }}
          placeholder={listeningOnce ? 'Listening…' : 'Ask Darcy anything…'}
          aria-label="Message Darcy Copilot"
          className="max-h-[120px] min-h-[42px] min-w-0 flex-1 resize-none rounded-md border border-white/[0.12] bg-navy-950/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-gold/60 focus:outline-none"
        />
        {micOk && (
          <button
            type="button"
            onClick={() => void listenOnce()}
            aria-label={listeningOnce ? 'Stop listening' : 'Ask by voice'}
            title={listeningOnce ? 'Stop listening' : 'Ask by voice'}
            className={
              'grid h-[42px] w-[42px] shrink-0 place-items-center rounded-md border transition-colors ' +
              (listeningOnce ? 'border-red-400/60 bg-red-500/20 text-red-200 motion-safe:animate-pulse' : 'border-white/15 text-slate-300 hover:border-gold/60 hover:text-gold')
            }
          >
            <Icon d={P.mic} />
          </button>
        )}
        {micOk && ttsOk && (
          <button
            type="button"
            onClick={() => void startVoice()}
            aria-label="Talk to Darcy (hands-free voice chat)"
            title="Hands-free voice chat"
            className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-md border border-white/15 text-slate-300 transition-colors hover:border-gold/60 hover:text-gold"
          >
            <Icon d={P.headset} />
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send"
          className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-md bg-gold text-navy-900 transition-opacity hover:bg-gold-light disabled:opacity-40"
        >
          <Icon d={P.send} className="h-[18px] w-[18px]" />
        </button>
      </form>
      <p className="px-4 pb-2.5 text-[10px] leading-snug text-slate-500">Automated assistant — not an official weather briefing or legal advice. Your instructor has the final word.</p>

      {voice !== 'off' && <VoiceOverlay state={voice} caption={caption} onStop={stopVoice} />}
    </div>
  );
}
