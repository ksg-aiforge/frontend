import { Tooltip } from '@mantine/core';
import { formatRub, NO_NMC } from '@/domain/format';
import { ru } from '@/i18n/ru';
import type { Nmc } from '@/model/tender';
import classes from './components.module.css';

export function NmcCell({ nmc }: { nmc: Nmc }) {
  if (nmc.state === 'absent' || nmc.amountRub === null || nmc.amountRub <= 0) {
    return <span className={classes.noNmc}>{NO_NMC}</span>;
  }
  // Value without the unverified suffix: the "?" tag carries that meaning.
  const value = formatRub(nmc.amountRub, 'known');
  return (
    <span>
      {value}
      {nmc.state === 'unverified' && (
        <Tooltip label={ru.list.nmcUnverifiedTip} events={{ hover: true, focus: true, touch: true }} withArrow>
          <span className={classes.unverified} tabIndex={0}>?</span>
        </Tooltip>
      )}
    </span>
  );
}
