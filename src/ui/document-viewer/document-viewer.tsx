import { Flex } from '@mantine/core';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
  type UIEvent,
} from 'react';
import { useDebouncedCallback } from '@mantine/hooks';
import { FileWithPath } from '@mantine/dropzone';
import Link from 'next/link';
import {
  IconFileDownload,
  IconFileTypePdf,
  IconMinus,
  IconPlus,
} from '@tabler/icons-react';
import { useZoomMemory } from '../utils/useZoomMemory';
import { PDFDocument, type PDFDocumentHandle } from '../pdf-document';
import { IconButton } from '../icon-button';
import { Select } from '../select';
import { Dropzone } from '../dropzone';
import classes from './document-viewer.module.css';

export interface DocumentViewerFile {
  label: string;
  url: string;
}

export interface DocumentViewerProps {
  /** URL, который рендерит PDFDocument (selection: resultFile; spec: partnerSpecFile). */
  renderUrl: string;
  /** Что показать в области PDF, когда renderUrl пуст (напр. ошибка обработки) —
   * рамка с контролами (селект/зум/скачать) остаётся, меняется только контент. */
  emptyContent?: ReactNode;
  /** Исходный файл для скачивания и PDFDocument.sourceFileUrl. */
  sourceFileUrl?: string;
  /** Доп. кнопка скачивания (selection: resultFile). */
  resultDownloadUrl?: string;
  /** Список файлов для селекта; селект показывается при наличии файлов. */
  files?: DocumentViewerFile[];
  /** Значение селекта (selection оперирует sourceFile). */
  currentUrl?: string;
  onChangeFile?: (url: string) => void;
  /** namespace для памяти зума/поворота. */
  storageKey: string;
  /** Not rendered in AI Forge: the top toolbar is removed (pin, banner). Kept for Dealmate API parity. */
  pinnable?: boolean;
  isPinned?: boolean;
  onTogglePin?: () => void;
  /** Если задан — рендерим Dropzone «Заменить файл». */
  onDrop?: (files: FileWithPath[]) => void;
  uploadLoading?: boolean;
  uploadDisabled?: boolean;
  uploadTitle?: string;
  /** Слот в тулбаре (selection: баннер rule-matches). */
  topBannerSlot?: ReactNode;
  /** Слот в футере (selection: «Сделать приоритетным»). */
  footerActionsSlot?: ReactNode;
  pdfDocumentRef?: RefObject<PDFDocumentHandle | null>;
  pdfScrollRef?: RefObject<HTMLDivElement | null>;
  /** Скроллится сама область документа (а не внешний контейнер страницы): полоса прокрутки
   *  у документа, тулбар и подвал её не перекрывает. Тогда `pdfScrollRef` указывает на
   *  область просмотра, а внешний контейнер должен быть `overflow:hidden` с определённой
   *  высотой. `onViewerScroll` — обработчик прокрутки области (запоминание позиции). */
  scrollInside?: boolean;
  onViewerScroll?: (e: UIEvent<HTMLDivElement>) => void;
  onRenderSuccess?: () => void;
  /** @deprecated панель тулбара теперь всегда surface-0 (спека §4.3); слот-баннер
   *  сам решает свой фон (`topBannerSlot`). Проп оставлен ради совместимости. */
  headerBackgroundColor?: string;
}

