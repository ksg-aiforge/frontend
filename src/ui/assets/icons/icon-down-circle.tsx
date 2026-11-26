import { CSSProperties } from '@mantine/core';

export const IconDownCircle: React.FC<{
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
    <g clip-path="url(#clip0_1426_7427)">
      <path
        d="M11.1789 6.08887H10.3414C10.1593 6.08887 9.98608 6.17637 9.87894 6.32458L8.00037 8.92101L6.12179 6.32458C6.01465 6.17637 5.84322 6.08887 5.65929 6.08887H4.82179C4.70572 6.08887 4.63787 6.22101 4.70572 6.31565L7.88429 10.7085C7.94144 10.7871 8.05751 10.7871 8.11465 10.7085L11.2932 6.31565C11.3629 6.22101 11.295 6.08887 11.1789 6.08887Z"
        fill="currentColor"
      />
      <path
        d="M8 0C3.58214 0 0 3.58214 0 8C0 12.4179 3.58214 16 8 16C12.4179 16 16 12.4179 16 8C16 3.58214 12.4179 0 8 0ZM8 14.6429C4.33214 14.6429 1.35714 11.6679 1.35714 8C1.35714 4.33214 4.33214 1.35714 8 1.35714C11.6679 1.35714 14.6429 4.33214 14.6429 8C14.6429 11.6679 11.6679 14.6429 8 14.6429Z"
        fill="currentColor"
      />
    </g>
    <defs>
      <clipPath id="clip0_1426_7427">
        <rect width={width} height={height} fill="white" />
      </clipPath>
    </defs>
  </svg>
);
