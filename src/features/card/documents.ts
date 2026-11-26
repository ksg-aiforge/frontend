import type { TenderDetail } from '@/model/tender';
import { cardText } from './strings';

/**
 * Demo: every tender file has a generated PDF in `public/mock-docs` (scripts/make-mock-docs.ts), named by tender id and
 * 1-based position in `files`. docx/xlsx originals get a PDF rendition and keep their own name in the select.
 */
export const mockDocUrl = (tenderId: string, index: number): string => `/mock-docs/${tenderId}-${index + 1}.pdf`;

/** Entries of the document select. */
export function documentFiles(tender: Pick<TenderDetail, 'id' | 'files'>): { label: string; url: string }[] {
  return tender.files.map((f, i) => ({
    label: f.parsed === true ? `${f.name} · ${cardText.docs.parsed}` : f.name,
    url: mockDocUrl(tender.id, i),
  }));
}
