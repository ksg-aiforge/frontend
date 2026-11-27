import { isStatusEditable, statusOptions } from '@/domain/status';
import { ru, STATUS_LABEL } from '@/i18n/ru';
import type { TenderStatus, TenderSummary } from '@/model/tender';
import { CommentsButton } from '@/ui/comments-drawer';
import { Select } from '@/ui/select';
import { TruncatedText } from '@/ui/truncated-text';
import classes from './list.module.css';

type Props = {
  tender: TenderSummary;
  /** Status shown right now (the optimistic value while a change is in flight). */
  status: TenderStatus;
  commentsOpen: boolean;
  /** A change of this row is being saved: the select is locked. */
  saving?: boolean;
  onStatusChange: (id: string, status: TenderStatus, from: TenderStatus) => void;
  onToggleComments: (id: string) => void;
};

/** «Статус»: a status dropdown (read-only for final and system-set statuses) and the comments button with the count. */
export function StatusCell({ tender, status, commentsOpen, saving = false, onStatusChange, onToggleComments }: Props) {
  const label = ru.list.statusAria(tender.title);
  const hasQuote = tender.offerRub !== null;
  return (
    // The Select dropdown is a portal, but React still bubbles its events through this wrapper: none reach the row.
    <div className={classes.statusCell} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      {!isStatusEditable(status, hasQuote) ? (
        // Final (won, lost) and system-set (processing) statuses are read-only.
        <TruncatedText className={classes.statusText} data-testid="status-readonly">
          {STATUS_LABEL[status]}
        </TruncatedText>
      ) : (
        <Select
          className={classes.statusSelect}
          size="xs"
          aria-label={label}
          data={statusOptions(status, hasQuote).map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
          value={status}
          allowDeselect={false}
          disabled={saving}
          onChange={(v) => {
            if (v && v !== status) onStatusChange(tender.id, v as TenderStatus, status);
          }}
        />
      )}
      <CommentsButton count={tender.commentsCount} label={ru.comments.openLabel(tender.commentsCount)} active={commentsOpen} onClick={() => onToggleComments(tender.id)} />
    </div>
  );
}
