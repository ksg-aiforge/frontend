import { Flex } from '@mantine/core';

import { Loader } from '../loader';
import classes from './dropzone.module.css';
import {
  ReactNode,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from 'react';
import {
  Dropzone as MantineDropzone,
  DropzoneProps as MantineDropzoneProps,
  FileWithPath,
} from '@mantine/dropzone';
import { Text } from '../text';
import { Title } from '../title';
import { IconButton } from '../icon-button';
import { IconDelete } from '../assets/icons/icon-delete';
import { IconUpload } from '../assets/icons/icon-upload';
import { Button } from '../button';
import { TextLink } from '../text-link';
import Link from 'next/link';
import { useNotifications } from '../notification';
import cx from 'clsx';
import { humanFileSize } from '../utils/fileSize';

export type DropzoneVariant = 'button' | 'area';

export const DropzoneTheme = {
  classNames: {
    root: classes.root,
  },
};

export interface ExtendedFile extends FileWithPath {
  url?: string;
}

export interface DropzoneFilePreviewProps {
  file: ExtendedFile | null | undefined;
  onClear?: () => void;
  mt?: number;
}

/**
 * Строка прикреплённого файла (concept-reference §3.3), вынесена из `Dropzone`
 * отдельным компонентом (P2-2 ревью волны 2): модалу «Добавить заявку» она
 * нужна полноширинной строкой ПОД сеткой 2×3, а не внутри её 6-й (половинной)
 * ячейки — `Dropzone` там рендерит только кнопку (`withPreview={false}`).
 */
export const DropzoneFilePreview: React.FC<DropzoneFilePreviewProps> = ({
  file,
  onClear,
  mt = 14,
}) => {
  if (!file) return null;

  // Бейдж — расширение файла, а не захардкоженное «PDF»: компонент общий
  // для всех типов вложений (CSV импорта, doc/xlsx подбора и т.д.).
  const fileExtension = file.name
    ? (file.name.split('.').pop() || 'file').slice(0, 4).toUpperCase()
    : '';

  return (
    <Flex
      mt={mt}
      align="center"
      gap={10}
      className={classes.fileRow}
      style={{ zIndex: 1 }}
    >
      <span className={classes.fileBadge}>{fileExtension}</span>
      <Flex direction="column" gap={0} style={{ minWidth: 0, flex: 1 }}>
        {file.url ? (
          <TextLink className={classes.fileName} size="m">
            <Link
              onClick={(e) => e.stopPropagation()}
              target="_blank"
              href={file?.url}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              {file.name}
            </Link>
          </TextLink>
        ) : (
          <Text size="m" className={classes.fileName}>
            {file.name}
          </Text>
        )}
        {typeof file.size === 'number' && (
          <Text size="m" className={classes.fileSize}>
            {humanFileSize(file.size)}
          </Text>
        )}
      </Flex>
      <IconButton
        size="xs"
        kind="grey"
        onClick={(e) => {
          e.stopPropagation();
          onClear?.();
        }}
      >
        <IconDelete width={15} height={15} />
      </IconButton>
    </Flex>
  );
};

export interface DropzoneHandle {
  clearFile(): void;
}
export interface DropzoneProps extends MantineDropzoneProps {
  label?: string;
  title?: string;
  defaultFile?: ExtendedFile;
  loading?: boolean;
  onClear?: () => void;
  error?: string;
  withPreview?: boolean;
  /** 'button' — серая кнопка (по умолчанию); 'area' — пунктирная зона с иконкой. */
  variant?: DropzoneVariant;
  /** Подпись под промптом в варианте 'area' (например, список форматов). */
  description?: ReactNode;
  /**
   * Вид кнопки-триггера в варианте 'button' (P2-1 ревью волны 2): 'sm' (по
   * умолчанию) — прежний общий вид для всех потребителей (`w="max-content"`,
   * `size="sm"`, `kind="grey"`, без иконки, превью строкой выше кнопки).
   * 'md' — вид модала «Добавить заявку» (§3.2): `w="100%"`, `size="md"`,
   * `kind="secondary"`, иконка загрузки, превью строкой ниже кнопки. Задаёт
   * его только сам модал через проп, остальные потребители вид не меняли.
   */
  triggerSize?: 'sm' | 'md';
  /** Точечная поправка стиля кнопки-триггера (напр. высота 34 у «Заменить
   *  файл» в подвале документа — не входит в шкалу Button). */
  triggerStyle?: React.CSSProperties;
}

export const Dropzone = forwardRef<DropzoneHandle, DropzoneProps>(
  (
    {
      onDrop,
      label,
      defaultFile,
      onClear,
      title = 'Добавить файл',
      loading,
      disabled,
      error,
      withPreview = true,
      variant = 'button',
      description,
      triggerSize = 'sm',
      triggerStyle,
      ...rest
    }: DropzoneProps,
    ref,
  ) => {
    const [file, setFile] = useState<ExtendedFile | null>(null);
    const { showNotification } = useNotifications();

    useEffect(() => {
      defaultFile?.url && setFile(defaultFile);
    }, [defaultFile]);

    useImperativeHandle(ref, () => ({
      clearFile: () => {
        setFile(null);
      },
    }));

    // В варианте 'area' строка файла — единственное содержимое зоны и стоит по
    // центру 88px-зоны (P3 ревью волны 2); отступ сверху нужен только в
    // варианте 'button', где она идёт следом за кнопкой.
    const preview = (
      <DropzoneFilePreview
        file={file}
        mt={variant === 'area' ? 0 : 14}
        onClear={() => {
          setFile(null);
          onClear?.();
        }}
      />
    );

    return (
      <Flex gap={6} direction="column">
        {!!label && <Title order={5}>{label}</Title>}
        <MantineDropzone
          onDrop={(file) => {
            setFile(file[0]);
            onDrop(file);
          }}
          onReject={(files) => {
            files.forEach(({ errors }) => {
              errors.forEach(({ code, message }) => {
                if (code === 'file-too-large') {
                  showNotification({
                    type: 'error',
                    message: `Размер файла превышает ${humanFileSize(
                      rest.maxSize || 1024 * 1024 * 25,
                    )}`,
                  });
                } else {
                  showNotification({
                    type: 'error',
                    message,
                  });
                }
              });
            });
            console.log('rejected files', files);
          }}
          maxSize={1024 * 1024 * 25}
          multiple={false}
          accept={{
            'image/png': ['.png'],
            'image/jpeg': ['.jpeg', '.jpg'],
            'image/webp': ['.webp'],
            'text/plain': ['.txt'],
            'application/pdf': ['.pdf'],
            'application/msword': ['.doc', '.docx'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
              ['.doc', '.docx'],
            'application/zip': ['.zip'],
            'application/x-zip-compressed': ['.zip'],
            'application/vnd.rar': ['.rar'],
            'application/x-7z-compressed': ['.7z'],
            'application/rtf': ['.rtf'],
            'application/vnd.ms-excel': ['.xls', '.xlsx'],
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
              ['.xlsx', '.xls'],
            'text/html': ['.html'],
            'application/xml': ['.xml'],
            'text/csv': ['.csv'],
            'message/rfc822': ['.eml'],
            'application/vnd.ms-outlook': ['.eml', '.msg'],
          }}
          disabled={disabled}
          {...rest}
          style={{
            ...(disabled || loading
              ? {
                  ...(rest.style || {}),
                  pointerEvents: 'none',
                  opacity: preview ? 0.5 : 1,
                }
              : rest.style || {}),
          }}
          classNames={{
            root: cx(variant === 'area' && classes.area),
            inner: cx(!loading && classes.inner),
          }}
        >
          {variant === 'area' ? (
            loading ? (
              <Loader size="sm" style={{ zIndex: 1 }} />
            ) : file ? (
              preview
            ) : (
              <Flex
                direction="column"
                align="center"
                gap={4}
                style={{ zIndex: 1 }}
              >
                <Text size="m" className={classes.areaText}>
                  <IconUpload
                    width={18}
                    height={18}
                    className={classes.areaIcon}
                  />
                  Перетащите файл или{' '}
                  <Text span size="m" className={classes.areaLink}>
                    выберите на компьютере
                  </Text>
                </Text>
                {!!description && (
                  <Text size="s" className={classes.areaDesc}>
                    {description}
                  </Text>
                )}
              </Flex>
            )
          ) : triggerSize === 'md' ? (
            <>
              <Button
                w="100%"
                loading={loading}
                disabled={disabled}
                style={{ zIndex: 1 }}
                size="md"
                kind="secondary"
                leftSection={
                  <IconUpload
                    width={15}
                    height={15}
                    className={classes.triggerIcon}
                  />
                }
              >
                {title}
              </Button>
              {withPreview && preview}
            </>
          ) : (
            <>
              {withPreview && preview}
              <Button
                w="max-content"
                loading={loading}
                disabled={disabled}
                style={{ zIndex: 1, ...triggerStyle }}
                size="sm"
                kind="grey"
              >
                {title}
              </Button>
            </>
          )}
          {error && (
            <Text className={classes.error} mt={6} size="m">
              {error}
            </Text>
          )}
        </MantineDropzone>
      </Flex>
    );
  },
);
