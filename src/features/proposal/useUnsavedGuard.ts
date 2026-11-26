import { useEffect } from 'react';
import Router from 'next/router';
import { ru } from '@/i18n/ru';

/**
 * While `active`: asks before a client-side route change, before the browser Back/Forward button
 * and before the tab is closed or reloaded.
 *
 * Back/Forward: the address bar has already changed when `popstate` fires, so a cancelled one puts
 * the current page's URL back (a fresh entry in Next's own state format) instead of leaving the bar
 * and the page out of step.
 */
export function useUnsavedGuard(active: boolean, message: string = ru.proposal.unsavedConfirm): void {
  useEffect(() => {
    if (!active) return;
    // A popstate the user has already confirmed must not be asked about again in routeChangeStart.
    let popConfirmed = false;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const onRouteChange = () => {
      if (popConfirmed) {
        popConfirmed = false;
        return;
      }
      if (window.confirm(message)) return;
      Router.events.emit('routeChangeError');
      // Next's documented way to cancel a navigation from routeChangeStart.
      throw 'Route change aborted: unsaved proposal';
    };
    const router = Router.router;
    router?.beforePopState(() => {
      if (window.confirm(message)) {
        popConfirmed = true;
        return true;
      }
      const asPath = router.asPath;
      window.history.pushState(
        { url: asPath, as: asPath, options: {}, __N: true, key: Math.random().toString(36).slice(2, 8) },
        '',
        asPath,
      );
      return false;
    });
    window.addEventListener('beforeunload', onBeforeUnload);
    Router.events.on('routeChangeStart', onRouteChange);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      Router.events.off('routeChangeStart', onRouteChange);
      router?.beforePopState(() => true);
    };
  }, [active, message]);
}
