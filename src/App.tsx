import React, { useState, useMemo, useContext, useCallback, useRef, useEffect } from 'react';
import { Tool } from './types';
import DubbingStudio from './components/DubbingStudio';
import AudioEnhancer from './components/AudioEnhancer';
import PodcastEditor from './components/PodcastEditor';
import SubtitleGenerator from './components/SubtitleGenerator';
import Dashboard from './components/Dashboard';
import AIMusicComposer from './components/AIMusicComposer';
import ScriptDoctor from './components/ScriptDoctor';
import TextToSpeech from './components/TextToSpeech';
import StemSplitter from './components/StemSplitter';
import SFXGenerator from './components/SFXGenerator';
import AudioConsoleDeck from './components/AudioConsoleDeck';
import Footer from './components/Footer';
import { FilmIcon } from './components/icons/FilmIcon';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { MicIcon } from './components/icons/MicIcon';
import { ClosedCaptionsIcon } from './components/icons/ClosedCaptionsIcon';
import { DashboardIcon } from './components/icons/DashboardIcon';
import { MusicIcon } from './components/icons/MusicIcon';
import { BookOpenIcon } from './components/icons/BookOpenIcon';
import { VolumeUpIcon } from './components/icons/VolumeUpIcon';
import { LayersIcon } from './components/icons/LayersIcon';
import { SoundWaveIcon } from './components/icons/SoundWaveIcon';
import { LanguageContext, Language } from './contexts/LanguageContext';
import { translations } from './translations';
import {
  generateSubtitles,
  sanitizeSpokenText,
  type TTSGenerationResult,
} from './services/geminiService';
import {
  BYOK_STORAGE_KEY,
  DevSandboxModal,
  EcosystemBar,
  XP_UPDATED_EVENT,
  emitEcosystemXp,
  useDevSandboxHotkey,
  type DevSandboxPreset,
  type HandoffEnvelope,
} from './bridge';

const DEFAULT_MISSION_SCRIPT =
  'Your storefront loses half its mobile shoppers before the hero banner finishes loading. Compress product images today and restore instant checkout speed.';

interface SandboxSnapshot {
  activeTool: Tool;
  missionTitle: string;
  missionScript: string;
  srtPreview: string;
  dubbedOutput: string;
  ttsResult: TTSGenerationResult | null;
  storage: Record<string, string>;
}

function snapshotNonByokStorage(): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof window === 'undefined') return out;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key !== BYOK_STORAGE_KEY) {
        const val = window.localStorage.getItem(key);
        if (val !== null) out[key] = val;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return out;
}

