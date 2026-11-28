import { useEffect, useRef, useState } from 'react';
import { useDebouncedCallback } from '@mantine/hooks';
import type { Filters } from '@/domain/filters';
import { ru, SOURCE_LABEL, STATUS_LABEL, VENDOR_LABEL } from '@/i18n/ru';
import { SOURCES, STATUSES, VENDORS, type Source, type TenderStatus, type Vendor } from '@/model/tender';
import { IconCalendar, IconSearch } from '@/ui/assets/icons';
import { DatePickerInput } from '@/ui/date-picker-input';
import { Checkbox } from '@/ui/checkbox';
import { Input } from '@/ui/input';
import { MultiSelectCheckbox, type IOption } from '@/ui/multi-select-checkbox';
import classes from './list-filters.module.css';

const f = ru.list.filters;

const options = <K extends string>(keys: readonly K[], labels: Record<K, string>): IOption[] =>
  keys.map((k) => ({ value: k, label: labels[k] }));

const SCORE_OPTIONS: IOption[] = [
  ...[5, 4, 3, 2, 1, 0].map((n) => ({ value: String(n), label: String(n) })),
  { value: 'none', label: ru.list.scoreNoneOption },
];

const list = <T extends string>(v: string[]): T[] | undefined => (v.length ? (v as T[]) : undefined);
const amount = (v: string): number | undefined => (v === '' ? undefined : Number(v));

type Props = { value: Filters; onChange: (f: Filters) => void };

/**
 * Filter row (pattern of Dealmate `TableFilter`): a search icon button that expands into an input over the row, then
 * the filters in one row. An empty multi-select reads «Все». The state lives in the URL (urlState.ts), not here.
 */
