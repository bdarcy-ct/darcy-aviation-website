/* Voice for Darcy Copilot.
 * 1. Browser speech recognition (Web Speech API) — streams words live in Chrome, Edge and Safari.
 * 2. Fallback: record audio (MediaRecorder) and transcribe on the server, when the server has a
 *    transcription key. Works in every modern browser, including iPhone.
 * Failures are reported to /api/copilot/client-log so they can be diagnosed. */
/* eslint-disable @typescript-eslint/no-explicit-any */
const w: any = typeof window !== 'undefined' ? window : undefined;

export type VoiceCode = 'mic-blocked' | 'no-mic' | 'speech-service' | 'no-start' | 'unsupported' | 'transcribe-failed' | 'error';

export class VoiceError extends Error {
  code: VoiceCode;
  detail: string;
  constructor(code: VoiceCode, detail = '') {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export const canListen = (): boolean => !!w && !!(w.SpeechRecognition || w.webkitSpeechRecognition);
export const canSpeak = (): boolean => !!w && 'speechSynthesis' in w && typeof w.SpeechSynthesisUtterance === 'function';
export const canRecord = (): boolean => !!w && !!(w.navigator && w.navigator.mediaDevices && w.navigator.mediaDevices.getUserMedia) && typeof w.MediaRecorder === 'function';
export const isIOS = (): boolean =>
  !!w && (/iPad|iPhone|iPod/.test(w.navigator.userAgent) || (w.navigator.platform === 'MacIntel' && w.navigator.maxTouchPoints > 1));

export function reportVoice(code: string, detail = ''): void {
  try {
    void fetch('/api/copilot/client-log', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'voice', code, detail: String(detail).slice(0, 120), sr: canListen(), rec: canRecord(), ua: w ? w.navigator.userAgent : '' }),
    }).catch(() => undefined);
  } catch {
    /* diagnostics are best-effort */
  }
}

export interface CaptureHandle {
  promise: Promise<string>;
  stop: () => void;
}

