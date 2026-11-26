// Not in Dealmate (its icon set has no download glyph; it uses tabler IconFileDownload inline).
// Same props and style as the other custom icons; path is tabler's "download" outline.
export const IconDownload: React.FC<{
  className?: string;
  width?: number;
  height?: number;
  stroke?: number;
}> = ({ className, width = 24, height = 24, stroke = 1.5 }) => (
  <svg
    width={width}
    height={height}
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
    <path d="M7 11l5 5l5 -5" />
    <path d="M12 4l0 12" />
  </svg>
);
