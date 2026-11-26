export const IconCommentFilled: React.FC<{
  className?: string;
  width?: number;
  height?: number;
  stroke?: number;
}> = ({ className, width = 24, height = 24, stroke }) => (
  <svg
    width={width}
    height={height}
    stroke={stroke?.toString()}
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Заливка «есть комментарий» — accent, не danger (P1-6 ревью волны 2: было
        зашито #DA1F2A, читалось как ошибка/удаление). Обводка — ink, для контраста
        белых иконок-линий поверх светлой accent-заливки. */}
    <path
      d="M18 4C18.7956 4 19.5587 4.31607 20.1213 4.87868C20.6839 5.44129 21 6.20435 21 7V15C21 15.7956 20.6839 16.5587 20.1213 17.1213C19.5587 17.6839 18.7956 18 18 18H13L8 21V18H6C5.20435 18 4.44129 17.6839 3.87868 17.1213C3.31607 16.5587 3 15.7956 3 15V7C3 6.20435 3.31607 5.44129 3.87868 4.87868C4.44129 4.31607 5.20435 4 6 4H18Z"
      fill="var(--mantine-color-accent-5)"
      stroke="var(--mantine-color-ink-9)"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M8 9H16M8 13H14"
      stroke="var(--mantine-color-ink-9)"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);
