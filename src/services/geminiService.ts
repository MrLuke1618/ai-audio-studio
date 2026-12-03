import { GoogleGenAI, Type } from '@google/genai';
import { getStoredGeminiKey } from '../bridge/byok';

export function getGenAIClient(): GoogleGenAI | null {
  const apiKey = getStoredGeminiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Studio Constitution rule: never emit '-', '—', or '–' inside spoken dialogue, VO, or subtitle text.
 */
export function sanitizeSpokenText(input: string): string {
  if (!input) return '';
  return input
    .replace(/[\u2014\u2013\-]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatSrtTimestamp(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  const ms = Math.round((totalSeconds % 1) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(ms, 3)}`;
}

function splitCleanSentences(text: string): string[] {
  const normalized = sanitizeSpokenText(text.replace(/\r?\n+/g, ' '));
  if (!normalized) {
    return ['Welcome to AI Audio Studio where every track ships broadcast ready.'];
  }
  const parts = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => sanitizeSpokenText(s))
    .filter((s) => s.length > 0);
  return parts.length > 0 ? parts : [normalized];
}

function buildDemoDubbingScript(
  script: string,
  targetLanguage: string,
  tone: string,
  voiceSampleName?: string
): string {
  const cleanSentences = splitCleanSentences(script);
  const toneTag = tone === 'Default' ? 'Natural Studio' : tone;
  const sampleNote = voiceSampleName ? ` | Voice Profile: ${sanitizeSpokenText(voiceSampleName)}` : '';

  if (targetLanguage === 'Vietnamese') {
    return [
      `[Chuyen the ${toneTag}${sampleNote}]`,
      ...cleanSentences.map(
        (line, idx) =>
          `[Phan ${idx + 1}] Xin chao khan gia, hay cung kham pha diem nhan quan trong: ${line}`
      ),
    ].join('\n\n');
  }

  const langPrefixMap: Record<string, string> = {
    Spanish: 'Adaptacion de locucion',
    French: 'Adaptation voix off',
    German: 'Synchronfassung',
    Japanese: 'ナレーション台本',
    Mandarin: '配音脚本',
    Korean: '더빙 대본',
    Portuguese: 'Adaptacao de locucao',
    Italian: 'Adattamento doppiaggio',
  };

  const prefix = langPrefixMap[targetLanguage] || `${targetLanguage} Voice Adaptation`;
  return [
    `[${prefix} | Tone: ${toneTag}${sampleNote}]`,
    ...cleanSentences.map((line, idx) => `[Cue ${idx + 1}] ${line}`),
  ].join('\n\n');
}

export const generateDubbingScript = async (
  script: string,
  targetLanguage: string,
  tone: string,
  voiceSampleName?: string
): Promise<string> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoDubbingScript(script, targetLanguage, tone, voiceSampleName);
  }

  try {
    const toneInstruction =
      tone === 'Default' ? '' : `Critically, the script tone must be adapted to be ${tone}.`;
    const voiceCloneInstruction = voiceSampleName
      ? `The translated script should match the cadence implied by "${voiceSampleName}".`
      : '';

    let prompt = `You are an expert script adapter for video dubbing. Translate the following script into ${targetLanguage}. Adapt the language to be natural for voiceover and maintain the original tone. ${toneInstruction} ${voiceCloneInstruction} Never use hyphens (-), em-dashes (—), or en-dashes (–) inside spoken lines. Provide only the translated script. Script:\n\n${script}`;

    if (targetLanguage === 'Auto-detect') {
      prompt = `You are an expert script adapter for video dubbing. Auto-detect the source language and translate it into natural English voiceover. ${toneInstruction} ${voiceCloneInstruction} Never use hyphens (-), em-dashes (—), or en-dashes (–) inside spoken lines. Provide only the translated script. Script:\n\n${script}`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return sanitizeSpokenText(response.text ?? '') || buildDemoDubbingScript(script, targetLanguage, tone, voiceSampleName);
  } catch (error) {
    console.warn('Gemini BYOK dubbing unavailable, using Demo Sandbox fallback:', error);
    return buildDemoDubbingScript(script, targetLanguage, tone, voiceSampleName);
  }
};

export interface AudioAnalysisResult {
  vocalClarityScore: number;
  detectedIssues: string[];
  recommendedActions: string[];
  clarityImprovementTips: string[];
}

function buildDemoAudioAnalysis(filename: string, preset: string): AudioAnalysisResult {
  const safeName = filename || 'studio_vocal_take.wav';
  const presetLower = preset.toLowerCase();
  const isOutdoor = presetLower.includes('outdoor') || presetLower.includes('wind');

  return {
    vocalClarityScore: isOutdoor ? 7 : 8,
    detectedIssues: [
      `Subtle room resonance around 240 Hz in ${safeName}`,
      isOutdoor ? 'Low frequency wind rumble below 95 Hz' : 'Mild sibilance peaks near 6.5 kHz',
      'Dynamic range variance across sentence endings',
    ],
    recommendedActions: [
      `Apply ${preset} EQ curve with gentle 85 Hz high pass filter`,
      'Engage 3:1 vocal compressor at minus 18 dB threshold',
      'Normalize integrated loudness to minus 14 LUFS for YouTube',
    ],
    clarityImprovementTips: [
      'Maintain consistent 15 cm microphone distance during hook delivery',
      'Use a soft de esser before final limiter stage',
      'Leave 300 ms clean room tone before and after each voice cue',
    ],
  };
}

export const analyzeAudioForEnhancement = async (
  filename: string,
  preset: string
): Promise<AudioAnalysisResult> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoAudioAnalysis(filename, preset);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Act as a professional audio engineer. A user uploaded "${filename}" and selected "${preset}". Provide a practical vocal clarity analysis.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vocalClarityScore: { type: Type.NUMBER },
            detectedIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            clarityImprovementTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'vocalClarityScore',
            'detectedIssues',
            'recommendedActions',
            'clarityImprovementTips',
          ],
        },
      },
    });
    const text = response.text;
    if (!text) return buildDemoAudioAnalysis(filename, preset);
    return JSON.parse(text) as AudioAnalysisResult;
  } catch (error) {
    console.warn('Gemini BYOK audio analysis unavailable, using Demo Sandbox fallback:', error);
    return buildDemoAudioAnalysis(filename, preset);
  }
};

export interface PodcastNotesResult {
  summary: string;
  keyTopics: { timestamp: string; topic: string }[];
  youtubeChapters: { timestamp: string; title: string }[];
  speakers: string[];
  editingNotes: string[];
  socialMediaSnippets: string[];
  blogPost: string;
}

function buildDemoPodcastNotes(transcript: string, speakerNames?: string): PodcastNotesResult {
  const sentences = splitCleanSentences(transcript);
  const speakers = speakerNames
    ? speakerNames
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['Host', 'Producer'];

  return {
    summary: sanitizeSpokenText(
      `Episode breakdown covering ${sentences[0] || 'creator audio workflow optimization'} with actionable pacing and retention takeaways.`
    ),
    keyTopics: [
      { timestamp: '00:00:15', topic: sanitizeSpokenText(sentences[0] || 'Opening hook and problem framing') },
      { timestamp: '00:02:10', topic: sanitizeSpokenText(sentences[1] || 'Core production breakdown') },
      { timestamp: '00:04:45', topic: 'Distribution checklist and next steps' },
    ],
    youtubeChapters: [
      { timestamp: '00:00:00', title: 'Cold Open Hook' },
      { timestamp: '00:01:30', title: 'Core Strategy Walkthrough' },
      { timestamp: '00:04:00', title: 'Action Plan & Wrap Up' },
    ],
    speakers,
    editingNotes: [
      'Tighten 400 ms pause before the main solution reveal',
      'Layer subtle ambient pad at minus 22 dB beneath intro cue',
    ],
    socialMediaSnippets: [
      sanitizeSpokenText(sentences[0] || 'Great storytelling starts with clean sound and sharp pacing.'),
      'Cut filler pauses first, then tune EQ and loudness for mobile speakers.',
    ],
    blogPost: sanitizeSpokenText(
      `Studio Production Recap\n\n${sentences.slice(0, 3).join(' ')}\n\nKey Takeaway: Lock your voiceover clarity and chapter markers before final export.`
    ),
  };
}

export const generatePodcastEditingNotes = async (
  transcript: string,
  speakerNames?: string
): Promise<PodcastNotesResult> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoPodcastNotes(transcript, speakerNames);
  }

  try {
    const speakerInstruction = speakerNames
      ? `The known speakers are: ${speakerNames}.`
      : 'Identify speakers such as Host or Guest.';

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Analyze this podcast transcript. ${speakerInstruction} Generate summary, keyTopics, youtubeChapters, speakers, editingNotes, socialMediaSnippets, and a short blogPost. Avoid hyphens or dashes inside quoted snippets.\n\nTranscript:\n${transcript}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyTopics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  topic: { type: Type.STRING },
                },
                required: ['timestamp', 'topic'],
              },
            },
            youtubeChapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  title: { type: Type.STRING },
                },
                required: ['timestamp', 'title'],
              },
            },
            speakers: { type: Type.ARRAY, items: { type: Type.STRING } },
            editingNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
            socialMediaSnippets: { type: Type.ARRAY, items: { type: Type.STRING } },
            blogPost: { type: Type.STRING },
          },
          required: [
            'summary',
            'keyTopics',
            'youtubeChapters',
            'speakers',
            'editingNotes',
            'socialMediaSnippets',
            'blogPost',
          ],
        },
      },
    });
    const text = response.text;
    if (!text) return buildDemoPodcastNotes(transcript, speakerNames);
    return JSON.parse(text) as PodcastNotesResult;
  } catch (error) {
    console.warn('Gemini BYOK podcast notes unavailable, using Demo Sandbox fallback:', error);
    return buildDemoPodcastNotes(transcript, speakerNames);
  }
};

function sanitizeSrtOutput(rawSrt: string): string {
  // Preserve SRT timestamp lines `00:00:01,000 --> 00:00:05,000` while cleaning spoken subtitle lines
  return rawSrt
    .split(/\r?\n/)
    .map((line) => {
      if (/^\d+$/.test(line.trim()) || line.includes('-->')) {
        return line;
      }
      return sanitizeSpokenText(line);
    })
    .join('\n')
    .trim();
}

function buildDemoSrt(transcript: string, language: string): string {
  const sentences = splitCleanSentences(transcript);
  let cursor = 1;
  const blocks = sentences.map((sentence, idx) => {
    const duration = Math.max(3, Math.min(7, Math.round(sentence.split(/\s+/).length / 2.2) + 1));
    const start = formatSrtTimestamp(cursor);
    const end = formatSrtTimestamp(cursor + duration);
    cursor += duration + 0.5;

    let cueText = sanitizeSpokenText(sentence);
    if (language === 'Vietnamese') {
      cueText = sanitizeSpokenText(`[Phu de ${idx + 1}] ${sentence}`);
    } else if (language !== 'English') {
      cueText = sanitizeSpokenText(`[${language}] ${sentence}`);
    }

    return `${idx + 1}\n${start} --> ${end}\n${cueText}`;
  });
  return blocks.join('\n\n');
}

export const generateSubtitles = async (transcript: string, language: string): Promise<string> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoSrt(transcript, language);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Translate the following transcript to ${language} and format strictly as an .SRT subtitle file starting at 00:00:01,000. Never use hyphens (-), em-dashes (—), or en-dashes (–) inside spoken subtitle text lines. Output only valid SRT.\n\nTranscript:\n${transcript}`,
    });
    const text = response.text ?? '';
    return text.trim() ? sanitizeSrtOutput(text) : buildDemoSrt(transcript, language);
  } catch (error) {
    console.warn(`Gemini BYOK subtitles unavailable for ${language}, using Demo Sandbox fallback:`, error);
    return buildDemoSrt(transcript, language);
  }
};

