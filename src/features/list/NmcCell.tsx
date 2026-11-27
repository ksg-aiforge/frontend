import { formatRub, NO_NMC } from '@/domain/format';
import { ru } from '@/i18n/ru';
import type { Nmc } from '@/model/tender';
import { Tooltip } from '@/ui/tooltip';
import cx from 'clsx';
import cellClasses from '@/ui/table/cell.module.css';
import { CELL_TOOLTIP_PROPS, TruncatedText } from '@/ui/truncated-text';
import classes from './list.module.css';

/** «НМЦ»: the known value; «нет НМЦ» when absent; a «?» tag with a hint when the value is unverified. */
export function NmcCell({ nmc }: { nmc: Nmc }) {
  if (nmc.state === 'absent' || nmc.amountRub === null || nmc.amountRub <= 0) {
    return (
      <span className={cellClasses.priority} data-priority="medium">
        {NO_NMC}
      </span>
    );
  }
  return (
    <span className={classes.nmc}>
      <TruncatedText>{formatRub(nmc.amountRub, 'known')}</TruncatedText>
      {nmc.state === 'unverified' && (
        <Tooltip {...CELL_TOOLTIP_PROPS} label={ru.list.nmcUnverifiedTip} events={{ hover: true, focus: true, touch: true }}>
          <span className={cx(cellClasses.priority, classes.unverified)} data-priority="medium" tabIndex={0}>
            ?
          </span>
        </Tooltip>
      )}
    </span>
  );
}