export const DocumentViewer = ({
  renderUrl,
  emptyContent,
  sourceFileUrl,
  resultDownloadUrl,
  files,
  currentUrl,
  onChangeFile,
  storageKey,
  onDrop,
  uploadLoading,
  uploadDisabled,
  uploadTitle = 'Заменить файл',
  footerActionsSlot,
  pdfDocumentRef,
  pdfScrollRef,
  scrollInside,
  onViewerScroll,
  onRenderSuccess,
}: DocumentViewerProps) => {
  const { zoom, handleZoom } = useZoomMemory(storageKey);
  const [scale, setScale] = useState(zoom || 1);
  const containerRef = useRef<HTMLDivElement>(null);

  const increaseZoom = useDebouncedCallback(() => {
    setScale((value) => {
      const next = value + 0.1;
      handleZoom(next);
      return next;
    });
  }, 1);

  const decreaseZoom = useDebouncedCallback(() => {
    setScale((value) => {
      const next = Math.round(value) <= 0.4 ? 0.4 : value - 0.1;
      handleZoom(next);
      return next;
    });
  }, 1);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        e.deltaY < 0 ? increaseZoom() : decreaseZoom();
      }
    },
    [increaseZoom, decreaseZoom],
  );

  useEffect(() => {
    const el = containerRef.current;
    el?.addEventListener('wheel', handleWheel);
    return () => el?.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // Только файлы с непустым url — пустой url даёт опцию без value, на чём
  // Mantine Select падает ("Each option must have value property").
  const validFiles = (files ?? []).filter((file) => !!file.url);
  const showSelect = validFiles.length > 0;

  // Ширина страницы PDF = ширина области просмотра − 32 (её паддинг 16×2), спека §4.3/§8.8.
  // Меряем в useLayoutEffect — до первой отрисовки страниц (P2-5): иначе react-pdf
  // сперва рисует по умолчанию (730), затем по замеру, и восстановление прокрутки
  // (`useScrollMemory`) уезжает. Нулевую ширину (контейнер ещё свёрнут/невидим)
  // игнорируем, а обновления реже 8 px гасим через rAF, чтобы не перерисовывать
  // canvas всех страниц на каждый пиксель изменения окна/сайдбара.
  const viewerAreaRef = useRef<HTMLDivElement | null>(null);
  const [pageWidth, setPageWidth] = useState<number>();

  useLayoutEffect(() => {
    const el = viewerAreaRef.current;
    if (!el) return;

    const measure = () => Math.max(el.clientWidth - 32, 0);

    setPageWidth((prev) => {
      const next = measure();
      return next > 0 ? next : prev;
    });

    let frame: number | null = null;
    const observer = new ResizeObserver(() => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const next = measure();
        if (next <= 0) return;
        setPageWidth((prev) =>
          prev === undefined || Math.abs(prev - next) >= 8 ? next : prev,
        );
      });
    });
    observer.observe(el);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <Flex
      direction="column"
      w="100%"
      mih="100%"
      className={scrollInside ? classes.rootScrollInside : undefined}
      // flex-grow — чтобы заполнять высоту flex-родителя (selection) даже когда PDF
      // ещё грузится/упал и контент короткий; mih=100% покрывает блочного родителя (spec).
      style={{ flexGrow: 1 }}
      ref={containerRef}
    >
      <div
        className={classes.viewerArea}
        ref={(el) => {
          viewerAreaRef.current = el;
          if (scrollInside && pdfScrollRef) {
            (pdfScrollRef as MutableRefObject<HTMLDivElement | null>).current = el;
          }
        }}
        onScroll={scrollInside ? onViewerScroll : undefined}
      >
        <div className={classes.pageCard}>
          {renderUrl ? (
            pageWidth ? (
              <PDFDocument
                key={renderUrl}
                ref={pdfDocumentRef as any}
                url={renderUrl}
                sourceFileUrl={sourceFileUrl}
                scale={scale}
                onRenderSuccess={onRenderSuccess}
                scrollContainerRef={pdfScrollRef}
                pageWidth={pageWidth}
              />
            ) : null
          ) : (
            emptyContent
          )}
        </div>
      </div>

      <div className={classes.footer}>
        {showSelect ? (
          <div className={classes.footerSelectWrap}>
            <Select
              data={validFiles.map(({ label, url }) => ({ label, value: url }))}
              value={currentUrl}
              onChange={(value) => value && onChangeFile?.(value)}
              size="sm"
              comboboxProps={{
                width: 'max-content',
                position: 'top-start',
                middlewares: { flip: false, shift: false },
              }}
              styles={{
                // paddingInlineEnd — под шеврон явным числом (П3.1): инлайновая
                // высота 36 расходится с --input-height (38 у size="sm"), от
                // которого Mantine сам считает отступ под rightSection, и на
                // узкой колонке (свёрнутый сайдбар) текст наезжал на стрелку.
                input: {
                  height: 36,
                  minHeight: 36,
                  fontSize: 13.5,
                  paddingInlineEnd: 28,
                },
                dropdown: { minWidth: 230, maxWidth: 730 },
              }}
            />
          </div>
        ) : (
          // Без валидных файлов селекта нет — без замены ему кнопки подвала
          // («Заменить файл», скачивание, PDF) сбивались влево вместо правого
          // края (П3 финального ревью Плана 3: убранный `.spacer` был общим
          // для обоих случаев). Тот же растягивающийся элемент, что раньше
          // был у `.footerSelectWrap`, просто без самого поля.
          <div className={classes.footerSpacer} />
        )}
        <div className={classes.zoomGroup}>
          <button
            type="button"
            className={classes.iconBtn}
            onClick={decreaseZoom}
            aria-label="Уменьшить масштаб"
          >
            <IconMinus size={14} />
          </button>
          <span className={classes.zoomValue}>{`${(scale * 100).toFixed(0)}%`}</span>
          <button
            type="button"
            className={classes.iconBtn}
            onClick={increaseZoom}
            aria-label="Увеличить масштаб"
          >
            <IconPlus size={14} />
          </button>
        </div>
        {footerActionsSlot && (
          <div className={classes.footerActions}>{footerActionsSlot}</div>
        )}
        {onDrop && (
          <Dropzone
            loading={uploadLoading}
            disabled={uploadDisabled}
            title={uploadTitle}
            withPreview={false}
            onDrop={onDrop}
            triggerStyle={{ height: 36, minHeight: 36 }}
          />
        )}
        {sourceFileUrl && (
          <Link rel="noopener noreferrer" target="_blank" href={sourceFileUrl}>
            <IconButton
              size="sm"
              kind="grey"
              className={classes.footerIcon}
              aria-label="Скачать исходный файл"
            >
              <IconFileDownload size={16} />
            </IconButton>
          </Link>
        )}
        {resultDownloadUrl && (
          <Link
            rel="noopener noreferrer"
            target="_blank"
            href={resultDownloadUrl}
          >
            <IconButton
              size="sm"
              kind="grey"
              className={classes.footerIcon}
              aria-label="Скачать PDF"
            >
              <IconFileTypePdf size={16} />
            </IconButton>
          </Link>
        )}
      </div>
    </Flex>
  );
};
