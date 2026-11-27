import { useEffect, useSyncExternalStore } from 'react';
import { notifications } from '@mantine/notifications';
import {
  isMutationVerificationActive,
  subscribeMutationVerification,
} from './verification';

const NOTICE_ID = 'mutation-verification';

/** Global live feedback for the direct GET that follows an uncertain mutation response. */
export function MutationVerificationNotice() {
  const active = useSyncExternalStore(
    subscribeMutationVerification,
    isMutationVerificationActive,
    () => false,
  );

  useEffect(() => {
    if (active) {
      notifications.show({
        id: NOTICE_ID,
        loading: true,
        message: 'Проверяем, сохранилось ли изменение',
        autoClose: false,
        withCloseButton: false,
      });
    } else {
      notifications.hide(NOTICE_ID);
    }
  }, [active]);

  return null;
}
