import { SOURCE_LABEL } from '@/i18n/ru';
import type { Source } from '@/model/tender';
import classes from './components.module.css';

export function SourceBadge({ source }: { source: Source }) {
  return <span className={classes.badge}>{SOURCE_LABEL[source]}</span>;
}
