import { useEffect, useState, type FC, type ReactNode } from 'react';
import { HoverGuideBar, HoverGuideProvider } from './HoverGuideContext';

export type EcosystemWing = 'creator-lab' | 'growth-ops' | 'language-dojo';

const WING_META: Record<EcosystemWing, { label: string; accent: string }> = {
  'creator-lab': { label: 'CREATOR LAB', accent: '#2DD4BF' },
  'growth-ops': { label: 'GROWTH OPS', accent: '#34D399' },
  'language-dojo': { label: 'LANGUAGE DOJO', accent: '#818CF8' },
};

export interface EcosystemHudShellProps {
  title: string;
  wing: EcosystemWing;
  badgeIcon?: ReactNode;
  topStrip?: ReactNode;
  headerCenter?: ReactNode;
  headerRight?: ReactNode;
  defaultGuide?: string;
  children: ReactNode;
}

export const EcosystemHudShell: FC<EcosystemHudShellProps> = ({
  title,
  wing,
  badgeIcon,
  topStrip,
  headerCenter,
  headerRight,
  defaultGuide = 'Move your cursor over any button, tab, or control to see what will happen when you click it.',
  children,
}) => {
  const meta = WING_META[wing];
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isEmbedded = typeof window !== 'undefined' && window.parent !== window;

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10' && isEmbedded) {
        e.preventDefault();
        e.stopPropagation();
        window.parent.postMessage({ type: 'PORTFOLIO_EXIT_GAME' }, '*');
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isEmbedded]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <HoverGuideProvider className="h-[100dvh] w-screen overflow-hidden bg-[#05070B] text-[#F8FAFC] flex flex-col select-none">
      {topStrip && <div className="shrink-0">{topStrip}</div>}
      {/* TOP GAME-HUD BAR */}
      <header className="min-h-[52px] shrink-0 border-b border-[#1E293B] bg-[#090D16] px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider shrink-0"
            style={{ backgroundColor: `${meta.accent}22`, color: meta.accent }}
          >
            {badgeIcon}
            <span>{meta.label}</span>
          </span>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
            {title}
          </h1>
          <span className="hidden xl:inline-block font-mono text-[11px] text-[#64748B] ml-2">
            @2026 Developed by MrLuke1618.
          </span>
        </div>

        {headerCenter && (
          <div className="flex items-center gap-1.5 min-w-0">{headerCenter}</div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {headerRight}
          <button
            type="button"
            onClick={toggleFullscreen}
            data-guide={
              isFullscreen
                ? 'Exit fullscreen mode and return to normal window framing.'
                : 'Expand this app to fill your entire screen.'
            }
            data-guide-key="[F11]"
            className="min-h-[34px] px-2.5 rounded-lg border border-[#1E293B] bg-[#05070B] hover:border-[#334155] text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 transition"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none shrink-0" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {isFullscreen ? (
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              ) : (
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              )}
            </svg>
            <span className="hidden sm:inline">{isFullscreen ? 'Window' : 'Fullscreen'}</span>
          </button>
        </div>
      </header>

      {/* ZERO-SCROLLBAR ADAPTIVE BENTO WORKSPACE */}
      <main className="flex-1 min-h-0 overflow-hidden p-3 sm:p-4 flex flex-col gap-3">
        {children}
      </main>

      {/* DEDICATED BELOW-MENU ON-HOVER GUIDE ZONE */}
      <HoverGuideBar defaultText={defaultGuide} accentColor={meta.accent} />
    </HoverGuideProvider>
  );
};
