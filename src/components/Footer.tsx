import React, { useMemo, useContext } from 'react';
import { LanguageContext } from '../contexts/LanguageContext';
import { translations } from '../translations';
import { FooterWatermark } from '../bridge';

const Footer: React.FC = () => {
  const { language } = useContext(LanguageContext);
  const quotes = translations.quotes;

  const randomQuote = useMemo(() => {
    const index = Math.floor(Math.random() * quotes.length);
    return quotes[index][language];
  }, [language, quotes]);

  return (
    <div className="mt-auto border-t border-[#263248] bg-[#090D16]">
      <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <a
            href="https://www.youtube.com/@luke1618gamer"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
            className="hover:text-amber-400 transition-colors"
          >
            YouTube
          </a>
          <span className="text-[#263248]">·</span>
          <a
            href="https://www.tiktok.com/@hoangcao2704"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
            className="hover:text-cyan-400 transition-colors"
          >
            TikTok
          </a>
          <span className="text-[#263248]">·</span>
          <a
            href="https://www.linkedin.com/in/hoangminhcao"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="hover:text-amber-400 transition-colors"
          >
            LinkedIn
          </a>
        </div>
        <p className="italic text-slate-300 max-w-md truncate">&ldquo;{randomQuote}&rdquo;</p>
      </div>
      <FooterWatermark pipeline="A" appLabel="Step 4 · Audio Console, VO & Subtitles" />
    </div>
  );
};

export default Footer;
