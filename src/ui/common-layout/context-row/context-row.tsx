import { IconChevronLeft } from '@tabler/icons-react';
import { FC, ReactNode } from 'react';
import { Button } from '../../button';
import { SmartLink } from '../../smart-link/smart-link';
import classes from './context-row.module.css';

export type HeaderConfig = {
  mode: 'detail';
  back: { label: string; href: string; onClick?: () => void };
  title?: ReactNode;
  actions?: ReactNode;
};

/** Строка контекста объекта (спека §8.3): назад · заголовок/детали · действия. */
export const ContextRow: FC<{ header: HeaderConfig; onNavigate: (href: string) => void }> = ({ header, onNavigate }) => (
  <div className={classes.root}>
    <Button
      component={SmartLink}
      href={header.back.href}
      onNavigate={(href: string) => (header.back.onClick ? header.back.onClick() : onNavigate(href))}
      kind="grey"
      size="xs"
      className={classes.back}
      leftSection={<IconChevronLeft size={16} stroke={1.8} />}
    >
      {header.back.label}
    </Button>
    {header.title != null && <div className={classes.title}>{header.title}</div>}
    {header.actions != null && <div className={classes.actions}>{header.actions}</div>}
  </div>
);