function restoreNonByokStorage(snapshot: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key !== BYOK_STORAGE_KEY && !(key in snapshot)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    Object.entries(snapshot).forEach(([key, val]) => {
      if (key !== BYOK_STORAGE_KEY) {
        window.localStorage.setItem(key, val);
      }
    });
    window.dispatchEvent(new CustomEvent(XP_UPDATED_EVENT));
    window.dispatchEvent(new Event('storage'));
  } catch {
    // Ignore storage restore errors
  }
}

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<Tool>(Tool.DASHBOARD);
  const { language, setLanguage } = useContext(LanguageContext);
  const t = translations.nav;

  const [missionTitle, setMissionTitle] = useState<string>('Storefront Speed Voiceover');
  const [missionScript, setMissionScript] = useState<string>(DEFAULT_MISSION_SCRIPT);
  const [srtPreview, setSrtPreview] = useState<string>(
    '1\n00:00:01,000 --> 00:00:05,500\nYour storefront loses half its mobile shoppers before the hero banner finishes loading.'
  );
  const [dubbedOutput, setDubbedOutput] = useState<string>('');
  const [ttsResult, setTtsResult] = useState<TTSGenerationResult | null>(null);
  const [isSandboxOpen, setIsSandboxOpen] = useState<boolean>(false);

  const sandboxSnapshotRef = useRef<SandboxSnapshot | null>(null);

  useEffect(() => {
    let cancelled = false;
    void generateSubtitles(missionScript, 'English').then((srt) => {
      if (!cancelled && srt) {
        setSrtPreview(srt);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [missionScript]);

  const navigationItems = useMemo(
    () => [
      { id: Tool.DASHBOARD, label: t.dashboard[language], icon: <DashboardIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.SCRIPT_DOCTOR, label: t.scriptDoctor[language], icon: <BookOpenIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.AI_MUSIC_COMPOSER, label: t.aiMusicComposer[language], icon: <MusicIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.SFX_GENERATOR, label: t.sfxGenerator[language], icon: <SoundWaveIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.TEXT_TO_SPEECH, label: t.textToSpeech[language], icon: <VolumeUpIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.PODCAST_EDITOR, label: t.podcastEditor[language], icon: <MicIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.AUDIO_ENHANCER, label: t.audioEnhancer[language], icon: <SparklesIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.STEM_SPLITTER, label: t.stemSplitter[language], icon: <LayersIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.DUBBING_STUDIO, label: t.dubbingStudio[language], icon: <FilmIcon className="w-4 h-4 flex-shrink-0" /> },
      { id: Tool.SUBTITLE_GENERATOR, label: t.subtitleGenerator[language], icon: <ClosedCaptionsIcon className="w-4 h-4 flex-shrink-0" /> },
    ],
    [language, t]
  );

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
  };

  const openSandbox = useCallback(() => {
    if (!sandboxSnapshotRef.current) {
      sandboxSnapshotRef.current = {
        activeTool,
        missionTitle,
        missionScript,
        srtPreview,
        dubbedOutput,
        ttsResult,
        storage: snapshotNonByokStorage(),
      };
    }
    setIsSandboxOpen(true);
  }, [activeTool, missionTitle, missionScript, srtPreview, dubbedOutput, ttsResult]);

  const restoreFromSandbox = useCallback(() => {
    const snap = sandboxSnapshotRef.current;
    if (snap) {
      setActiveTool(snap.activeTool);
      setMissionTitle(snap.missionTitle);
      setMissionScript(snap.missionScript);
      setSrtPreview(snap.srtPreview);
      setDubbedOutput(snap.dubbedOutput);
      setTtsResult(snap.ttsResult);
      restoreNonByokStorage(snap.storage);
      sandboxSnapshotRef.current = null;
    }
  }, []);

  const handleToggleSandbox = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        openSandbox();
      } else {
        restoreFromSandbox();
        setIsSandboxOpen(false);
      }
    },
    [openSandbox, restoreFromSandbox]
  );

  useDevSandboxHotkey(isSandboxOpen, handleToggleSandbox);

  const handleApplyHandoff = useCallback((envelope: HandoffEnvelope) => {
    const p = envelope.payload || {};
    let extractedVo = '';

    if (typeof p.voScript === 'string' && p.voScript.trim()) {
      extractedVo = p.voScript;
    } else if (Array.isArray(p.shots)) {
      extractedVo = p.shots
        .map((shot) => {
          if (shot && typeof shot === 'object' && 'dialogue' in shot) {
            return String((shot as { dialogue?: unknown }).dialogue ?? '');
          }
          return '';
        })
        .filter(Boolean)
        .join(' ');
    } else if (typeof p.script === 'string' && p.script.trim()) {
      extractedVo = p.script;
    } else if (typeof p.summary === 'string' && p.summary.trim()) {
      extractedVo = p.summary;
    }

    const cleanVo = sanitizeSpokenText(extractedVo || envelope.title);
    setMissionTitle(envelope.title);
    setMissionScript(cleanVo);
    setActiveTool(Tool.TEXT_TO_SPEECH);
    emitEcosystemXp('ai-audio-studio', 30, `Loaded ${envelope.title}`);
  }, []);

  const handleBuildHandoff = useCallback(() => {
    const cleanVo = sanitizeSpokenText(missionScript);
    return {
      title: `${missionTitle} Audio Pack`,
      missionType: 'audio-production' as const,
      xpEarned: 60,
      payload: {
        title: missionTitle,
        voScript: cleanVo,
        srtSubtitles: srtPreview,
        dubbedScript: dubbedOutput ? sanitizeSpokenText(dubbedOutput) : '',
        musicMood: 'Uplifting Cinematic Underscore (112 BPM)',
        sfxCues: ['Intro Transition Sweep', 'Metric Reveal Spark'],
      },
    };
  }, [missionTitle, missionScript, srtPreview, dubbedOutput]);

  const handleQuickExportSrt = useCallback(() => {
    const blob = new Blob([srtPreview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'audio_studio_subtitles.srt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    emitEcosystemXp('ai-audio-studio', 15, 'Exported SRT Subtitles');
  }, [srtPreview]);

  const sandboxPresets: DevSandboxPreset[] = [
    {
      id: 'bfcm-vo-rush',
      label: 'BFCM Storefront Speed VO + Subtitles',
      description: 'Loads clean VO narration and jumps to Subtitle Generator.',
      onApply: () => {
        const script =
          'Every extra second of page load costs mobile conversions. Optimize product galleries automatically and keep checkout effortless.';
        setMissionTitle('BFCM Speed Optimization VO');
        setMissionScript(script);
        setActiveTool(Tool.SUBTITLE_GENERATOR);
      },
    },
    {
      id: 'bilingual-dub-pack',
      label: 'EN/VI Creator Dubbing Pack',
      description: 'Loads bilingual product launch narration into Dubbing Studio.',
      onApply: () => {
        const script =
          'Launch faster with crisp voiceover pacing, balanced room tone, and timed multi language captions.';
        setMissionTitle('Bilingual Launch Dubbing');
        setMissionScript(script);
        setActiveTool(Tool.DUBBING_STUDIO);
      },
    },
  ];

  const renderActiveTool = () => {
    switch (activeTool) {
      case Tool.DASHBOARD:
        return <Dashboard setActiveTool={setActiveTool} />;
      case Tool.DUBBING_STUDIO:
        return (
          <DubbingStudio
            initialScript={missionScript}
            onDubbedOutput={(dubbed) => setDubbedOutput(dubbed)}
          />
        );
      case Tool.AUDIO_ENHANCER:
        return <AudioEnhancer />;
      case Tool.PODCAST_EDITOR:
        return <PodcastEditor />;
      case Tool.SUBTITLE_GENERATOR:
        return (
          <SubtitleGenerator
            initialScript={missionScript}
            onSubtitlesGenerated={(srt) => setSrtPreview(srt)}
          />
        );
      case Tool.AI_MUSIC_COMPOSER:
        return <AIMusicComposer />;
      case Tool.SCRIPT_DOCTOR:
        return (
          <ScriptDoctor
            initialScript={missionScript}
            onScriptSync={(next) => setMissionScript(sanitizeSpokenText(next))}
          />
        );
      case Tool.TEXT_TO_SPEECH:
        return (
          <TextToSpeech
            initialScript={missionScript}
            onScriptSync={(next) => setMissionScript(sanitizeSpokenText(next))}
            savedResult={ttsResult}
            onResultChange={setTtsResult}
          />
        );
      case Tool.STEM_SPLITTER:
        return <StemSplitter />;
      case Tool.SFX_GENERATOR:
        return <SFXGenerator />;
      default:
        return <Dashboard setActiveTool={setActiveTool} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 font-sans flex flex-col overflow-x-hidden">
      <EcosystemBar
        appId="ai-audio-studio"
        pipeline="A"
        onBuildHandoff={handleBuildHandoff}
        onApplyHandoff={handleApplyHandoff}
        onOpenSandbox={openSandbox}
      />

      {/* Compact Responsive Header & Mobile/Tablet Tool Rack */}
      <header className="bg-[#111827]/95 border-b border-[#263248] sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1A2333] border border-amber-400/60 flex items-center justify-center flex-shrink-0">
              <MicIcon className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-50 tracking-wide truncate">
                AI Audio <span className="text-amber-400">Studio</span>
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Modular Audio Console &amp; Waveform Deck
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 hidden sm:inline">
              {t.language[language]}
            </span>
            <div className="flex items-center bg-[#090D16] border border-[#263248] p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
                  language === 'en'
                    ? 'bg-amber-500 text-[#090D16]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('vi')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
                  language === 'vi'
                    ? 'bg-amber-500 text-[#090D16]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                VI
              </button>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Horizontal Tool Rack */}
        <div className="lg:hidden border-t border-[#263248] px-3 py-2 flex items-center gap-2 overflow-x-auto">
          {navigationItems.map((item) => {
            const isActive = activeTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTool(item.id)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-amber-500 text-[#090D16]'
                    : 'bg-[#1A2333] border border-[#263248] text-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="flex-1 w-full max-w-[1600px] mx-auto flex min-w-0">
        {/* Desktop Modular Tool Rack Rail */}
        <aside className="hidden lg:flex w-64 flex-shrink-0 bg-[#111827] border-r border-[#263248] p-4 flex-col">
          <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 px-2 mb-3">
            10-Module Audio Rack
          </div>
          <nav className="flex flex-col space-y-1.5">
            {navigationItems.map((item) => {
              const isActive = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTool(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                    isActive
                      ? 'bg-amber-500 text-[#090D16] shadow-md shadow-amber-500/20'
                      : 'text-slate-300 bg-[#090D16]/40 border border-transparent hover:border-[#263248] hover:bg-[#1A2333] hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Studio Console Workspace */}
        <main className="flex-1 min-w-0 flex flex-col">
          <div className="flex-grow p-3 sm:p-6">
            <AudioConsoleDeck
              activeTool={activeTool}
              missionTitle={missionTitle}
              missionScript={missionScript}
              srtPreview={srtPreview}
              language={language}
              onChangeMissionScript={(next) => setMissionScript(sanitizeSpokenText(next))}
              onSelectTool={setActiveTool}
              onExportSrt={handleQuickExportSrt}
            />
            {renderActiveTool()}
          </div>
          <Footer />
        </main>
      </div>

      <DevSandboxModal
        appId="ai-audio-studio"
        pipeline="A"
        isOpen={isSandboxOpen}
        onClose={() => setIsSandboxOpen(false)}
        onRestoreState={restoreFromSandbox}
        presets={sandboxPresets}
        onBuildSampleHandoff={() => handleBuildHandoff().payload}
        onInjectHandoff={handleApplyHandoff}
      />
    </div>
  );
};

export default App;
