import React from 'react';
import { getPipelineTheme } from './themes';
import type { PipelineId } from './types';

export interface FooterWatermarkProps {
  pipeline?: PipelineId;
  appLabel?: string;
}

export function FooterWatermark({
  pipeline = 'A',
  appLabel,
}: FooterWatermarkProps): React.ReactElement {
  const theme = getPipelineTheme(pipeline);
  const currentYear = new Date().getFullYear();

  return (
    <footer
      data-testid="mrluke-footer-watermark"
      style={{
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        padding: '12px 16px',
        borderTop: `1px solid ${theme.border}`,
        backgroundColor: theme.bg,
        color: '#CBD5E1',
        fontSize: '12px',
        lineHeight: 1.5,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <span>© 2025–{currentYear} Developed by MrLuke1618.</span>
      {appLabel ? (
        <span style={{ color: theme.textMuted }}>{appLabel}</span>
      ) : (
        <span style={{ color: theme.textMuted }}>MrLuke1618 Interoperable AI Ecosystem</span>
      )}
    </footer>
  );
}