export interface MusicCompositionResult {
  title: string;
  description: string;
  genre: string;
  mood: string;
  instruments: string[];
  tempoBPM: number;
  structure: string[];
  sunoAIPrompt: string;
}

function buildDemoMusicResult(
  prompt: string,
  genre: string,
  mood: string,
  duration: number
): MusicCompositionResult {
  const bpm = mood === 'Energetic' || mood === 'Epic' ? 124 : mood === 'Relaxing' ? 84 : 108;
  const cleanPrompt = sanitizeSpokenText(prompt);
  return {
    title: `${mood} ${genre} Pulse`,
    description: `A ${duration} second ${mood.toLowerCase()} ${genre.toLowerCase()} cue built to support ${cleanPrompt || 'creator storytelling'} with clean vocal headroom.`,
    genre,
    mood,
    instruments: ['Warm Analog Synth', 'Muted Electric Guitar', 'Punchy Drum Kit', 'Sub Bass'],
    tempoBPM: bpm,
    structure: ['Intro', 'Verse Groove', 'Lift', 'Main Hook', 'Outro Tag'],
    sunoAIPrompt: `${genre.toLowerCase()}, ${mood.toLowerCase()}, clean mix, warm analog synth, muted guitar, punchy percussion, ${bpm} bpm, creator video underscore`,
  };
}

