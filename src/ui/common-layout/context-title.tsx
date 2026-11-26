import { FC, ReactNode } from 'react';
import classes from './context-title.module.css';

export interface ContextTitleProps {
  label?: string;
  value: ReactNode;
  meta?: ReactNode;
  extra?: ReactNode;
}

/** Заголовок строки контекста объекта (спека 2026-09-16 §4.1): «Номер» + значение, клиент и т. п. */
export const ContextTitle: FC<ContextTitleProps> = ({
  label = 'Номер',
  value,
  meta,
  extra,
}) => (
  <div className={classes.contextTitle}>
    <span className={classes.ctxNumber}>
      <span className={classes.ctxLabel}>{label}</span>
      <span className={classes.ctxValue}>{value}</span>
    </span>
    {meta !== undefined && (
      <>
        <div className={classes.ctxSep} />
        <span
          className={classes.ctxMeta}
          title={typeof meta === 'string' ? meta : undefined}
        >
          {meta}
        </span>
      </>
    )}
    {extra}
  </div>
);
