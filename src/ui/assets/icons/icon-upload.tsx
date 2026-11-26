export const IconUpload: React.FC<{
  className?: string;
  width?: number;
  height?: number;
}> = ({ className, width = 18, height = 18 }) => (
  <svg
    width={width}
    height={height}
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
    <path d="M7 9l5 -5 5 5" />
    <path d="M12 4v12" />
  </svg>
);