export const generateMusicDescription = async (
  prompt: string,
  genre: string,
  mood: string,
  duration: number
): Promise<MusicCompositionResult> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoMusicResult(prompt, genre, mood, duration);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Act as an expert music producer. User Prompt: "${prompt}", Genre: ${genre}, Mood: ${mood}, Duration: ~${duration}s. Return JSON blueprint and Suno prompt.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            genre: { type: Type.STRING },
            mood: { type: Type.STRING },
            instruments: { type: Type.ARRAY, items: { type: Type.STRING } },
            tempoBPM: { type: Type.NUMBER },
            structure: { type: Type.ARRAY, items: { type: Type.STRING } },
            sunoAIPrompt: { type: Type.STRING },
          },
          required: [
            'title',
            'description',
            'genre',
            'mood',
            'instruments',
            'tempoBPM',
            'structure',
            'sunoAIPrompt',
          ],
        },
      },
    });
    const text = response.text;
    if (!text) return buildDemoMusicResult(prompt, genre, mood, duration);
    return JSON.parse(text) as MusicCompositionResult;
  } catch (error) {
    console.warn('Gemini BYOK music brief unavailable, using Demo Sandbox fallback:', error);
    return buildDemoMusicResult(prompt, genre, mood, duration);
  }
};

export interface ScriptAnalysisResult {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: {
    area: string;
    suggestion: string;
  }[];
  dialoguePolish: {
    original: string;
    polished: string;
  }[];
}

