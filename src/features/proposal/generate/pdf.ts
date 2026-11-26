import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { KpDocumentModel } from './kpDocumentModel';
import { loadKpFonts, type KpFonts } from './fonts';

const A4 = { w: 595.28, h: 841.89 };
const M = 40; // page margin
const INK = rgb(0.07, 0.08, 0.06);
const GREY = rgb(0.45, 0.45, 0.45);
const LINE = rgb(0.75, 0.75, 0.75);
const COLS = [78, 0, 40, 72, 82, 72]; // 0 = the rest (name)
const ALIGN_RIGHT = [false, false, true, true, true, true];

/** Splits `text` into lines no wider than `maxWidth` (long words are cut by characters). */
export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= maxWidth) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      let chunk = '';
      for (const ch of word) {
        if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth && chunk) {
          lines.push(chunk);
          chunk = '';
        }
        chunk += ch;
      }
      line = chunk;
    }
    lines.push(line);
  }
  return lines;
}

/** Renders the КП as an A4 PDF (Onest embedded as a subset). */
export async function buildKpPdf(model: KpDocumentModel, fonts?: KpFonts): Promise<Uint8Array> {
  const f = fonts ?? (await loadKpFonts());
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(f.regular, { subset: true });
  const bold = await pdf.embedFont(f.semiBold, { subset: true });

  let page: PDFPage = pdf.addPage([A4.w, A4.h]);
  let y = A4.h - M;

  const text = (
    s: string,
    x: number,
    yy: number,
    size: number,
    font = regular,
    color = INK,
  ) => page.drawText(s, { x, y: yy, size, font, color });
  const block = (s: string, x: number, width: number, size: number, font = regular, color = INK, gap = 1.35) => {
    const lines = wrapText(s, font, size, width);
    for (const l of lines) {
      y -= size * gap;
      text(l, x, y, size, font, color);
    }
    return lines.length;
  };

  // Header: sender block on the left, addressee on the right.
  const top = y;
  const leftW = 230;
  y -= 16;
  text('Softline', M, y, 20, bold);
  y -= 6;
  for (const l of model.sender.addressLines) block(l, M, leftW, 8, regular, GREY);
  const leftBottom = y;
  y = top;
  const rightX = M + 270;
  const rightW = A4.w - M - rightX;
  block(model.whereTo, rightX, rightW, 10, bold);
  y -= 6;
  block(model.outgoing, rightX, rightW, 10);
  y = Math.min(y, leftBottom) - 36;

  // Greeting and intro.
  const gw = bold.widthOfTextAtSize(model.greeting, 13);
  text(model.greeting, (A4.w - gw) / 2, y, 13, bold);
  y -= 24;
  block(model.intro, M + 8, A4.w - 2 * M - 16, 10);
  y -= 16;

  // Table.
  const tableW = A4.w - 2 * M;
  const widths = COLS.map((w) => w || tableW - COLS.reduce((a, b) => a + b, 0));
  const xs = widths.map((_, i) => M + widths.slice(0, i).reduce((a, b) => a + b, 0));
  const pad = 4;
  const size = 8.5;
  const lh = size * 1.3;

  const hline = (yy: number) =>
    page.drawLine({ start: { x: M, y: yy }, end: { x: M + tableW, y: yy }, thickness: 0.5, color: LINE });

  const cells = (font: PDFFont, rowTop: number, lines: string[][]) => {
    lines.forEach((ls, i) => {
      ls.forEach((l, k) => {
        const w = font.widthOfTextAtSize(l, size);
        const x = ALIGN_RIGHT[i] ? xs[i] + widths[i] - pad - w : xs[i] + pad;
        text(l, x, rowTop - pad - size - k * lh + 1, size, font);
      });
    });
  };

  const rowLines = (values: string[], font: PDFFont) =>
    values.map((v, i) => wrapText(v, font, size, widths[i] - 2 * pad));

  const drawRow = (values: string[], font: PDFFont) => {
    const lines = rowLines(values, font);
    const h = Math.max(...lines.map((l) => l.length)) * lh + 2 * pad;
    if (y - h < M + 150) {
      page = pdf.addPage([A4.w, A4.h]);
      y = A4.h - M;
      drawHeader();
    }
    cells(font, y, lines);
    y -= h;
    hline(y);
  };
  const drawHeader = () => {
    hline(y);
    drawRowRaw(model.columns, bold);
  };
  // Header row never triggers a page break itself.
  const drawRowRaw = (values: string[], font: PDFFont) => {
    const lines = rowLines(values, font);
    const h = Math.max(...lines.map((l) => l.length)) * lh + 2 * pad;
    cells(font, y, lines);
    y -= h;
    hline(y);
  };

  drawHeader();
  for (const r of model.rows) drawRow([r.sku, r.name, r.qty, r.price, r.sum, r.vat], regular);
  // Totals row: label spans the first four columns.
  {
    const h = lh + 2 * pad;
    if (y - h < M + 150) {
      page = pdf.addPage([A4.w, A4.h]);
      y = A4.h - M;
    }
    const labelW = bold.widthOfTextAtSize(model.totals.label, size);
    const mid = xs[0] + (xs[4] - xs[0]) / 2;
    text(model.totals.label, mid - labelW / 2, y - pad - size + 1, size, bold);
    for (const [i, v] of [
      [4, model.totals.sum],
      [5, model.totals.vat],
    ] as const) {
      const w = bold.widthOfTextAtSize(v, size);
      text(v, xs[i] + widths[i] - pad - w, y - pad - size + 1, size, bold);
    }
    y -= h;
    hline(y);
  }

  // Closing lines.
  y -= 14;
  const need = 20 + (1 + model.terms.length) * 16 + 70;
  if (y - need < M) {
    page = pdf.addPage([A4.w, A4.h]);
    y = A4.h - M;
  }
  block(model.priceNote, M + 8, tableW - 16, 10);
  for (const t of model.terms) block(t, M + 8, tableW - 16, 10);
  y -= 40;
  block(model.signature.name, M + 8, tableW - 16, 10, bold);
  block(model.signature.position, M + 8, tableW - 16, 10);

  return pdf.save();
}
