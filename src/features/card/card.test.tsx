import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeDetail } from '@/test/factory';
import { renderThemed as renderUi } from '@/test/renderThemed';
import { CardTitle } from './CardHeaderParts';
import { documentFiles } from './documents';
import { DocumentsPanel } from './DocumentsPanel';
import { AnalysisBlock, InfoBlock } from './Overview';

describe('CardTitle', () => {
  it('shows the number and a link to the first safe http(s) listing', () => {
    const t = makeDetail({
      listings: [
        { source: 'rts', number: 'C-3', url: 'javascript:alert(1)' },
        { source: 'tektorg', number: 'A-1', url: 'https://example.test/a' },
      ],
    });
    renderUi(<CardTitle tender={t} />);
    expect(screen.getByText('C-3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Оригинал на площадке' })).toHaveAttribute('href', 'https://example.test/a');
  });

  it('renders no link at all when no listing URL is http(s)', () => {
    renderUi(<CardTitle tender={makeDetail({ listings: [{ source: 'rts', number: 'C-3', url: 'javascript:alert(1)' }] })} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('InfoBlock', () => {
  it('lists every listing as a link only when its URL is http(s)', () => {
    const t = makeDetail({
      listings: [
        { source: 'tektorg', number: 'A-1', url: 'https://example.test/a' },
        { source: 'rts', number: 'C-3', url: 'javascript:alert(1)' },
      ],
    });
    renderUi(<InfoBlock tender={t} />);
    expect(screen.getByRole('link', { name: /A-1/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /C-3/ })).not.toBeInTheDocument();
    expect(screen.getByText(/C-3/)).toBeInTheDocument();
  });

  it('never shows "0 ₽" for an absent НМЦ and keeps all items in the scroll list', () => {
    const items = Array.from({ length: 25 }, (_, i) => ({ name: `Позиция ${i + 1}`, qty: 1, unit: 'шт' }));
    renderUi(<InfoBlock tender={makeDetail({ nmc: { amountRub: null, state: 'absent', vat: 'unknown' }, items })} />);
    expect(screen.getByText('нет НМЦ')).toBeInTheDocument();
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
    expect(within(screen.getByTestId('items-scroll')).getAllByRole('listitem')).toHaveLength(25);
  });
});

describe('AnalysisBlock', () => {
  const t = makeDetail({
    admission: {
      state: 'review',
      reason: 'Нужна проверка предмета',
      conditions: [
        { code: 'software_subject', verdict: 'yes' },
        { code: 'nmc_limit', verdict: 'no', note: 'НМЦ выше лимита' },
      ],
    },
    score: 2,
    scoreConditions: [
      { code: 'prepayment', verdict: 'yes' },
      { code: 'by_invoice', verdict: 'no', note: 'Договор заказчика' },
      { code: 'no_attached_spec', verdict: 'unknown' },
    ],
    scoreExplanation: 'Два из пяти условий выполнены',
    items: [{ name: 'Лицензия', qty: 3, unit: 'шт', catalogMatch: { sku: 'K-1', name: 'Kaspersky', priceRub: 1000 } }],
  });

  it('shows the score digit beside the title, verdict marks with readable text, reasons and matched items', () => {
    renderUi(<AnalysisBlock tender={t} />);
    expect(screen.getByRole('heading', { name: 'Анализ' })).toBeInTheDocument();
    expect(screen.getByTestId('score-digit')).toHaveTextContent(/^2$/);
    expect(screen.getAllByTestId('score-mark').map((m) => m.getAttribute('data-verdict'))).toEqual(['yes', 'no', 'unknown']);
    expect(screen.getAllByTestId('admission-mark').map((m) => m.getAttribute('data-verdict'))).toEqual(['yes', 'no']);
    expect(screen.getByText(/Нужна проверка предмета/)).toBeInTheDocument();
    const marks = [...screen.getAllByTestId('admission-mark'), ...screen.getAllByTestId('score-mark')];
    expect(marks.every((m) => m.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(screen.getByTestId('matched-line')).toHaveTextContent('Подобрано в каталоге: 1 поз.');
  });

  it('colours the score like the list tag: 4-5 green, 3 amber, 0-2 neutral', () => {
    const tone = (score: 0 | 3 | 5) => {
      const { unmount } = renderUi(<AnalysisBlock tender={makeDetail({ score })} />);
      const v = screen.getByTestId('score-digit').getAttribute('data-priority');
      unmount();
      return v;
    };
    expect([tone(5), tone(3), tone(0)]).toEqual(['low', 'medium', null]);
  });

  it('keeps the long score explanation and condition notes in tooltips', async () => {
    renderUi(<AnalysisBlock tender={t} />);
    await userEvent.hover(screen.getByTestId('score-digit'));
    expect(await screen.findByText('Два из пяти условий выполнены')).toBeInTheDocument();
    await userEvent.hover(screen.getAllByTestId('score-mark')[1].closest('li')!);
    expect(await screen.findByText('Договор заказчика')).toBeInTheDocument();
  });

  it('lists the matched items in a tooltip on the collapsed line', async () => {
    renderUi(<AnalysisBlock tender={t} />);
    await userEvent.hover(screen.getByTestId('matched-line'));
    expect(await screen.findByText(/K-1 · Kaspersky/)).toBeInTheDocument();
  });

  it('shows a muted dash for a missing score', () => {
    renderUi(<AnalysisBlock tender={makeDetail({ score: null })} />);
    expect(screen.getByTestId('score-digit')).toHaveTextContent('—');
  });
});

describe('documentFiles', () => {
  it('maps files to mock PDFs by tender id and position, marking parsed ones', () => {
    const t = makeDetail({
      id: 'tnd-09',
      files: [
        { name: 'Извещение.pdf', url: 'https://example.test/a', parsed: true },
        { name: 'ТЗ.docx', url: 'https://example.test/b' },
      ],
    });
    expect(documentFiles(t)).toEqual([
      { label: 'Извещение.pdf · разобрано', url: '/mock-docs/tnd-09-1.pdf' },
      { label: 'ТЗ.docx', url: '/mock-docs/tnd-09-2.pdf' },
    ]);
  });
});

describe('DocumentsPanel', () => {
  it('shows «Документов нет» for a tender without files', () => {
    renderUi(<DocumentsPanel tender={makeDetail({ files: [] })} />);
    expect(screen.getByText('Документов нет')).toBeInTheDocument();
  });
});
