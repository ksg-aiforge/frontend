import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '@/ui/theme-provider';
import { DeadlineCell } from './DeadlineCell';
import { NmcCell } from './NmcCell';
import { ScoreTag } from './ScoreTag';
import { normalizeNmc } from '@/model/tender';

const NOW = new Date('2026-12-02T09:00:00+03:00');
const wrap = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('DeadlineCell', () => {
  const cell = (deadlineAt: string) =>
    wrap(<DeadlineCell deadlineAt={deadlineAt} verified mayExtend={false} now={NOW} />);

  it('shows the МСК date and «N дн.» with the tone of the urgency', () => {
    cell('2026-12-10T10:00:00+03:00');
    expect(screen.getByText('10.12.2026, 10:00 МСК')).toBeInTheDocument();
    expect(screen.getByText('8 дн.')).toHaveAttribute('data-tone', 'ok');
  });

  it('is amber within 4 days, red within 24 hours and when overdue', () => {
    const { unmount } = cell('2026-12-05T10:00:00+03:00');
    expect(screen.getByText('3 дн.')).toHaveAttribute('data-tone', 'soon');
    unmount();
    const second = cell('2026-12-02T20:00:00+03:00');
    expect(screen.getByText('11 ч')).toHaveAttribute('data-tone', 'late');
    second.unmount();
    cell('2026-11-29T10:00:00+03:00');
    expect(screen.getByText('−2 дн.')).toHaveAttribute('data-tone', 'late');
  });
});

describe('ScoreTag', () => {
  it('shows one digit, with the conditions in a tooltip', async () => {
    wrap(
      <ScoreTag
        score={4}
        conditions={[
          { code: 'prepayment', verdict: 'yes' },
          { code: 'no_attached_spec', verdict: 'no' },
        ]}
        explanation="Почти идеально"
      />,
    );
    const tag = screen.getByTestId('score-tag');
    expect(tag).toHaveTextContent(/^4$/);
    await userEvent.hover(tag);
    expect(await screen.findByText('Почти идеально')).toBeInTheDocument();
    expect(screen.getAllByTestId('score-mark').map((m) => m.getAttribute('data-verdict'))).toEqual(['yes', 'no']);
  });

  it('shows a muted dash for a null score', () => {
    wrap(<ScoreTag score={null} conditions={[]} explanation="" />);
    expect(screen.getByTestId('score-none')).toHaveTextContent('—');
  });

  it('shows 0 as a digit, not as a missing score', () => {
    wrap(<ScoreTag score={0} conditions={[]} explanation="" />);
    expect(screen.getByTestId('score-tag')).toHaveTextContent(/^0$/);
  });
});

describe('NmcCell', () => {
  it('shows the amount, «нет НМЦ» for zero, and a «?» tag when unverified', () => {
    const a = wrap(<NmcCell nmc={normalizeNmc({ amountRub: 500000, state: 'known', vat: 'incl' })} />);
    expect(screen.getByText(/500 000 ₽/)).toBeInTheDocument();
    a.unmount();
    const b = wrap(<NmcCell nmc={normalizeNmc({ amountRub: 0 })} />);
    expect(screen.getByText('нет НМЦ')).toBeInTheDocument();
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
    b.unmount();
    wrap(<NmcCell nmc={normalizeNmc({ amountRub: 100000, state: 'unverified' })} />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });
});
