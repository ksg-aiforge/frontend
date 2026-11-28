import { useEffect, useRef, useState } from 'react';
import { VisuallyHidden } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import cellClasses from '@/ui/table/cell.module.css';
import { IconButton } from '@/ui/icon-button';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS } from '@/ui/truncated-text';
import { ru, SOURCE_LABEL } from '@/i18n/ru';
import type { Source } from '@/model/tender';
import classes from './list.module.css';

type Props = {
  /** The sources that failed to answer (all loaded pages combined); empty when none did. */
  failed: Source[];
  /** Called after the notice was closed (the close button is gone: the page puts the focus somewhere sensible). */
  onDismiss?: () => void;
};

/**
 * The warn tag of the list header: some sources did not answer, the list may be incomplete. The names come first and the
 * tag shrinks with an ellipsis; the tooltip and the screen-reader text carry the whole sentence. The small cross dismisses it.
 *
 * The dismissal is plain state of this component (back on reload / new mount, never persisted). It is dropped only when
 * a different, non-empty set of failed sources appears: an empty set in between (a refetch after a filter or a sort change)
 * keeps it. The component stays mounted for that reason and renders nothing while hidden.
 */
export function SourcesFailedNotice({ failed, onDismiss }: Props) {
  const key = [...new Set(failed)].sort().join(',');
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const lastKey = useRef('');
  useEffect(() => {
    if (key && key !== lastKey.current) {
      lastKey.current = key;
      setDismissedKey(null);
    }
  }, [key]);
  if (!key || dismissedKey === key) return null;
  const names = [...new Set(failed)].sort().map((s) => SOURCE_LABEL[s]).join(', ');
  const full = ru.list.sourcesFailed(names);
  return (
    <Tooltip {...CELL_TOOLTIP_PROPS} label={full}>
      <div className={`${cellClasses.priority} ${classes.notice}`} data-priority="medium">
        <span role="status" className={classes.noticeText}>
          <VisuallyHidden>{full}</VisuallyHidden>
          <span aria-hidden="true" className={classes.noticeShort}>
            {ru.list.sourcesFailedShort(names)}
          </span>
        </span>
        <IconButton
          kind="glassy"
          size="xs"
          aria-label={ru.list.sourcesFailedClose}
          onClick={() => {
            setDismissedKey(key);
            onDismiss?.();
          }}
          className={classes.noticeClose}
        >
          <IconX size={12} stroke={1.8} />
        </IconButton>
      </div>
    </Tooltip>
  );
}
