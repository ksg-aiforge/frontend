import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { api } from '@/api';
import { proposalTotals, rowSum, rowVat } from '@/domain/proposal';
import {
  PRICE_MATCH,
  QTY_MATCH,
  formatPriceInput,
  parsePrice,
  parseQty,
  rowWithSku,
} from '@/domain/proposalInput';
import { ru } from '@/i18n/ru';
import type { ProposalRow } from '@/model/tender';
import { Button } from '@/ui/button';
import { DatePickerInput } from '@/ui/date-picker-input';
import { Loader } from '@/ui/loader';
import { TruncatedText } from '@/ui/truncated-text';
import { Select } from '@/ui/select';
import { Table } from '@/ui/table';
import { IconDelete } from '@/ui/assets/icons';
import { Hint } from '@/ui/hint';
import { IconButton } from '@/ui/icon-button';
import { formatAmount } from './format';
import { manualCheckText } from './manualCheck';
import { COLUMN_WIDTH, tableMinWidth } from './layout';
import type { ProposalController } from './useProposalDraft';
import classes from './proposal.module.css';

const p = ru.proposal;

/** Catalogue (mock Softline items), loaded once. */
export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: () => api.listCatalog(), staleTime: Infinity });
}

const SKU_MATCH = /^\S{0,24}$/;

/** Plain text of a read-only or empty cell; «—» when there is nothing (Dealmate's empty cell). */
const Plain = ({ text, right }: { text: string; right?: boolean }) =>
  text ? (
    // A value that does not fit its cell is cut with an ellipsis and shows in full in a tooltip (as in the list).
    <TruncatedText className={right ? classes.readonly : classes.name}>{text}</TruncatedText>
  ) : (
    <span className={classes.empty}>—</span>
  );

