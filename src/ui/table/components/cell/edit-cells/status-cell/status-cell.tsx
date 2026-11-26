import React from 'react';
import { Flex } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { SpecificationStatus } from '../../../../../dto/proto-stubs';
import { Badge, BadgeColor } from '../../../../../badge';
import { Tooltip } from '../../../../../tooltip';
import { Loader } from '../../../../../loader';

export interface StatusCellProps {
  status?: SpecificationStatus;
  error?: string;
}

export type SpecificationStatusKind = 'done' | 'processing' | 'error';

// Терминальные статусы — явные; вся остальная машина (NEW/OCR/…/CUSTOM_MAP)
// для оператора — «В обработке».
export const specificationStatusKind = (
  status?: SpecificationStatus,
): SpecificationStatusKind =>
  status === SpecificationStatus.SPECIFICATION_STATUS_COMPLETE
    ? 'done'
    : status === SpecificationStatus.SPECIFICATION_STATUS_ERROR
      ? 'error'
      : 'processing';

const VIEW: Record<
  SpecificationStatusKind,
  { text: string; color: BadgeColor }
> = {
  done: { text: 'Готово', color: BadgeColor.GREEN_LIGHT },
  processing: { text: 'В обработке', color: BadgeColor.BLUE },
  error: { text: 'Ошибка', color: BadgeColor.RED },
};

export const StatusCell: React.FC<StatusCellProps> = ({ status, error }) => {
  const kind = specificationStatusKind(status);
  const view = VIEW[kind];

  // Текст ошибки — подсказкой по наведению (в таблице это очевиднее клика);
  // клик по бейджу не перехватываем — пусть ведёт на деталку, как вся строка.
  if (kind === 'error') {
    return (
      <Tooltip
        position="bottom"
        multiline
        w={300}
        // Задержка, чтобы подсказка не выскакивала при проносе курсора
        // через колонку (дефолт Mantine — 0).
        openDelay={200}
        // Без анимации: подсказка монтируется синхронно (и в jsdom-тестах
        // видна сразу после наведения).
        transitionProps={{ duration: 0 }}
        label={
          <div>
            <div style={{ fontWeight: 700 }}>Обработка остановлена</div>
            <div>{error || '—'}</div>
          </div>
        }
      >
        {/* pointer — аффорданс «наведись»: за ховером есть контент. */}
        <Flex style={{ cursor: 'pointer' }}>
          <Badge
            text={view.text}
            color={view.color}
            size="s"
            leftSection={<IconInfoCircle size={12} />}
          />
        </Flex>
      </Tooltip>
    );
  }

  return (
    <Badge
      text={view.text}
      color={view.color}
      size="s"
      leftSection={
        kind === 'processing' ? (
          // Спиннер в тон бейджа BLUE→neutral (badge-color.ts): текст
          // ink-9, трек — line-3 (чуть темнее фона surface-3 бейджа).
          <Loader
            size={10}
            color="var(--mantine-color-ink-9)"
            trackColor="var(--mantine-color-line-3)"
          />
        ) : undefined
      }
    />
  );
};