/** One utterance through the browser's speech recognition. Resolves '' if nothing was heard. */
export function listen(onInterim: (text: string) => void, onStart?: () => void): CaptureHandle {
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  let rec: any;
  try {
    rec = new SR();
  } catch (err) {
    return { promise: Promise.reject(new VoiceError('unsupported', String(err))), stop: () => undefined };
  }
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let finalText = '';
  let latest = '';
  let settled = false;
  let started = false;
  let userStopped = false;
  const promise = new Promise<string>((resolve, reject) => {
    const fail = (err: VoiceError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
      reject(err);
    };
    // Some browsers expose the API but never start (blocked speech service, in-app browsers).
    const timer = setTimeout(() => {
      if (!started) fail(new VoiceError('no-start', 'onstart did not fire'));
    }, 5000);
    rec.onstart = () => {
      started = true;
      clearTimeout(timer);
      if (onStart) onStart();
    };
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
      const err = String((e && e.error) || 'error');
      if (err === 'no-speech') return; // onend resolves with ''
      if (err === 'aborted' && userStopped) return;
      if (err === 'not-allowed') return fail(new VoiceError('mic-blocked', err));
      if (err === 'audio-capture') return fail(new VoiceError('no-mic', err));
      if (err === 'network' || err === 'service-not-allowed' || err === 'language-not-supported' || err === 'aborted') return fail(new VoiceError('speech-service', err));
      fail(new VoiceError('error', err));
    };
    rec.onend = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve((finalText || latest).trim());
    };
    try {
      rec.start();
    } catch (err) {
      fail(new VoiceError('no-start', String(err)));
    }
  });
  return {
    promise,
    stop: () => {
      userStopped = true;
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}

/** Records until the speaker pauses (or stop() is called). */
export function record(onStart?: () => void): { promise: Promise<Blob>; stop: () => void } {
  let stopFn: () => void = () => undefined;
  let stopRequested = false;
  const promise = (async () => {
    let stream: MediaStream;
    try {
      stream = await w.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e: any) {
      const name = String((e && e.name) || e);
      throw new VoiceError(/NotAllowed|Security|Permission/i.test(name) ? 'mic-blocked' : /NotFound|NotReadable|Overconstrained/i.test(name) ? 'no-mic' : 'error', name);
    }
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const mime = types.find((t) => (w.MediaRecorder.isTypeSupported ? w.MediaRecorder.isTypeSupported(t) : false)) || '';
    const rec = new w.MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    let actx: any = null;
    let raf = 0;
    rec.ondataavailable = (e: any) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    const done = new Promise<Blob>((resolve) => {
      rec.onstop = () => {
        cancelAnimationFrame(raf);
        if (actx) actx.close().catch(() => undefined);
        stream.getTracks().forEach((tr) => tr.stop());
        resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
      };
    });
    const stop = () => {
      if (rec.state !== 'inactive') rec.stop();
    };
    stopFn = stop;
    rec.start(250);
    if (onStart) onStart();
    if (stopRequested) stop();
    // Stop automatically after a pause in speech.
    try {
      const AC = w.AudioContext || w.webkitAudioContext;
      actx = new AC();
      const src = actx.createMediaStreamSource(stream);
      const an = actx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      const t0 = performance.now();
      let heard = false;
      let lastLoud = t0;
      const tick = () => {
        if (rec.state === 'inactive') return;
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        const now = performance.now();
        if (rms > 0.025) {
          heard = true;
          lastLoud = now;
        }
        if ((heard && now - lastLoud > 1600) || (!heard && now - t0 > 7000) || now - t0 > 20000) {
          stop();
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } catch {
      setTimeout(stop, 8000);
    }
    return done;
  })();
  return {
    promise,
    stop: () => {
      stopRequested = true;
      stopFn();
    },
  };
}

export async function transcribe(blob: Blob): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/copilot/transcribe', { method: 'POST', headers: { 'Content-Type': blob.type || 'audio/webm' }, body: blob });
  } catch (err) {
    throw new VoiceError('transcribe-failed', String(err));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data.text !== 'string') throw new VoiceError('transcribe-failed', 'HTTP ' + res.status);
  return data.text.trim();
}

let recognitionBroken = false;

/** Captures one spoken question, using recognition first and recording + server transcription as a fallback. */
export function capture(opts: { stt: boolean; onInterim: (text: string) => void; onPhase: (phase: 'listening' | 'transcribing') => void }): CaptureHandle {
  let current: { stop: () => void } | null = null;
  let stopped = false;
  const recorderOk = opts.stt && canRecord();
  const viaRecorder = async (): Promise<string> => {
    const h = record(() => opts.onPhase('listening'));
    current = h;
    if (stopped) h.stop();
    let blob: Blob;
    try {
      blob = await h.promise;
    } catch (err) {
      const e = err instanceof VoiceError ? err : new VoiceError('error', String(err));
      reportVoice(e.code, 'recorder ' + e.detail);
      throw e;
    }
    if (blob.size < 1500) return '';
    opts.onPhase('transcribing');
    try {
      return await transcribe(blob);
    } catch (err) {
      reportVoice('transcribe-failed', (err as VoiceError).detail || '');
      throw err;
    }
  };
  const promise = (async () => {
    const preferRecorder = recorderOk && (recognitionBroken || isIOS());
    if (canListen() && !preferRecorder) {
      try {
        const h = listen(opts.onInterim, () => opts.onPhase('listening'));
        current = h;
        return await h.promise;
      } catch (err) {
        const e = err instanceof VoiceError ? err : new VoiceError('error', String(err));
        reportVoice(e.code, 'recognition ' + e.detail);
        if (!recorderOk || e.code === 'mic-blocked' || e.code === 'no-mic') throw e;
        recognitionBroken = true;
      }
    } else if (!recorderOk) {
      reportVoice('unsupported', 'no recognition, no recorder');
      throw new VoiceError('unsupported');
    }
    if (stopped) return '';
    return viaRecorder();
  })();
  return {
    promise,
    stop: () => {
      stopped = true;
      if (current) current.stop();
    },
  };
}

export function voiceMessage(err: unknown): string {
  const code = err instanceof VoiceError ? err.code : 'error';
  switch (code) {
    case 'mic-blocked':
      return isIOS()
        ? 'Microphone access is blocked. On iPhone, tap “aA” in the address bar → Website Settings → Microphone → Allow (or Settings → Safari → Microphone), then try again.'
        : 'Microphone access is blocked. Click the lock icon next to the address, allow the microphone for this site, then try again.';
    case 'no-mic':
      return 'No microphone was found — check that one is connected and not being used by another app.';
    case 'speech-service':
    case 'no-start':
      return isIOS()
        ? 'Voice input didn’t start. On iPhone it needs Safari with Dictation turned on (Settings → General → Keyboard → Enable Dictation). You can always type instead.'
        : 'This browser’s speech recognition isn’t available (Brave, Opera, Firefox and in-app browsers often block it). Try Chrome, Edge or Safari — or just type.';
    case 'unsupported':
      return 'Voice input isn’t supported in this browser — try Chrome, Edge or Safari, or just type.';
    case 'transcribe-failed':
      return 'I couldn’t make out that recording — try again a little closer to the mic, or type your question.';
    default:
      return 'Voice input stopped unexpectedly — tap the mic to try again.';
  }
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
