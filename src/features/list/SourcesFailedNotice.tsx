import { IconX } from '@tabler/icons-react';
import cellClasses from '@/ui/table/cell.module.css';
import { IconButton } from '@/ui/icon-button';
import { TruncatedText } from '@/ui/truncated-text';
import { ru } from '@/i18n/ru';
import classes from './list.module.css';

/**
 * The warn tag of the list header: some sources did not answer, the list may be incomplete. One line with an ellipsis
 * (the tooltip has the full text) and the small cross of Dealmate's modal that dismisses it.
 */
export function SourcesFailedNotice({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div role="alert" className={`${cellClasses.priority} ${classes.notice}`} data-priority="medium">
      <TruncatedText className={classes.noticeText} label={text}>
        {text}
      </TruncatedText>
      <IconButton kind="grey" size="xs" aria-label={ru.list.sourcesFailedClose} onClick={onClose} className={classes.noticeClose}>
        <IconX size={12} stroke={1.8} />
      </IconButton>
    </div>
  );
}
