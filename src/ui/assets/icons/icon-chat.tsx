import { CSSProperties } from '@mantine/core';

export const IconChat: React.FC<{
  className?: string;
  width?: number;
  height?: number;
  style?: CSSProperties;
}> = ({ className, width = 16, height = 16, style }) => (
  <svg
    width={width}
    height={height}
    className={className}
    style={style}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M21 14a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    <circle cx="8.5" cy="9.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="9.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="9.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
