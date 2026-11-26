import { CSSProperties } from '@mantine/core';
import logo from '../images/logo.png';
import logo2x from '../images/logo@2x.png';

/** Знак dealmate (файл владельца, 13.09.2026). Словомарка — текстом, см. Sidebar и /auth. */
export const Logo: React.FC<{
  className?: string;
  style?: CSSProperties;
  width?: number;
  height?: number;
}> = ({ className, width = 38, height = 38, style }) => (
  <img
    src={logo.src}
    srcSet={`${logo2x.src} 2x`}
    width={width}
    height={height}
    alt="dealmate"
    className={className}
    style={{ display: 'block', borderRadius: '50%', ...style }}
  />
);
