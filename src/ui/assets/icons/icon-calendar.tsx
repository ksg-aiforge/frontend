import { CSSProperties } from '@mantine/core';

export const IconCalendar: React.FC<{
  className?: string;
  width?: number;
  height?: number;
  stroke?: number;
  style?: CSSProperties;
}> = ({ className, width = 16, height = 16, stroke, style }) => (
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
      fill-rule="evenodd"
      clip-rule="evenodd"
      d="M7.125 9.5C7.125 9.22386 7.34886 9 7.625 9H8.375C8.65114 9 8.875 9.22386 8.875 9.5V11.5C8.875 11.7761 8.65114 12 8.375 12C8.09886 12 7.875 11.7761 7.875 11.5V10H7.625C7.34886 10 7.125 9.77614 7.125 9.5Z"
      fill="currentColor"
    />
    <path
      fill-rule="evenodd"
      clip-rule="evenodd"
      d="M12.5 2.96C13.3284 2.96 14 3.57785 14 4.34V10.6447C14 11.1539 13.7893 11.6423 13.4142 12.0024L11.9191 13.4376C11.544 13.7977 11.0353 14 10.5049 14H3.5C2.67157 14 2 13.3822 2 12.62V4.34C2 3.57785 2.67157 2.96 3.5 2.96H4.5V2.48C4.5 2.2149 4.72386 2 5 2C5.27614 2 5.5 2.2149 5.5 2.48V2.96H10.5V2.48C10.5 2.2149 10.7239 2 11 2C11.2761 2 11.5 2.2149 11.5 2.48V2.96H12.5ZM3 4.34C3 4.14614 3.18332 3.92 3.5 3.92H4.5V5.12C4.5 5.3851 4.72386 5.6 5 5.6C5.27614 5.6 5.5 5.3851 5.5 5.12V3.92H10.5V5.12C10.5 5.3851 10.7239 5.6 11 5.6C11.2761 5.6 11.5 5.3851 11.5 5.12V3.92H12.5C12.8167 3.92 13 4.14614 13 4.34V6.5H3V4.34ZM3.5 13.04C3.18332 13.04 3 12.8139 3 12.62V7.5L13 7.49V10.64H12C11.1716 10.64 10.5 11.2847 10.5 12.08V13.04H3.5ZM11.5 12.08C11.5 11.8149 11.7239 11.6 12 11.6H12.4191L11.5 12.4824V12.08Z"
      fill="currentColor"
    />
  </svg>
);
