import type { Counters as CounterValues } from '@/api';
import type { Filters } from '@/domain/filters';
import { ru } from '@/i18n/ru';
import classes from './list.module.css';

type Quick = NonNullable<Filters['quick']>;

const ITEMS: { quick: Quick; field: keyof CounterValues; label: string }[] = [
  { quick: 'newToday', field: 'newToday', label: ru.list.counters.newToday },
  { quick: 'burning', field: 'burning', label: ru.list.counters.burning },
  { quick: 'finalReview', field: 'quotesFinalReview', label: ru.list.counters.finalReview },
];

type Props = {
  counters: CounterValues | undefined;
  active: Quick | undefined;
  onToggle: (q: Quick | undefined) => void;
};

export function Counters({ counters, active, onToggle }: Props) {
  return (
    <div className={classes.counters}>
      {ITEMS.map((i) => (
        <button
          key={i.quick}
          type="button"
          className={classes.counter}
          data-active={active === i.quick ? '' : undefined}
          aria-pressed={active === i.quick}
          onClick={() => onToggle(active === i.quick ? undefined : i.quick)}
        >
          <span className={classes.counterValue}>{counters ? counters[i.field] : '–'}</span>
          <span>{i.label}</span>
        </button>
      ))}
    </div>
  );
}
