import { fireEvent, render, screen, within } from '@testing-library/react';
import { IconTarget } from '@tabler/icons-react';
import { ThemeProvider } from '@/ui/theme-provider';
import { CommonLayout } from './common-layout';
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

  it('renders «Заявки» and «Выйти» and the page body', () => {
    renderLayout();
    const nav = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(nav).getAllByRole('link', { name: 'Заявки' }).every((a) => a.getAttribute('href') === '/tenders')).toBe(true);
    expect(within(nav).getByText('Заявки')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Выйти' })).toBeInTheDocument();
    expect(screen.getByText('page body')).toBeInTheDocument();
  });

  it('«Выйти» navigates to the root (mock logout)', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Выйти' }));
    expect(push).toHaveBeenCalledWith('/');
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

describe('buildSidebarModel', () => {
  const admin: AppSection = {
    id: 'admin', label: 'Админ', href: '/admin', icon: IconTarget, adminOnly: true,
    children: [{ id: 'a', label: 'A', href: '/admin/a' }, { id: 'b', label: 'B', href: '/admin/b' }],
  };

  it('marks the active section and hides adminOnly sections from non-admins', () => {
    expect(buildSidebarModel('/tenders/42').map((i) => [i.key, i.active])).toEqual([['tenders', true]]);
    expect(buildSidebarModel('/tenders', { isAdmin: false }, [admin])).toEqual([]);
  });

  it('shows adminOnly sections with children to admins, linking to the first child', () => {
    const [item] = buildSidebarModel('/admin/b', { isAdmin: true }, [admin]);
    expect(item.href).toBe('/admin/a');
    expect(item.active).toBe(true);
    expect(item.children.map((c) => [c.key, c.active])).toEqual([['a', false], ['b', true]]);
  });
});
