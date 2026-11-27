import { useCallback, useRef, useState } from 'react';
import { modals } from '@mantine/modals';
import { CURRENT_USER } from '@/domain/author';
import { useStatus } from '@/hooks/useTender';
import { ru } from '@/i18n/ru';
import type { TenderStatus } from '@/model/tender';
import { Text } from '@/ui/text';
import { StatusChange } from './StatusChange';
import classes from './status-change.module.css';
import { useMutationError } from '@/hooks/useMutationError';

export type StatusChangeRequest = { id: string; from: TenderStatus; to: TenderStatus };

/**
 * The one way a person changes a tender's status (the list's select and the card header's select both call it):
 * a Dealmate comment modal with «Статус изменится: X → Y» and an optional comment. Cancel changes nothing.
 * Save is optimistic: `pending` holds the new status at once; a failure drops it (the select shows the old value
 * again), says so in a notification and creates no feed entry.
 */
export function useStatusChangeDialog() {
  const mutation = useStatus();
  const showMutationError = useMutationError();
  const [pending, setPending] = useState<Record<string, TenderStatus>>({});
  const busy = useRef(new Set<string>());
  const mutate = useRef(mutation.mutateAsync);
  mutate.current = mutation.mutateAsync;
  const notifyMutation = useRef(showMutationError);
  notifyMutation.current = showMutationError;

  const request = useCallback(({ id, from, to }: StatusChangeRequest) => {
    if (from === to || busy.current.has(id)) return;
    const s = ru.statusDialog;
    modals.openContextModal({
      modal: 'commentModal',
      centered: true,
      title: s.title,
      innerProps: {
        lead: (
          <div className={classes.lead}>
            <Text>{s.willChange}</Text>
            <StatusChange from={from} to={to} />
          </div>
        ),
        label: s.comment,
        placeholder: s.placeholder,
        saveLabel: s.save,
        cancelLabel: s.cancel,
        onSave: async (comment: string) => {
          busy.current.add(id);
          setPending((p) => ({ ...p, [id]: to }));
          try {
            await mutate.current({ id, status: to, comment: comment.trim(), author: CURRENT_USER, expectedStatus: from });
          } catch (error) {
            notifyMutation.current(error, s.failed, id);
            throw error;
          } finally {
            busy.current.delete(id);
            setPending((p) => {
              const { [id]: _done, ...rest } = p;
              return rest;
            });
          }
        },
      },
    });
  }, []);

  return { pending, request };
}
