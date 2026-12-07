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
import { EcosystemHudShell } from './components/hud/EcosystemHudShell';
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

  const [showConsoleDeck, setShowConsoleDeck] = useState(false);

  const headerCenter = (
    <div className="flex items-center gap-1 rounded-xl border border-[#1E293B] bg-[#05070B] p-1">
      <button
        type="button"
        onClick={() => setActiveTool(Tool.DASHBOARD)}
        data-guide="Return to the Studio Hub overview showing all 9 modular audio tools and job stats."
        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
          activeTool === Tool.DASHBOARD
            ? 'bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/50'
            : 'text-[#CBD5E1] hover:text-white border border-transparent'
        }`}
      >
        Studio Hub
      </button>
      <button
        type="button"
        onClick={() => setActiveTool(Tool.TEXT_TO_SPEECH)}
        data-guide="Open Text-to-Speech synthesis to generate studio-grade AI voiceovers from your script."
        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
          activeTool === Tool.TEXT_TO_SPEECH
            ? 'bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/50'
            : 'text-[#CBD5E1] hover:text-white border border-transparent'
        }`}
      >
        Voice Synth
      </button>
      <button
        type="button"
        onClick={() => setActiveTool(Tool.SUBTITLE_GENERATOR)}
        data-guide="Open Subtitle Generator to time-sync SRT and VTT captions with your narration."
        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
          activeTool === Tool.SUBTITLE_GENERATOR
            ? 'bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/50'
            : 'text-[#CBD5E1] hover:text-white border border-transparent'
        }`}
      >
        Subtitles
      </button>
      <button
        type="button"
        onClick={() => setActiveTool(Tool.SFX_GENERATOR)}
        data-guide="Open Foley & SFX Generator to design custom sound effects and transitions."
        className={`hidden sm:inline-flex px-2.5 py-1 rounded-lg text-xs font-bold transition ${
          activeTool === Tool.SFX_GENERATOR
            ? 'bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/50'
            : 'text-[#CBD5E1] hover:text-white border border-transparent'
        }`}
      >
        SFX
      </button>
    </div>
  );

  const headerRight = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setShowConsoleDeck((v) => !v)}
        data-guide="Toggle the live Waveform & Mission Script Console Deck above the active tool."
        className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-bold transition ${
          showConsoleDeck
            ? 'border-[#2DD4BF] bg-[#2DD4BF]/20 text-[#2DD4BF]'
            : 'border-[#1E293B] bg-[#05070B] text-[#CBD5E1] hover:text-white'
        }`}
      >
        {showConsoleDeck ? 'Hide Deck' : 'Waveform Deck'}
      </button>
      <div className="flex items-center bg-[#05070B] border border-[#1E293B] p-0.5 rounded-lg">
        <button
          type="button"
          onClick={() => handleLanguageChange('en')}
          data-guide="Switch studio interface labels to English."
          className={`px-2 py-1 text-xs font-bold rounded-md transition-colors ${
            language === 'en' ? 'bg-[#2DD4BF] text-[#05070B]' : 'text-[#CBD5E1] hover:text-white'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => handleLanguageChange('vi')}
          data-guide="Chuyển giao diện phòng thu sang Tiếng Việt."
          className={`px-2 py-1 text-xs font-bold rounded-md transition-colors ${
            language === 'vi' ? 'bg-[#2DD4BF] text-[#05070B]' : 'text-[#CBD5E1] hover:text-white'
          }`}
        >
          VI
        </button>
      </div>
    </div>
  );

  return (
    <>
      <EcosystemHudShell
        title="AI Audio Studio"
        wing="creator-lab"
        badgeIcon={<MicIcon className="w-3.5 h-3.5" />}
        topStrip={
          <EcosystemBar
            appId="ai-audio-studio"
            pipeline="A"
            onBuildHandoff={handleBuildHandoff}
            onApplyHandoff={handleApplyHandoff}
            onOpenSandbox={openSandbox}
          />
        }
        headerCenter={headerCenter}
        headerRight={headerRight}
        defaultGuide="Pipeline A Step 4 of 5: Pick any audio module from the rack, generate voiceovers or SFX, and hand off to Creator's Toolbox. Press [P] for Dev Sandbox."
      >
        <div className="flex-1 min-h-0 flex gap-3 overflow-hidden">
          {/* Desktop Modular Tool Rack Rail */}
          <aside className="hidden lg:flex w-56 flex-shrink-0 bg-[#090D16] border border-[#1E293B] rounded-xl p-3 flex-col justify-between overflow-hidden">
            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF] px-2">
                10-Module Audio Rack
              </div>
              <nav className="flex flex-col space-y-1">
                {navigationItems.map((item) => {
                  const isActive = activeTool === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTool(item.id)}
                      data-guide={`Switch workspace to ${item.label}.`}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-all text-left focus:outline-none focus:ring-2 focus:ring-[#2DD4BF] ${
                        isActive
                          ? 'bg-[#2DD4BF] text-[#05070B] shadow-md shadow-[#2DD4BF]/20'
                          : 'text-[#CBD5E1] bg-[#05070B]/50 border border-transparent hover:border-[#1E293B] hover:bg-[#131B2E] hover:text-white'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="rounded-lg bg-[#05070B] border border-[#1E293B] p-2.5 text-[11px] text-[#94A3B8] font-mono">
              <span className="text-[#2DD4BF] font-bold">PIPELINE A · STEP 4/5</span>
              <p className="mt-0.5 text-[10px]">Voice, Foley &amp; Master Rack</p>
            </div>
          </aside>

          {/* Main Studio Console Workspace */}
          <div className="flex-1 min-w-0 h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
            {showConsoleDeck && (
              <div className="shrink-0">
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
              </div>
            )}
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              {renderActiveTool()}
            </div>
          </div>
        </div>
      </EcosystemHudShell>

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
    </>
  );
};

export default App;
