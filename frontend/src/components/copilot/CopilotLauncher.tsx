import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SantaHat } from '../../holiday/icons';
import { useHoliday } from '../../holiday/season';

const CopilotChat = lazy(() => import('./CopilotChat'));
const prefetch = () => {
  void import('./CopilotChat');
};

/** Opens the copilot from anywhere, optionally asking a question: openCopilot('Book a Discovery Flight'). */
export function openCopilot(message?: string) {
  window.dispatchEvent(new CustomEvent('darcy-copilot', { detail: { message } }));
}

const isSmall = () => window.matchMedia('(max-width: 639px)').matches;

export default function CopilotLauncher() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const holiday = useHoliday();

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      setOpen(true);
      if (detail && detail.message) setPending(detail.message);
    };
    window.addEventListener('darcy-copilot', onOpen);
    return () => window.removeEventListener('darcy-copilot', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    let restore: string | null = null;
    if (isSmall()) {
      restore = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      if (restore !== null) document.body.style.overflow = restore;
    };
  }, [open]);

  // The full-page copilot has its own chat.
  if (pathname.startsWith('/copilot')) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={prefetch}
        onFocus={prefetch}
        aria-label="Ask Darcy Copilot"
        aria-expanded={open}
        className={
          'group fixed bottom-4 right-4 z-[60] flex items-center gap-2.5 rounded-full border border-gold/50 bg-navy-900/90 p-2 shadow-xl shadow-black/50 backdrop-blur transition-all duration-300 hover:border-gold sm:bottom-6 sm:right-6 sm:pr-4 ' +
          (open ? 'pointer-events-none translate-y-4 opacity-0' : 'opacity-100')
        }
      >
        <span className="relative grid h-10 w-10 place-items-center rounded-full bg-gold text-navy-900 transition-transform group-hover:scale-105">
          <svg className="h-5 w-5 -rotate-45" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.27 3.13A59.77 59.77 0 0 1 21.49 12 59.77 59.77 0 0 1 3.27 20.88L6 12Zm0 0h7.5" />
          </svg>
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-navy-900 bg-emerald-400" />
          {holiday.active && <SantaHat className="pointer-events-none absolute -left-[11px] -top-[17px] h-[29px] w-[34px] -rotate-[22deg] drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]" />}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block font-display text-sm font-bold leading-tight text-white">Ask Darcy</span>
          <span className="block font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-400">{holiday.active ? 'Chat · Voice · Gifts' : 'Chat · Voice · Book'}</span>
        </span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(700px,calc(100vh-3rem))] sm:w-[420px]">
          <Suspense
            fallback={
              <div className="grid h-full place-items-center border border-white/10 bg-navy-900 sm:rounded-xl">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
              </div>
            }
          >
            <CopilotChat
              variant="panel"
              onClose={() => setOpen(false)}
              onNavigate={() => {
                if (isSmall()) setOpen(false);
              }}
              initialMessage={pending}
              onInitialConsumed={() => setPending(null)}
            />
          </Suspense>
        </div>
      )}
    </>
  );
}
