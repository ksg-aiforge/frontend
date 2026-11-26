import { Document, Page, pdfjs, type DocumentProps } from 'react-pdf';
import {
  FC,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from 'react';
import classes from './pdf-document.module.css';
import { Flex } from '@mantine/core';
import {
  normalizeSearchText as normalizeText,
  stripParenthesesContent,
  type MatchOccurrence,
} from '../utils/search';
import { Text } from '../text';
import { TextLink } from '../text-link';
import Link from 'next/link';
// Use local worker bundled with the app (no external request).
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

// Pages whose placeholder enters this margin around the scroll viewport get
// rendered (about 1.5 viewport heights above and below).
const LAZY_ROOT_MARGIN = '150% 0px';
// The first pages are rendered right away, without waiting for the observer.
const EAGER_PAGES = 2;
// A4 height/width ratio, used until the first page is measured.
const DEFAULT_PAGE_RATIO = 1.414;

const findScrollableAncestor = (el: HTMLElement | null): HTMLElement | null => {
  let node = el?.parentElement ?? null;
  while (node) {
    const { overflowY } = window.getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
};

type PageTextHit = {
  pageIndex: number;
  /** Occurrence of the text inside that page, when a 1:1 mapping is known. */
  occurrence?: MatchOccurrence;
};

/**
 * Finds the page that holds the searched text using extracted page text
 * (no DOM needed), mirroring the matching rules of findMatchingTextSpans.
 * `pages` is the normalized text of every text item per page.
 */
const locateTextPage = (
  pages: string[][],
  text: string,
  sortIndex?: number,
  occurrence?: MatchOccurrence,
): PageTextHit | null => {
  const query = normalizeText(stripParenthesesContent(text));
  if (!query) return null;

  // Flow 1: a sort index item followed by an item with the title start.
  if (sortIndex !== undefined && sortIndex !== null) {
    const sortIndexValue = String(sortIndex).trim();
    const titleAnchorChunk = query.slice(0, 8);
    if (sortIndexValue && titleAnchorChunk) {
      for (let p = 0; p < pages.length; p++) {
        const items = pages[p];
        for (let a = 0; a < items.length; a++) {
          if (items[a] !== sortIndexValue) continue;
          const last = Math.min(a + 2, items.length - 1);
          for (let i = a + 1; i <= last; i++) {
            if (items[i].includes(titleAnchorChunk)) return { pageIndex: p };
          }
        }
      }
    }
  }

  // Flow 2: contiguous match over the concatenated text without spaces.
  const queryNoSpace = query.replace(/\s+/g, '');
  if (!queryNoSpace) return null;
  const hitsPerPage = pages.map((items) => {
    const joined = items.join('').replace(/\s+/g, '');
    let count = 0;
    for (
      let i = joined.indexOf(queryNoSpace);
      i !== -1;
      i = joined.indexOf(queryNoSpace, i + 1)
    ) {
      count++;
    }
    return count;
  });
  const total = hitsPerPage.reduce((sum, count) => sum + count, 0);
  if (!total) return null;

  if (
    occurrence &&
    occurrence.total === total &&
    occurrence.index >= 0 &&
    occurrence.index < total
  ) {
    let rest = occurrence.index;
    for (let p = 0; p < hitsPerPage.length; p++) {
      if (rest < hitsPerPage[p]) {
        return {
          pageIndex: p,
          occurrence: { index: rest, total: hitsPerPage[p] },
        };
      }
      rest -= hitsPerPage[p];
    }
  }
  return { pageIndex: hitsPerPage.findIndex((count) => count > 0) };
};

type PDFDocumentProxy = Parameters<
  NonNullable<DocumentProps['onLoadSuccess']>
>[0];

export type PDFDocumentHandle = {
  scrollToText: (
    text: string,
    sortIndex?: number,
    occurrence?: MatchOccurrence,
  ) => void;
};

export type PDFDocumentProps = {
  url: string;
  sourceFileUrl?: string;
  scale?: number;
  onRenderSuccess?: () => void;
  rotate?: number;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /** Ширина страницы до масштаба зумом (спека §4.3/§8.8) — считает контейнер
   *  вьюера через ResizeObserver (document-viewer.tsx). По умолчанию — прежние 730. */
  pageWidth?: number;
};

export const PDFDocument = forwardRef<PDFDocumentHandle, PDFDocumentProps>(
  (
    {
      url,
      sourceFileUrl,
      scale = 1,
      onRenderSuccess,
      rotate = 0,
      scrollContainerRef,
      pageWidth = 730,
    },
    ref,
  ) => {
    const [numPages, setNumPages] = useState<number | null>(null);
    // Height/width of every page (rotation 0); until all pages are measured
    // the first page's proportions are used for the rest.
    const [pageRatios, setPageRatios] = useState<number[]>([]);
    const [firstPageRatio, setFirstPageRatio] = useState(DEFAULT_PAGE_RATIO);
    // Bumped on every successful document load: wrappers are re-created then.
    const [loadId, setLoadId] = useState(0);
    // Zero-based indexes of pages that entered the lazy-render zone. Once a
    // page is rendered it stays rendered.
    const [renderedPages, setRenderedPages] = useState<Set<number>>(
      () => new Set(),
    );
    // Pages whose first render finished: their placeholder height is dropped.
    const [settledPages, setSettledPages] = useState<Set<number>>(
      () => new Set(),
    );
    // Search needs text layers of every page, so it can force full rendering.
    const [forceAll, setForceAll] = useState(false);
    const forceAllRef = useRef(false);
    const numPagesRef = useRef<number | null>(null);
    const pdfRef = useRef<PDFDocumentProxy | null>(null);
    // Normalized text items per page, extracted lazily for text search.
    const pageTextsRef = useRef<Promise<string[][]> | null>(null);
    const wrapperRefs = useRef<Map<number, HTMLDivElement>>(new Map());
    const scrollRequestIdRef = useRef(0);
    const HIGHLIGHT_CLASS = 'pdf-text-search-highlight';

    numPagesRef.current = numPages;

    useEffect(() => {
      if (!numPages) return;
      if (typeof IntersectionObserver === 'undefined') {
        // No observer support: fall back to rendering everything.
        setForceAll(true);
        return;
      }
      const wrappers = wrapperRefs.current;
      const root =
        scrollContainerRef?.current ??
        findScrollableAncestor(wrappers.get(0) ?? null);
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .map((entry) =>
              Number((entry.target as HTMLElement).dataset.pageIndex),
            );
          if (!visible.length) return;
          setRenderedPages((prev) => {
            if (visible.every((index) => prev.has(index))) return prev;
            const next = new Set(prev);
            visible.forEach((index) => next.add(index));
            return next;
          });
        },
        { root, rootMargin: LAZY_ROOT_MARGIN },
      );
      wrappers.forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    }, [numPages, loadId, scrollContainerRef]);

    const clearHighlights = (container: HTMLElement) => {
      container
        .querySelectorAll<HTMLElement>(`.${HIGHLIGHT_CLASS}`)
        .forEach((el) => el.classList.remove(HIGHLIGHT_CLASS));
    };

    const findMatchingTextSpans = (
      container: HTMLElement,
      text: string,
      sortIndex?: number,
      occurrence?: MatchOccurrence,
    ) => {
      const query = normalizeText(stripParenthesesContent(text));
      if (!query) return null;

      const textSpans = Array.from(
        container.querySelectorAll<HTMLElement>(
          '.react-pdf__Page__textContent span',
        ),
      );
      const spansToSearch = textSpans.length
        ? textSpans
        : Array.from(container.querySelectorAll<HTMLElement>('span'));
      if (!spansToSearch.length) return null;

      // Flow 1: find by sortIndex first, then verify title anchor nearby.
      if (sortIndex !== undefined && sortIndex !== null) {
        const sortIndexValue = String(sortIndex).trim();
        const titleAnchorChunk = query.slice(0, 8);

        if (sortIndexValue && titleAnchorChunk) {
          const sortIndexAnchors = spansToSearch
            .map((el, index) =>
              normalizeText(el.textContent || '') === sortIndexValue
                ? index
                : -1,
            )
            .filter((index) => index !== -1);

          for (const anchorIndex of sortIndexAnchors) {
            const maxLookAhead = Math.min(
              anchorIndex + 2,
              spansToSearch.length - 1,
            );
            for (let i = anchorIndex + 1; i <= maxLookAhead; i++) {
              const nearbyText = normalizeText(
                spansToSearch[i].textContent || '',
              );
              if (nearbyText.includes(titleAnchorChunk)) {
                return [spansToSearch[anchorIndex]];
              }
            }
          }
        }
      }

      // Flow 2: robust contiguous match across spans.
      // PDF text layers split text arbitrarily — mid-word, across a <br>,
      // line breaks, per-character spans, etc. Instead of walking spans with
      // fragile per-span heuristics, concatenate every span's normalized text
      // (with spaces stripped) into one string while remembering which span
      // each character came from, then locate the query inside it. This is
      // immune to however the renderer chose to chop the text up.
      const queryNoSpace = query.replace(/\s+/g, '');
      if (!queryNoSpace) return null;

      let joined = '';
      const charToSpan: number[] = [];
      spansToSearch.forEach((span, spanIndex) => {
        const normalized = normalizeText(span.textContent || '');
        for (const char of normalized) {
          if (char === ' ') continue;
          joined += char;
          charToSpan.push(spanIndex);
        }
      });

      // Collect every occurrence, not just the first — duplicate cards point at
      // the same text but must scroll to different spots.
      const hits: number[] = [];
      for (
        let i = joined.indexOf(queryNoSpace);
        i !== -1;
        i = joined.indexOf(queryNoSpace, i + 1)
      ) {
        hits.push(i);
      }
      if (!hits.length) return null;

      // With lazy rendering only a part of the pages may have a text layer.
      // If fewer hits than expected are found and some pages are not rendered
      // yet, report "not found" so the caller renders all pages and retries
      // instead of scrolling to the wrong occurrence.
      if (occurrence && hits.length < occurrence.total) {
        const total = numPagesRef.current ?? 0;
        const layers = container.querySelectorAll(
          '.react-pdf__Page__textContent',
        ).length;
        if (layers < total) return null;
      }

      // Pick the Nth occurrence only when the number of hits in the PDF matches
      // the number of cards sharing this text (clean 1:1 mapping). Otherwise the
      // text also appears outside matches — fall back to the first hit, i.e. the
      // previous behaviour, so we never scroll somewhere misleading.
      let matchIndex = hits[0];
      if (
        occurrence &&
        occurrence.total === hits.length &&
        occurrence.index >= 0 &&
        occurrence.index < hits.length
      ) {
        matchIndex = hits[occurrence.index];
      }

      const startSpanIndex = charToSpan[matchIndex];
      const endSpanIndex = charToSpan[matchIndex + queryNoSpace.length - 1];

      const matchedSpans: HTMLElement[] = [];
      for (let i = startSpanIndex; i <= endSpanIndex; i++) {
        matchedSpans.push(spansToSearch[i]);
      }
      return matchedSpans;
    };

    const scrollToElement = (scrollContainer: HTMLElement, el: HTMLElement) => {
      const containerRect = scrollContainer.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const top = elRect.top - containerRect.top + scrollContainer.scrollTop;

      const SCROLL_OFFSET_PX = 100;
      scrollContainer.scrollTo({
        top: Math.max(top - SCROLL_OFFSET_PX, 0),
        behavior: 'smooth',
      });
    };

    const renderPagesAround = (pageIndex: number) => {
      setRenderedPages((prev) => {
        const next = new Set(prev);
        for (let i = pageIndex - 1; i <= pageIndex + 1; i++) {
          if (i >= 0) next.add(i);
        }
        return next;
      });
    };

    const loadPageTexts = (): Promise<string[][]> => {
      const pdf = pdfRef.current;
      if (!pdf) return Promise.resolve([]);
      if (!pageTextsRef.current) {
        pageTextsRef.current = Promise.all(
          Array.from({ length: pdf.numPages }, async (_, i) => {
            const page = await pdf.getPage(i + 1);
            const content = await page.getTextContent();
            return content.items
              .map((item) => ('str' in item ? normalizeText(item.str) : ''))
              .filter(Boolean);
          }),
        );
      }
      return pageTextsRef.current;
    };

    const scrollToText = useCallback(
      (text: string, sortIndex?: number, occurrence?: MatchOccurrence) => {
        const scrollContainer = scrollContainerRef?.current;
        if (!scrollContainer) return;

        const requestId = ++scrollRequestIdRef.current;
        const maxAttempts = 30;
        const delayMs = 100;
        // rendered: search the pages already on screen;
        // lookup: locating the page through extracted text;
        // target: searching inside the located page only;
        // all: last resort, every page is rendered and searched.
        let mode: 'rendered' | 'lookup' | 'target' | 'all' = 'rendered';
        let target: PageTextHit | null = null;

        const startLookup = () => {
          mode = 'lookup';
          loadPageTexts()
            .then((pages) => {
              if (scrollRequestIdRef.current !== requestId) return;
              const hit = locateTextPage(pages, text, sortIndex, occurrence);
              if (hit) {
                target = hit;
                mode = 'target';
                renderPagesAround(hit.pageIndex);
              } else {
                startAll();
              }
            })
            .catch(() => {
              if (scrollRequestIdRef.current === requestId) startAll();
            });
        };

        const startAll = () => {
          mode = 'all';
          forceAllRef.current = true;
          setForceAll(true);
        };

        const attempt = (i: number) => {
          if (scrollRequestIdRef.current !== requestId) return;
          let matchingSpans: HTMLElement[] | null = null;
          if (mode === 'target' && target) {
            const wrapper = wrapperRefs.current.get(target.pageIndex);
            if (wrapper) {
              matchingSpans = findMatchingTextSpans(
                wrapper,
                text,
                sortIndex,
                target.occurrence,
              );
            }
          } else if (mode !== 'lookup') {
            matchingSpans = findMatchingTextSpans(
              scrollContainer,
              text,
              sortIndex,
              occurrence,
            );
          }
          if (matchingSpans?.length) {
            clearHighlights(scrollContainer);
            matchingSpans.forEach((span) =>
              span.classList.add(HIGHLIGHT_CLASS),
            );
            // Always scroll to the top (anchor) match.
            scrollToElement(scrollContainer, matchingSpans[0]);
            window.setTimeout(() => {
              if (scrollRequestIdRef.current !== requestId) return;
              clearHighlights(scrollContainer);
            }, 2000);
            return;
          }
          // Not found among the rendered pages: locate the page by its text.
          if (mode === 'rendered') startLookup();
          // Waiting for the text lookup does not use up the retry budget.
          const next = mode === 'lookup' ? i : i + 1;
          if (next >= maxAttempts) return;
          window.setTimeout(() => attempt(next), delayMs);
        };

        attempt(0);
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [scrollContainerRef],
    );

    useImperativeHandle(
      ref,
      () => ({
        scrollToText,
      }),
      [scrollToText],
    );

    const markSettled = (index: number) => {
      setSettledPages((prev) => {
        if (prev.has(index)) return prev;
        const next = new Set(prev);
        next.add(index);
        return next;
      });
    };

    if (!url) return null;

    // Placeholder size of a not yet rendered page; a quarter turn swaps sides.
    const placeholderWidth = pageWidth * scale;
    const placeholderHeight = (index: number) => {
      const ratio = pageRatios[index] ?? firstPageRatio;
      return placeholderWidth * (rotate % 180 === 0 ? ratio : 1 / ratio);
    };

    return (
      <Document
        file={url}
        className={classes.test}
        onLoadSuccess={(pdf) => {
          pdfRef.current = pdf;
          pageTextsRef.current = null;
          forceAllRef.current = false;
          setForceAll(false);
          setNumPages(pdf.numPages);
          setRenderedPages(new Set());
          setSettledPages(new Set());
          setPageRatios([]);
          setLoadId((id) => id + 1);
          // Page proportions: the first page right away, then every page so
          // placeholders of mixed-orientation documents have the right size.
          const ratioOf = async (n: number) => {
            const viewport = (await pdf.getPage(n)).getViewport({ scale: 1 });
            return viewport.width > 0
              ? viewport.height / viewport.width
              : DEFAULT_PAGE_RATIO;
          };
          ratioOf(1)
            .then((ratio) => {
              if (pdfRef.current === pdf) setFirstPageRatio(ratio);
            })
            .catch(() => undefined);
          // Page sizes in small batches so a 200-page document does not flood the pdf.js worker
          // while the first pages are still rendering.
          (async () => {
            const ratios: number[] = [];
            const BATCH = 10;
            for (let from = 1; from <= pdf.numPages; from += BATCH) {
              if (pdfRef.current !== pdf) return;
              const batch = await Promise.all(
                Array.from(
                  { length: Math.min(BATCH, pdf.numPages - from + 1) },
                  (_, i) => ratioOf(from + i),
                ),
              );
              ratios.push(...batch);
              if (pdfRef.current === pdf) setPageRatios([...ratios]);
            }
          })().catch(() => undefined);
        }}
        loading={
          <Flex justify="center" py={20}>
            <Text size="l">Загрузка…</Text>
          </Flex>
        }
        error={
          <Flex direction="column" align="center" gap={20}>
            <Text size="xl" fw={500}>
              Ошибка загрузки документа в PDF-просмотрщике
            </Text>
            <Text
              size="l"
              style={{
                textAlign: 'center',
                whiteSpace: 'pre-wrap',
              }}
            >
              {'Попробуйте скачать и открыть '}
              {sourceFileUrl && (
                <Link
                  href={sourceFileUrl}
                  target="_blank"
                  style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    width: '200px',
                  }}
                >
                  <TextLink size="l" style={{ display: 'inline-block' }}>
                    оригинальный файл
                  </TextLink>
                </Link>
              )}
            </Text>
          </Flex>
        }
        rotate={rotate}
      >
        {Array.from({ length: numPages ?? 0 }, (_, i) => {
          const isRendered =
            forceAll || i < EAGER_PAGES || renderedPages.has(i);
          return (
            <div
              key={i}
              data-page-index={i}
              ref={(el) => {
                if (el) wrapperRefs.current.set(i, el);
                else wrapperRefs.current.delete(i);
              }}
              style={
                settledPages.has(i)
                  ? undefined
                  : {
                      minWidth: placeholderWidth,
                      minHeight: placeholderHeight(i),
                    }
              }
            >
              {isRendered && (
                <Page
                  onRenderSuccess={() => {
                    markSettled(i);
                    onRenderSuccess && onRenderSuccess();
                  }}
                  loading={
                    <Flex justify="center" py={20}>
                      <Text size="l">Загрузка…</Text>
                    </Flex>
                  }
                  scale={scale}
                  pageNumber={i + 1}
                  width={pageWidth}
                  renderAnnotationLayer={false}
                />
              )}
            </div>
          );
        })}
      </Document>
    );
  },
);
