import React, { useMemo, useState } from 'react';
import { Tool } from '../types';
import { sanitizeSpokenText } from '../services/geminiService';

interface AudioConsoleDeckProps {
  activeTool: Tool;
  missionTitle: string;
  missionScript: string;
  srtPreview: string;
  language: 'en' | 'vi';
  onChangeMissionScript: (next: string) => void;
  onSelectTool: (tool: Tool) => void;
  onExportSrt: () => void;
}

const AudioConsoleDeck: React.FC<AudioConsoleDeckProps> = ({
  activeTool,
  missionTitle,
  missionScript,
  srtPreview,
  language,
  onChangeMissionScript,
  onSelectTool,
  onExportSrt,
}) => {
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [isScriptOpen, setIsScriptOpen] = useState(false);

  const wordCount = useMemo(() => {
    const clean = sanitizeSpokenText(missionScript);
    return clean ? clean.split(/\s+/).length : 0;
  }, [missionScript]);

  const estimatedReadSec = Math.max(4, Math.round(wordCount / 2.3));

  const bars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, idx) => {
        const base = 18 + Math.round(Math.abs(Math.sin(idx * 0.65 + wordCount * 0.1)) * 42);
        return {
          idx,
          x: 16 + idx * 22,
          height: base,
          isPeak: idx % 5 === 0,
        };
      }),
    [wordCount]
  );

  return (
    <section
      aria-label="Modular Audio Console and Waveform Monitor"
      className="bg-[#111827] border border-[#263248] rounded-xl p-4 mb-5 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-400/50">
              {language === 'vi' ? 'Bảng điều khiển Âm thanh' : 'Audio Console Deck'}
            </span>
            <span className="text-xs font-semibold text-cyan-300 truncate max-w-[260px]">
              {missionTitle}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {wordCount} {language === 'vi' ? 'từ' : 'words'} · ~{estimatedReadSec}s VO ·{' '}
            {language === 'vi' ? 'Mô-đun:' : 'Active Rack:'} {activeTool.replace(/_/g, ' ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMonitoring((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              isMonitoring
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : 'bg-[#1A2333] border-[#263248] text-slate-300'
            }`}
          >
            {isMonitoring
              ? language === 'vi'
                ? 'Sóng âm: BẬT'
                : 'Scope: LIVE'
              : language === 'vi'
              ? 'Sóng âm: TẮT'
              : 'Scope: PAUSED'}
          </button>

          <button
            type="button"
            onClick={() => setIsScriptOpen((prev) => !prev)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1A2333] border border-[#263248] text-slate-200 hover:border-amber-400/60 transition-colors"
          >
            {isScriptOpen
              ? language === 'vi'
                ? 'Ẩn Kịch bản VO'
                : 'Hide VO Script'
              : language === 'vi'
              ? 'Mở Kịch bản VO'
              : 'Mission VO Bay'}
          </button>

          <button
            type="button"
            onClick={onExportSrt}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-[#090D16] transition-colors"
          >
            {language === 'vi' ? 'Xuất .SRT Nhanh' : 'Quick Export .SRT'}
          </button>
        </div>
      </div>

      {/* Live SVG Waveform & Frequency Monitor */}
      <div className="bg-[#090D16] border border-[#263248] rounded-lg px-3 py-2 overflow-hidden">
        <svg
          viewBox="0 0 640 76"
          className="w-full h-14 block"
          role="img"
          aria-label="Studio SVG Frequency and Waveform Monitor"
        >
          <defs>
            <linearGradient id="mrlukeWaveStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          <line x1="0" y1="38" x2="640" y2="38" stroke="#1E293B" strokeWidth="1" />
          {bars.map((bar) => (
            <rect
              key={bar.idx}
              x={bar.x}
              y={38 - bar.height / 2}
              width="8"
              height={bar.height}
              rx="3"
              fill={bar.isPeak ? '#F59E0B' : '#22D3EE'}
              fillOpacity={isMonitoring ? (bar.isPeak ? 0.85 : 0.55) : 0.25}
            >
              {isMonitoring ? (
                <animate
                  attributeName="height"
                  values={`${bar.height};${Math.max(10, 64 - bar.height)};${bar.height}`}
                  dur={`${1.1 + (bar.idx % 5) * 0.22}s`}
                  repeatCount="indefinite"
                />
              ) : null}
              {isMonitoring ? (
                <animate
                  attributeName="y"
                  values={`${38 - bar.height / 2};${38 - Math.max(10, 64 - bar.height) / 2};${
                    38 - bar.height / 2
                  }`}
                  dur={`${1.1 + (bar.idx % 5) * 0.22}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </rect>
          ))}
          <path
            d="M 10 38 Q 90 12 170 38 T 330 38 T 490 38 T 630 38"
            fill="none"
            stroke="url(#mrlukeWaveStroke)"
            strokeWidth="2"
            strokeOpacity={isMonitoring ? '0.9' : '0.35'}
          />
        </svg>
      </div>

      {isScriptOpen ? (
        <div className="mt-3 pt-3 border-t border-[#263248] grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="console-mission-script"
              className="block text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-1.5"
            >
              {language === 'vi' ? 'Kịch bản VO đồng bộ' : 'Synced Narration Script (Clean VO)'}
            </label>
            <textarea
              id="console-mission-script"
              value={missionScript}
              onChange={(e) => onChangeMissionScript(e.target.value)}
              rows={3}
              className="w-full p-2.5 rounded-lg bg-[#090D16] border border-[#263248] text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => onSelectTool(Tool.TEXT_TO_SPEECH)}
                className="px-2 py-1 rounded bg-[#1A2333] border border-[#263248] text-[11px] text-cyan-300 hover:border-cyan-400"
              >
                Send to TTS
              </button>
              <button
                type="button"
                onClick={() => onSelectTool(Tool.DUBBING_STUDIO)}
                className="px-2 py-1 rounded bg-[#1A2333] border border-[#263248] text-[11px] text-amber-300 hover:border-amber-400"
              >
                Send to Dubbing
              </button>
              <button
                type="button"
                onClick={() => onSelectTool(Tool.SUBTITLE_GENERATOR)}
                className="px-2 py-1 rounded bg-[#1A2333] border border-[#263248] text-[11px] text-emerald-300 hover:border-emerald-400"
              >
                Send to Subtitles
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1.5">
              {language === 'vi' ? 'Xem trước phụ đề SRT' : 'Active SRT Cue Preview'}
            </span>
            <pre className="w-full h-24 overflow-auto p-2.5 rounded-lg bg-[#090D16] border border-[#263248] text-[11px] font-mono text-slate-300 whitespace-pre-wrap">
              {srtPreview}
            </pre>
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default AudioConsoleDeck;
