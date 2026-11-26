import { fireEvent, render, screen, within } from '@testing-library/react';
import { IconTarget } from '@tabler/icons-react';
import { ThemeProvider } from '@/ui/theme-provider';
import { CommonLayout } from './common-layout';
import { Sidebar } from './sidebar/sidebar';
import { buildSidebarModel, type AppSection } from './sections';

const push = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/tenders', push, replace: jest.fn(), prefetch: jest.fn().mockResolvedValue(undefined), events: { on: jest.fn(), off: jest.fn() } }),
}));

const renderLayout = () =>
  render(
    <ThemeProvider>
      <CommonLayout bleed>
        <div>page body</div>
      </CommonLayout>
    </ThemeProvider>,
  );

describe('CommonLayout sidebar', () => {
  beforeEach(() => push.mockClear());
  afterEach(() => window.localStorage.clear());

  it('renders «Заявки» and «Выйти» and the page body', () => {
    renderLayout();
    const nav = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(nav).getAllByRole('link', { name: 'Заявки' }).every((a) => a.getAttribute('href') === '/tenders')).toBe(true);
    expect(within(nav).getAllByRole('link', { name: 'Заявки' }).length).toBeGreaterThan(0);
    expect(within(nav).getByText('Заявки')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Выйти' })).toBeInTheDocument();
    expect(screen.getByText('page body')).toBeInTheDocument();
  });

  it('«Выйти» navigates to the /auth stub (mock logout)', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }));
    expect(push).toHaveBeenCalledWith('/auth');
  });

  it('persists collapse in localStorage under aiforge-sidebar-collapsed', () => {
    const { unmount } = renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Свернуть' }));
    expect(window.localStorage.getItem('aiforge-sidebar-collapsed')).toBe('true');
    expect(screen.getByRole('navigation', { name: 'Разделы' })).toHaveAttribute('data-collapsed', 'true');
    unmount();
    renderLayout();
    expect(screen.getByRole('navigation', { name: 'Разделы' })).toHaveAttribute('data-collapsed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Развернуть' }));
    expect(window.localStorage.getItem('aiforge-sidebar-collapsed')).toBe('false');
  });
});

describe('forced collapse under 1280 px', () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
    window.localStorage.clear();
  });

  it('collapses the sidebar and hides the toggle although storage says expanded', () => {
    window.localStorage.setItem('aiforge-sidebar-collapsed', 'false');
    window.matchMedia = ((query: string) => ({ ...original(query), matches: query.includes('max-width: 1279px') })) as typeof window.matchMedia;
    renderLayout();
    expect(screen.getByRole('navigation', { name: 'Разделы' })).toHaveAttribute('data-collapsed', 'true');
    expect(screen.queryByRole('button', { name: /Свернуть|Развернуть/ })).toBeNull();
  });
});

describe('Sidebar with children', () => {
  const [item] = buildSidebarModel('/admin/b', { isAdmin: true }, [
    { id: 'admin', label: 'Админ', href: '/admin', icon: IconTarget, children: [{ id: 'a', label: 'Промпты', href: '/admin/a' }, { id: 'b', label: 'Модели', href: '/admin/b' }] },
  ]);
  const props = { items: [item], forceCollapsed: false, onToggle: jest.fn(), onNavigate: jest.fn(), onLogout: jest.fn() };

  it('expanded: renders the children as links and marks the active one', () => {
    render(<ThemeProvider><Sidebar {...props} collapsed={false} /></ThemeProvider>);
    expect(screen.getByRole('link', { name: 'Промпты' })).toHaveAttribute('href', '/admin/a');
    expect(screen.getByRole('link', { name: 'Модели' })).toHaveAttribute('aria-current', 'page');
  });

  it('collapsed: children appear in a flyout on focus', async () => {
    render(<ThemeProvider><Sidebar {...props} collapsed /></ThemeProvider>);
    expect(screen.queryByRole('link', { name: 'Промпты' })).toBeNull();
    fireEvent.focus(screen.getByRole('link', { name: 'Админ' }));
    expect(await screen.findByRole('link', { name: 'Промпты' })).toHaveAttribute('href', '/admin/a');
  });
});

describe('buildSidebarModel', () => {
  const admin: AppSection = {
    id: 'admin', label: 'Админ', href: '/admin', icon: IconTarget, adminOnly: true,
    children: [{ id: 'a', label: 'A', href: '/admin/a' }, { id: 'b', label: 'B', href: '/admin/b' }],
  };

  it('marks the active section and hides adminOnly sections from non-admins', () => {
    expect(buildSidebarModel('/tenders/[id]').map((i) => [i.key, i.active])).toEqual([['tenders', true]]);
    expect(buildSidebarModel('/tenders', { isAdmin: false }, [admin])).toEqual([]);
  });

  it('shows adminOnly sections with children to admins, linking to the first child', () => {
    const [item] = buildSidebarModel('/admin/b', { isAdmin: true }, [admin]);
    expect(item.href).toBe('/admin/a');
    expect(item.active).toBe(true);
    expect(item.children.map((c) => [c.key, c.active])).toEqual([['a', false], ['b', true]]);
  });
});
