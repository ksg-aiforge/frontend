export const IconTask: React.FC<{
  className?: string;
  width?: number;
  height?: number;
}> = ({ className, width = 24, height = 24 }) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M3.60001 5.99998C3.60001 4.67449 4.67452 3.59998 6.00001 3.59998H18C19.3255 3.59998 20.4 4.67449 20.4 5.99998V18C20.4 19.3255 19.3255 20.4 18 20.4H6.00001C4.67452 20.4 3.60001 19.3255 3.60001 18V5.99998Z"
      stroke="#111111"
      stroke-width="1.4"
    />
    <path
      d="M8.39999 12.6L10.8 15L15.6 9.59998"
      stroke="#111111"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);
