import { useState } from 'react';
import { isTerminalStatus, statusOptions } from '@/domain/status';
import { useStatus } from '@/hooks/useTender';
import { STATUS_LABEL } from '@/i18n/ru';
import type { TenderStatus } from '@/model/tender';
import { useNotifications } from '@/ui/notification';
import { Select } from '@/ui/select';
import { cardText } from './strings';

/**
 * Status dropdown of the card header: the current status first, then the allowed transitions.
 * Optimistic: the chosen status shows at once; on an API failure it rolls back and a notification appears.
 */
export function StatusSelect({ tenderId, status, hasQuote = true }: { tenderId: string; status: TenderStatus; hasQuote?: boolean }) {
  const mutation = useStatus();
  const { showNotification } = useNotifications();
  const [pending, setPending] = useState<TenderStatus | null>(null);
  const options = statusOptions(status, hasQuote);
  const readOnly = isTerminalStatus(status) || options.length <= 1;

  const onChange = (value: string | null) => {
    const next = options.find((s) => s === value);
    if (!next || next === status || mutation.isLoading) return;
    setPending(next);
    mutation.mutate(
      { id: tenderId, status: next },
      {
        onSuccess: () => setPending(null),
        onError: () => {
          setPending(null);
          showNotification({ type: 'error', message: cardText.statusError });
        },
      },
    );
  };

  return (
    <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Select
        aria-label={cardText.status}
        size="sm"
        w={170}
        data={options.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
        value={pending ?? status}
        onChange={onChange}
        disabled={readOnly}
        withErrorText={false}
        styles={{ input: { height: 36, minHeight: 36, fontSize: 13.5, paddingInlineEnd: 28 } }}
      />
    </div>
  );
}
