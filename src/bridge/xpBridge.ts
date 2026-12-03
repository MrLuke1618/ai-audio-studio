import type { EcosystemXpMessage } from './types';

export const PORTFOLIO_ORIGIN = 'https://mrluke1618-portfolio-v2.vercel.app';
export const XP_APP_STORAGE_PREFIX = 'mrluke_ecosystem_xp_';
export const XP_TOTAL_STORAGE_KEY = 'mrluke_ecosystem_total_xp';
export const XP_UPDATED_EVENT = 'mrluke-ecosystem-xp-updated';

const TRUSTED_HOSTNAME_SUFFIXES = ['.github.io', '.pages.dev', '.vercel.app'];
const TRUSTED_EXACT_HOSTNAMES = new Set(['localhost', '127.0.0.1']);

export function isTrustedEcosystemOrigin(origin: string): boolean {
  if (!origin || origin === 'null') return false;
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    const host = url.hostname.toLowerCase();
    if (TRUSTED_EXACT_HOSTNAMES.has(host)) return true;
    return TRUSTED_HOSTNAME_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

export function getLocalEcosystemXp(appId?: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const key = appId ? `${XP_APP_STORAGE_PREFIX}${appId}` : XP_TOTAL_STORAGE_KEY;
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function getAllLocalEcosystemXp(): { total: number; perApp: Record<string, number> } {
  const perApp: Record<string, number> = {};
  if (typeof window === 'undefined') return { total: 0, perApp };

  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(XP_APP_STORAGE_PREFIX)) {
        const appId = key.slice(XP_APP_STORAGE_PREFIX.length);
        const val = Number(window.localStorage.getItem(key) ?? 0);
        if (Number.isFinite(val) && val >= 0) {
          perApp[appId] = Math.floor(val);
        }
      }
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  return {
    total: getLocalEcosystemXp(),
    perApp,
  };
}

export function resetLocalEcosystemXp(appId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (appId) {
      window.localStorage.removeItem(`${XP_APP_STORAGE_PREFIX}${appId}`);
    } else {
      window.localStorage.removeItem(XP_TOTAL_STORAGE_KEY);
      const toDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(XP_APP_STORAGE_PREFIX)) {
          toDelete.push(key);
        }
      }
      toDelete.forEach((key) => window.localStorage.removeItem(key));
    }
    window.dispatchEvent(new CustomEvent(XP_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function parseEcosystemXpMessage(data: unknown): EcosystemXpMessage | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (obj.type !== 'MRLUKE_ECOSYSTEM_XP') return null;
  if (typeof obj.appId !== 'string' || obj.appId.trim().length === 0) return null;
  if (typeof obj.xpDelta !== 'number' || !Number.isFinite(obj.xpDelta)) return null;
  if (typeof obj.missionTitle !== 'string') return null;

  const clampedDelta = Math.max(0, Math.min(5000, Math.round(obj.xpDelta)));
  return {
    type: 'MRLUKE_ECOSYSTEM_XP',
    appId: obj.appId,
    xpDelta: clampedDelta,
    missionTitle: obj.missionTitle,
    timestamp:
      typeof obj.timestamp === 'string' && obj.timestamp.trim()
        ? obj.timestamp
        : new Date().toISOString(),
  };
}

export function emitEcosystemXp(
  appId: string,
  xpDelta: number,
  missionTitle: string
): EcosystemXpMessage {
  const safeDelta = Number.isFinite(xpDelta)
    ? Math.max(0, Math.min(5000, Math.round(xpDelta)))
    : 0;

  const message: EcosystemXpMessage = {
    type: 'MRLUKE_ECOSYSTEM_XP',
    appId,
    xpDelta: safeDelta,
    missionTitle: missionTitle.trim() || 'Ecosystem Mission',
    timestamp: new Date().toISOString(),
  };

  if (typeof window === 'undefined') {
    return message;
  }

  try {
    const appKey = `${XP_APP_STORAGE_PREFIX}${appId}`;
    const currentAppXp = getLocalEcosystemXp(appId);
    const currentTotalXp = getLocalEcosystemXp();
    window.localStorage.setItem(appKey, String(currentAppXp + safeDelta));
    window.localStorage.setItem(XP_TOTAL_STORAGE_KEY, String(currentTotalXp + safeDelta));
    window.dispatchEvent(new CustomEvent(XP_UPDATED_EVENT, { detail: message }));
  } catch {
    // Ignore localStorage quota/private mode errors
  }

  const targetOrigins = new Set<string>([PORTFOLIO_ORIGIN]);
  if (window.location?.origin && window.location.origin !== 'null') {
    targetOrigins.add(window.location.origin);
  }
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      const refOrigin = new URL(document.referrer).origin;
      if (isTrustedEcosystemOrigin(refOrigin)) {
        targetOrigins.add(refOrigin);
      }
    } catch {
      // Ignore malformed referrer
    }
  }

  const dispatchToTarget = (targetWindow: Window | null | undefined) => {
    if (!targetWindow || targetWindow === window) return;
    targetOrigins.forEach((origin) => {
      try {
        targetWindow.postMessage(message, origin);
      } catch {
        // Ignore cross-origin postMessage mismatch
      }
    });
  };

  try {
    if (window.opener && !window.opener.closed) {
      dispatchToTarget(window.opener as Window);
    }
  } catch {
    // Ignore cross-origin opener access errors
  }

  try {
    if (window.parent && window.parent !== window) {
      dispatchToTarget(window.parent);
    }
  } catch {
    // Ignore cross-origin parent access errors
  }

  return message;
}
