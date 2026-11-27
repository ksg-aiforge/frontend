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
  it('heads the block with the title, then НМЦ and the vendor, then one field per row', () => {
    const t = makeDetail({ title: 'Поставка лицензий', vendors: ['kaspersky'] });
    renderUi(<InfoBlock tender={t} />);
    expect(screen.getByRole('heading', { name: 'Поставка лицензий' })).toBeInTheDocument();
    for (const label of [
      'Заказчик',
      'Срок подачи',
      'Срок поставки',
      'Условия оплаты',
      'Формат договора',
      'Площадка',
      'Количество позиций',
      'Предмет закупки',
    ]) {
      expect(screen.getByText(label, { selector: 'dt' })).toBeInTheDocument();
    }
    expect(screen.getByTestId('nmc-key')).toBeInTheDocument();
  });

  it('puts the НМЦ nuance on its own line: «не подтверждена», «нет НМЦ»', () => {
    const { unmount } = renderUi(
      <InfoBlock tender={makeDetail({ nmc: { amountRub: 186000, state: 'unverified', vat: 'incl' } })} />,
    );
    expect(screen.getByTestId('nmc-key').firstElementChild).toHaveTextContent('186 000 ₽');
    expect(screen.getByTestId('nmc-key').lastElementChild).toHaveTextContent('не подтверждена; с НДС');
    unmount();
    renderUi(<InfoBlock tender={makeDetail({ nmc: { amountRub: null, state: 'absent', vat: 'unknown' } })} />);
    expect(screen.getByTestId('nmc-key')).toHaveTextContent('нет НМЦ');
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
  });

  it('shows the customer name with the region as an extra line, and the deadline with its countdown line', () => {
    const t = makeDetail({ customer: { name: 'ГБУЗ «Поликлиника»', region: 'Новосибирская область' } });
    renderUi(<InfoBlock tender={t} />);
    const customer = screen.getByText('Заказчик', { selector: 'dt' }).nextElementSibling!;
    expect(customer.children).toHaveLength(1);
    expect(customer).toHaveTextContent('ГБУЗ «Поликлиника»');
    expect(screen.getByText('Новосибирская область')).toBeInTheDocument();
    const deadline = screen.getByTestId('deadline-cell').parentElement!;
    expect(deadline.children.length).toBeGreaterThanOrEqual(2);
    expect(deadline.children[1]).toHaveAttribute('data-tone');
    expect(screen.getByTestId('deadline-cell').textContent).toMatch(/МСК/);
  });

  it('lists the platform as plain text, never as a link (the link to the original is in the header)', () => {
    const t = makeDetail({
      listings: [
        { source: 'tektorg', number: 'A-1', url: 'https://example.test/a' },
        { source: 'rts', number: 'C-3', url: 'javascript:alert(1)' },
      ],
    });
    renderUi(<InfoBlock tender={t} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText(/A-1/)).toBeInTheDocument();
    expect(screen.getByText(/C-3/)).toBeInTheDocument();
  });

  it('shows the item count and the subject: one item per line with its quantity, all of them in the scroll list', () => {
    const items = Array.from({ length: 25 }, (_, i) => ({ name: `Позиция ${i + 1}`, qty: 2, unit: 'шт' }));
    renderUi(<InfoBlock tender={makeDetail({ items })} />);
    expect(screen.getByText('Количество позиций', { selector: 'dt' }).nextElementSibling).toHaveTextContent('25');
    const list = within(screen.getByTestId('items-scroll')).getAllByRole('listitem');
    expect(list).toHaveLength(25);
    expect(list[0]).toHaveTextContent('Позиция 1, 2 шт');
  });

  it('has no dot separators and no «Подобрано в каталоге» line', () => {
    renderUi(<InfoBlock tender={makeDetail({ customer: { name: 'Заказчик', region: 'Регион' } })} />);
    expect(screen.getByTestId('info-block').textContent).not.toMatch(/·/);
    expect(screen.queryByText(/Подобрано/)).not.toBeInTheDocument();
  });
});