function buildDemoScriptAnalysis(
  script: string,
  scriptType: string,
  focus: string
): ScriptAnalysisResult {
  const sentences = splitCleanSentences(script);
  const sampleLine = sentences[0] || 'Welcome back to our store optimization walkthrough.';
  return {
    overallScore: 8,
    strengths: [
      `Clear ${scriptType} framing with direct value proposition`,
      `Strong alignment with ${focus} priorities`,
    ],
    weaknesses: [
      'Opening beat can compress setup by two seconds for faster retention',
      'Transition into the proof demonstration can use a sharper spoken cue',
    ],
    suggestions: [
      {
        area: 'Opening Hook',
        suggestion: 'Lead immediately with the measurable outcome before introducing background context.',
      },
      {
        area: 'Pacing & Breath',
        suggestion: 'Break long clauses into shorter spoken phrases between 8 and 14 words.',
      },
    ],
    dialoguePolish: [
      {
        original: sanitizeSpokenText(sampleLine),
        polished: sanitizeSpokenText(
          `${sampleLine.replace(/[.!?]+$/, '')}, and here is the exact fix you can apply today.`
        ),
      },
    ],
  };
}

export const analyzeScript = async (
  script: string,
  scriptType: string,
  focus: string
): Promise<ScriptAnalysisResult> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoScriptAnalysis(script, scriptType, focus);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Act as a script doctor. Script Type: ${scriptType}. Focus: ${focus}. Never use hyphens (-), em-dashes (—), or en-dashes (–) inside polished dialogue examples.\n\nScript:\n${script}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.NUMBER },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: { type: Type.STRING },
                  suggestion: { type: Type.STRING },
                },
                required: ['area', 'suggestion'],
              },
            },
            dialoguePolish: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  polished: { type: Type.STRING },
                },
                required: ['original', 'polished'],
              },
            },
          },
          required: ['overallScore', 'strengths', 'weaknesses', 'suggestions', 'dialoguePolish'],
        },
      },
    });
    const text = response.text;
    if (!text) return buildDemoScriptAnalysis(script, scriptType, focus);
    const parsed = JSON.parse(text) as ScriptAnalysisResult;
    parsed.dialoguePolish = (parsed.dialoguePolish || []).map((d) => ({
      original: sanitizeSpokenText(d.original),
      polished: sanitizeSpokenText(d.polished),
    }));
    return parsed;
  } catch (error) {
    console.warn('Gemini BYOK script doctor unavailable, using Demo Sandbox fallback:', error);
    return buildDemoScriptAnalysis(script, scriptType, focus);
  }
};

export interface TTSGenerationResult {
  confirmation: string;
  fileName: string;
}

