import { CSSProperties } from '@mantine/core';

export const IconRetweet: React.FC<{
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
      d="M13.8971 3.92039C13.9491 3.96042 13.9491 4.03884 13.8971 4.07887L11.911 5.60774C11.8452 5.65836 11.75 5.61149 11.75 5.5285V4.49963H3.5C3.22386 4.49963 3 4.72349 3 4.99963V8.49963C3 8.77577 2.77614 8.99963 2.5 8.99963C2.22386 8.99963 2 8.77577 2 8.49963V4.99963C2 4.1712 2.67157 3.49963 3.5 3.49963H11.75V2.47076C11.75 2.38777 11.8452 2.3409 11.911 2.39152L13.8971 3.92039Z"
      fill="#1390DF"
    />
    <path
      d="M14 7.49963C14 7.22349 13.7761 6.99963 13.5 6.99963C13.2239 6.99963 13 7.22349 13 7.49963V10.9996C13 11.2758 12.7761 11.4996 12.5 11.4996H4.25V10.4708C4.25 10.3878 4.15476 10.3409 4.089 10.3915L2.10294 11.9204C2.05094 11.9604 2.05094 12.0388 2.10294 12.0789L4.089 13.6077C4.15476 13.6584 4.25 13.6115 4.25 13.5285V12.4996H12.5C13.3284 12.4996 14 11.8281 14 10.9996V7.49963Z"
      fill="#1390DF"
    />
  </svg>
);
