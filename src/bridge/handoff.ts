import type { HandoffEnvelope, MissionType, PipelineId } from './types';

export const HANDOFF_HASH_PREFIX = '#handoff=';
export const MAX_HANDOFF_HASH_LENGTH = 16384;

const VALID_PIPELINES = new Set<PipelineId>(['A', 'B', 'C']);
const VALID_MISSION_TYPES = new Set<MissionType>([
  'strategy-brief',
  'video-concept',
  'storyboard-plan',
  'audio-production',
  'launch-package',
  'voc-insights',
  'channel-funnel',
  'production-calendar',
  'qa-copy',
  'language-drill',
  'cinema-scene',
]);

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(token: string): Uint8Array {
  const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function utf8ToBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64Url(bytes);
}

export function base64UrlToUtf8(token: string): string {
  const bytes = base64UrlToBytes(token);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function validateHandoffEnvelope(value: unknown): value is HandoffEnvelope {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  if (obj.schemaVersion !== 1) return false;
  if (typeof obj.sourceApp !== 'string' || obj.sourceApp.trim().length === 0) return false;
  if (typeof obj.targetApp !== 'string' || obj.targetApp.trim().length === 0) return false;
  if (typeof obj.pipeline !== 'string' || !VALID_PIPELINES.has(obj.pipeline as PipelineId)) {
    return false;
  }
  if (
    typeof obj.missionType !== 'string' ||
    !VALID_MISSION_TYPES.has(obj.missionType as MissionType)
  ) {
    return false;
  }
  if (typeof obj.title !== 'string') return false;
  if (!obj.payload || typeof obj.payload !== 'object' || Array.isArray(obj.payload)) return false;
  if (typeof obj.xpEarned !== 'number' || !Number.isFinite(obj.xpEarned) || obj.xpEarned < 0) {
    return false;
  }
  if (typeof obj.timestamp !== 'string' || obj.timestamp.trim().length === 0) return false;
  return true;
}

export function createHandoffEnvelope<TPayload extends Record<string, unknown>>(params: {
  sourceApp: string;
  targetApp: string;
  pipeline: PipelineId;
  missionType: MissionType;
  title: string;
  payload: TPayload;
  xpEarned?: number;
  timestamp?: string;
}): HandoffEnvelope<TPayload> {
  const xp =
    typeof params.xpEarned === 'number' && Number.isFinite(params.xpEarned)
      ? Math.max(0, Math.round(params.xpEarned))
      : 0;

  return {
    schemaVersion: 1,
    sourceApp: params.sourceApp,
    targetApp: params.targetApp,
    pipeline: params.pipeline,
    missionType: params.missionType,
    title: params.title.trim() || 'Untitled Ecosystem Mission',
    payload: params.payload,
    xpEarned: xp,
    timestamp: params.timestamp ?? new Date().toISOString(),
  };
}

export function encodeHandoffHash(envelope: HandoffEnvelope): string {
  const json = JSON.stringify(envelope);
  return `${HANDOFF_HASH_PREFIX}${utf8ToBase64Url(json)}`;
}

export function decodeHandoffHash(hashOrToken: string): HandoffEnvelope | null {
  try {
    const trimmed = hashOrToken.trim();
    if (!trimmed) return null;

    let token = trimmed;
    if (trimmed.startsWith(HANDOFF_HASH_PREFIX)) {
      token = trimmed.slice(HANDOFF_HASH_PREFIX.length);
    } else if (trimmed.includes('handoff=')) {
      const idx = trimmed.indexOf('handoff=');
      token = trimmed.slice(idx + 'handoff='.length).split('&')[0];
    }

    if (!token) return null;
    const json = base64UrlToUtf8(token);
    const parsed: unknown = JSON.parse(json);
    return validateHandoffEnvelope(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readHandoffFromLocation(): HandoffEnvelope | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash || !hash.includes('handoff=')) return null;
  return decodeHandoffHash(hash);
}

export function clearHandoffFromLocation(): void {
  if (typeof window === 'undefined') return;
  if (!window.location.hash.includes('handoff=')) return;
  try {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);
  } catch {
    window.location.hash = '';
  }
}

function compactPayloadValue(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') {
    return value.length > 900 ? `${value.slice(0, 897)}...` : value;
  }
  if (Array.isArray(value)) {
    const sliced = value.slice(0, 12);
    return depth < 2 ? sliced.map((item) => compactPayloadValue(item, depth + 1)) : sliced;
  }
  if (value && typeof value === 'object') {
    if (depth >= 2) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = compactPayloadValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

export interface HandoffUrlResult {
  url: string;
  truncated: boolean;
  exceededLimit: boolean;
}

export function buildHandoffUrl(
  targetLiveUrl: string,
  envelope: HandoffEnvelope
): HandoffUrlResult {
  const baseUrl = targetLiveUrl.split('#')[0];
  const fullHash = encodeHandoffHash(envelope);

  if (fullHash.length <= MAX_HANDOFF_HASH_LENGTH) {
    return {
      url: `${baseUrl}${fullHash}`,
      truncated: false,
      exceededLimit: false,
    };
  }

  const compactedEnvelope: HandoffEnvelope = {
    ...envelope,
    payload: compactPayloadValue(envelope.payload) as Record<string, unknown>,
  };
  const compactHash = encodeHandoffHash(compactedEnvelope);

  if (compactHash.length <= MAX_HANDOFF_HASH_LENGTH) {
    return {
      url: `${baseUrl}${compactHash}`,
      truncated: true,
      exceededLimit: false,
    };
  }

  return {
    url: baseUrl,
    truncated: true,
    exceededLimit: true,
  };
}

export function formatMissionCartridgeFilename(envelope: HandoffEnvelope): string {
  const datePart = (envelope.timestamp || new Date().toISOString())
    .slice(0, 10)
    .replace(/-/g, '');
  const safeSource = envelope.sourceApp.replace(/[^a-zA-Z0-9_-]+/g, '-');
  const safeMission = envelope.missionType.replace(/[^a-zA-Z0-9_-]+/g, '-');
  return `${safeSource}-${safeMission}-${datePart}.mission.json`;
}

export function downloadMissionCartridge(envelope: HandoffEnvelope): string {
  const filename = formatMissionCartridgeFilename(envelope);
  if (typeof document === 'undefined') return filename;

  const content = JSON.stringify(envelope, null, 2);
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
  return filename;
}

export async function parseMissionCartridgeFile(file: File): Promise<HandoffEnvelope> {
  const rawText = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid JSON inside .mission.json cartridge file.');
  }

  if (!validateHandoffEnvelope(parsed)) {
    throw new Error('Mission cartridge failed schemaVersion 1 validation.');
  }
  return parsed;
}
