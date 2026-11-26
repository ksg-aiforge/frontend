import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { api } from '@/api';
import { proposalTotals, rowSum, rowVat } from '@/domain/proposal';
import { ru } from '@/i18n/ru';
import type { CatalogItem, ProposalRow } from '@/model/tender';
import { Button } from '@/ui/button';
import { DatePickerInput } from '@/ui/date-picker-input';
import { Loader } from '@/ui/loader';
import { Select } from '@/ui/select';
import { Table, InputCell } from '@/ui/table';
import { Text } from '@/ui/text';
import { Tooltip } from '@/ui/tooltip';
import { IconDelete, IconPlus } from '@/ui/assets/icons';
import { IconButton } from '@/ui/icon-button';
import { formatAmount, formatVat } from './format';
import { rowWithCatalogItem, type ProposalController } from './useProposalDraft';
import classes from './proposal.module.css';

const p = ru.proposal;

/** Catalogue (mock Softline items), loaded once. */
export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: () => api.listCatalog(), staleTime: Infinity });
}

const parseNumber = (text: string): number | null => {
  const n = Number(text.replace(/\s/g, '').replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
};

/** Editable number: keeps what is typed, commits every valid value, restores the value on blur. */
export function NumberCell({
  value,
  onCommit,
  label,
  integer,
}: {
  value: number;
  onCommit: (n: number) => void;
  label: string;
  integer?: boolean;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText((t) => (parseNumber(t) === value ? t : String(value)));
  }, [value]);
  return (
    <InputCell
      autoFocus={false}
      className={classes.numInput}
      aria-label={label}
      inputMode={integer ? 'numeric' : 'decimal'}
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        const n = parseNumber(next);
        if (n !== null && (!integer || Number.isInteger(n))) onCommit(n);
      }}
      onBlur={() => setText(String(value))}
    />
  );
}

function SkuCell({
  row,
  catalog,
  onChoose,
}: {
  row: ProposalRow;
  catalog: CatalogItem[];
  onChoose: (item: CatalogItem) => void;
}) {
  const data = useMemo(() => {
    const items = catalog.some((c) => c.sku === row.sku) || !row.sku ? catalog : [{ sku: row.sku }, ...catalog];
    return items.map((c) => ({ value: c.sku, label: c.sku }));
  }, [catalog, row.sku]);
  const byValue = useMemo(() => new Map(catalog.map((c) => [c.sku, c])), [catalog]);
  return (
    <Select
      size="sm"
      searchable
      aria-label={p.columns.sku}
      styles={{ root: { width: '100%', minWidth: 0 } }}
      placeholder={p.skuPlaceholder}
      data={data}
      value={row.sku || null}
      nothingFoundMessage="—"
      comboboxProps={{ width: 360, position: 'bottom-start', withinPortal: true }}
      filter={({ options, search }) => {
        const q = search.trim().toLowerCase();
        return options.filter((o) => {
          if (!('value' in o)) return false;
          const c = byValue.get(o.value);
          return !q || o.value.toLowerCase().includes(q) || (c?.name.toLowerCase().includes(q) ?? false);
        });
      }}
      renderOption={({ option }) => (
        <div style={{ minWidth: 0 }}>
          <Text size="s" fw={500}>
            {option.value}
          </Text>
          <Text size="s" c="var(--mantine-color-ink-3)" overflowEllipsis>
            {byValue.get(option.value)?.name ?? ''}
          </Text>
        </div>
      )}
      onChange={(sku) => {
        const item = sku ? byValue.get(sku) : undefined;
        if (item) onChoose(item);
      }}
    />
  );
}

/** grip 22 + sku 96 + name (min 190) + qty 56 + price 92 + sum 100 + VAT 84 + delete 36. */
const TABLE_MIN_WIDTH = 22 + 96 + 190 + 56 + 92 + 100 + 84 + 36;

