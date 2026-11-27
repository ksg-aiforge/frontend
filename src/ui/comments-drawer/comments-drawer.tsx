import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconX } from '@tabler/icons-react';
import { IconButton } from '../icon-button';
import classes from './comments-drawer.module.css';

export interface CommentsDrawerProps {
  /** Header title and the accessible name of the panel. */
  title: string;
  /** Accessible name of the cross button. */
  closeLabel: string;
  /** The panel content (the comment thread); mounted on first open only and kept for the slide-out. */
  children: ReactNode;
  opened: boolean;
  onClose: () => void;
  /** Clicks inside elements matching this selector are not "outside" (the list icon toggles the drawer itself). */
  ignoreOutsideSelector?: string;
}

/** Right sliding panel; its content comes from the page. */
export function CommentsDrawer({ title, closeLabel, children, opened, onClose, ignoreOutsideSelector }: CommentsDrawerProps) {
  const panel = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Mount the thread (and its request) on first open only; it then stays for the slide-out.
  const [everOpened, setEverOpened] = useState(opened);
  useEffect(() => {
    if (opened) setEverOpened(true);
  }, [opened]);

  useEffect(() => {
    if (!opened) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || panel.current?.contains(target)) return;
      if (ignoreOutsideSelector && target.closest?.(ignoreOutsideSelector)) return;
      onCloseRef.current();
      // The click that closes the drawer must not also act on what lies under it (open a row).
      const swallow = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
        window.clearTimeout(timer);
      };
      // No click may follow (drag, release elsewhere): stop waiting soon.
      const timer = window.setTimeout(() => window.removeEventListener('click', swallow, true), 600);
      window.addEventListener('click', swallow, { capture: true, once: true });
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [opened, ignoreOutsideSelector]);

  return (
    <aside
      ref={panel}
      className={classes.root}
      data-opened={opened || undefined}
      aria-hidden={!opened}
      aria-label={title}
      data-testid="comments-drawer"
    >
      <header className={classes.header}>
        <h2 className={classes.title}>{title}</h2>
        {/* The cross of Dealmate's modal (ui/modal): grey round 32px button, IconX 14 / stroke 1.8. */}
        <IconButton kind="grey" size="sm" aria-label={closeLabel} onClick={onClose} className={classes.close}>
          <IconX size={14} stroke={1.8} />
        </IconButton>
      </header>
      {everOpened && children}
    </aside>
  );
}
