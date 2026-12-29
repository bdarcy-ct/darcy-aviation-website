import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

const OVERRIDE_KEY = 'darcy-holiday';
const SNOW_KEY = 'darcy-holiday-snow';

/** The holiday offer on Discovery Flights, shown on the hero's gift button and on the banner the plane tows. */
export const DISCOVERY_OFFER = '15% off';

/** The Christmas look runs from Nov 20 through Dec 25 (visitor's local time), then switches itself off. */
export function inHolidayWindow(now: Date = new Date()): boolean {
  const m = now.getMonth();
  const d = now.getDate();
  return (m === 10 && d >= 20) || (m === 11 && d <= 25);
}

/** Whole days left until Dec 25: 0 on Christmas Day, null once it has passed or outside Nov–Dec. */
export function daysUntilChristmas(now: Date = new Date()): number | null {
  const m = now.getMonth();
  if (m !== 10 && m !== 11) return null;
  const today = new Date(now.getFullYear(), m, now.getDate()).getTime();
  const christmas = new Date(now.getFullYear(), 11, 25).getTime();
  const days = Math.round((christmas - today) / 86400000);
  return days >= 0 ? days : null;
}

/** `?holiday=on`, `?holiday=off` or `?holiday=auto` forces the look for this browser tab (previews, screenshots). */
function override(): 'on' | 'off' | 'newyear' | null {
  try {
    const q = new URLSearchParams(window.location.search).get('holiday');
    if (q === 'on' || q === 'off' || q === 'newyear') {
      sessionStorage.setItem(OVERRIDE_KEY, q);
      return q;
    }
    if (q === 'auto') {
      sessionStorage.removeItem(OVERRIDE_KEY);
      return null;
    }
    const saved = sessionStorage.getItem(OVERRIDE_KEY);
    return saved === 'on' || saved === 'off' || saved === 'newyear' ? saved : null;
  } catch {
    return null;
  }
}

// The week after Christmas through January 7. Use ?holiday=newyear to preview any time.
export function newYearNow(now = new Date()): number | null {
  const forced = override();
  const december = now.getMonth() === 11;
  const inSeason = (december && now.getDate() >= 26) || (now.getMonth() === 0 && now.getDate() <= 7);
  if (forced ? forced !== 'newyear' : !inSeason) return null;
  return now.getFullYear() + (now.getMonth() === 0 ? 0 : 1);
}

/** Christmas decorations, including the snow, gift wrap, and Copilot hat. */
export function holidayNow(): boolean {
  const forced = override();
  return forced ? forced === 'on' : inHolidayWindow();
}

/** "18 days until Christmas", "Christmas is tomorrow", "Merry Christmas", or a neutral line after the 25th. */
export function countdownLabel(days: number | null): string {
  if (days === null) return 'Holiday gift flights';
  if (days === 0) return 'Merry Christmas';
  if (days === 1) return 'Christmas is tomorrow';
  return days + ' days until Christmas';
}

interface HolidayState {
  newYear: number | null;
  /** The Christmas look is on. */
  active: boolean;
  /** Christmas has not passed yet, so Christmas wording still fits. */
  christmas: boolean;
  daysToChristmas: number | null;
  /** Falling snow is on (visitors can pause it from the footer). */
  snow: boolean;
  toggleSnow: () => void;
}

const HolidayContext = createContext<HolidayState>({
  newYear: null,
  active: false,
  christmas: false,
  daysToChristmas: null,
  snow: false,
  toggleSnow: () => {},
});

export function HolidayProvider({ children }: { children: ReactNode }) {
  const [active] = useState(holidayNow);
  const [newYear] = useState(() => newYearNow());
  const [daysToChristmas] = useState(() => daysUntilChristmas());
  const [snow, setSnow] = useState(() => {
    try {
      return localStorage.getItem(SNOW_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  const toggleSnow = useCallback(() => {
    setSnow((on) => {
      try {
        localStorage.setItem(SNOW_KEY, on ? 'off' : 'on');
      } catch {
        /* private mode: the choice lasts for this visit only */
      }
      return !on;
    });
  }, []);

  const value = useMemo(
    () => ({ active, newYear, christmas: active && daysToChristmas !== null, daysToChristmas, snow: active && snow, toggleSnow }),
    [active, newYear, daysToChristmas, snow, toggleSnow],
  );

  return <HolidayContext.Provider value={value}>{children}</HolidayContext.Provider>;
}

export function useHoliday(): HolidayState {
  return useContext(HolidayContext);
}
