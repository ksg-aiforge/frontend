import { CSSProperties } from '@mantine/core';
import mark from '../images/logo-mark.png';

/**
 * Знак dealmate. Файл `logo.png`/`logo@2x.png` (38/76 px) мылился на экранах 2x–3x, поэтому знак собран из
 * векторно-чёткого исходника Dealmate (`android-chrome-192x192.png`, тот же зелёный знак на прозрачном фоне) и
 * тёмного круга ink-9 (#13140F, как у плашки в `logo.png`). Пропорции и сдвиг знака сняты с `logo@2x.png`.
 * Словомарка — текстом, см. Sidebar и /auth.
 */
export const Logo: React.FC<{
  className?: string;
  style?: CSSProperties;
  width?: number;
  height?: number;
}> = ({ className, width = 38, height = 38, style }) => (
  <span
    role="img"
    aria-label="dealmate"
    className={className}
    style={{
      display: 'block',
      position: 'relative',
      flexShrink: 0,
      width,
      height,
      borderRadius: '50%',
      overflow: 'hidden',
      background: 'var(--mantine-color-ink-9)',
      ...style,
    }}
  >
    <img
      src={mark.src}
      alt=""
      draggable={false}
      style={{ position: 'absolute', left: '16.2%', top: '11.6%', width: '75.5%', height: '75.5%', display: 'block' }}
    />
  </span>
);
