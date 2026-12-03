export type PipelineId = 'A' | 'B' | 'C';

export type MissionType =
  | 'strategy-brief'
  | 'video-concept'
  | 'storyboard-plan'
  | 'audio-production'
  | 'launch-package'
  | 'voc-insights'
  | 'channel-funnel'
  | 'production-calendar'
  | 'qa-copy'
  | 'language-drill'
  | 'cinema-scene';

export interface PipelineThemeTokens {
  readonly id: PipelineId;
  readonly name: string;
  readonly bg: string;
  readonly surface: string;
  readonly surfaceElevated: string;
  readonly border: string;
  readonly text: string;
  readonly textMuted: string;
  readonly primary: string;
  readonly secondary: string;
  readonly success: string;
  readonly accent: string;
}

export interface HandoffEnvelope<TPayload = Record<string, unknown>> {
  schemaVersion: 1;
  sourceApp: string;
  targetApp: string;
  pipeline: PipelineId;
  missionType: MissionType;
  title: string;
  payload: TPayload;
  xpEarned: number;
  timestamp: string;
}

export interface EcosystemXpMessage {
  type: 'MRLUKE_ECOSYSTEM_XP';
  appId: string;
  xpDelta: number;
  missionTitle: string;
  timestamp: string;
}

export interface EcosystemAppMeta {
  readonly id: string;
  readonly title: string;
  readonly pipeline: PipelineId;
  readonly step: number;
  readonly wave: 1 | 2 | 3 | 4;
  readonly role: string;
  readonly defaultMissionType: MissionType;
  readonly liveUrl: string;
  readonly cloudflareUrl: string;
  readonly githubUrl: string;
  readonly nextAppId: string | null;
  readonly prevAppId: string | null;
}

export const MASTER_HUB_URLS = {
  github: 'https://github.com/MrLuke1618?tab=repositories',
  portfolio: 'https://mrluke1618-portfolio-v2.vercel.app/',
} as const;

