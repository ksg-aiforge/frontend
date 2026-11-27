import { isTerminalStatus, statusOptions } from '@/domain/status';
import { useStatusChangeDialog } from '@/features/status/useStatusChangeDialog';
import { STATUS_LABEL } from '@/i18n/ru';
import type { TenderStatus } from '@/model/tender';
import { Select } from '@/ui/select';
import { cardText } from './strings';

/**
 * Status dropdown of the card header: the current status first, then the allowed transitions.
 * A choice opens the status dialog (shared with the list); nothing changes until it is saved.
 */
export function StatusSelect({ tenderId, status, hasQuote = true }: { tenderId: string; status: TenderStatus; hasQuote?: boolean }) {
  const dialog = useStatusChangeDialog();
  const options = statusOptions(status, hasQuote);
  const readOnly = isTerminalStatus(status) || options.length <= 1;
  // While a change is being saved the select is locked: a second choice would be dropped silently.
  const saving = tenderId in dialog.pending;
  const shown = dialog.pending[tenderId] ?? status;

  const onChange = (value: string | null) => {
    const next = options.find((s) => s === value);
    if (!next || next === status || saving) return;
    dialog.request({ id: tenderId, from: status, to: next });
  };

  return (
    <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Select
        aria-label={cardText.status}
        size="sm"
        w={170}
        data={options.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
        value={shown}
        allowDeselect={false}
        onChange={onChange}
        disabled={readOnly || saving}
        withErrorText={false}
        styles={{ input: { height: 36, minHeight: 36, fontSize: 13.5, paddingInlineEnd: 28 } }}
      />
    </div>
  );
}
