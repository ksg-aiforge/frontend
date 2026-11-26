import { useLocalStorage, useMediaQuery } from '@mantine/hooks';
import { useRouter } from 'next/router';
import { FC, PropsWithChildren } from 'react';
import { buildSidebarModel } from './sections';
import { ContextRow, type HeaderConfig } from './context-row/context-row';
import { Sidebar } from './sidebar/sidebar';
import classes from './common-layout.module.css';

export type { HeaderConfig } from './context-row/context-row';

export const SIDEBAR_STORAGE_KEY = 'aiforge-sidebar-collapsed';

export interface CommonLayoutProps extends PropsWithChildren {
  /** Строка контекста объекта: только на страницах с объектом (подбор, позиция, спецификация, шаблон). */
  header?: HeaderConfig;
  /**
   * Деталь со своим отступом 16/20 (спецификация, шаблон — их широкие DnD-таблицы).
   * C10 (ревью 16.09): раньше был no-op растяжением на всю ширину; после снятия общего
   * max-width страницы (задача 6) переключает собственный, более узкий отступ детали.
   */
  fluid?: boolean;
  /**
   * Без отступа страницы: экран кладёт отступы сам (подбор, позиция, списки спецификаций,
   * админка). C9 (ревью 16.09): также снимает рамку/радиус таблицы внутри страницы —
   * прокидывается на `.page` атрибутом `data-bleed`, который читает
   * `[data-bleed] .ScrollContainer` в `table.module.css` (межмодульный контракт,
   * P2-5 финального ревью 17.09).
   */
  bleed?: boolean;
}

/** Оболочка (спека §8.1): контейнер состояния сайдбара; Sidebar и ContextRow — презентационные. */
export const CommonLayout: FC<CommonLayoutProps> = ({ children, header, fluid, bleed }) => {
  const router = useRouter();
  // No auth yet: nobody is an admin; the admin section plugs into sections.ts later.
  const items = buildSidebarModel(router.pathname, { isAdmin: false });

  /**
   * Состояние сайдбара — в localStorage, читается синхронно (getInitialValueInEffect: false),
   * чтобы не было кадра «развёрнут → свёрнут». Безопасно только пока страницы, использующие
   * CommonLayout, рендерятся без SSR (`dynamic(..., { ssr: false })`, см. src/pages/tenders/*):
   * иначе HTML с сервера (развёрнут) разойдётся с первым клиентским рендером (свёрнут).
   */
  const [collapsed, setCollapsed] = useLocalStorage<boolean>({ key: SIDEBAR_STORAGE_KEY, defaultValue: false, getInitialValueInEffect: false });
  // Тоже синхронно: оболочка монтируется каждой страницей заново, и чтение в эффекте
  // давало на каждом переходе ниже 1280 кадр шириной 240 с анимацией до 68.
  const forceCollapsed = useMediaQuery('(max-width: 1279px)', undefined, { getInitialValueInEffect: false });

  const navigate = (href: string) => {
    router.push(href);
  };

  // Mock logout (no auth yet): the «Вы вышли» stub page.
  const logout = () => {
    router.push('/auth');
  };

  const sidebarCollapsed = forceCollapsed || collapsed;

  return (
    <div className={classes.shell}>
      <Sidebar
        items={items}
        collapsed={sidebarCollapsed}
        forceCollapsed={forceCollapsed}
        onToggle={() => setCollapsed((v) => !v)}
        onNavigate={navigate}
        onLogout={logout}
      />
      <main className={classes.content}>
        {header && <ContextRow header={header} onNavigate={navigate} />}
        <div className={classes.page} data-fluid={fluid || undefined} data-bleed={bleed || undefined}>
          {children}
        </div>
      </main>
    </div>
  );
};
