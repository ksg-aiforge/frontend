import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import { MultiSelectCheckbox } from './multi-select-checkbox';

const DATA = [
  { value: 'kaspersky', label: 'Kaspersky' },
  { value: 'drweb', label: 'Dr.Web' },
  { value: 'cryptopro', label: 'КриптоПро' },
  { value: 'yandex', label: 'Яндекс' },
];

function Harness({ searchable = true, onChange }: { searchable?: boolean; onChange?: (v: string[]) => void }) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <MantineProvider>
      <MultiSelectCheckbox
        size="xs"
        labelVariant="filter"
        label="Вендор"
        data={DATA}
        value={value}
        searchable={searchable}
        searchPlaceholder="Найти вендора"
        nothingFoundMessage="Ничего не найдено"
        onOptionSubmit={(v) => {
          setValue(v);
          onChange?.(v);
        }}
      />
    </MantineProvider>
  );
}

const open = () => userEvent.click(within(screen.getByText('Вендор').parentElement!).getByRole('button'));
const names = () => screen.queryAllByRole('option', { hidden: true }).map((o) => o.textContent);

describe('MultiSelectCheckbox search', () => {
  it('has no search field unless asked for', async () => {
    render(<Harness searchable={false} />);
    await open();
    expect(screen.queryByPlaceholderText('Найти вендора')).not.toBeInTheDocument();
    expect(names()).toEqual(['Kaspersky', 'Dr.Web', 'КриптоПро', 'Яндекс']);
  });

  it('narrows the options as you type, ignoring case', async () => {
    render(<Harness />);
    await open();
    await userEvent.type(screen.getByPlaceholderText('Найти вендора'), 'KAS');
    expect(names()).toEqual(['Kaspersky']);
    await userEvent.clear(screen.getByPlaceholderText('Найти вендора'));
    await userEvent.type(screen.getByPlaceholderText('Найти вендора'), 'DR');
    expect(names()).toEqual(['Dr.Web']);
  });

  it('says so when nothing matches', async () => {
    render(<Harness />);
    await open();
    await userEvent.type(screen.getByPlaceholderText('Найти вендора'), 'zzz');
    expect(names()).toEqual([]);
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
  });

  it('keeps the picked options checked while the search changes, and selects through the filtered list', async () => {
    const changed = jest.fn();
    render(<Harness onChange={changed} />);
    await open();
    await userEvent.click(screen.getByRole('option', { name: 'Dr.Web', hidden: true }));
    await userEvent.type(screen.getByPlaceholderText('Найти вендора'), 'ян');
    await userEvent.click(screen.getByRole('option', { name: 'Яндекс', hidden: true }));
    expect(changed).toHaveBeenLastCalledWith(['drweb', 'yandex']);
    await userEvent.clear(screen.getByPlaceholderText('Найти вендора'));
    const checked = screen.getAllByRole('option', { hidden: true }).filter((o) => (o.querySelector('input') as HTMLInputElement).checked);
    expect(checked.map((o) => o.textContent)).toEqual(['Dr.Web', 'Яндекс']);
  });

  it('clears the search when the dropdown closes', async () => {
    render(<Harness />);
    await open();
    await userEvent.type(screen.getByPlaceholderText('Найти вендора'), 'ян');
    await userEvent.keyboard('{Escape}');
    await open();
    expect(screen.getByPlaceholderText('Найти вендора')).toHaveValue('');
    expect(names()).toHaveLength(4);
  });
});
