import { useEffect, useState } from 'react';
import { DEFAULT_NOW, getNow } from '@/api';

/**
 * Effective clock. DEFAULT_NOW on the server and the first client render (no hydration
 * mismatch); the `?now=` override applies only after mount.
 */
export function useNow(): Date {
  const [now, setNow] = useState<Date>(DEFAULT_NOW);
  useEffect(() => {
    const next = getNow(window.location.search);
    setNow((prev) => (prev.getTime() === next.getTime() ? prev : next));
  }, []);
  return now;
}
