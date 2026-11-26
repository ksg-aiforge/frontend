/* Generates one small mock PDF per tender document: public/mock-docs/<tender-id>-<n>.pdf (n is 1-based, the file's
 * position in tender.files). Documents listed as docx/xlsx get a PDF rendition and keep their name in the card's select.
 * Text comes from the tender itself. Run: pnpm exec tsx scripts/make-mock-docs.ts */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { PDFDocument, rgb, type PDFFont } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import rawFixtures from '../src/fixtures/tenders.json';
import { mockApi } from '../src/api/mock/adapter';
import { DEFAULT_NOW } from '../src/api/clock';
import { formatMsk, formatRub } from '../src/domain/format';
import { PAYMENT_KIND_LABEL, SOURCE_LABEL } from '../src/i18n/ru';
import type { TenderDetail } from '../src/model/tender';

const root = join(__dirname, '..');
const out = join(root, 'public/mock-docs');
const fontDir = join(root, 'src/features/proposal/generate/fonts');

const A4 = { w: 595.28, h: 841.89 };
const M = 48;
const INK = rgb(0.07, 0.08, 0.06);
const GREY = rgb(0.45, 0.45, 0.45);

/** Greedy word wrap (same rule as generate/pdf.ts; not imported: that module pulls in .ttf asset imports tsx cannot load). */
function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || font.widthOfTextAtSize(next, size) <= maxWidth) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  lines.push(line);
  return lines;
}

type Kind = 'notice' | 'spec' | 'contract';
const kindOf = (name: string): Kind =>
  /техническ|тз/i.test(name) ? 'spec' : /договор|контракт/i.test(name) ? 'contract' : 'notice';

const days = (n: number | null) => (n === null ? 'не указан' : `${n} дн.`);

function sections(t: TenderDetail, kind: Kind): { heading: string; rows: [string, string][] } {
  const listing = t.listings[0];
  const base: [string, string][] = [
    ['Площадка', `${SOURCE_LABEL[listing.source]}, № ${listing.number}`],
    ['Заказчик', t.customer.name],
  ];
  if (kind === 'spec') {
    return {
      heading: 'Техническое задание',
      rows: [
        ...base,
        ['Предмет закупки', t.title],
        ...t.items.map((it, i): [string, string] => [`Позиция ${i + 1}`, `${it.name} — ${it.qty} ${it.unit}`]),
        ['Срок поставки', days(t.requiredDeliveryDays)],
      ],
    };
  }
  if (kind === 'contract') {
    return {
      heading: 'Проект договора: существенные условия',
      rows: [
        ...base,
        ['Предмет договора', t.title],
        ['Цена договора', formatRub(t.nmc.amountRub, t.nmc.state)],
        ['Оплата', t.paymentTerms ?? PAYMENT_KIND_LABEL[t.payment.kind]],
        ['Срок поставки', days(t.requiredDeliveryDays)],
        ['Срок действия предложения', days(t.offerValidityDays)],
      ],
    };
  }
  return {
    heading: `Извещение о закупке № ${listing.number}`,
    rows: [
      ...base,
      ['Наименование закупки', t.title],
      ['Начальная цена', formatRub(t.nmc.amountRub, t.nmc.state)],
      ['Опубликовано', formatMsk(t.publishedAt, true)],
      ['Срок подачи заявок', formatMsk(t.deadlineAt, t.deadlineTzVerified)],
      ['Условия оплаты', t.paymentTerms ?? PAYMENT_KIND_LABEL[t.payment.kind]],
      ['Позиции', t.items.map((it) => `${it.name} (${it.qty} ${it.unit})`).join('; ') || 'не указаны'],
    ],
  };
}

async function render(t: TenderDetail, fileName: string, fonts: { regular: Buffer; semiBold: Buffer }) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(fileName);
  const regular = await pdf.embedFont(fonts.regular, { subset: true });
  const bold = await pdf.embedFont(fonts.semiBold, { subset: true });
  const { heading, rows } = sections(t, kindOf(fileName));

  let page = pdf.addPage([A4.w, A4.h]);
  let y = A4.h - M;
  const line = (s: string, x: number, size: number, font: PDFFont, color = INK) => {
    page.drawText(s, { x, y, size, font, color });
  };
  const ensure = (need: number) => {
    if (y - need < M) {
      page = pdf.addPage([A4.w, A4.h]);
      y = A4.h - M;
    }
  };

  y -= 10;
  line('Демонстрационный документ (макет, не настоящий файл площадки)', M, 8, regular, GREY);
  y -= 26;
  for (const l of wrapText(heading, bold, 17, A4.w - 2 * M)) {
    line(l, M, 17, bold);
    y -= 22;
  }
  y -= 8;
  const labelW = 150;
  for (const [label, value] of rows) {
    const lines = wrapText(value, regular, 10, A4.w - 2 * M - labelW);
    ensure(lines.length * 14 + 8);
    y -= 12;
    line(label, M, 9, regular, GREY);
    for (const l of lines) {
      line(l, M + labelW, 10, regular);
      y -= 14;
    }
    y += 14;
    y -= 6;
  }
  return pdf.save({ useObjectStreams: true });
}

async function main() {
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (f.endsWith('.pdf')) rmSync(join(out, f));
  const fonts = {
    regular: readFileSync(join(fontDir, 'Onest-Regular.ttf')),
    semiBold: readFileSync(join(fontDir, 'Onest-SemiBold.ttf')),
  };
  let count = 0;
  for (const raw of rawFixtures as { id: string; files?: unknown[] }[]) {
    if (!raw.files?.length) continue;
    const t = await mockApi.getTender(raw.id, DEFAULT_NOW);
    if (!t) continue;
    for (let i = 0; i < t.files.length; i++) {
      writeFileSync(join(out, `${t.id}-${i + 1}.pdf`), await render(t, t.files[i].name, fonts));
      count++;
    }
  }
  console.log(`mock-docs: ${count} files`);
}

void main();
