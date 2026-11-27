import type React from 'react';
import { Tabs } from '@/ui/tabs';
import { CommentThread } from '@/features/comments/CommentThread';
import { useComments } from '@/features/comments/useComments';
import { LEFT_MIN, panelHardMin, panelPreferred } from '@/features/proposal/layout';
import { ProposalEditor } from '@/features/proposal/ProposalEditor';
import { ProposalToolbar } from '@/features/proposal/ProposalToolbar';
import { useProposalDraft } from '@/features/proposal/useProposalDraft';
import type { TenderDetail } from '@/model/tender';
import { DocumentsPanel } from './DocumentsPanel';
import { Overview } from './Overview';
import { cardText } from './strings';
import classes from './card.module.css';

const splitVars = {
  '--kp-hard': `${panelHardMin()}px`,
  '--kp-pref': `${panelPreferred()}px`,
  '--left-min': `${LEFT_MIN}px`,
} as React.CSSProperties;

const panelStyle = { paddingTop: 0, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } as const;

/** Two halves, like Dealmate's request card: tabs on the left, the КП on the right; each has its own strip. */
export function CardBody({ tender }: { tender: TenderDetail }) {
  const ctl = useProposalDraft(tender);
  const comments = useComments(tender.id);
  const commentsCount = comments.data?.length ?? tender.commentsCount;
  const t = cardText.tabs;

  return (
    <div className={classes.split} style={splitVars}>
      <Tabs defaultValue="overview" keepMounted={false} className={classes.left} data-testid="card-left">
        <div className={classes.strip}>
          <Tabs.List>
            <Tabs.Tab value="overview">{t.overview}</Tabs.Tab>
            <Tabs.Tab value="documents">{t.documents}</Tabs.Tab>
            <Tabs.Tab value="comments">{`${t.comments} ${commentsCount}`}</Tabs.Tab>
          </Tabs.List>
        </div>
        <Tabs.Panel value="overview" style={panelStyle}>
          <Overview tender={tender} />
        </Tabs.Panel>
        <Tabs.Panel value="documents" style={panelStyle}>
          <DocumentsPanel tender={tender} />
        </Tabs.Panel>
        <Tabs.Panel value="comments" style={panelStyle}>
          <CommentThread tenderId={tender.id} />
        </Tabs.Panel>
      </Tabs>
      <div className={classes.right} data-testid="card-right">
        <div className={classes.strip}>
          <ProposalToolbar ctl={ctl} />
        </div>
        <div className={classes.proposalBody}>
          <ProposalEditor ctl={ctl} />
        </div>
      </div>
    </div>
  );
}
