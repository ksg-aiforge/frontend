import { formatMsk, formatRub } from '@/domain/format';
import { ADMISSION_LABEL, RECOMMENDATION_LABEL, ru, SOURCE_LABEL, STATUS_LABEL } from '@/i18n/ru';
import type { TenderSummary } from '@/model/tender';

function cell(v: string | number | null): string {
  const s = v === null ? '' : String(v);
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

export function downloadCsv(ts: TenderSummary[], filename = 'tenders.csv'): void {
  // BOM so Excel opens UTF-8 Cyrillic correctly.
  const blob = new Blob(['﻿', toCsv(ts)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
