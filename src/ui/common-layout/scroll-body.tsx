import { CSSProperties, FC, PropsWithChildren } from 'react';

const STYLE: CSSProperties = { flex: 1, minHeight: 0, minWidth: 0, overflowY: 'auto', overflowX: 'hidden' };

/** Vertical scroll area inside a bleed CommonLayout page for screens not yet rebuilt (AI Forge only, not from Dealmate). */
export const ScrollBody: FC<PropsWithChildren> = ({ children }) => <div style={STYLE}>{children}</div>;
