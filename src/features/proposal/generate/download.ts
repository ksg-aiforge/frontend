import type { SavedProposal, TenderDetail } from '@/model/tender';
import { downloadBlob } from '@/ui/download';

export type KpFormat = 'pdf' | 'docx';

const MIME: Record<KpFormat, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** kp-<tender number>.pdf / .docx; the number is the first listing's, made safe for a file name. */
export function kpFileName(tender: Pick<TenderDetail, 'id' | 'listings'>, format: KpFormat): string {
  const raw = tender.listings[0]?.number ?? tender.id;
  const safe = raw.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '') || tender.id;
  return `kp-${safe}.${format}`;
}

export function saveBlob(bytes: Uint8Array, mime: string, fileName: string): void {
  downloadBlob(new Blob([bytes as BlobPart], { type: mime }), fileName);
}

/** Builds the КП from the saved version and downloads it; heavy libraries load only here. */
export async function downloadKp(
  format: KpFormat,
  tender: Pick<TenderDetail, 'id' | 'listings' | 'customer'>,
  saved: SavedProposal,
): Promise<void> {
  const { kpDocumentModel } = await import('./kpDocumentModel');
  const model = kpDocumentModel(tender, saved);
  const bytes =
    format === 'pdf'
      ? await (await import('./pdf')).buildKpPdf(model)
      : await (await import('./docx')).buildKpDocx(model);
  saveBlob(bytes, MIME[format], kpFileName(tender, format));
}
