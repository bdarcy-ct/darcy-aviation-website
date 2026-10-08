/* Browser voice: Web Speech API recognition (Chrome, Edge, Safari) and speech synthesis. */
/* eslint-disable @typescript-eslint/no-explicit-any */
const w: any = typeof window !== 'undefined' ? window : undefined;

export const canListen = (): boolean => !!w && !!(w.SpeechRecognition || w.webkitSpeechRecognition);
export const canSpeak = (): boolean => !!w && 'speechSynthesis' in w && typeof w.SpeechSynthesisUtterance === 'function';

export interface ListenHandle {
  promise: Promise<string>;
  stop: () => void;
}

/** Listens for one utterance. Resolves with the transcript ('' if nothing was heard). */
export function listen(onInterim: (text: string) => void): ListenHandle {
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  const rec = new SR();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let finalText = '';
  let latest = '';
  let settled = false;
  const promise = new Promise<string>((resolve, reject) => {
    rec.onresult = (e: any) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      latest = (finalText + ' ' + interim).trim();
      onInterim(latest);
    };
    rec.onerror = (e: any) => {
      if (settled || e.error === 'no-speech' || e.error === 'aborted') return;
      settled = true;
      reject(new Error(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'mic-blocked' : e.error || 'voice-error'));
    };
    rec.onend = () => {
      if (settled) return;
      settled = true;
      resolve((finalText || latest).trim());
    };
    try {
      rec.start();
    } catch (err) {
      settled = true;
      reject(err as Error);
    }
  });
  return {
    promise,
    stop: () => {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}

let cachedVoice: any = null;

function pickVoice(): any {
  if (!canSpeak()) return null;
  const voices: any[] = w.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const en = voices.filter((v) => /^en[-_]US/i.test(v.lang));
  const prefs = [/Google US English/i, /Samantha/i, /(Aria|Jenny|Guy).*Natural/i, /Natural/i, /Alex/i];
  for (const p of prefs) {
    const v = en.find((x) => p.test(x.name));
    if (v) return v;
  }
  return en[0] || voices.find((v) => /^en/i.test(v.lang)) || null;
}

if (canSpeak()) {
  w.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = pickVoice();
  };
}

/** Speaks text; resolves when finished (or after a safety timeout). */
export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak() || !text) {
      resolve();
      return;
    }
    const synth = w.speechSynthesis;
    synth.cancel();
    const u = new w.SpeechSynthesisUtterance(text);
    cachedVoice = cachedVoice || pickVoice();
    if (cachedVoice) u.voice = cachedVoice;
    u.lang = 'en-US';
    u.rate = 1.04;
    u.pitch = 1;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 4000 + text.length * 90);
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
  });
}

export function stopSpeaking(): void {
  if (canSpeak()) w.speechSynthesis.cancel();
}
