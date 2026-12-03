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
import { HintBanner } from './HintBanner';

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

  return (
    <div className="space-y-8">
      <div className="bg-[#111827] border border-[#263248] rounded-xl p-6">
        <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
          Pipeline A · Step 4 of 5
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 mt-1">
          {t.welcome[language]}
        </h1>
        <p className="text-slate-300 mt-2 text-sm max-w-3xl">{t.description[language]}</p>
      </div>

      <HintBanner />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {toolCards.map((card) => (
          <button
            type="button"
            key={card.tool}
            onClick={() => setActiveTool(card.tool)}
            className="group p-5 bg-[#111827] border border-[#263248] hover:border-amber-400/70 hover:bg-[#1A2333] rounded-xl text-left transition-all duration-150 flex flex-col items-start shadow-sm"
          >
            <div className="w-full flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-lg bg-[#090D16] border border-[#263248]">{card.icon}</div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-400/40">
                {card.badge}
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-50 mb-1">{card.title}</h3>
            <p className="text-slate-300 text-xs flex-grow leading-relaxed">{card.description}</p>
            <span className="mt-3 text-xs font-semibold text-amber-400 group-hover:underline">
              {t.openTool[language]} &rarr;
            </span>
          </button>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-bold text-slate-50 mb-3">{t.statsTitle[language]}</h2>
        <div className="bg-[#111827] border border-[#263248] rounded-xl p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-4 text-center">
            {statItems.map((item) => (
              <div key={item.label} className="p-2 rounded-lg bg-[#090D16] border border-[#263248]">
                <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
                <p className="text-[11px] text-slate-400 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
