import { useState } from 'react';
import { IconFileTypeDocx, IconFileTypePdf, IconRefresh } from '@tabler/icons-react';
import { ru } from '@/i18n/ru';
import { Button } from '@/ui/button';
import { headerActionClasses } from '@/ui/header-actions';
import { Hint } from '@/ui/hint';
import { IconButton } from '@/ui/icon-button';
import type { KpFormat } from './generate/download';
import type { ProposalController } from './useProposalDraft';
import classes from './proposal.module.css';

const p = ru.proposal;

const FORMATS = {
  pdf: { label: p.downloadPdf, Icon: IconFileTypePdf },
  docx: { label: p.downloadDocx, Icon: IconFileTypeDocx },
} as const;

/**
 * Strip above the КП table: title, «Обновить» (Dealmate `Button kind="grey"` with the refresh icon and the orange dot
 * while the draft differs from the system proposal) and the round grey download icons of the last SAVED version.
 */
export function ProposalToolbar({ ctl }: { ctl: ProposalController }) {
  const { saved, tender, state, differsFromSystem } = ctl;
  const [busy, setBusy] = useState<KpFormat | null>(null);
  const [failed, setFailed] = useState(false);

  const download = async (format: KpFormat) => {
    if (!saved || busy) return;
    setBusy(format);
    setFailed(false);
    try {
      const { downloadKp } = await import('./generate/download');
      await downloadKp(format, tender, saved);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={classes.toolbar}>
      <span className={classes.toolbarTitle}>{p.title}</span>
      {failed && <span className={classes.error}>{p.downloadError}</span>}
      <Hint
        label={p.refreshTip}
        target={
          <Button
            kind="grey"
            size="sm"
            className={headerActionClasses.actionHeight}
            data-stale={differsFromSystem || undefined}
            leftSection={<IconRefresh size={16} stroke={1.8} />}
            disabled={state === 'generating'}
            onClick={ctl.reset}
          >
            {p.refresh}
          </Button>
        }
      />
      {(['pdf', 'docx'] as const).map((f) => {
        const { label, Icon } = FORMATS[f];
        return (
          // The wrapper carries the hint: a disabled button does not receive pointer events.
          <Hint
            key={f}
            label={label}
            target={
              <span className={classes.iconWrap}>
                <IconButton
                  kind="grey"
                  size="sm"
                  className={headerActionClasses.actionRound}
                  aria-label={label}
                  disabled={!saved}
                  loading={busy === f}
                  onClick={() => void download(f)}
                >
                  <Icon size={16} stroke={1.8} />
                </IconButton>
              </span>
            }
          />
        );
      })}
    </div>
  );
}
