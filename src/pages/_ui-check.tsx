// Throwaway page (Task 1): renders every ported atom. Deleted at the end of the task.
import { useState } from 'react';
import { Button } from '@/ui/button';
import { IconButton } from '@/ui/icon-button';
import { Select } from '@/ui/select';
import { MultiSelectCheckbox } from '@/ui/multi-select-checkbox';
import { DatePickerInput } from '@/ui/date-picker-input';
import { Modal } from '@/ui/modal';
import { Dropzone } from '@/ui/dropzone';
import { Badge, BadgeColor } from '@/ui/badge';
import { Tabs } from '@/ui/tabs';
import { TextLink } from '@/ui/text-link';
import { Tooltip } from '@/ui/tooltip';
import { Skeleton } from '@/ui/skeleton';
import { useNotifications } from '@/ui/notification';
import dynamic from 'next/dynamic';
// Table reads localStorage in its context provider: client-only, as in Dealmate pages.
const Table = dynamic(() => import('@/ui/table').then((m) => m.Table), { ssr: false });
import { ColumnDataType, type ICatalogData, type IColumn } from '@/ui/dto';
import {
  IconSearch,
  IconCalendar,
  IconUpload,
  IconDelete,
  IconClose,
  IconComment,
  IconPlus,
} from '@/ui/assets/icons';

const columns: IColumn[] = [
  { id: 'n', label: 'Номер', viewable: true, data_type: ColumnDataType.STRING },
  { id: 'd', label: 'Срок', viewable: true, data_type: ColumnDataType.DEADLINE },
  { id: 'p', label: 'Приоритет', viewable: true, data_type: ColumnDataType.PRIORITY },
];
const mk = (i: number, n: string, d: string, p: string): ICatalogData => ({
  meta: { id: `r${i}`, sortIndex: i } as any,
  value: [
    { value: n, meta: { columnId: 'n' } as any },
    { value: d, meta: { columnId: 'd' } as any },
    { value: p, meta: { columnId: 'p' } as any },
  ],
});
const data = [mk(1, '100-1', '2026-12-01', 'high'), mk(2, '100-2', '2026-12-10', 'low')];

export default function UiCheck() {
  const [open, setOpen] = useState(false);
  const { showNotification } = useNotifications() as any;
  return (
    <div style={{ padding: 24, display: 'grid', gap: 16, maxWidth: 900 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button>Primary</Button>
        <Button kind="secondary">Secondary</Button>
        <Button kind="grey">Grey</Button>
        <Button leftSection={<IconPlus width={14} height={14} />}>Add</Button>
        <IconButton kind="grey"><IconSearch width={16} height={16} /></IconButton>
        <IconCalendar width={16} height={16} /><IconUpload width={16} height={16} />
        <IconDelete width={16} height={16} /><IconClose width={16} height={16} />
        <IconComment width={16} height={16} />
      </div>
      <Select data={['A', 'B']} label="Select" size="xs" />
      <MultiSelectCheckbox
        data={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]}
        label="Multi"
        labelVariant="filter" value={[]} onOptionSubmit={() => undefined}
        size="xs"
      />
      <DatePickerInput type="range" label="Period" size="xs" placeholder="Выберите период" />
      <div style={{ display: 'flex', gap: 8 }}>
        <Badge text="ok" color={BadgeColor.OK} />
        <TextLink onClick={() => undefined}>link</TextLink>
        <Tooltip label="tip"><span>hover</span></Tooltip>
        <Button kind="grey" onClick={() => setOpen(true)}>Open modal</Button>
        <Button kind="grey" onClick={() => showNotification?.({ message: 'hi' })}>Notify</Button>
      </div>
      <Tabs defaultValue="a">
        <Tabs.List><Tabs.Tab value="a">One</Tabs.Tab><Tabs.Tab value="b">Two</Tabs.Tab></Tabs.List>
      </Tabs>
      <Dropzone onDrop={() => undefined} />
      <Skeleton h={20} />
      <Table
        columns={columns}
        data={data}
        density="compact"
        emptyText="Нет строк"
        reorderRow={() => undefined}
        onUpdateItem={() => undefined}
        totalsRow={{ label: 'Итого', values: { n: '2' } }}
      />
      <Modal opened={open} onClose={() => setOpen(false)} title="Modal">body</Modal>
    </div>
  );
}
