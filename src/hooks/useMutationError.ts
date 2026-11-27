import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DeploymentModeError } from '@/api/hybrid/mode';
import { MutationUnconfirmedError } from '@/api/hybrid/rest';
import { useNotifications } from '@/ui/notification';

/** Presents safe mutation errors and gives uncertain outcomes a read-only retry. */
export function useMutationError() {
  const qc = useQueryClient();
  const { showNotification } = useNotifications();

  return useCallback((error: unknown, fallback: string, tenderId?: string) => {
    const report = (failure: unknown) => {
      if (failure instanceof MutationUnconfirmedError) {
        const retry = async () => {
          try {
            await failure.retry();
            await Promise.all([
              qc.invalidateQueries({ queryKey: ['tenders'] }),
              qc.invalidateQueries({ queryKey: tenderId ? ['tender', tenderId] : ['tender'] }),
            ]);
            showNotification({ type: 'success', message: 'Изменение подтверждено' });
          } catch (next) {
            report(next);
          }
        };
        showNotification({
          type: 'error',
          title: 'Не удалось подтвердить',
          message: 'Изменение могло сохраниться. Повторите безопасную проверку чтением.',
          withButtons: true,
          submitTitle: 'Повторить проверку',
          onSubmit: retry,
          autoClose: false,
        });
        return;
      }
      showNotification({
        type: 'error',
        message: failure instanceof DeploymentModeError ? failure.message : fallback,
      });
    };
    report(error);
  }, [qc, showNotification]);
}
