import { FC } from 'react';
import type { SidebarChild } from '../sections';
import { SmartLink } from '../../smart-link/smart-link';
import classes from './sidebar.module.css';

export interface SidebarChildLinkProps {
  child: SidebarChild;
  onNavigate: (href: string) => void;
}

/**
 * Ссылка подпункта раздела — общая для развёрнутого сайдбара и флайаута свёрнутого
 * сайдбара (решение владельца 18.09: отдельной колонки SectionMenu для админки больше
 * нет, флайаут у неё такой же, как у остальных разделов): один узел разметки, оба места
 * показа оборачивают список в один и тот же `.children` (дерево с направляющей).
 */
export const SidebarChildLink: FC<SidebarChildLinkProps> = ({ child, onNavigate }) => (
  <SmartLink href={child.href} className={classes.child} data-active={child.active || undefined} aria-current={child.active ? 'page' : undefined} onNavigate={onNavigate}>
    <span className={classes.label} title={child.label}>{child.label}</span>
  </SmartLink>
);
