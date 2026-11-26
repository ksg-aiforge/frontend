export const IconArrow2Up: React.FC<{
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
      d="M7.99997 2V14M7.99997 2L13.1428 7.14286M7.99997 2L2.85712 7.14286"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);
