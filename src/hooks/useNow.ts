import { useEffect, useState } from 'react';
import { DEFAULT_NOW, nowOverride, serverNow, subscribeServerClock } from '@/api/clock';

const TICK_MS = 60_000;

/**
 * Effective clock. DEFAULT_NOW (the fixture snapshot) on the server and the first client render (no hydration mismatch);
 * after mount: the `?now=` override, else the live server time (server `now` + elapsed, live API only), else the snapshot.
 * In live mode the value moves once a minute, so countdowns follow real time.
 */
export function useNow(): Date {
  const [now, setNow] = useState<Date>(DEFAULT_NOW);
  useEffect(() => {
    const update = () => {
      const next = nowOverride(window.location.search) ?? serverNow() ?? DEFAULT_NOW;
      setNow((prev) => (prev.getTime() === next.getTime() ? prev : next));
    };
    update();
    const unsubscribe = subscribeServerClock(update);
    const timer = setInterval(update, TICK_MS);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);
  return now;
}
