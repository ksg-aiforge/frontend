import { isHttpUrl } from '@/domain/url';
import type { TenderDetail } from '@/model/tender';
import { TextLink } from '@/ui/text-link';
import { ContextTitle } from '@/ui/common-layout/context-title';
import { cardText } from './strings';

/** The listing the header points to: the first one with a safe http(s) URL. */
export const originalListing = (t: Pick<TenderDetail, 'listings'>) =>
  t.listings.find((l) => isHttpUrl(l.url));

/** «Номер …» and the «Оригинал на площадке» link. Non-http(s) URLs are never rendered as links. */
export function CardTitle({ tender }: { tender: TenderDetail }) {
  const original = originalListing(tender);
  return (
    <ContextTitle
      label={cardText.number}
      value={tender.listings[0].number}
      extra={
        original ? (
          <TextLink
            component="a"
            size="s"
            href={original.url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="original-link"
          >
            {cardText.original}
          </TextLink>
        ) : null
      }
    />
  );
}
