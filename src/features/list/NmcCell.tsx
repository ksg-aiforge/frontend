import { formatRub, NO_NMC } from '@/domain/format';
import { ru } from '@/i18n/ru';
import type { Nmc } from '@/model/tender';
import { Tooltip } from '@/ui/tooltip';
import { TruncatedText } from '@/ui/truncated-text';
import classes from './list.module.css';

/** «НМЦ»: the known value; «нет НМЦ» when absent; a «?» tag with a hint when the value is unverified. */
export function NmcCell({ nmc }: { nmc: Nmc }) {
  if (nmc.state === 'absent' || nmc.amountRub === null || nmc.amountRub <= 0) {
    return <span className={classes.noNmc}>{NO_NMC}</span>;
  }
  return (
    <span className={classes.nmc}>
      <TruncatedText>{formatRub(nmc.amountRub, 'known')}</TruncatedText>
      {nmc.state === 'unverified' && (
        <Tooltip label={ru.list.nmcUnverifiedTip} events={{ hover: true, focus: true, touch: true }} withArrow>
          <span className={classes.unverified} tabIndex={0}>
            ?
          </span>
        </Tooltip>
      )}
    </span>
  );
}
