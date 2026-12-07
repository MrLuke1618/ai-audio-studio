import React, { useState, useEffect, useContext } from 'react';
import { Tool } from '../types';
import { FilmIcon } from './icons/FilmIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { MicIcon } from './icons/MicIcon';
import { ClosedCaptionsIcon } from './icons/ClosedCaptionsIcon';
import { MusicIcon } from './icons/MusicIcon';
import { BookOpenIcon } from './icons/BookOpenIcon';
import { VolumeUpIcon } from './icons/VolumeUpIcon';
import { LayersIcon } from './icons/LayersIcon';
import { SoundWaveIcon } from './icons/SoundWaveIcon';
import { LanguageContext } from '../contexts/LanguageContext';
import { translations } from '../translations';

interface DashboardProps {
  setActiveTool: (tool: Tool) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ setActiveTool }) => {
  const { language } = useContext(LanguageContext);
  const t = translations.dashboard;
  const tCards = translations.toolCards;

  const toolCards = [
    {
      tool: Tool.SCRIPT_DOCTOR,
      title: tCards.scriptDoctorTitle[language],
      description: tCards.scriptDoctorDescription[language],
      icon: <BookOpenIcon className="w-6 h-6 text-amber-400" />,
      badge: 'SCRIPT',
    },
    {
      tool: Tool.TEXT_TO_SPEECH,
      title: tCards.textToSpeechTitle[language],
      description: tCards.textToSpeechDescription[language],
      icon: <VolumeUpIcon className="w-6 h-6 text-cyan-400" />,
      badge: 'VO SYNTH',
    },
    {
      tool: Tool.DUBBING_STUDIO,
      title: tCards.dubbingStudioTitle[language],
      description: tCards.dubbingStudioDescription[language],
      icon: <FilmIcon className="w-6 h-6 text-amber-400" />,
      badge: 'DUBBING',
    },
    {
      tool: Tool.SUBTITLE_GENERATOR,
      title: tCards.subtitleGeneratorTitle[language],
      description: tCards.subtitleGeneratorDescription[language],
      icon: <ClosedCaptionsIcon className="w-6 h-6 text-cyan-400" />,
      badge: 'SRT / VTT',
    },
    {
      tool: Tool.AI_MUSIC_COMPOSER,
      title: tCards.aiMusicComposerTitle[language],
      description: tCards.aiMusicComposerDescription[language],
      icon: <MusicIcon className="w-6 h-6 text-amber-400" />,
      badge: 'SCORE',
    },
    {
      tool: Tool.SFX_GENERATOR,
      title: tCards.sfxGeneratorTitle[language],
      description: tCards.sfxGeneratorDescription[language],
      icon: <SoundWaveIcon className="w-6 h-6 text-cyan-400" />,
      badge: 'FOLEY',
    },
    {
      tool: Tool.PODCAST_EDITOR,
      title: tCards.podcastEditorTitle[language],
      description: tCards.podcastEditorDescription[language],
      icon: <MicIcon className="w-6 h-6 text-amber-400" />,
      badge: 'NOTES',
    },
    {
      tool: Tool.AUDIO_ENHANCER,
      title: tCards.audioEnhancerTitle[language],
      description: tCards.audioEnhancerDescription[language],
      icon: <SparklesIcon className="w-6 h-6 text-cyan-400" />,
      badge: 'MASTER',
    },
    {
      tool: Tool.STEM_SPLITTER,
      title: tCards.stemSplitterTitle[language],
      description: tCards.stemSplitterDescription[language],
      icon: <LayersIcon className="w-6 h-6 text-amber-400" />,
      badge: 'STEMS',
    },
  ];

  const [stats, setStats] = useState({
    dubbing: 0,
    enhancer: 0,
    podcast: 0,
    subtitle: 0,
    music: 0,
    script: 0,
    tts: 0,
    stemSplitter: 0,
    sfx: 0,
  });

  useEffect(() => {
    const updateStats = () => {
      setStats({
        dubbing: parseInt(localStorage.getItem('dubbingJobsRun') || '0', 10),
        enhancer: parseInt(localStorage.getItem('enhancerJobsRun') || '0', 10),
        podcast: parseInt(localStorage.getItem('podcastJobsRun') || '0', 10),
        subtitle: parseInt(localStorage.getItem('subtitleJobsRun') || '0', 10),
        music: parseInt(localStorage.getItem('musicJobsRun') || '0', 10),
        script: parseInt(localStorage.getItem('scriptJobsRun') || '0', 10),
        tts: parseInt(localStorage.getItem('ttsJobsRun') || '0', 10),
        stemSplitter: parseInt(localStorage.getItem('stemSplitterJobsRun') || '0', 10),
        sfx: parseInt(localStorage.getItem('sfxJobsRun') || '0', 10),
      });
    };
    updateStats();
    window.addEventListener('storage', updateStats);
    window.addEventListener('focus', updateStats);
    return () => {
      window.removeEventListener('storage', updateStats);
      window.removeEventListener('focus', updateStats);
    };
  }, []);

  const statItems = [
    { label: t.statScript[language], value: stats.script, color: 'text-amber-400' },
    { label: t.statMusic[language], value: stats.music, color: 'text-cyan-400' },
    { label: t.statSfx[language], value: stats.sfx, color: 'text-emerald-400' },
    { label: t.statTts[language], value: stats.tts, color: 'text-amber-400' },
    { label: t.statPodcast[language], value: stats.podcast, color: 'text-cyan-400' },
    { label: t.statEnhancer[language], value: stats.enhancer, color: 'text-emerald-400' },
    { label: t.statStem[language], value: stats.stemSplitter, color: 'text-amber-400' },
    { label: t.statDubbing[language], value: stats.dubbing, color: 'text-cyan-400' },
    { label: t.statSubtitle[language], value: stats.subtitle, color: 'text-emerald-400' },
  ];

  const [page, setPage] = useState(0);
  const CARDS_PER_PAGE = 6;
  const totalPages = Math.max(1, Math.ceil(toolCards.length / CARDS_PER_PAGE));
  const visibleCards = toolCards.slice(page * CARDS_PER_PAGE, page * CARDS_PER_PAGE + CARDS_PER_PAGE);

  return (
    <div className="h-full min-h-0 flex flex-col justify-between gap-2.5 overflow-hidden">
      <div className="shrink-0 bg-[#090D16] border border-[#1E293B] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
            Pipeline A · Step 4 of 5 · Voice &amp; SFX
          </span>
          <h1 className="text-lg sm:text-xl font-extrabold text-white truncate">
            {t.welcome[language]}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            data-guide="Show the previous page of studio audio tools."
            className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
          >
            &lt; Prev
          </button>
          <span className="text-xs font-mono text-[#94A3B8]">
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            data-guide="Show the next page of studio audio tools."
            className="px-2.5 py-1 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
          >
            Next &gt;
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 overflow-hidden">
        {visibleCards.map((card, idx) => (
          <button
            type="button"
            key={card.tool}
            onClick={() => setActiveTool(card.tool)}
            data-guide={card.description}
            className="group p-3.5 bg-[#090D16] border border-[#1E293B] hover:border-[#2DD4BF]/80 hover:bg-[#131B2E] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#2DD4BF]/10 rounded-xl text-left transition-all duration-150 flex flex-col justify-between gap-2 overflow-hidden"
          >
            <div className="space-y-2 w-full">
              <div className="w-full flex items-center justify-between">
                <div className="p-2 rounded-lg bg-[#05070B] border border-[#1E293B] group-hover:border-[#2DD4BF]/50 transition-colors">
                  {card.icon}
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse"
                    style={{ animationDelay: `${idx * 150}ms` }}
                  />
                  {card.badge}
                </span>
              </div>
              {/* Live Mini Waveform Strip */}
              <div className="flex items-end gap-1 h-4 px-2 py-1 rounded bg-[#05070B] border border-[#1E293B]">
                {[45, 85, 60, 95, 40, 75, 55, 90, 50, 70].map((h, barIdx) => (
                  <span
                    key={barIdx}
                    className="flex-1 rounded-sm bg-[#2DD4BF]/45 group-hover:bg-[#2DD4BF] transition-colors animate-pulse"
                    style={{ height: `${h}%`, animationDelay: `${barIdx * 90}ms` }}
                  />
                ))}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white truncate">{card.title}</h3>
                <p className="text-[#94A3B8] text-xs line-clamp-2 leading-snug mt-0.5">
                  {card.description}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#2DD4BF] group-hover:translate-x-1 transition-transform">
              {t.openTool[language]} &rarr;
            </span>
          </button>
        ))}
      </div>

      <div className="shrink-0 bg-[#090D16] border border-[#1E293B] rounded-xl px-3 py-2">
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2 text-center">
          {statItems.map((item) => (
            <div key={item.label} className="px-1.5 py-1 rounded-lg bg-[#05070B] border border-[#1E293B]">
              <p className="text-sm font-extrabold text-[#2DD4BF]">{item.value}</p>
              <p className="text-[10px] text-[#94A3B8] truncate">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
