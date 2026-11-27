import { formatMsk, formatMskShort } from '@/domain/format';
import { urgencyOf } from '@/domain/urgency';
import { ru } from '@/i18n/ru';
import cellClasses from '@/ui/table/cell.module.css';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS } from '@/ui/truncated-text';

type Props = { deadlineAt: string; verified: boolean; mayExtend: boolean; now: Date };

/**
 * Time left («5 ч», «3 дн.», «−2 дн.») and its tone as in Dealmate's DeadlineCell:
 * expired or ≤ 24 h is red (late), ≤ 4 days amber (soon), later green (ok).
 */
export function deadlineLeft(deadlineAt: string, now: Date) {
  const u = urgencyOf(deadlineAt, now);
  const text =
    u.level === 'expired'
      ? ru.list.daysOverdue(-u.daysLeft)
      : u.level === 'burning'
        ? ru.list.hoursShort(Math.max(1, Math.ceil(u.hoursLeft)))
        : ru.list.daysShort(u.daysLeft);
  const tone = u.level === 'expired' || u.level === 'burning' ? 'late' : u.level === 'warning' ? 'soon' : 'ok';
  return { text, tone, level: u.level } as const;
}

/** «Срок подачи»: МСК date and the time left under it. */
export function DeadlineCell({ deadlineAt, verified, mayExtend, now }: Props) {
  const { text: left, tone, level } = deadlineLeft(deadlineAt, now);
  const date = formatMskShort(deadlineAt);
  const full = formatMsk(deadlineAt, verified);
  return (
    <Tooltip {...CELL_TOOLTIP_PROPS} label={mayExtend ? `${full}. ${ru.list.mayExtend}` : full}>
      <span className={cellClasses.dateCell} data-testid="deadline-cell" data-urgency={level}>
        <span className={cellClasses.deadlineDate} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {date}
        </span>
        <span className={cellClasses.dateDay} data-tone={tone}>
          {left}
        </span>
      </span>
    </Tooltip>
  );
}
