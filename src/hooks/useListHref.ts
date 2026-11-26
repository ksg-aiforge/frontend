import { useEffect, useState } from 'react';
import { savedListHref } from '@/features/list/urlState';

/** Href of the card's "back to list" link: `/tenders` on the server and first paint, then with the saved list state. */
export function useListHref(): string {
  const [href, setHref] = useState('/tenders');
  useEffect(() => setHref(savedListHref()), []);
  return href;
}
