/** @jest-environment node */
import { readFileSync } from 'fs';
import { join } from 'path';
import { PDFDocument } from 'pdf-lib';
import { kpDocumentModel } from './kpDocumentModel';
import { buildKpPdf } from './pdf';
import { buildKpDocx } from './docx';
import { kpFileName } from './download';
import type { SavedProposal } from '@/model/tender';

const dir = join(__dirname, 'fonts');
const fonts = {
  regular: readFileSync(join(dir, 'Onest-Regular.ttf')),
  semiBold: readFileSync(join(dir, 'Onest-SemiBold.ttf')),
};

const rows = Array.from({ length: 40 }, (_, i) => ({
  id: `r${i}`,
  sku: `SKU-${i}`,
  name: `Антивирусная защита рабочих станций и серверов, лицензия на 12 месяцев, позиция ${i}`,
  qty: i + 1,
  priceRub: 1234.5,
  vatRate: i % 5 === 0 ? (0 as const) : (22 as const),
}));
const saved: SavedProposal = {
  rows,
  payment: 'prepay',
  deliveryDate: '2026-12-20',
  validUntil: '2026-12-31',
  savedAt: '2026-11-26T12:00:00Z',
};
const model = kpDocumentModel({ customer: { name: 'ООО «Заказчик»' } }, saved);

describe('КП generators', () => {
  it('pdf: non-empty Uint8Array with a PDF header, several pages for a long table', async () => {
    const bytes = await buildKpPdf(model, fonts);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBeGreaterThan(1000);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe('%PDF-');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });

  it('pdf: a one-row КП fits one page', async () => {
    const one = kpDocumentModel({ customer: { name: 'ООО' } }, { ...saved, rows: rows.slice(0, 1) });
    const doc = await PDFDocument.load(await buildKpPdf(one, fonts));
    expect(doc.getPageCount()).toBe(1);
  });

  it('docx: non-empty Uint8Array that is a zip', async () => {
    const bytes = await buildKpDocx(model);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBeGreaterThan(1000);
    expect(Buffer.from(bytes.slice(0, 2)).toString()).toBe('PK');
  });

  it('file names are kp-<tender number>.<ext>', () => {
    const t = { id: 'tnd-1', listings: [{ source: 'tektorg' as const, number: '32615/12 (лот 2)', url: 'x' }] };
    expect(kpFileName(t, 'pdf')).toBe('kp-32615-12-лот-2.pdf');
    expect(kpFileName({ id: 'tnd-1', listings: t.listings.map((l) => ({ ...l, number: '0123456789' })) }, 'docx')).toBe(
      'kp-0123456789.docx',
    );
  });
});