export function ProposalEditor({ ctl }: { ctl: ProposalController }) {
  const { draft, state, canSave, error, today } = ctl;
  const { data: loaded, isSuccess: catalogReady } = useCatalog();
  const catalog = useMemo(() => loaded ?? [], [loaded]);
  // Articles typed before the catalogue arrived: matched as soon as it does (until then the row keeps its name).
  const typedEarly = useRef(new Set<string>());
  const rowsRef = useRef(ctl.draft.rows);
  rowsRef.current = ctl.draft.rows;
  const locked = state === 'generating';
  const totals = proposalTotals(draft.rows);
  const systemRows = useMemo(
    () => new Map(ctl.tender.proposal.system.rows.map((r) => [r.id, r])),
    [ctl.tender.proposal.system.rows],
  );
  // «Edited»: differs from the system row; a row the user added counts when the field is not blank.
  const changed = (r: ProposalRow, field: 'sku' | 'qty' | 'priceRub') => {
    const sys = systemRows.get(r.id);
    return sys ? sys[field] !== r[field] : field === 'sku' ? r.sku !== '' : field === 'priceRub' ? r.priceRub !== 0 : r.qty !== 1;
  };

  useEffect(() => {
    if (!catalogReady || typedEarly.current.size === 0) return;
    const ids = [...typedEarly.current];
    typedEarly.current.clear();
    for (const id of ids) {
      const r = rowsRef.current.find((x) => x.id === id);
      if (!r) continue;
      const { id: _id, ...patch } = rowWithSku(r, r.sku, catalog);
      ctl.updateRow(id, patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogReady, catalog]);

  const columns = useMemo<ColumnDef<ProposalRow>[]>(
    () => [
      {
        id: 'sku',
        header: p.columns.sku,
        meta: {
          width: COLUMN_WIDTH.sku,
          edit: {
            label: p.columns.sku,
            match: SKU_MATCH,
            disabled: locked,
            value: (r: ProposalRow) => r.sku,
            // A known article fills the name and the price; an unknown one keeps the text (the name shows «—»).
            onCommit: (r: ProposalRow, text: string) => {
              // The same article in another letter case is the same article: the edited price stays.
              if (text.trim().toLowerCase() === r.sku.toLowerCase()) return;
              if (!catalogReady) {
                typedEarly.current.add(r.id);
                ctl.updateRow(r.id, { sku: text.trim() });
                return;
              }
              typedEarly.current.delete(r.id);
              const { id, ...patch } = rowWithSku(r, text, catalog);
              ctl.updateRow(id, patch);
            },
            edited: (r: ProposalRow) => changed(r, 'sku'),
          },
        },
        cell: ({ row }) => <Plain text={row.original.sku} />,
      },
      {
        id: 'name',
        header: p.columns.name,
        cell: ({ row }) => {
          // The mark comes from the system row, not from the editable copy.
          const note = manualCheckText(systemRows.get(row.original.id), row.original);
          return (
            <span className={classes.nameCell}>
              <Plain text={row.original.name} />
              {note !== null && (
                <Hint
                  label={note}
                  events={{ hover: true, focus: true, touch: true }}
                  target={
                    <span className={classes.manualCheck} role="note" tabIndex={0} aria-label={`${p.manualCheck}: ${note}`}>
                      {p.manualCheck}
                    </span>
                  }
                />
              )}
            </span>
          );
        },
      },
      {
        id: 'qty',
        header: p.columns.qty,
        meta: {
          width: COLUMN_WIDTH.qty,
          alignRight: true,
          edit: {
            label: p.columns.qty,
            match: QTY_MATCH,
            inputMode: 'numeric',
            alignRight: true,
            disabled: locked,
            value: (r: ProposalRow) => String(r.qty),
            onCommit: (r: ProposalRow, text: string) => {
              const typed = parseQty(text);
              const qty = typed;
              if (qty !== null && qty !== r.qty) ctl.updateRow(r.id, { qty });
            },
            edited: (r: ProposalRow) => changed(r, 'qty'),
          },
        },
        cell: ({ row }) => <Plain right text={String(row.original.qty)} />,
      },
      {
        id: 'price',
        header: p.columns.price,
        meta: {
          width: COLUMN_WIDTH.price,
          alignRight: true,
          edit: {
            label: p.columns.price,
            match: PRICE_MATCH,
            inputMode: 'decimal',
            alignRight: true,
            disabled: locked,
            value: (r: ProposalRow) => formatPriceInput(r.priceRub),
            onCommit: (r: ProposalRow, text: string) => {
              const typed = parsePrice(text);
              const priceRub = typed;
              if (priceRub !== null && priceRub !== r.priceRub) ctl.updateRow(r.id, { priceRub });
            },
            edited: (r: ProposalRow) => changed(r, 'priceRub'),
          },
        },
        cell: ({ row }) => <Plain right text={formatAmount(row.original.priceRub)} />,
      },
      {
        id: 'sum',
        header: p.columns.sum,
        meta: { width: COLUMN_WIDTH.sum, alignRight: true },
        cell: ({ row }) => <Plain right text={formatAmount(rowSum(row.original))} />,
      },
      {
        id: 'vat',
        header: p.vatHeader,
        meta: { width: COLUMN_WIDTH.vat, alignRight: true },
        cell: ({ row }) => <Plain right text={formatAmount(rowVat(row.original))} />,
      },
      {
        id: 'remove',
        header: '',
        meta: { width: COLUMN_WIDTH.remove, alignRight: true, actions: true },
        cell: ({ row }) => (
          // The same delete button and hint as the rows of the list (RowActions): the round danger IconButton.
          <Hint
            label={p.removeRow}
            target={
              <IconButton
                kind="danger"
                size="xs"
                aria-label={p.removeRow}
                disabled={locked}
                onClick={() => ctl.removeRow(row.original.id)}
              >
                <IconDelete width={16} height={16} />
              </IconButton>
            }
          />
        ),
      },
    ],
    // ctl.updateRow and ctl.removeRow are stable (useCallback); the catalogue arrives once.
    [catalog, catalogReady, ctl.updateRow, ctl.removeRow, locked, systemRows],
  );

  return (
    <div className={classes.editor} aria-busy={locked}>
      <div className={classes.tableWrap}>
        <Table<ProposalRow>
          columns={columns}
          data={draft.rows}
          getRowId={(r) => r.id}
          density="compact"
          minWidth={tableMinWidth()}
          reorderRow={locked ? undefined : ctl.moveRow}
          addRow={{ label: p.addRow, onClick: ctl.addRow, disabled: locked }}
          totalsRow={{
            label: p.total,
            labelColspan: 4,
            values: { sum: formatAmount(totals.totalRub), vat: formatAmount(totals.vatRub) },
          }}
          emptyText={p.empty}
        />
      </div>

      <div className={classes.terms}>
        <Select
          size="md"
          label={p.payment}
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
        {error && <span className={classes.error}>{error}</span>}
        {ctl.canRetryCheck && (
          <Button kind="secondary" size="sm" onClick={() => void ctl.retryCheck()}>
            Повторить проверку
          </Button>
        )}
      </div>
    </div>
  );
}
