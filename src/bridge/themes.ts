import type { PipelineId, PipelineThemeTokens } from './types';

export const PIPELINE_THEMES: Record<PipelineId, PipelineThemeTokens> = {
  A: {
    id: 'A',
    name: 'Creator & Growth Content Studio',
    bg: '#090D16',
    surface: '#111827',
    surfaceElevated: '#1A2333',
    border: '#263248',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    primary: '#F59E0B',
    secondary: '#22D3EE',
    success: '#34D399',
    accent: '#22D3EE',
  },
  B: {
    id: 'B',
    name: 'EdTech & Language Dojo',
    bg: '#0F172A',
    surface: '#1E293B',
    surfaceElevated: '#26354D',
    border: '#334155',
    text: '#F8FAFC',
    textMuted: '#CBD5E1',
    primary: '#6366F1',
    secondary: '#10B981',
    success: '#10B981',
    accent: '#F472B6',
  },
  C: {
    id: 'C',
    name: 'Interactive WebGL & Cinema',
    bg: '#0B0A10',
    surface: '#14121D',
    surfaceElevated: '#1D1A2B',
    border: '#2E2942',
    text: '#F8FAFC',
    textMuted: '#A1A1AA',
    primary: '#E5A93C',
    secondary: '#A855F7',
    success: '#38BDF8',
    accent: '#A855F7',
  },
};

export function getPipelineTheme(pipeline: PipelineId): PipelineThemeTokens {
  return PIPELINE_THEMES[pipeline];
}

export function applyPipelineThemeVars(
  pipeline: PipelineId,
  root?: HTMLElement | null
): PipelineThemeTokens {
  const theme = getPipelineTheme(pipeline);
  const target =
    root ?? (typeof document !== 'undefined' ? document.documentElement : null);

  if (target) {
    target.setAttribute('data-mrluke-pipeline', pipeline);
    target.style.setProperty('--mrluke-bg', theme.bg);
    target.style.setProperty('--mrluke-surface', theme.surface);
    target.style.setProperty('--mrluke-surface-elevated', theme.surfaceElevated);
    target.style.setProperty('--mrluke-border', theme.border);
    target.style.setProperty('--mrluke-text', theme.text);
    target.style.setProperty('--mrluke-text-muted', theme.textMuted);
    target.style.setProperty('--mrluke-primary', theme.primary);
    target.style.setProperty('--mrluke-secondary', theme.secondary);
    target.style.setProperty('--mrluke-success', theme.success);
    target.style.setProperty('--mrluke-accent', theme.accent);
  }

  return theme;
}
