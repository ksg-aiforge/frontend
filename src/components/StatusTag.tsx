import { STATUS_LABEL } from '@/i18n/ru';
import type { TenderStatus } from '@/model/tender';
import classes from './components.module.css';

export function StatusTag({ status }: { status: TenderStatus }) {
  return <span className={classes.badge}>{STATUS_LABEL[status]}</span>;
}
