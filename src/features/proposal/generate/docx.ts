import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { KpDocumentModel } from './kpDocumentModel';

const FONT = 'Arial';
const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE };
// Column widths in twips (A4 with 2 cm margins is about 9638 wide).
const WIDTHS = [1300, 3000, 700, 1500, 1600, 1538];
const RIGHT = [false, false, true, true, true, true];

const run = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
  new TextRun({ text, font: FONT, bold: o.bold, size: (o.size ?? 10) * 2, color: o.color });

const para = (text: string, o: { bold?: boolean; size?: number; color?: string; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; after?: number } = {}) =>
  new Paragraph({
    alignment: o.align,
    spacing: { after: o.after ?? 80 },
    children: [run(text, o)],
  });

/** Renders the КП as a .docx (editable counterpart of pdf.ts, same content from kpDocumentModel). */
export async function buildKpDocx(model: KpDocumentModel): Promise<Uint8Array> {
  const header = new Table({
    width: { size: 9638, type: WidthType.DXA },
    columnWidths: [4600, 5038],
    borders: { ...NO_BORDERS, insideHorizontal: NONE, insideVertical: NONE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 4600, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              para('Softline', { bold: true, size: 20, after: 120 }),
              ...model.sender.addressLines.map((l) => para(l, { size: 8, color: '737373', after: 20 })),
            ],
          }),
          new TableCell({
            width: { size: 5038, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [para(model.whereTo, { bold: true }), para(model.outgoing)],
          }),
        ],
      }),
    ],
  });

  const cell = (text: string, i: number, bold = false, span = 1) =>
    new TableCell({
      columnSpan: span,
      width: { size: WIDTHS.slice(i, i + span).reduce((a, b) => a + b, 0), type: WidthType.DXA },
      margins: { top: 60, bottom: 60, left: 80, right: 80 },
      children: [
        new Paragraph({
          alignment: RIGHT[i + span - 1] && span === 1 ? AlignmentType.RIGHT : span > 1 ? AlignmentType.CENTER : AlignmentType.LEFT,
          children: [run(text, { bold, size: 9 })],
        }),
      ],
    });

  const table = new Table({
    width: { size: 9638, type: WidthType.DXA },
    columnWidths: WIDTHS,
    rows: [
      new TableRow({ tableHeader: true, children: model.columns.map((c, i) => cell(c, i, true)) }),
      ...model.rows.map(
        (r) =>
          new TableRow({
            cantSplit: true,
            children: [r.sku, r.name, r.qty, r.price, r.sum, r.vat].map((v, i) => cell(v, i)),
          }),
      ),
      new TableRow({
        children: [cell(model.totals.label, 0, true, 4), cell(model.totals.sum, 4, true), cell(model.totals.vat, 5, true)],
      }),
    ],
  });

  const doc = new Document({
    creator: model.sender.name,
    title: model.whereTo,
    sections: [
      {
        properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        children: [
          header,
          para('', { after: 240 }),
          para(model.greeting, { bold: true, size: 13, align: AlignmentType.CENTER, after: 160 }),
          para(model.intro, { after: 200 }),
          table,
          para('', { after: 200 }),
          para(model.priceNote),
          ...model.terms.map((t) => para(t)),
          para('', { after: 400 }),
          para(model.signature.name, { bold: true, after: 20 }),
          para(model.signature.position),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
