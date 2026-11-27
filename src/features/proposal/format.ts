const money = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** «1 234,50»: ordinary spaces (the PDF font has no no-break space glyph). */
export const formatAmount = (n: number): string => money.format(n).replace(/[  ]/g, ' ');

/** 'YYYY-MM-DD' (or an ISO instant) to 'DD.MM.YYYY'; no timezone shift for a plain date. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}