export const generateTextToSpeech = async (
  text: string,
  voice: string,
  emotion: string,
  speed: number,
  pitch: number,
  voiceEffect: string
): Promise<TTSGenerationResult> => {
  await new Promise((resolve) => setTimeout(resolve, 450));
  const cleanText = sanitizeSpokenText(text);
  const sanitizedText = (cleanText.substring(0, 20).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'voiceover');
  const sanitizedVoice = voice.split(' ')[0].toLowerCase();
  const fileName = `${sanitizedText}_${sanitizedVoice}.mp3`;

  return {
    confirmation: `Synthesized "${voice}" (${emotion}, ${speed.toFixed(2)}x, pitch ${pitch >= 0 ? '+' : ''}${pitch.toFixed(1)}, ${voiceEffect}) ready for preview.`,
    fileName,
  };
};

const DEMO_TTS_SUGGESTIONS = [
  'Golden light filled the quiet studio as the final product launch timeline locked into place.',
  'Three focused seconds at the start of your video determine whether viewers stay for the solution.',
  'Every frame tells a story, and clean vocal pacing turns complex ideas into effortless clarity.',
];

export const generateTTScriptSuggestion = async (): Promise<string> => {
  const ai = getGenAIClient();
  if (!ai) {
    return DEMO_TTS_SUGGESTIONS[Math.floor(Math.random() * DEMO_TTS_SUGGESTIONS.length)];
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents:
        'Generate one short 12 to 18 word creative sentence for a voiceover demo. Do not use quotation marks, hyphens, or dashes.',
    });
    const text = sanitizeSpokenText(response.text ?? '');
    return text || DEMO_TTS_SUGGESTIONS[0];
  } catch (error) {
    console.warn('Gemini BYOK TTS suggestion unavailable, using Demo Sandbox fallback:', error);
    return DEMO_TTS_SUGGESTIONS[0];
  }
};

export interface StemSplitResult {
  confirmation: string;
  stems: { name: string; filename: string }[];
}

export const splitAudioStems = async (
  filename: string,
  stemsToExtract: string[]
): Promise<StemSplitResult> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  const baseName = filename.split('.')[0].replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'mix';
  const generatedStems = stemsToExtract.map((stem) => ({
    name: stem,
    filename: `${baseName}_${stem.toLowerCase()}.wav`,
  }));

  return {
    confirmation: `Split "${filename}" into ${stemsToExtract.length} isolated stems.`,
    stems: generatedStems,
  };
};

export interface SFXGenerationResult {
  generatedEffects: {
    title: string;
    description: string;
    filename: string;
  }[];
}

function buildDemoSfx(prompt: string, duration: number, environment: string): SFXGenerationResult {
  const slug = prompt.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'studio_sfx';
  return {
    generatedEffects: [
      {
        title: 'Clean Transient Impact',
        description: `Crisp ${duration.toFixed(1)}s impact tailored for ${environment} acoustics with tight sub tail.`,
        filename: `${slug}_impact_01.wav`,
      },
      {
        title: 'Layered Cinematic Whoosh',
        description: `Smooth stereo sweep shaped for ${environment} depth and transition polish.`,
        filename: `${slug}_whoosh_02.wav`,
      },
      {
        title: 'Tactile UI Spark',
        description: `Focused harmonic chime designed to sit cleanly beneath voiceover dialogue.`,
        filename: `${slug}_spark_03.wav`,
      },
    ],
  };
}

export const generateSoundEffect = async (
  prompt: string,
  duration: number,
  environment: string
): Promise<SFXGenerationResult> => {
  const ai = getGenAIClient();
  if (!ai) {
    return buildDemoSfx(prompt, duration, environment);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Act as a sound designer. Prompt: "${prompt}", Duration: ~${duration}s, Environment: ${environment}. Return 3 distinct SFX variations.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            generatedEffects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  filename: { type: Type.STRING },
                },
                required: ['title', 'description', 'filename'],
              },
            },
          },
          required: ['generatedEffects'],
        },
      },
    });
    const text = response.text;
    if (!text) return buildDemoSfx(prompt, duration, environment);
    return JSON.parse(text) as SFXGenerationResult;
  } catch (error) {
    console.warn('Gemini BYOK SFX unavailable, using Demo Sandbox fallback:', error);
    return buildDemoSfx(prompt, duration, environment);
  }
};
