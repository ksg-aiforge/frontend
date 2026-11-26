import { FC } from 'react';
import { Table as MantineTable } from '@mantine/core';
import classes from '../../table.module.css';

// Позиционирование задаёт класс: ячейка всегда sticky, чтобы закрывать жёлоб
// с ушком DnD при горизонтальном скролле (pinFirstColumn на это не влияет).
// data-dnd-grip — тот же крючок, что и у жёлоба строки (row.tsx): первый
// заголовок данных не должен добавлять свой инсет 22px поверх этой колонки,
// иначе шапка расходится с телом таблицы по левому отступу (P2-8 ревью волны 1).
export const HeaderDndPlaceholder: FC = () => (
  <MantineTable.Th
    data-dnd-grip
    className={classes.headerDndPlaceholder}
  ></MantineTable.Th>
);
