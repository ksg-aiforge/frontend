import { useState } from 'react';
import { ru } from '@/i18n/ru';
import { Button } from '@/ui/button';
import { IconUpdate } from '@/ui/assets/icons';
import type { KpFormat } from './generate/download';
import type { ProposalController } from './useProposalDraft';
import classes from './proposal.module.css';

const p = ru.proposal;

/** Strip above the КП table: title, «Обновить», .pdf and .docx of the last SAVED version. */
export function ProposalToolbar({ ctl }: { ctl: ProposalController }) {
  const { saved, tender, state } = ctl;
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
      <Button
        kind="grey"
        size="xs"
        leftSection={<IconUpdate width={14} height={14} />}
        disabled={state === 'generating'}
        onClick={ctl.reset}
      >
        {p.refresh}
      </Button>
      {(['pdf', 'docx'] as const).map((f) => (
        <Button
          key={f}
          kind="secondary"
          size="xs"
          disabled={!saved}
          loading={busy === f}
          onClick={() => void download(f)}
        >
          {p[f]}
        </Button>
      ))}
    </div>
  );
}
