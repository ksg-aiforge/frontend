import { Alert } from '@mantine/core';
import { ru } from '@/i18n/ru';
import classes from './components.module.css';

/** Page-level marker: the prototype runs on demo data. */
export function DemoNotice() {
  return (
    <Alert variant="light" color="yellow" py={6} role="note" data-testid="demo-notice">
      {ru.demo.notice}
    </Alert>
  );
}

/** Small marker for a record whose data is invented (`mock === true`). */
export function DemoBadge() {
  return (
    <span className={classes.badge} data-testid="demo-badge">
      {ru.demo.badge}
    </span>
  );
}
