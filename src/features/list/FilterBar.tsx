import { MultiSelect, NumberInput, TextInput } from '@mantine/core';
import type { Filters } from '@/domain/filters';
import { ru, SOURCE_LABEL, STATUS_LABEL, VENDOR_LABEL } from '@/i18n/ru';
import { SOURCES, STATUSES, VENDORS, type Source, type TenderStatus, type Vendor } from '@/model/tender';
import classes from './list.module.css';

type Props = { value: Filters; onChange: (f: Filters) => void };

const options = <K extends string>(keys: readonly K[], labels: Record<K, string>) =>
  keys.map((k) => ({ value: k, label: labels[k] }));

const num = (v: string | number): number | undefined => (v === '' ? undefined : Number(v));

export function FilterBar({ value, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });
  const f = ru.list.filters;
  return (
    <div className={classes.filterBar}>
      <TextInput
        placeholder={f.text}
        aria-label={f.text}
        value={value.text ?? ''}
        onChange={(e) => set({ text: e.currentTarget.value || undefined })}
        style={{ flex: '1 1 220px', minWidth: 180 }}
      />
      <MultiSelect
        placeholder={f.source}
        aria-label={f.source}
        data={options(SOURCES, SOURCE_LABEL)}
        value={value.source ?? []}
        onChange={(v) => set({ source: v.length ? (v as Source[]) : undefined })}
        clearable
        style={{ flex: '0 1 140px', minWidth: 110 }}
      />
      <MultiSelect
        placeholder={f.status}
        aria-label={f.status}
        data={options(STATUSES, STATUS_LABEL)}
        value={value.status ?? []}
        onChange={(v) => set({ status: v.length ? (v as TenderStatus[]) : undefined })}
        clearable
        style={{ flex: '0 1 140px', minWidth: 110 }}
      />
      <TextInput
        type="date"
        aria-label={f.deadlineFrom}
        title={f.deadlineFrom}
        value={value.deadlineFrom ?? ''}
        onChange={(e) => set({ deadlineFrom: e.currentTarget.value || undefined })}
        style={{ flex: '0 0 130px' }}
      />
      <TextInput
        type="date"
        aria-label={f.deadlineTo}
        title={f.deadlineTo}
        value={value.deadlineTo ?? ''}
        onChange={(e) => set({ deadlineTo: e.currentTarget.value || undefined })}
        style={{ flex: '0 0 130px' }}
      />
      <NumberInput
        placeholder={f.nmcMin}
        aria-label={f.nmcMin}
        hideControls
        min={0}
        thousandSeparator=" "
        value={value.nmcMin ?? ''}
        onChange={(v) => set({ nmcMin: num(v) })}
        style={{ flex: '0 0 100px' }}
      />
      <NumberInput
        placeholder={f.nmcMax}
        aria-label={f.nmcMax}
        hideControls
        min={0}
        thousandSeparator=" "
        value={value.nmcMax ?? ''}
        onChange={(v) => set({ nmcMax: num(v) })}
        style={{ flex: '0 0 100px' }}
      />
      <MultiSelect
        placeholder={f.vendor}
        aria-label={f.vendor}
        data={options(VENDORS, VENDOR_LABEL)}
        value={value.vendor ?? []}
        onChange={(v) => set({ vendor: v.length ? (v as Vendor[]) : undefined })}
        clearable
        style={{ flex: '0 1 140px', minWidth: 110 }}
      />
    </div>
  );
}