export function ProposalEditor({ ctl }: { ctl: ProposalController }) {
  const { draft, state, canSave, error, today } = ctl;
  const { data: catalog = [] } = useCatalog();
  const locked = state === 'generating';
  const totals = proposalTotals(draft.rows);
  const allExempt = draft.rows.length > 0 && draft.rows.every((r) => r.vatRate === 0);

  const columns = useMemo<ColumnDef<ProposalRow>[]>(
    () => [
      {
        id: 'sku',
        header: p.columns.sku,
        meta: { width: 96 },
        cell: ({ row }) => (
          <SkuCell
            row={row.original}
            catalog={catalog}
            onChoose={(item) => ctl.updateRow(row.original.id, rowWithCatalogItem(row.original, item))}
          />
        ),
      },
      {
        id: 'name',
        header: p.columns.name,
        cell: ({ row }) => (
          <Tooltip label={row.original.name} disabled={!row.original.name} multiline maw={360}>
            <span className={classes.name}>{row.original.name}</span>
          </Tooltip>
        ),
      },
      {
        id: 'qty',
        header: p.columns.qty,
        meta: { width: 56, alignRight: true },
        cell: ({ row }) => (
          <NumberCell
            integer
            label={p.columns.qty}
            value={row.original.qty}
            onCommit={(qty) => ctl.updateRow(row.original.id, { qty })}
          />
        ),
      },
      {
        id: 'price',
        header: p.columns.price,
        meta: { width: 92, alignRight: true },
        cell: ({ row }) => (
          <NumberCell
            label={p.columns.price}
            value={row.original.priceRub}
            onCommit={(priceRub) => ctl.updateRow(row.original.id, { priceRub })}
          />
        ),
      },
      {
        id: 'sum',
        header: p.columns.sum,
        meta: { width: 100, alignRight: true },
        cell: ({ row }) => <span className={classes.readonly}>{formatAmount(rowSum(row.original))}</span>,
      },
      {
        id: 'vat',
        header: p.columns.vat,
        meta: { width: 84, alignRight: true },
        cell: ({ row }) => (
          <span className={classes.readonly}>{formatVat(row.original.vatRate, rowVat(row.original))}</span>
        ),
      },
      {
        id: 'remove',
        header: '',
        meta: { width: 36, alignRight: true },
        cell: ({ row }) => (
          <IconButton
            kind="glassy"
            size="xs"
            aria-label={p.removeRow}
            disabled={locked}
            onClick={() => ctl.removeRow(row.original.id)}
          >
            <IconDelete width={16} height={16} />
          </IconButton>
        ),
      },
    ],
    // ctl.updateRow and ctl.removeRow are stable (useCallback); the catalogue arrives once.
    [catalog, ctl.updateRow, ctl.removeRow, locked],
  );

  return (
    <div className={classes.editor} aria-busy={locked}>
      <div className={classes.tableWrap}>
        <Table<ProposalRow>
          columns={columns}
          data={draft.rows}
          getRowId={(r) => r.id}
          minWidth={TABLE_MIN_WIDTH}
          reorderRow={locked ? undefined : ctl.moveRow}
          totalsRow={{
            label: p.total,
            labelColspan: 4,
            values: { sum: formatAmount(totals.totalRub), vat: allExempt ? p.noVat : formatAmount(totals.vatRub) },
          }}
          emptyText={p.empty}
        />
      </div>
      <Button
        kind="grey"
        size="xs"
        className={classes.addRow}
        leftSection={<IconPlus width={14} height={14} />}
        disabled={locked}
        onClick={ctl.addRow}
      >
        {p.addRow}
      </Button>

      <div className={classes.terms}>
        <Select
          size="md"
          label={p.payment}
          labelVariant="caption"
          data={[
            { value: 'prepay', label: p.paymentOptions.prepay },
            { value: 'postpay', label: p.paymentOptions.postpay },
          ]}
          value={draft.payment}
          disabled={locked}
          onChange={(v) => ctl.setPayment(v === 'prepay' || v === 'postpay' ? v : null)}
        />
        <DatePickerInput
          size="md"
          label={p.deliveryDate}
          labelVariant="caption"
          placeholder={p.datePlaceholder}
          valueFormat="DD.MM.YYYY"
          value={draft.deliveryDate}
          minDate={today}
          disabled={locked}
          onChange={(v) => ctl.setDeliveryDate((v as string | null) || null)}
        />
        <DatePickerInput
          size="md"
          label={p.validUntil}
          labelVariant="caption"
          placeholder={p.datePlaceholder}
          valueFormat="DD.MM.YYYY"
          value={draft.validUntil}
          minDate={today}
          disabled={locked}
          onChange={(v) => ctl.setValidUntil((v as string | null) || null)}
        />
      </div>

      <div className={classes.saveArea} aria-live="polite">
        {state === 'generating' ? (
          <div className={classes.status}>
            <Loader size={20} />
            <span>{p.generating}</span>
          </div>
        ) : state === 'saved' ? (
          <div className={classes.status}>
            <span>{p.saved}</span>
          </div>
        ) : (
          <Button kind="primary" size="md" disabled={!canSave} onClick={() => void ctl.save()}>
            {p.save}
          </Button>
        )}
        {error && <span className={classes.error}>{p.saveError}</span>}
      </div>
    </div>
  );
}
