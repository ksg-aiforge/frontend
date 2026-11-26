import { CSSProperties } from '@mantine/core';

export const IconUpCircle: React.FC<{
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
    <g clip-path="url(#clip0_1426_7402)">
      <path
        d="M8.11563 5.29139C8.10248 5.27314 8.08517 5.25828 8.06515 5.24802C8.04512 5.23777 8.02295 5.23242 8.00045 5.23242C7.97795 5.23242 7.95578 5.23777 7.93575 5.24802C7.91573 5.25828 7.89842 5.27314 7.88527 5.29139L4.7067 9.68425C4.63884 9.77889 4.7067 9.91104 4.82277 9.91104H5.66027C5.84241 9.91104 6.01563 9.82354 6.12277 9.67532L7.99956 7.07889L9.87813 9.67532C9.98527 9.82354 10.1567 9.91104 10.3406 9.91104H11.1781C11.2942 9.91104 11.3621 9.77889 11.2942 9.68425L8.11563 5.29139Z"
        fill="currentColor"
      />
      <path
        d="M8 0C3.58214 0 0 3.58214 0 8C0 12.4179 3.58214 16 8 16C12.4179 16 16 12.4179 16 8C16 3.58214 12.4179 0 8 0ZM8 14.6429C4.33214 14.6429 1.35714 11.6679 1.35714 8C1.35714 4.33214 4.33214 1.35714 8 1.35714C11.6679 1.35714 14.6429 4.33214 14.6429 8C14.6429 11.6679 11.6679 14.6429 8 14.6429Z"
        fill="currentColor"
      />
    </g>
    <defs>
      <clipPath id="clip0_1426_7402">
        <rect width={width} height={height} fill="white" />
      </clipPath>
    </defs>
  </svg>
);
