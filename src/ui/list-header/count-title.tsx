import { FC } from 'react';
import classes from './list-header.module.css';
import { pluralize, PluralForms } from './plural';

/** «Заявок 6»: слово по числу (склонение), затем число чуть светлее — одним шрифтом и размером. */
export const CountTitle: FC<{ count: number; forms: PluralForms }> = ({
  count,
  forms,
}) => (
  <>
    {pluralize(count, forms)}
    <span className={classes.titleCount}>{count}</span>
  </>
);
