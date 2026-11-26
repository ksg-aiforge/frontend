import { CSSProperties } from '@mantine/core';

export const IconArrowLeft: React.FC<{
  className?: string;
  width?: number;
  height?: number;
  stroke?: number;
  style?: CSSProperties;
}> = ({ className, width = 12, height = 12, stroke, style }) => (
  <svg
    width={width}
    height={height}
    stroke={stroke?.toString()}
    className={className}
    style={style}
    viewBox={`0 0 ${width} ${height}`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M8.25 1.5L3.75 6L8.25 10.5"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);
