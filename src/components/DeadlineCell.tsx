import { urgencyOf } from '@/domain/urgency';
import { formatMsk } from '@/domain/format';
import { ru } from '@/i18n/ru';
import classes from './components.module.css';

type Props = { deadlineAt: string; verified: boolean; mayExtend: boolean; now: Date };

export function DeadlineCell({ deadlineAt, verified, mayExtend, now }: Props) {
  const u = urgencyOf(deadlineAt, now);
  const left =
    u.level === 'expired'
      ? ru.list.daysOverdue(-u.daysLeft)
      : u.level === 'burning'
        ? ru.list.hoursShort(Math.max(1, Math.ceil(u.hoursLeft)))
        : ru.list.daysShort(u.daysLeft);
  return (
    <div className={classes.deadline} data-testid="deadline-cell" data-urgency={u.level}>
      <div className={classes.date} title={formatMsk(deadlineAt, verified)}>
        {formatMsk(deadlineAt, verified)}
      </div>
      <div className={classes.left}>{left}</div>
      {mayExtend && <div className={classes.note}>{ru.list.mayExtend}</div>}
    </div>
  );
}
