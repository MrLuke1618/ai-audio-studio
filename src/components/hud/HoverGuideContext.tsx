import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FC,
  type ReactNode,
} from 'react';

export interface HoverGuideInfo {
  text: string;
  hotkey?: string;
}

interface HoverGuideContextValue {
  activeGuide: HoverGuideInfo | null;
}

const HoverGuideContext = createContext<HoverGuideContextValue | null>(null);

function extractGuideFromTarget(target: EventTarget | null): HoverGuideInfo | null {
  if (!(target instanceof HTMLElement)) return null;
  const el = target.closest<HTMLElement>(
    '[data-guide], button, a, select, input, textarea, [role="button"]',
  );
  if (!el) return null;

  const customText = el.getAttribute('data-guide')?.trim();
  const hotkey = el.getAttribute('data-guide-key')?.trim() || undefined;
  if (customText) return { text: customText, hotkey };

  // Never echo short button labels; only accept full descriptive sentences
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria && aria.length >= 28 && aria.includes(' ')) return { text: aria, hotkey };

  const title = el.getAttribute('title')?.trim();
  if (title && title.length >= 28 && title.includes(' ')) return { text: title, hotkey };

  return null;
}

export const HoverGuideProvider: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => {
  const [activeGuide, setActiveGuide] = useState<HoverGuideInfo | null>(null);

  const onMouseOver = useCallback((e: React.MouseEvent<HTMLElement>) => {
    setActiveGuide(extractGuideFromTarget(e.target));
  }, []);

  const onMouseLeave = useCallback(() => {
    setActiveGuide(null);
  }, []);

  const onFocusIn = useCallback((e: React.FocusEvent<HTMLElement>) => {
    const info = extractGuideFromTarget(e.target);
    if (info) setActiveGuide(info);
  }, []);

  const onBlur = useCallback((e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setActiveGuide(null);
    }
  }, []);

  const value = useMemo<HoverGuideContextValue>(() => ({ activeGuide }), [activeGuide]);

  return (
    <HoverGuideContext.Provider value={value}>
      <div
        className={className ?? 'contents'}
        onMouseOver={onMouseOver}
        onMouseLeave={onMouseLeave}
        onFocus={onFocusIn}
        onBlur={onBlur}
      >
        {children}
      </div>
    </HoverGuideContext.Provider>
  );
};

export const HoverGuideBar: FC<{
  defaultText: string;
  accentColor?: string;
  className?: string;
}> = ({ defaultText, accentColor = '#2DD4BF', className = '' }) => {
  const ctx = useContext<HoverGuideContextValue | null>(HoverGuideContext);
  const guide = ctx?.activeGuide ?? null;
  const displayText = guide?.text || defaultText;

  return (
    <div
      data-testid="hover-guide-bar"
      aria-live="polite"
      className={`min-h-[52px] shrink-0 border-t border-[#1E293B] bg-[#06090F]/98 px-4 sm:px-5 py-2.5 flex items-center gap-3 select-none ${className}`}
    >
      <span
        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded border bg-[#0B1220] text-xs font-bold uppercase tracking-wider font-mono"
        style={{ borderColor: `${accentColor}88`, color: accentColor }}
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none shrink-0" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>GUIDE</span>
      </span>

      {guide?.hotkey && (
        <span className="shrink-0 px-2 py-0.5 rounded border border-amber-400/60 bg-[#1B1408] text-xs font-bold text-amber-300 font-mono">
          {guide.hotkey}
        </span>
      )}

      <span
        className={`text-sm sm:text-base leading-snug ${
          guide ? 'font-medium text-[#F8FAFC]' : 'text-[#94A3B8]'
        }`}
      >
        {displayText}
      </span>
    </div>
  );
};
