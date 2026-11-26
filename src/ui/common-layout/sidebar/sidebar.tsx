import { Popover, Tooltip } from '@mantine/core';
import { IconBug, IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand, IconLogout } from '@tabler/icons-react';
import { FC, ReactNode, useState } from 'react';
import type { SidebarItem } from '../sections';
import { Logo } from '../../assets/icons/logo';
import { IconButton } from '../../icon-button';
import { Skeleton } from '../../skeleton';
import { SmartLink } from '../../smart-link/smart-link';
import { SidebarChildLink } from './sidebar-child-link';
import { SidebarFlyout } from './sidebar-flyout';
import classes from './sidebar.module.css';

export interface SidebarProps {
  items: SidebarItem[];
  collapsed: boolean;
  /** Ширина окна < 1280: свёрнут принудительно, переключатель скрыт. */
  forceCollapsed: boolean;
  onToggle: () => void;
  onNavigate: (href: string) => void;
  onLogout: () => void;
  /** Техническая панель админа (null/undefined — не показывать). */
  debugPanel?: ReactNode;
  /** Права текущего пользователя ещё грузятся: вместо пунктов — заглушки, чтобы разделы не появлялись рывком. */
  loading?: boolean;
}

const SKELETON_ITEMS = 3;

/** Презентационный сайдбар (спека §8.2); состояние и хуки — в CommonLayout. */
export const Sidebar: FC<SidebarProps> = ({ items, collapsed, forceCollapsed, onToggle, onNavigate, onLogout, debugPanel, loading }) => {
  const [debugOpened, setDebugOpened] = useState(false);

  const renderItem = (item: SidebarItem) => {
    const Icon = item.icon;
    const link = (
      <SmartLink href={item.href} className={classes.item} data-active={item.active || undefined} aria-current={item.active && !item.children?.some((c) => c.active) ? 'page' : undefined} aria-label={collapsed ? item.label : undefined} onNavigate={onNavigate}>
        <Icon className={classes.icon} stroke={1.5} />
        {!collapsed && <span className={classes.label} title={item.label}>{item.label}</span>}
      </SmartLink>
    );
    if (!collapsed) {
      return (
        <div key={item.key}>
          {link}
          {/* Подпункты видны у всех разделов, к которым есть доступ, не только у активного
              (решение владельца 18.09) — любой подраздел доступен в один клик. */}
          {item.children.length > 0 && (
            <div className={classes.children}>
              {item.children.map((child) => (
                <SidebarChildLink key={child.key} child={child} onNavigate={onNavigate} />
              ))}
            </div>
          )}
        </div>
      );
    }
    if (item.children.length > 0) return <SidebarFlyout key={item.key} item={item} onNavigate={onNavigate}>{link}</SidebarFlyout>;
    return <Tooltip key={item.key} label={item.label} position="right">{link}</Tooltip>;
  };

  const debug = debugPanel ? (
    collapsed ? (
      <Popover opened={debugOpened} onChange={setDebugOpened} position="right-end" offset={8} withinPortal keepMounted classNames={{ dropdown: classes.flyout }}>
        <Popover.Target>
          <Tooltip label="Отладка" position="right">
            <IconButton kind="grey" size="sm" aria-label="Отладка" aria-expanded={debugOpened} onClick={() => setDebugOpened((v) => !v)}>
              <IconBug size={18} stroke={1.6} />
            </IconButton>
          </Tooltip>
        </Popover.Target>
        <Popover.Dropdown>{debugPanel}</Popover.Dropdown>
      </Popover>
    ) : (
      <div className={classes.debug}>{debugPanel}</div>
    )
  ) : null;

  return (
    <nav className={classes.root} data-collapsed={collapsed || undefined} aria-label="Разделы">
      {/* Зона знака = --dealmate-topbar-height (56, П1/А2 ревью плана 18.09): знак на одной
          оси с «К списку заявок»/заголовком страницы; разделитель — ровно по низу зоны. */}
      <div className={classes.topZone}>
        {/* Логотип ведёт на список заявок */}
        <a
          href="/tenders"
          className={classes.brand}
          aria-label="Заявки"
          onClick={(e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            onNavigate('/tenders');
          }}
        >
          <Logo width={34} height={34} />
          {!collapsed && <span className={classes.wordmark}>dealmate</span>}
        </a>
        <div className={classes.divider} />
      </div>
      {!forceCollapsed && (
        <Tooltip label="Развернуть" position="right" disabled={!collapsed}>
          {/* Первая строка ПОД разделителем (П1): в развёрнутом виде — иконка + подпись,
              без тултипа; в свёрнутом — только иконка с тултипом «Развернуть». */}
          <button type="button" className={classes.toggle} onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Развернуть' : 'Свернуть'}>
            {collapsed ? <IconLayoutSidebarLeftExpand size={18} stroke={1.6} /> : <IconLayoutSidebarLeftCollapse size={18} stroke={1.6} />}
            {!collapsed && <span>Свернуть</span>}
          </button>
        </Tooltip>
      )}
      <div className={classes.nav} aria-busy={loading || undefined}>
        {loading
          ? Array.from({ length: SKELETON_ITEMS }, (_, i) => (
              <div key={i} className={classes.skeletonItem}>
                <Skeleton />
              </div>
            ))
          : items.map(renderItem)}
      </div>
      {/* Блок пользователя убран (п. 1.3): внизу — только отладчик (если есть) и выход. */}
      <div className={classes.bottom}>
        {debug}
        <Tooltip label="Выйти" position="right" disabled={!collapsed}>
          <button type="button" className={classes.item} onClick={onLogout} aria-label="Выйти">
            <IconLogout className={classes.icon} stroke={1.6} />
            {!collapsed && <span>Выйти</span>}
          </button>
        </Tooltip>
      </div>
    </nav>
  );
};
