import { IconSearch } from '@tabler/icons-react';
// Types only, in a separate `import type`: modularizeImports (next.config.js) rewrites every named
// member of this package into a file path, and a type has no file.
import type { TablerIconsProps } from '@tabler/icons-react';
import type { ComponentType } from 'react';

/*
 * Data-driven sidebar menu (replaces Dealmate's app-sections.ts + sidebar-model.ts + useSidebarModel).
 * To add a section, append an entry to SECTIONS. The admin section plugs in here later:
 *   { id: 'admin', label: 'Админ панель', href: '/admin', icon: IconTarget, adminOnly: true,
 *     children: [{ id: 'prompts', label: 'Промпты', href: '/admin/prompts' }, ...] }
 * A section with children links to its first visible child and shows them as a tree
 * (a flyout when the sidebar is collapsed).
 */

export interface AppSubSection {
  id: string;
  label: string;
  href: string;
  /** Active when the pathname starts with href by default. */
  match?: (pathname: string) => boolean;
}

export interface AppSection {
  id: string;
  label: string;
  href: string;
  icon: ComponentType<TablerIconsProps>;
  match?: (pathname: string) => boolean;
  children?: AppSubSection[];
  /** Visible only when the viewer is an admin. */
  adminOnly?: boolean;
}

export const SECTIONS: AppSection[] = [
  { id: 'tenders', label: 'Заявки', href: '/tenders', icon: IconSearch },
];

export interface SidebarChild {
  key: string;
  label: string;
  href: string;
  active: boolean;
}

export interface SidebarItem {
  key: string;
  label: string;
  href: string;
  icon: ComponentType<TablerIconsProps>;
  active: boolean;
  children: SidebarChild[];
}

export interface SectionAccess {
  isAdmin: boolean;
}

const startsWith = (href: string) => (pathname: string) => pathname === href || pathname.startsWith(`${href}/`);

export function buildSidebarModel(pathname: string, access: SectionAccess = { isAdmin: false }, sections: AppSection[] = SECTIONS): SidebarItem[] {
  const items: SidebarItem[] = [];
  for (const section of sections) {
    if (section.adminOnly && !access.isAdmin) continue;
    const children: SidebarChild[] = (section.children ?? []).map((sub) => ({
      key: sub.id,
      label: sub.label,
      href: sub.href,
      active: (sub.match ?? startsWith(sub.href))(pathname),
    }));
    items.push({
      key: section.id,
      label: section.label,
      href: children[0]?.href ?? section.href,
      icon: section.icon,
      active: (section.match ?? startsWith(section.href))(pathname),
      children,
    });
  }
  return items;
}