export const ECOSYSTEM_APPS: readonly EcosystemAppMeta[] = [
  // Pipeline A — Primary 5-Stage Creator & Growth Content Studio (Wave 1)
  {
    id: 'content-compass',
    title: 'Content Compass',
    pipeline: 'A',
    step: 1,
    wave: 1,
    role: 'Strategy & Brief Command Deck',
    defaultMissionType: 'strategy-brief',
    liveUrl: 'https://mrluke1618.github.io/content-compass/',
    cloudflareUrl: 'https://content-compass.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/content-compass',
    nextAppId: 'shopify-growth-video-idea-generator-v2',
    prevAppId: 'customer-review-summarizer',
  },
  {
    id: 'shopify-growth-video-idea-generator-v2',
    title: 'Shopify Growth Video Idea Gen',
    pipeline: 'A',
    step: 2,
    wave: 1,
    role: 'Ideation & Hook Vault',
    defaultMissionType: 'video-concept',
    liveUrl: 'https://mrluke1618.github.io/shopify-growth-video-idea-generator-v2/',
    cloudflareUrl: 'https://shopify-growth-video-idea-generator-v2.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/shopify-growth-video-idea-generator-v2',
    nextAppId: 'storyboard-ai',
    prevAppId: 'content-compass',
  },
  {
    id: 'storyboard-ai',
    title: 'Storyboard AI',
    pipeline: 'A',
    step: 3,
    wave: 1,
    role: "Director's Lightbox & Shot Planner",
    defaultMissionType: 'storyboard-plan',
    liveUrl: 'https://mrluke1618.github.io/storyboard-ai/',
    cloudflareUrl: 'https://storyboard-ai-8yd.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/storyboard-ai',
    nextAppId: 'ai-audio-studio',
    prevAppId: 'shopify-growth-video-idea-generator-v2',
  },
  {
    id: 'ai-audio-studio',
    title: 'AI Audio Studio',
    pipeline: 'A',
    step: 4,
    wave: 1,
    role: 'Audio Console, VO & Subtitles',
    defaultMissionType: 'audio-production',
    liveUrl: 'https://mrluke1618.github.io/ai-audio-studio/',
    cloudflareUrl: 'https://ai-audio-studio.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/ai-audio-studio',
    nextAppId: 'mrluke1618-creators-toolbox',
    prevAppId: 'storyboard-ai',
  },
  {
    id: 'mrluke1618-creators-toolbox',
    title: "Creator's Toolbox",
    pipeline: 'A',
    step: 5,
    wave: 1,
    role: 'Packaging, SEO & Launch Cockpit',
    defaultMissionType: 'launch-package',
    liveUrl: 'https://mrluke1618.github.io/mrluke1618-creators-toolbox/',
    cloudflareUrl: 'https://mrluke1618-creators-toolbox.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/mrluke1618-creators-toolbox',
    nextAppId: null,
    prevAppId: 'ai-audio-studio',
  },

  // Pipeline A — Wave 2 Feeders & QA Gates
  {
    id: 'customer-review-summarizer',
    title: 'Customer Review Summarizer',
    pipeline: 'A',
    step: 6,
    wave: 2,
    role: 'VoC Insights Feeder',
    defaultMissionType: 'voc-insights',
    liveUrl: 'https://mrluke1618.github.io/customer-review-summarizer/',
    cloudflareUrl: 'https://customer-review-summarizer.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/customer-review-summarizer',
    nextAppId: 'content-compass',
    prevAppId: null,
  },
  {
    id: 'youtube-launchpad',
    title: 'YouTube Launchpad',
    pipeline: 'A',
    step: 7,
    wave: 2,
    role: 'Channel & Funnel Ops',
    defaultMissionType: 'channel-funnel',
    liveUrl: 'https://mrluke1618.github.io/youtube-launchpad/',
    cloudflareUrl: 'https://youtube-launchpad.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/youtube-launchpad',
    nextAppId: 'mrluke1618-creators-toolbox',
    prevAppId: 'content-compass',
  },
  {
    id: 'creator-suite',
    title: 'Creator Suite',
    pipeline: 'A',
    step: 8,
    wave: 2,
    role: 'Calendar & Script Studio',
    defaultMissionType: 'production-calendar',
    liveUrl: 'https://mrluke1618.github.io/creator-suite/',
    cloudflareUrl: 'https://creator-suite.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/creator-suite',
    nextAppId: 'mrluke1618-creators-toolbox',
    prevAppId: 'storyboard-ai',
  },
  {
    id: 'ai-proofreader',
    title: 'AI Proofreader',
    pipeline: 'A',
    step: 9,
    wave: 2,
    role: 'Copy & CS QA Gate',
    defaultMissionType: 'qa-copy',
    liveUrl: 'https://mrluke1618.github.io/ai-proofreader/',
    cloudflareUrl: 'https://ai-proofreader.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/ai-proofreader',
    nextAppId: 'mrluke1618-creators-toolbox',
    prevAppId: 'ai-audio-studio',
  },

  // Pipeline B — EdTech & Language Dojo (Wave 3)
  {
    id: 'english-learning-newbie',
    title: 'English Learning Newbie',
    pipeline: 'B',
    step: 1,
    wave: 3,
    role: 'Beginner Foundation Dojo',
    defaultMissionType: 'language-drill',
    liveUrl: 'https://english-learning-newbie.vercel.app/',
    cloudflareUrl: 'https://english-learning-newbie.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/english-learning-newbie',
    nextAppId: 'Kokoro-English-Guide',
    prevAppId: null,
  },
  {
    id: 'Kokoro-English-Guide',
    title: 'Kokoro English Guide',
    pipeline: 'B',
    step: 2,
    wave: 3,
    role: '8-Quest Practice Arcade',
    defaultMissionType: 'language-drill',
    liveUrl: 'https://mrluke1618.github.io/Kokoro-English-Guide/preloader.html',
    cloudflareUrl: 'https://kokoro-english-guide.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/Kokoro-English-Guide',
    nextAppId: 'ielts-practice-app',
    prevAppId: 'english-learning-newbie',
  },
  {
    id: 'ielts-practice-app',
    title: 'IELTS Practice App',
    pipeline: 'B',
    step: 3,
    wave: 3,
    role: '4-Skill IELTS Pod',
    defaultMissionType: 'language-drill',
    liveUrl: 'https://mrluke1618.github.io/ielts-practice-app/',
    cloudflareUrl: 'https://ielts-practice-app.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/ielts-practice-app',
    nextAppId: 'aero-speak-english',
    prevAppId: 'Kokoro-English-Guide',
  },
  {
    id: 'aero-speak-english',
    title: 'Aero Speak English',
    pipeline: 'B',
    step: 4,
    wave: 3,
    role: 'IELTS Speaking Coach',
    defaultMissionType: 'language-drill',
    liveUrl: 'https://aero-speak-english.vercel.app/',
    cloudflareUrl: 'https://aero-speak-english.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/aero-speak-english',
    nextAppId: null,
    prevAppId: 'ielts-practice-app',
  },

  // Pipeline C — Interactive WebGL & Atmospheric Cinema (Wave 4)
  {
    id: 'Major-Project-WebGL',
    title: 'Major Project WebGL',
    pipeline: 'C',
    step: 1,
    wave: 4,
    role: 'Interactive 3D WebGL Cinema',
    defaultMissionType: 'cinema-scene',
    liveUrl: 'https://mrluke1618.github.io/Major-Project-WebGL/',
    cloudflareUrl: 'https://major-project-webgl.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/Major-Project-WebGL',
    nextAppId: 'Kokoro-Magical-Tour',
    prevAppId: null,
  },
  {
    id: 'Kokoro-Magical-Tour',
    title: 'Kokoro Magical Tour',
    pipeline: 'C',
    step: 2,
    wave: 4,
    role: 'Atmospheric Experiential Studio',
    defaultMissionType: 'cinema-scene',
    liveUrl: 'https://kokoro-magical-tour.vercel.app/',
    cloudflareUrl: 'https://kokoro-magical-tour.pages.dev/',
    githubUrl: 'https://github.com/MrLuke1618/Kokoro-Magical-Tour',
    nextAppId: null,
    prevAppId: 'Major-Project-WebGL',
  },
] as const;

export function getEcosystemApp(appId: string): EcosystemAppMeta | undefined {
  return ECOSYSTEM_APPS.find((app) => app.id === appId);
}

export function getAppsByPipeline(pipeline: PipelineId): EcosystemAppMeta[] {
  return ECOSYSTEM_APPS.filter((app) => app.pipeline === pipeline).sort((a, b) => a.step - b.step);
}
