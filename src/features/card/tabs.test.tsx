import { screen, within } from '@testing-library/react';
import { makeDetail } from '@/test/factory';
import { renderUi } from '@/test/render';
import { AnalysisTab } from './AnalysisTab';
import { FilesTab } from './FilesTab';
import { OverviewTab } from './OverviewTab';

describe('OverviewTab', () => {
  it('shows every listing as a link, but never a non-http(s) URL', () => {
    const t = makeDetail({
      listings: [
        { source: 'tektorg', number: 'A-1', url: 'https://example.test/a' },
        { source: 'click', number: 'B-2', url: 'http://example.test/b' },
        { source: 'rts', number: 'C-3', url: 'javascript:alert(1)' },
      ],
    });
    renderUi(<OverviewTab tender={t} />);
    const a = screen.getByRole('link', { name: /A-1/ });
    expect(a).toHaveAttribute('href', 'https://example.test/a');
    expect(screen.getByRole('link', { name: /B-2/ })).toHaveAttribute('href', 'http://example.test/b');
    expect(screen.queryByRole('link', { name: /C-3/ })).not.toBeInTheDocument();
    expect(screen.getByText(/C-3/)).toBeInTheDocument();
  });

  it('never shows "0 ₽" for an absent НМЦ', () => {
    renderUi(<OverviewTab tender={makeDetail({ nmc: { amountRub: null, state: 'absent', vat: 'unknown' } })} />);
    expect(screen.getByText('нет НМЦ')).toBeInTheDocument();
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
  });
});

describe('AnalysisTab', () => {
  const t = makeDetail({
    admission: {
      state: 'review',
      reason: 'Нужна проверка предмета',
      conditions: [
        { code: 'software_subject', verdict: 'yes' },
        { code: 'nmc_limit', verdict: 'no', note: 'НМЦ выше лимита' },
        { code: 'simplified_submission', verdict: 'unknown' },
        { code: 'smb_open', verdict: 'yes' },
      ],
    },
    score: 2,
    scoreConditions: [
      { code: 'prepayment', verdict: 'yes' },
      { code: 'by_invoice', verdict: 'no', note: 'Договор заказчика' },
      { code: 'no_attached_spec', verdict: 'unknown' },
      { code: 'time_to_submit', verdict: 'yes' },
      { code: 'time_to_deliver', verdict: 'no' },
    ],
    scoreExplanation: 'Два из пяти условий выполнены',
    payment: { kind: 'postpay', days: 15, basis: 'п. 4.2 договора' },
    contractFormat: 'customer_template',
    quotePrep: 'needs_data',
    requiredDeliveryDays: 5,
    offerValidityDays: 30,
    items: [{ name: 'Лицензия', qty: 3, unit: 'шт', catalogMatch: { sku: 'K-1', name: 'Kaspersky', priceRub: 1000 } }],
  });

  it('lists every admission condition and score condition with a verdict mark', () => {
    renderUi(<AnalysisTab tender={t} />);
    expect(screen.getByText('Нужна проверка предмета')).toBeInTheDocument();
    expect(screen.getAllByTestId('admission-mark').map((m) => m.getAttribute('data-verdict'))).toEqual(
      ['yes', 'no', 'unknown', 'yes'],
    );
    expect(screen.getAllByTestId('score-mark').map((m) => m.getAttribute('data-verdict'))).toEqual(
      ['yes', 'no', 'unknown', 'yes', 'no'],
    );
    expect(screen.getByText(/НМЦ выше лимита/)).toBeInTheDocument();
    expect(screen.getByText(/Договор заказчика/)).toBeInTheDocument();
    expect(screen.getByText('Два из пяти условий выполнены')).toBeInTheDocument();
  });

  it('gives every verdict mark readable text for assistive tech', () => {
    renderUi(<AnalysisTab tender={t} />);
    const marks = [...screen.getAllByTestId('admission-mark'), ...screen.getAllByTestId('score-mark')];
    const texts = marks.map((m) => within(m.closest('li')!).getByText(/^(да|нет|неизвестно)$/).textContent);
    expect(texts).toEqual(['да', 'нет', 'неизвестно', 'да', 'да', 'нет', 'неизвестно', 'да', 'нет']);
    expect(marks.every((m) => m.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('shows payment, contract format, quote prep, delivery and validity', () => {
    renderUi(<AnalysisTab tender={t} />);
    expect(screen.getByText(/Постоплата/)).toBeInTheDocument();
    expect(screen.getByText(/15 дн\./)).toBeInTheDocument();
    expect(screen.getByText(/п\. 4\.2 договора/)).toBeInTheDocument();
    expect(screen.getByText('Шаблон заказчика')).toBeInTheDocument();
    expect(screen.getByText('Нужны данные')).toBeInTheDocument();
    expect(screen.getByText('5 дн.')).toBeInTheDocument();
    expect(screen.getByText('30 дн.')).toBeInTheDocument();
  });

  it('renders all items inside the scroll container', () => {
    const items = Array.from({ length: 25 }, (_, i) => ({ name: `Позиция ${i + 1}`, qty: 1, unit: 'шт' }));
    renderUi(<AnalysisTab tender={makeDetail({ items })} />);
    const box = screen.getByTestId('items-scroll');
    expect(within(box).getAllByRole('row')).toHaveLength(26);
    expect(within(box).getByText('Позиция 25')).toBeInTheDocument();
  });

  it('shows catalog matches', () => {
    renderUi(<AnalysisTab tender={t} />);
    expect(screen.getByText(/K-1/)).toBeInTheDocument();
  });
});

describe('FilesTab', () => {
  it('shows the quote-draft stub when there is no draft', () => {
    renderUi(<FilesTab tender={makeDetail()} />);
    expect(screen.getByText('Черновик КП ещё не подготовлен')).toBeInTheDocument();
  });

  it('lists documents with the parsed mark and the draft total when present', () => {
    renderUi(
      <FilesTab
        tender={makeDetail({
          files: [
            { name: 'ТЗ.docx', url: 'https://example.test/tz.docx', sizeBytes: 2048, parsed: true },
            { name: 'Скан.pdf', url: 'https://example.test/scan.pdf' },
          ],
          proposal: { system: { rows: [], payment: null, deliveryDate: null, validUntil: null }, saved: { rows: [{ id: 'r1', sku: 'S1', name: 'Лицензия', qty: 2, priceRub: 100, vatRate: 22 }], payment: 'prepay', deliveryDate: '2026-12-10', validUntil: '2026-12-31', savedAt: '2026-12-01T10:00:00+03:00' } },
        })}
      />,
    );
    expect(screen.getByRole('link', { name: 'ТЗ.docx' })).toBeInTheDocument();
    // The mark appears only for the file the backend flagged as parsed.
    expect(screen.getAllByText('разобрано')).toHaveLength(1);
    expect(within(screen.getByText('ТЗ.docx').closest('li')!).getByText('разобрано')).toBeInTheDocument();
    expect(within(screen.getByText('Скан.pdf').closest('li')!).queryByText('разобрано')).not.toBeInTheDocument();
    expect(screen.getByText('2 КБ')).toBeInTheDocument();
    expect(screen.queryByText('Черновик КП ещё не подготовлен')).not.toBeInTheDocument();
    expect(screen.getByText(/200 ₽/)).toBeInTheDocument();
  });
});
