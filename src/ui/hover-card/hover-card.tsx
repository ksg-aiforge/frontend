import {
  HoverCard as MantineHoverCard,
  HoverCardProps as MantineHoverCardProps,
  Group,
  CSSProperties,
} from '@mantine/core';
import { Text } from '../text';
import classes from './hover-card.module.css';
import { ReactNode, useEffect, useRef, useState } from 'react';
export interface HoverCardProps extends MantineHoverCardProps {
  text: string | ReactNode;
  target: ReactNode;
  disabled?: boolean;
  alwaysShow?: boolean;
  style?: CSSProperties;
}

export const HoverCardTheme = {
  classNames: {
    dropdown: classes.dropdown,
  },
};

export const HoverCard: React.FC<HoverCardProps> = ({
  text,
  target,
  disabled,
  alwaysShow = false,
  style,
  withinPortal = true,
  ...rest
}) => {
  const targetRef = useRef<HTMLDivElement>(null);
  const [_, kostil] = useState(true);

  //TODO: выяснить почему при переходе со страницы подбора на деталку позиции и обратно - пропадает targetRef у заголовка позиции
  useEffect(() => {
    kostil((val) => !val);
  }, []);

  const isContentOverflow =
    targetRef.current &&
    Number(targetRef?.current?.clientWidth) <
      Number(targetRef?.current?.scrollWidth);

  return (
    <Group justify="center" style={{ overflow: 'hidden' }}>
      <MantineHoverCard
        disabled={Boolean(disabled) || (!alwaysShow && !isContentOverflow)}
        withinPortal={withinPortal}
        {...rest}
        keepMounted={false}
      >
        <MantineHoverCard.Target ref={targetRef}>
          {target}
        </MantineHoverCard.Target>
        <MantineHoverCard.Dropdown style={style}>
          <Text size="l">{text}</Text>
        </MantineHoverCard.Dropdown>
      </MantineHoverCard>
    </Group>
  );
};
