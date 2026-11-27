import { useState } from 'react';
import dynamic from 'next/dynamic';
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
  const [current, setCurrent] = useState<string | undefined>(files[0]?.url);
  const [chosen, setChosen] = useState<string | null>(null);

  if (files.length === 0) {
    return (
      <div className={classes.docsEmpty} data-testid="documents-empty">
        <div className={stateClasses.state}>{cardText.docs.empty}</div>
      </div>
    );
  }

  const url = files.some((f) => f.url === current) ? current! : files[0].url;
  return (
    <div className={classes.docs}>
      <DocumentViewer
        scrollInside
        storageKey="aiforge-document"
        renderUrl={url}
        sourceFileUrl={url}
        files={files}
        currentUrl={url}
        onChangeFile={setCurrent}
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
