export const IconArrow2Down: React.FC<{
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
      d="M7.99997 14V2M7.99997 14L13.1428 8.85714M7.99997 14L2.85712 8.85714"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);
