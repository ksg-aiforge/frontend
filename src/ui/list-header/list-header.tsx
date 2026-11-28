import { FC, ReactNode } from 'react';
import classes from './list-header.module.css';
import { PluralForms } from './plural';
import { CountTitle } from './count-title';

export interface ListHeaderProps {
  /** Заголовок без числа (пока счётчик не загрузился или формы не заданы). */
  title?: ReactNode;
  /** Число записей: идёт в сам заголовок («6 Заявок»), а не отдельной плашкой. */
  count?: number;
  /** Формы существительного для заголовка со счётчиком: [«Заявка», «Заявки», «Заявок»]. */
  countForms?: PluralForms;
  reset?: ReactNode;
  actions?: ReactNode;
  /** Compact notice between the title group and the actions (it truncates; on a narrow window it drops into a thin row under the header). */
  notice?: ReactNode;
}

/**
 * Шапка списка (спека 2026-09-16 §2.1): заголовок «Заявок 6» одним шрифтом, число светлее, сброс фильтров
 * на одной базовой линии с заголовком, действия справа; вся группа по центру высоты шапки.
 */
export const ListHeader: FC<ListHeaderProps> = ({
  title,
  count,
  countForms,
  reset,
  actions,
  notice,
}) => {
  const heading =
    countForms && count !== undefined ? (
      <CountTitle count={count} forms={countForms} />
    ) : (
      title
    );
  return (
    <div className={classes.listHeader}>
      <div className={classes.titleGroup}>
        {heading !== undefined && <h1 className={classes.listTitle}>{heading}</h1>}
        {reset}
      </div>
      {notice ? <div className={classes.notice}>{notice}</div> : <div className={classes.spacer} />}
      {actions}
    </div>
  );
};
