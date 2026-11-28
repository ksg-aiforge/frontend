import { FC, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import classes from './list-header.module.css';
import { PluralForms } from './plural';
import { CountTitle } from './count-title';

/** Room (px) the notice slot needs next to the title group and the actions, else it takes its own row. */
export const NOTICE_MIN_WIDTH = 220;

export interface ListHeaderProps {
  /** Заголовок без числа (пока счётчик не загрузился или формы не заданы). */
  title?: ReactNode;
  /** Число записей: идёт в сам заголовок («6 Заявок»), а не отдельной плашкой. */
  count?: number;
  /** Формы существительного для заголовка со счётчиком: [«Заявка», «Заявки», «Заявок»]. */
  countForms?: PluralForms;
  reset?: ReactNode;
  actions?: ReactNode;
  /** AI-Forge (round 5): compact notice between the title group and the actions (it truncates; when the header has less than `NOTICE_MIN_WIDTH` px for it, it drops into a thin row under the header). */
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
  const root = useRef<HTMLDivElement>(null);
  const hasNotice = notice !== undefined && notice !== null && notice !== false;
  const [compact, setCompact] = useState(false);
  // AI-Forge (round 5): the wrap is keyed to the width the header really has (the sidebar changes it), not to the window.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !hasNotice || typeof ResizeObserver === 'undefined') {
      setCompact(false);
      return undefined;
    }
    const measure = () => {
      const style = getComputedStyle(el);
      const gap = parseFloat(style.columnGap) || 0;
      const inner = el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      const others = Array.from(el.children).filter((c) => !(c as HTMLElement).hasAttribute('data-notice-slot'));
      const used = others.reduce((sum, c) => sum + (c as HTMLElement).offsetWidth, 0) + gap * others.length;
      setCompact(inner > 0 && inner - used < NOTICE_MIN_WIDTH);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    Array.from(el.children).forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  });
  return (
    <div className={classes.listHeader} ref={root} data-compact={compact && hasNotice ? '' : undefined}>
      <div className={classes.titleGroup}>
        {heading !== undefined && <h1 className={classes.listTitle}>{heading}</h1>}
        {reset}
      </div>
      {hasNotice ? <div className={classes.notice} data-notice-slot>{notice}</div> : <div className={classes.spacer} />}
      {actions}
    </div>
  );
};
