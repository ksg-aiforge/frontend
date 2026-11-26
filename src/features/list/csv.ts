import { api, type ListQuery } from '@/api';
import { formatMsk, formatRub } from '@/domain/format';
import { ADMISSION_LABEL, RECOMMENDATION_LABEL, ru, SOURCE_LABEL, STATUS_LABEL } from '@/i18n/ru';
import type { TenderSummary } from '@/model/tender';

/** Spreadsheet apps evaluate cells starting with these characters as formulas. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** One CSV cell: formulas in text are neutralised with a leading ', numbers are written as is. */
export function cell(v: string | number | null): string {
  let s = v === null ? '' : String(v);
  if (typeof v === 'string' && FORMULA_START.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(ts: TenderSummary[]): string {
  const rows = ts.map((t) => {
    const l = t.listings[0];
    return [
      SOURCE_LABEL[l.source],
      l.number,
      t.title,
      t.customer.name,
      formatRub(t.nmc.amountRub, t.nmc.state),
      formatMsk(t.deadlineAt, t.deadlineTzVerified),
      STATUS_LABEL[t.status],
      t.score,
      ADMISSION_LABEL[t.admission.state],
      t.admission.reason,
      RECOMMENDATION_LABEL[t.recommendation],
      l.url,
    ];
  });
  return [[...ru.csv.headers], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

const EXPORT_PAGE_SIZE = 10000;

/** CSV of every row matching the query (tab, filters, sort), not just the visible page. */
export async function fetchAllCsv(q: ListQuery): Promise<string> {
  const all = await api.listTenders({ ...q, page: 1, pageSize: EXPORT_PAGE_SIZE });
  return toCsv(all.items);
}

export function downloadCsv(csv: string, filename = 'tenders.csv'): void {
  // BOM so Excel opens UTF-8 Cyrillic correctly.
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
