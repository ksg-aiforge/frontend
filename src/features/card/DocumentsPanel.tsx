import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useQueryClient } from '@tanstack/react-query';
import type { FileWithPath } from '@mantine/dropzone';
import type { TenderDetail } from '@/model/tender';
import { Loader } from '@/ui/loader';
import stateClasses from '@/ui/text/roles.module.css';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS } from '@/ui/truncated-text';
import { documentFiles } from './documents';
import { cardText } from './strings';
import classes from './card.module.css';

// react-pdf and pdf.js only in the browser and only when the tab opens.
const DocumentViewer = dynamic(() => import('@/ui/document-viewer').then((m) => m.DocumentViewer), {
  ssr: false,
  loading: () => (
    <div className={classes.docsEmpty}>
      <Loader size="sm" />
    </div>
  ),
});

/** Документы: Dealmate's DocumentViewer with the bottom toolbar only (select, zoom, replace file, download). */
export function DocumentsPanel({ tender }: { tender: TenderDetail }) {
  const files = documentFiles(tender);
  const [current, setCurrent] = useState<string | undefined>(files[0]?.id);
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = files.find(({ id }) => id === current) ?? files[0];
  const queryClient = useQueryClient();

  useEffect(() => {
    if (selected?.state !== 'pending') return;
    const timer = window.setInterval(() => {
      void queryClient.refetchQueries({ queryKey: ['tender', tender.id, 'live'], exact: true }, { cancelRefetch: false });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [queryClient, selected?.id, selected?.state, tender.id]);

  if (!selected) {
    return (
      <div className={classes.docsEmpty} data-testid="documents-empty">
        <div className={stateClasses.state}>{cardText.docs.empty}</div>
      </div>
    );
  }

  return (
    <div className={classes.docs}>
      <DocumentViewer
        scrollInside
        storageKey="aiforge-document"
        renderUrl={selected.previewUrl ?? ''}
        sourceFileUrl={selected.originalUrl}
        files={files.map(({ id, label }) => ({ label, value: id }))}
        currentUrl={selected.id}
        onChangeFile={setCurrent}
        emptyContent={
          <div className={classes.docsEmpty}>
            <div className={stateClasses.state}>
              {selected.state === 'pending' ? cardText.docs.preparing : cardText.docs.unavailable}
            </div>
          </div>
        }
        // Mock: the file is not uploaded, only its name is shown.
        onDrop={(dropped: FileWithPath[]) => setChosen(dropped[0]?.name ?? null)}
        footerActionsSlot={
          chosen ? (
            <Tooltip {...CELL_TOOLTIP_PROPS} position="top" label={`${cardText.docs.replaced(chosen)}. ${cardText.docs.replacedTitle}`}>
              <span className={classes.chosenFile} data-testid="chosen-file">
                {cardText.docs.replaced(chosen)}
              </span>
            </Tooltip>
          ) : undefined
        }
      />
    </div>
  );
}
