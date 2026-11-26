import type { Nmc } from '@/model/tender';

export const NO_NMC = 'нет НМЦ';
export const NMC_UNVERIFIED_SUFFIX = ' (не подтверждена)';
export const MSK = 'МСК';
export const TZ_UNVERIFIED = '(пояс не подтверждён)';

const MSK_OFFSET_MS = 3 * 3_600_000; // Moscow has no DST

const pad = (n: number) => String(n).padStart(2, '0');

export function formatRub(n: number | null, state: Nmc['state']): string {
  // A non-positive amount is never a price: show "нет НМЦ", never "0 ₽".
  if (state === 'absent' || n === null || n <= 0) return NO_NMC;
  const num = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
    .format(n)
    .replace(/[\u00a0\u202f]/g, ' ');
  return `${num} ₽${state === 'unverified' ? NMC_UNVERIFIED_SUFFIX : ''}`;
}

function mskParts(iso: string | Date) {
  const d = new Date((iso instanceof Date ? iso : new Date(iso)).getTime() + MSK_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

export function mskDateKey(iso: string | Date): string {
  const p = mskParts(iso);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

export function formatMsk(iso: string, verified: boolean): string {
  const p = mskParts(iso);
  const base = `${pad(p.day)}.${pad(p.month)}.${p.year}, ${pad(p.hour)}:${pad(p.minute)} ${MSK}`;
  return verified ? base : `${base} ${TZ_UNVERIFIED}`;
}

/** «ДД.ММ.ГГГГ ЧЧ:ММ» in Moscow time (the column header says МСК). */
export function formatMskShort(iso: string): string {
  const p = mskParts(iso);
  return `${pad(p.day)}.${pad(p.month)}.${p.year} ${pad(p.hour)}:${pad(p.minute)}`;
}