describe('AnalysisBlock', () => {
  const t = makeDetail({
    admission: {
      state: 'review',
      reason: 'Нужна проверка предмета',
      conditions: [
        { code: 'software_subject', verdict: 'yes', note: 'Программное обеспечение' },
        { code: 'nmc_limit', verdict: 'no', note: 'НМЦ выше лимита' },
      ],
    },
    score: 2,
    recommendation: 'check',
    risks: ['Короткий срок'],
    scoreConditions: [
      { code: 'prepayment', verdict: 'yes' },
      { code: 'by_invoice', verdict: 'no', note: 'Договор заказчика' },
      { code: 'no_attached_spec', verdict: 'unknown' },
    ],
    scoreExplanation: 'Два из пяти условий выполнены',
  });

  it('shows the score beside the title and one list of criteria with an icon each', () => {
    renderUi(<AnalysisBlock tender={t} />);
    expect(screen.getByRole('heading', { name: 'Анализ' })).toBeInTheDocument();
    expect(screen.getByTestId('score-digit')).toHaveTextContent(/^2$/);
    const marks = [...screen.getByTestId('analysis-block').querySelectorAll('[data-verdict]')];
    expect(marks.map((m) => m.getAttribute('data-verdict'))).toEqual(['yes', 'no', 'unknown', 'yes', 'no']);
    expect(screen.getAllByRole('list')).toHaveLength(1);
    expect(marks.every((m) => m.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(screen.getAllByText('да')).toHaveLength(2); // readable verdict for screen readers
  });

  it('shows the reason as an extra line only for a criterion that is not matched', () => {
    renderUi(<AnalysisBlock tender={t} />);
    expect(screen.getByText('Договор заказчика')).toBeInTheDocument();
    expect(screen.getByText('НМЦ выше лимита')).toBeInTheDocument();
    expect(screen.queryByText('Программное обеспечение')).not.toBeInTheDocument(); // matched: no reason
  });

  it('ends with one «Итог» line: the score and the recommendation; risks stay as a lighter line', () => {
    renderUi(<AnalysisBlock tender={t} />);
    expect(screen.getByTestId('summary')).toHaveTextContent('Итог: 2 из 5, Проверить');
    expect(screen.getByTestId('risks')).toHaveTextContent('Риски: Короткий срок');
  });

  it('has no decision buttons, no «Решение» line, no «Допуск» line, no catalogue line', () => {
    renderUi(<AnalysisBlock tender={t} />);
    for (const name of ['Идём', 'Нет', 'Позже']) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    expect(screen.queryByText(/Решение/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Допуск/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Подобрано/)).not.toBeInTheDocument();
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

  it('has no native title tooltip and shows the payment basis without hovering', () => {
    const t = makeDetail({ title: 'Очень длинное название закупки', payment: { kind: 'postpay', days: 15, basis: 'п. 5.2 проекта договора' } });
    const { container } = renderUi(<InfoBlock tender={t} />);
    expect(container.querySelector('[title]')).toBeNull();
    expect(screen.getByText('п. 5.2 проекта договора')).toBeInTheDocument();
  });

  it('keeps the long score explanation and condition notes in tooltips', async () => {
    renderUi(<AnalysisBlock tender={t} />);
    await userEvent.hover(screen.getByTestId('score-digit'));
    expect(await screen.findByText('Два из пяти условий выполнены')).toBeInTheDocument();
  });

  it('shows a muted dash for a missing score, and the Итог line is just the recommendation', () => {
    renderUi(<AnalysisBlock tender={makeDetail({ score: null, recommendation: 'skip' })} />);
    expect(screen.getByTestId('score-digit')).toHaveTextContent('—');
    expect(screen.getByTestId('summary')).toHaveTextContent('Итог: Пропустить');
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
