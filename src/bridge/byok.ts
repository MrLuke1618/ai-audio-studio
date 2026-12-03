export const BYOK_STORAGE_KEY = 'mrluke_gemini_api_key';
export const BYOK_CHANGE_EVENT = 'mrluke-byok-changed';

export type AiExecutionMode = 'demo' | 'byok';

const GEMINI_KEY_REGEX = /^AIza[0-9A-Za-z_-]{20,}$/;

export function isValidGeminiKeyFormat(apiKey: string): boolean {
  const trimmed = apiKey.trim();
  return GEMINI_KEY_REGEX.test(trimmed);
}

export function getStoredGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(BYOK_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(apiKey: string): { ok: boolean; reason?: string } {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { ok: false, reason: 'Please enter a Gemini API key starting with AIza.' };
  }
  if (!isValidGeminiKeyFormat(trimmed)) {
    return {
      ok: false,
      reason: 'Key format looks invalid. Gemini API keys start with "AIza" (24+ chars).',
    };
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BYOK_STORAGE_KEY, trimmed);
      window.dispatchEvent(new CustomEvent(BYOK_CHANGE_EVENT, { detail: { mode: 'byok' } }));
    } catch {
      return { ok: false, reason: 'Unable to save key in browser localStorage.' };
    }
  }
  return { ok: true };
}

export function clearStoredGeminiKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(BYOK_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(BYOK_CHANGE_EVENT, { detail: { mode: 'demo' } }));
  } catch {
    // Ignore storage errors
  }
}

export function getAiExecutionMode(): AiExecutionMode {
  return getStoredGeminiKey() ? 'byok' : 'demo';
}

export function maskGeminiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 10) return trimmed ? 'AIza••••' : '';
  return `${trimmed.slice(0, 6)}••••${trimmed.slice(-4)}`;
}

export function subscribeByokChanges(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === BYOK_STORAGE_KEY) {
      listener();
    }
  };
  const onCustom = () => listener();
  window.addEventListener('storage', onStorage);
  window.addEventListener(BYOK_CHANGE_EVENT, onCustom);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(BYOK_CHANGE_EVENT, onCustom);
  };
}
