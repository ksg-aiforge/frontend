import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeTender } from '@/test/factory';
import { renderUi } from '@/test/render';
import { normalizeNmc } from '@/model/tender';
import { DeadlineCell } from './DeadlineCell';
import { NmcCell } from './NmcCell';
import { PriorityTag } from './PriorityTag';
import { SourceBadge } from './SourceBadge';
import { StatusTag } from './StatusTag';

const NOW = new Date('2026-12-02T09:00:00+03:00');

describe('DeadlineCell', () => {
  it('shows an expired deadline as −N дн.', () => {
    renderUi(
      <DeadlineCell deadlineAt="2026-11-29T10:00:00+03:00" verified mayExtend={false} now={NOW} />,
    );
    expect(screen.getByText('−2 дн.')).toBeInTheDocument();
  });

  it('marks burning (≤24 h) and warning (≤4 days)', () => {
    const { unmount } = renderUi(
      <DeadlineCell deadlineAt="2026-12-02T20:00:00+03:00" verified mayExtend={false} now={NOW} />,
    );
    expect(screen.getByTestId('deadline-cell')).toHaveAttribute('data-urgency', 'burning');
    unmount();
    renderUi(
      <DeadlineCell deadlineAt="2026-12-05T10:00:00+03:00" verified mayExtend={false} now={NOW} />,
    );
    expect(screen.getByTestId('deadline-cell')).toHaveAttribute('data-urgency', 'warning');
    expect(screen.getByText('3 дн.')).toBeInTheDocument();
  });

  it('shows the Moscow date, the unverified-zone note and mayExtend', () => {
    renderUi(
      <DeadlineCell deadlineAt="2026-12-10T10:00:00+03:00" verified={false} mayExtend now={NOW} />,
    );
    expect(screen.getByText(/10\.12\.2026, 10:00 МСК/)).toBeInTheDocument();
    expect(screen.getByText(/пояс не подтверждён/)).toBeInTheDocument();
    expect(screen.getByText('может сдвинуться')).toBeInTheDocument();
  });
});

describe('NmcCell', () => {
  it('never prints "0 ₽" even for an inconsistent unverified zero', () => {
    renderUi(<NmcCell nmc={{ amountRub: 0, state: 'unverified', vat: 'unknown' }} />);
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
    expect(screen.getByText('нет НМЦ')).toBeInTheDocument();
  });

  it('shows a "нет НМЦ" tag and never "0 ₽" for absent НМЦ', () => {
    renderUi(<NmcCell nmc={normalizeNmc({ amountRub: 0 })} />);
    expect(screen.getByText('нет НМЦ')).toBeInTheDocument();
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
  });

  it('shows the value for known НМЦ', () => {
    renderUi(<NmcCell nmc={normalizeNmc({ amountRub: 500000 })} />);
    expect(screen.getByText('500 000 ₽')).toBeInTheDocument();
  });

  it('shows value with "?" and a tooltip for unverified НМЦ', async () => {
    renderUi(<NmcCell nmc={normalizeNmc({ amountRub: 120000, state: 'unverified' })} />);
    expect(screen.getByText('120 000 ₽')).toBeInTheDocument();
    const q = screen.getByText('?');
    await userEvent.hover(q);
    expect(await screen.findByText(/НМЦ не подтверждена/)).toBeInTheDocument();
  });
});

describe('PriorityTag', () => {
  it('shows "4/5" and a tooltip with the five conditions and the explanation', async () => {
    const t = makeTender({
      score: 4,
      scoreConditions: [
        { code: 'prepayment', verdict: 'yes' },
        { code: 'by_invoice', verdict: 'yes' },
        { code: 'no_attached_spec', verdict: 'no' },
        { code: 'time_to_submit', verdict: 'yes' },
        { code: 'time_to_deliver', verdict: 'unknown' },
      ],
      scoreExplanation: 'Почти идеально',
    });
    renderUi(<PriorityTag score={t.score} conditions={t.scoreConditions} explanation={t.scoreExplanation} />);
    const tag = screen.getByText('4/5');
    expect(tag).toHaveAttribute('data-priority', 'high');
    await userEvent.hover(tag);
    expect(await screen.findByText('Предоплата')).toBeInTheDocument();
    expect(screen.getByText('Без приложенного ТЗ')).toBeInTheDocument();
    expect(screen.getByText('Успеваем поставить')).toBeInTheDocument();
    expect(screen.getByText('Почти идеально')).toBeInTheDocument();
    expect(screen.getAllByTestId('score-mark').map((m) => m.getAttribute('data-verdict'))).toEqual(
      ['yes', 'yes', 'no', 'yes', 'unknown'],
    );
  });

  it('shows a pending plaque for a null score', () => {
    renderUi(<PriorityTag score={null} conditions={[]} explanation="" />);
    expect(screen.getByText('—')).toHaveAttribute('data-priority', 'pending');
  });
});

describe('SourceBadge and StatusTag', () => {
  it('render Russian labels', () => {
    renderUi(
      <>
        <SourceBadge source="tektorg" />
        <StatusTag status="quote_ready" />
      </>,
    );
    expect(screen.getByText('ТЭК-Торг')).toBeInTheDocument();
    expect(screen.getByText('КП готово')).toBeInTheDocument();
  });
});