export function ListFilters({ value, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch });

  // Uncontrolled inputs (as in Dealmate) are remounted when the filters are reset from outside.
  const [key, setKey] = useState(0);
  const searchOnly = !value.text;
  const noDeadline = !value.deadlineFrom && !value.deadlineTo;

  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchOverlayRef = useRef<HTMLDivElement>(null);
  const focusButtonAfterClose = useRef(false);
  const hasSearchValue = !!value.text;
  const datesRef = useRef(noDeadline);
  datesRef.current = noDeadline;

  // A reset clears the value outside the input: remount it so the field shows the cleared state.
  useEffect(() => {
    if (searchOnly && searchInputRef.current?.value) setKey((k) => k + 1);
  }, [searchOnly]);
  useEffect(() => {
    if (noDeadline) setKey((k) => k + 1);
  }, [noDeadline]);

  const updateText = useDebouncedCallback((text: string) => onChange({ ...value, text: text.trim() ? text : undefined }), 200);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
    else if (focusButtonAfterClose.current) {
      focusButtonAfterClose.current = false;
      searchButtonRef.current?.focus();
    }
  }, [searchOpen]);

  const closeSearch = (returnFocus: boolean) => {
    focusButtonAfterClose.current = returnFocus;
    setSearchOpen(false);
  };

  // An empty field collapses on a press outside it (one onBlur is not enough: after a clear the field remounts without focus).
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (searchOverlayRef.current?.contains(e.target as Node)) return;
      if (!searchInputRef.current?.value) {
        focusButtonAfterClose.current = false;
        setSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [searchOpen]);

  return (
    <div className={classes.row}>
      <button
        ref={searchButtonRef}
        type="button"
        className={classes.searchButton}
        aria-label={f.searchOpen}
        aria-expanded={searchOpen}
        data-filled={hasSearchValue || undefined}
        onClick={() => setSearchOpen(true)}
      >
        <IconSearch width={15} height={15} stroke={1.7} />
      </button>
      <div className={classes.field}>
        <MultiSelectCheckbox
          size="xs"
          labelVariant="filter"
          label={f.source}
          data={options(SOURCES, SOURCE_LABEL)}
          value={value.source ?? []}
          onOptionSubmit={(v) => set({ source: list<Source>(v) })}
        />
      </div>
      <div className={classes.field}>
        <MultiSelectCheckbox
          size="xs"
          labelVariant="filter"
          label={f.status}
          data={options(STATUSES, STATUS_LABEL)}
          value={value.status ?? []}
          onOptionSubmit={(v) => set({ status: list<TenderStatus>(v) })}
        />
      </div>
      <div className={classes.fieldNarrow}>
        <MultiSelectCheckbox
          size="xs"
          labelVariant="filter"
          label={f.score}
          data={SCORE_OPTIONS}
          value={(value.score ?? []).map(String)}
          onOptionSubmit={(v) =>
            set({ score: v.length ? v.map((x) => (x === 'none' ? 'none' : (Number(x) as 0 | 1 | 2 | 3 | 4 | 5))) : undefined })
          }
        />
      </div>
      <div className={classes.field}>
        <MultiSelectCheckbox
          size="xs"
          labelVariant="filter"
          label={f.vendor}
          searchable
          searchPlaceholder={f.vendorSearch}
          nothingFoundMessage={f.vendorNothing}
          data={options(VENDORS, VENDOR_LABEL)}
          value={value.vendor ?? []}
          onOptionSubmit={(v) => set({ vendor: list<Vendor>(v) })}
        />
      </div>
      <div className={classes.fieldDate}>
        <DatePickerInput
          key={`deadline-${key}`}
          size="xs"
          type="range"
          clearable
          labelVariant="filter"
          valueFormat="DD.MM.YYYY"
          label={f.deadline}
          rightSection={noDeadline && <IconCalendar />}
          placeholder={f.deadlinePlaceholder}
          allowSingleDateInRange
          defaultValue={[value.deadlineFrom?.slice(0, 10) ?? null, value.deadlineTo?.slice(0, 10) ?? null] as [string | null, string | null]}
          onChange={(dates) => {
            const [from, to] = dates as [string | null, string | null];
            // One date picked: wait for the second.
            if (!!from !== !!to) return;
            set({ deadlineFrom: from ?? undefined, deadlineTo: to ?? undefined });
          }}
        />
      </div>
      <div className={classes.fieldNarrow}>
        <Input
          size="xs"
          labelVariant="filter"
          label={f.nmcMin}
          inputMode="numeric"
          match="^\d{0,12}$"
          clearable
          withErrorText={false}
          value={value.nmcMin === undefined ? '' : String(value.nmcMin)}
          onChange={(v) => set({ nmcMin: amount(v) })}
        />
      </div>
      <div className={classes.fieldNarrow}>
        <Input
          size="xs"
          labelVariant="filter"
          label={f.nmcMax}
          inputMode="numeric"
          match="^\d{0,12}$"
          clearable
          withErrorText={false}
          value={value.nmcMax === undefined ? '' : String(value.nmcMax)}
          onChange={(v) => set({ nmcMax: amount(v) })}
        />
      </div>
      <div className={classes.archive}>
        <Checkbox
          size="sm"
          label={f.includeUnmatchedProducts}
          checked={!!value.includeUnmatchedProducts}
          onChange={(e) => set({ includeUnmatchedProducts: e.currentTarget.checked ? true : undefined })}
        />
      </div>
      <div className={classes.archive}>
        <Checkbox
          size="sm"
          label={f.includeUnconfirmedSoftware}
          checked={!!value.includeUnconfirmedSoftware}
          onChange={(e) => set({ includeUnconfirmedSoftware: e.currentTarget.checked ? true : undefined })}
        />
      </div>
      <div className={classes.archive}>
        <Checkbox
          size="sm"
          label={f.archive}
          checked={!!value.includeArchived}
          onChange={(e) => set({ includeArchived: e.currentTarget.checked ? true : undefined })}
        />
      </div>
      {searchOpen && (
        <div ref={searchOverlayRef} className={classes.searchOverlay}>
          <Input
            key={`text-${key}`}
            ref={searchInputRef}
            className={classes.searchInput}
            defaultValue={value.text ?? ''}
            size="xs"
            placeholder={f.searchPlaceholder}
            aria-label={f.searchPlaceholder}
            clearable
            withErrorText={false}
            onChange={updateText}
            onBlur={(e) => {
              if (!e.currentTarget.value) closeSearch(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                // The value stays in the filter; the button shows the indicator.
                closeSearch(true);
              }
            }}
          />
          <button
            type="button"
            className={classes.searchButton}
            aria-label={f.searchClose}
            aria-expanded
            // Without focus loss: otherwise blur closes and click reopens.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => closeSearch(true)}
          >
            <IconSearch width={15} height={15} stroke={1.7} />
          </button>
        </div>
      )}
    </div>
  );
}
