import { useState } from 'react';
import { modals } from '@mantine/modals';
import { isMockApi } from '@/api';
import { CURRENT_USER } from '@/domain/author';
import { formatMsk } from '@/domain/format';
import { useDeleteComment, useUpdateComment } from '@/hooks/useTender';
import { ru, STATUS_LABEL } from '@/i18n/ru';
import type { FeedEntry } from '@/model/tender';
import { Button } from '@/ui/button';
import { TextArea } from '@/ui/text-area';
import { TextLink } from '@/ui/text-link';
import { StatusChange } from '@/features/status/StatusChange';
import classes from './comment-thread.module.css';
import { useMutationError } from '@/hooks/useMutationError';

/**
 * One entry of the feed: date-time, author, the status chips (status change), the text, and the Dealmate text links
 * «Изменить» / «Удалить» for the current user's own entries. A status change can be edited but never deleted (audit trail).
 */
export function FeedEntryItem({ tenderId, entry }: { tenderId: string; entry: FeedEntry }) {
  const c = ru.comments;
  const update = useUpdateComment();
  const remove = useDeleteComment();
  const showMutationError = useMutationError();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.text);
  const canEdit = entry.authorName === CURRENT_USER && (isMockApi || entry.kind === 'status_change');
  const isStatus = entry.kind === 'status_change' && entry.fromStatus && entry.toStatus;
  // A comment cannot be emptied (delete it instead); the comment of a status change can.
  const canSave = entry.kind === 'status_change' || draft.trim().length > 0;

  const startEdit = () => {
    setDraft(entry.text);
    setEditing(true);
  };
  const save = () => {
    if (!canSave || update.isLoading) return;
    update.mutate(
      { id: tenderId, commentId: entry.id, text: draft.trim() },
      {
        onSuccess: () => setEditing(false),
        onError: (error) => showMutationError(error, c.saveFailed, tenderId),
      },
    );
  };
  const askDelete = () =>
    modals.openContextModal({
      modal: 'confirmationModal',
      title: c.delete.title,
      centered: true,
      innerProps: {
        message: c.delete.text,
        confirmLabel: c.delete.confirm,
        cancelLabel: c.delete.cancel,
        confirmKind: 'danger',
        onConfirm: async () => {
          try {
            await remove.mutateAsync({ id: tenderId, commentId: entry.id });
          } catch (e) {
            showMutationError(e, c.deleteFailed, tenderId);
            throw e;
          }
        },
      },
    });

  return (
    <div className={classes.message} data-testid="feed-entry" data-kind={entry.kind}>
      <div className={classes.head}>
        <div className={classes.meta}>
          <span>{formatMsk(entry.createdAt, true)}</span>
          <span className={classes.author}>{entry.authorName}</span>
          {entry.editedAt && <span className={classes.edited}>{c.edited}</span>}
        </div>
        {canEdit && !editing && (
          <div className={classes.links}>
            <TextLink component="button" type="button" onClick={startEdit}>
              {c.edit}
            </TextLink>
            {entry.kind === 'comment' && (
              <TextLink component="button" type="button" c="danger.5" onClick={askDelete}>
                {c.remove}
              </TextLink>
            )}
          </div>
        )}
      </div>
      {isStatus && (
        <div role="group" aria-label={c.statusChanged(entry.authorName, STATUS_LABEL[entry.fromStatus!], STATUS_LABEL[entry.toStatus!])}>
          <StatusChange from={entry.fromStatus!} to={entry.toStatus!} />
        </div>
      )}
      {editing ? (
        <div className={classes.edit}>
          <TextArea aria-label={c.editLabel} value={draft} onChange={setDraft} autosize minRows={2} maxRows={8} size="sm" autoFocus />
          <div className={classes.editButtons}>
            <Button kind="secondary" size="sm" onClick={() => setEditing(false)} disabled={update.isLoading}>
              {c.cancel}
            </Button>
            <Button size="sm" onClick={save} disabled={!canSave} loading={update.isLoading}>
              {c.save}
            </Button>
          </div>
        </div>
      ) : (
        // Text node: comment text is never interpreted as HTML.
        entry.text && <div className={classes.text}>{entry.text}</div>
      )}
    </div>
  );
}
