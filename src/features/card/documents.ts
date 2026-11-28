import { isHttpUrl } from '@/domain/url';
import type { TenderDetail } from '@/model/tender';
import { cardText } from './strings';

export function documentFiles(tender: Pick<TenderDetail, 'files'>) {
  return tender.files.map((file, index) => ({
    id: file.id || `legacy-${index}`,
    label: file.parsed === true ? `${file.name} · ${cardText.docs.parsed}` : file.name,
    previewUrl: file.previewUrl,
    originalUrl: file.originalUrl || (isHttpUrl(file.url) ? file.url : undefined),
    state: file.previewState ?? 'unavailable',
  }));
}
