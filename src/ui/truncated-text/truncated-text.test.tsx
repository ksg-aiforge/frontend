import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { CELL_TOOLTIP_PROPS, TruncatedText } from './truncated-text';

/** jsdom has no layout: the widths are set by hand. */
function dims(el: HTMLElement, scrollWidth: number, clientWidth: number) {
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: clientWidth });
}

const wrap = (ui: React.ReactElement) => render(<MantineProvider>{ui}</MantineProvider>);

describe('TruncatedText', () => {
  it('shows a tooltip with the full text at once when the text is cut off', async () => {
    wrap(<TruncatedText label="Полное название закупки">Полное название…</TruncatedText>);
    const el = screen.getByText('Полное название…');
    dims(el, 300, 120);
    await userEvent.hover(el);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Полное название закупки');
  });

  it('shows no tooltip when the text fits', async () => {
    wrap(<TruncatedText>Коротко</TruncatedText>);
    const el = screen.getByText('Коротко');
    dims(el, 100, 100);
    await userEvent.hover(el);
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('measures on every mouse enter, so a resized column is picked up', async () => {
    wrap(<TruncatedText>Заказчик</TruncatedText>);
    const el = screen.getByText('Заказчик');
    dims(el, 100, 100);
    await userEvent.hover(el);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await userEvent.unhover(el);
    dims(el, 200, 100);
    await userEvent.hover(el);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Заказчик');
  });

  it('closes at once when the pointer leaves', async () => {
    wrap(<TruncatedText>Заказчик</TruncatedText>);
    const el = screen.getByText('Заказчик');
    dims(el, 200, 100);
    await userEvent.hover(el);
    await screen.findByRole('tooltip');
    await userEvent.unhover(el);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('renders any element and keeps its props (a link)', () => {
    wrap(
      <TruncatedText as="a" href="/tenders/t1">
        Название
      </TruncatedText>,
    );
    expect(screen.getByRole('link', { name: 'Название' })).toHaveAttribute('href', '/tenders/t1');
  });

  it('uses no open or close delay and no fade', () => {
    expect(CELL_TOOLTIP_PROPS.openDelay).toBe(0);
    expect(CELL_TOOLTIP_PROPS.closeDelay).toBe(0);
    expect(CELL_TOOLTIP_PROPS.transitionProps.duration).toBe(0);
  });
});
