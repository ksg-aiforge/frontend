import { Popover } from '@mantine/core';
import { FC, FocusEvent, KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import type { SidebarItem } from '../sections';
import { SidebarChildLink } from './sidebar-child-link';
import classes from './sidebar.module.css';

interface SidebarFlyoutProps {
  item: SidebarItem;
  onNavigate: (href: string) => void;
  children: ReactNode;
}

const OPEN_DELAY = 120;
const CLOSE_DELAY = 150;

/**
 * Подпункты раздела в свёрнутом сайдбаре: по наведению (с задержкой) и по фокусу.
 *
 * Меню рендерится без портала, сразу за иконкой (floatingStrategy fixed — чтобы его не обрезал
 * overflow списка разделов). Так порядок табуляции естественный: иконка → подпункты → следующий
 * раздел, а мышь, пересекающая зазор 8px, остаётся внутри одного обработчика mouseenter/leave.
 * Клавиатура: фокус на иконке открывает, ArrowDown переводит в первый подпункт, стрелки ходят
 * по подпунктам, Esc закрывает и возвращает фокус на иконку, уход фокуса из пары — закрывает.
 */
export const SidebarFlyout: FC<SidebarFlyoutProps> = ({ item, onNavigate, children }) => {
  const [opened, setOpened] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const rootRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const schedule = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpened(next), delay);
  };
  const openNow = () => {
    clearTimeout(timer.current);
    setOpened(true);
  };
  const closeNow = () => {
    clearTimeout(timer.current);
    setOpened(false);
  };

  const childLinks = () => Array.from(dropdownRef.current?.querySelectorAll<HTMLElement>('a') ?? []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const inTarget = !!targetRef.current?.contains(e.target as Node);
    if (e.key === 'Escape' && opened) {
      e.preventDefault();
      e.stopPropagation();
      closeNow();
      targetRef.current?.querySelector<HTMLElement>('a')?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    if (inTarget) {
      if (e.key !== 'ArrowDown') return;
      openNow();
      // Меню монтируется при открытии — фокус переводим после отрисовки.
      requestAnimationFrame(() => childLinks()[0]?.focus());
      return;
    }
    const links = childLinks();
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;
    const next = e.key === 'ArrowDown' ? Math.min(index + 1, links.length - 1) : index - 1;
    if (next < 0) targetRef.current?.querySelector<HTMLElement>('a')?.focus();
    else links[next]?.focus();
  };

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!rootRef.current?.contains(e.relatedTarget as Node | null)) closeNow();
  };

  // Таймер не должен срабатывать после размонтирования (переход на другую страницу).
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div
      ref={rootRef}
      onMouseEnter={() => schedule(true, OPEN_DELAY)}
      onMouseLeave={() => schedule(false, CLOSE_DELAY)}
      onFocus={openNow}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <Popover
        opened={opened}
        onChange={setOpened}
        position="right-start"
        offset={8}
        withinPortal={false}
        floatingStrategy="fixed"
        trapFocus={false}
        returnFocus={false}
        classNames={{ dropdown: classes.flyout }}
      >
        <Popover.Target>
          <div ref={targetRef}>{children}</div>
        </Popover.Target>
        <Popover.Dropdown ref={dropdownRef}>
          <div className={classes.flyoutTitle}>{item.label}</div>
          <div className={classes.children}>
            {item.children.map((child) => (
              <SidebarChildLink
                key={child.key}
                child={child}
                onNavigate={(href) => {
                  closeNow();
                  onNavigate(href);
                }}
              />
            ))}
          </div>
        </Popover.Dropdown>
      </Popover>
    </div>
  );
};
