import { useEffect } from 'react';
import Router from 'next/router';
import { ru } from '@/i18n/ru';

/** While `active`: asks before a client-side route change and before the tab is closed or reloaded. */
export function useUnsavedGuard(active: boolean, message: string = ru.proposal.unsavedConfirm): void {
  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const onRouteChange = () => {
      if (window.confirm(message)) return;
      Router.events.emit('routeChangeError');
      // Next's documented way to cancel a navigation from routeChangeStart.
      throw 'Route change aborted: unsaved proposal';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    Router.events.on('routeChangeStart', onRouteChange);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      Router.events.off('routeChangeStart', onRouteChange);
    };
  }, [active, message]);
}
