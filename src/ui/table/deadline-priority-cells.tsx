// Dealmate: SELECTION_PRIORITIES from @dealmate/dto (libs/dto/src/interfaces/column.interface.ts).
export const SELECTION_PRIORITIES = [
  { value: 'estimate', label: 'Оценка' },
  { value: 'high', label: 'Высокий' },
  { value: 'medium', label: 'Средний' },
  { value: 'low', label: 'Низкий' },
] as const;

import classes from './cell.module.css';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Срок «поджимает» (оранжевый), если до него от 0 до стольких дней; позже — зелёный, просрочен — красный. */
const SOON_DAYS = 5;

// «YYYY-MM-DD» → локальная полночь (без сдвига часового пояса).
const parseDay = (value: string) => {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Срок: дата и под ней «N дн.»: просрочен («−N дн.») — красным, 0–5 дней — оранжевым, дальше — зелёным. */
export const DeadlineCell = ({ value }: { value: string }) => {
  const deadline = parseDay(value);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((deadline.getTime() - today.getTime()) / DAY_MS);
  const [y, m, d] = value.slice(0, 10).split('-');

  return (
    <span className={classes.dateCell}>
      <span className={classes.deadlineDate}>{`${d}.${m}.${y}`}</span>
      <span
        className={classes.dateDay}
        data-tone={days < 0 ? 'late' : days <= SOON_DAYS ? 'soon' : 'ok'}
      >
        {days < 0 ? `−${-days}` : days} дн.
      </span>
    </span>
  );
};

/** Приоритет: жирная подпись, цвет по коду (см. cell.module.css .priority). */
export const PriorityCell = ({ value }: { value: string }) => (
  <span className={classes.priority} data-priority={value}>
    {SELECTION_PRIORITIES.find((p) => p.value === value)?.label ?? value}
  </span>
);

/** Клиент: название — основной текст, под ним номер клиента (вторично, как «N дн.» у срока). */
export const ClientCell = ({ name, code }: { name: string; code?: string }) => (
  <span className={classes.dateCell}>
    <span className={classes.clientName} title={name}>
      {name}
    </span>
    {code ? <span className={classes.dateDay}>{code}</span> : null}
  </span>
);
