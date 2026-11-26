export const IconArrow2Left: React.FC<{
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
    viewBox={`0 0 ${width} ${height}`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M1.99997 8.00021H14M1.99997 8.00021L7.14283 2.85735M1.99997 8.00021L7.14283 13.1431"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);
