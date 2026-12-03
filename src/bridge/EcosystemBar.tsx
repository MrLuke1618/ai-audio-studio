import React, { useEffect, useRef, useState } from 'react';
import {
  clearStoredGeminiKey,
  getAiExecutionMode,
  getStoredGeminiKey,
  maskGeminiKey,
  setStoredGeminiKey,
  subscribeByokChanges,
  type AiExecutionMode,
} from './byok';
import {
  buildHandoffUrl,
  clearHandoffFromLocation,
  createHandoffEnvelope,
  downloadMissionCartridge,
  parseMissionCartridgeFile,
  readHandoffFromLocation,
} from './handoff';
import { applyPipelineThemeVars, getPipelineTheme } from './themes';
import {
  ECOSYSTEM_APPS,
  MASTER_HUB_URLS,
  getEcosystemApp,
  type HandoffEnvelope,
  type MissionType,
  type PipelineId,
} from './types';
import {
  XP_UPDATED_EVENT,
  emitEcosystemXp,
  getLocalEcosystemXp,
} from './xpBridge';

export interface EcosystemBarProps {
  appId: string;
  pipeline?: PipelineId;
  onBuildHandoff: () => {
    title: string;
    missionType?: MissionType;
    payload: Record<string, unknown>;
    xpEarned?: number;
  };
  onApplyHandoff: (envelope: HandoffEnvelope) => void;
  onOpenSandbox: () => void;
  onModeChange?: (mode: AiExecutionMode) => void;
  externalInboundHandoff?: HandoffEnvelope | null;
}

const SCOPED_CSS = `
.mrluke-eco-root, .mrluke-eco-root * {
  box-sizing: border-box;
}
.mrluke-eco-btn {
  appearance: none;
  border-radius: 8px;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.25;
  padding: 6px 10px;
  transition: transform 0.12s ease, opacity 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  text-decoration: none;
}
.mrluke-eco-btn:hover {
  opacity: 0.94;
  transform: translateY(-1px);
}
.mrluke-eco-btn:focus-visible {
  outline: 2px solid #22D3EE;
  outline-offset: 2px;
}
.mrluke-eco-scroll::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.mrluke-eco-scroll::-webkit-scrollbar-track {
  background: #090D16;
}
.mrluke-eco-scroll::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 999px;
}
`;

export function EcosystemBar({
  appId,
  pipeline,
  onBuildHandoff,
  onApplyHandoff,
  onOpenSandbox,
  onModeChange,
  externalInboundHandoff = null,
}: EcosystemBarProps): React.ReactElement {
  const appMeta = getEcosystemApp(appId);
  const activePipeline: PipelineId = pipeline ?? appMeta?.pipeline ?? 'A';
  const theme = getPipelineTheme(activePipeline);
  const nextApp = appMeta?.nextAppId ? getEcosystemApp(appMeta.nextAppId) : undefined;
  const pipelineAppsCount = ECOSYSTEM_APPS.filter((a) => a.pipeline === activePipeline).length;

  const [aiMode, setAiMode] = useState<AiExecutionMode>(() => getAiExecutionMode());
  const [storedKey, setStoredKeyState] = useState<string>(() => getStoredGeminiKey());
  const [localXp, setLocalXp] = useState<number>(() => getLocalEcosystemXp());
  const [showByokModal, setShowByokModal] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const [pendingHandoff, setPendingHandoff] = useState<HandoffEnvelope | null>(() => {
    if (externalInboundHandoff) return externalInboundHandoff;
    return readHandoffFromLocation();
  });
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    if (typeof window !== 'undefined') {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(() => {
        setStatusNotice(null);
      }, 4200);
    }
  };

  useEffect(() => {
    applyPipelineThemeVars(activePipeline);
  }, [activePipeline]);

  useEffect(() => {
    if (externalInboundHandoff) {
      setPendingHandoff(externalInboundHandoff);
    }
  }, [externalInboundHandoff]);

  useEffect(() => {
    const unsubByok = subscribeByokChanges(() => {
      const nextMode = getAiExecutionMode();
      setAiMode(nextMode);
      setStoredKeyState(getStoredGeminiKey());
      onModeChange?.(nextMode);
    });

    const onXpUpdate = () => {
      setLocalXp(getLocalEcosystemXp());
    };

    const onHashChange = () => {
      const inbound = readHandoffFromLocation();
      if (inbound) {
        setPendingHandoff(inbound);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(XP_UPDATED_EVENT, onXpUpdate);
      window.addEventListener('hashchange', onHashChange);
    }

    return () => {
      unsubByok();
      if (typeof window !== 'undefined') {
        window.removeEventListener(XP_UPDATED_EVENT, onXpUpdate);
        window.removeEventListener('hashchange', onHashChange);
      }
      if (noticeTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, [onModeChange]);

  useEffect(() => {
    if (!showByokModal || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowByokModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showByokModal]);

  const buildCurrentEnvelope = (targetApp: string): HandoffEnvelope => {
    const built = onBuildHandoff();
    return createHandoffEnvelope({
      sourceApp: appId,
      targetApp,
      pipeline: activePipeline,
      missionType: built.missionType ?? appMeta?.defaultMissionType ?? 'strategy-brief',
      title: built.title,
      payload: built.payload,
      xpEarned: built.xpEarned ?? 50,
    });
  };

  const handleExportCartridge = () => {
    const envelope = buildCurrentEnvelope('*');
    const filename = downloadMissionCartridge(envelope);
    emitEcosystemXp(appId, 20, `Exported ${envelope.title}`);
    showNotice(`Saved ${filename} (+20 XP)`);
  };

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const envelope = await parseMissionCartridgeFile(file);
      onApplyHandoff(envelope);
      emitEcosystemXp(appId, 25, `Loaded ${envelope.title}`);
      showNotice(`Loaded cartridge from ${envelope.sourceApp} (+25 XP)`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to parse cartridge file.';
      showNotice(message);
    }
  };

  const handleSendToNext = () => {
    if (!nextApp) return;
    const envelope = buildCurrentEnvelope(nextApp.id);
    const { url, exceededLimit, truncated } = buildHandoffUrl(nextApp.liveUrl, envelope);
    emitEcosystemXp(appId, 35, `Handed off to ${nextApp.title}`);

    if (exceededLimit) {
      const filename = downloadMissionCartridge(envelope);
      showNotice(
        `Payload exceeded 16KB URL limit. Downloaded ${filename} and opened ${nextApp.title}.`
      );
    } else if (truncated) {
      showNotice(`Sent compact mission to ${nextApp.title} (+35 XP)`);
    } else {
      showNotice(`Sent mission to ${nextApp.title} (+35 XP)`);
    }

    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
  };

  const handleApplyInbound = () => {
    if (!pendingHandoff) return;
    onApplyHandoff(pendingHandoff);
    clearHandoffFromLocation();
    emitEcosystemXp(appId, 25, `Applied handoff from ${pendingHandoff.sourceApp}`);
    showNotice(`Mission applied from ${pendingHandoff.sourceApp} (+25 XP)`);
    setPendingHandoff(null);
  };

  const handleDismissInbound = () => {
    clearHandoffFromLocation();
    setPendingHandoff(null);
  };

  const handleSaveByok = (event: React.FormEvent) => {
    event.preventDefault();
    const res = setStoredGeminiKey(keyInput);
    if (!res.ok) {
      setKeyError(res.reason ?? 'Invalid Gemini API key.');
      return;
    }
    setKeyError('');
    setKeyInput('');
    setShowByokModal(false);
    showNotice('Gemini Live BYOK key connected.');
  };

  const handleClearByok = () => {
    clearStoredGeminiKey();
    setKeyInput('');
    setKeyError('');
    setShowByokModal(false);
    showNotice('Switched to Demo Sandbox mode.');
  };

  const sourceLabel = pendingHandoff
    ? getEcosystemApp(pendingHandoff.sourceApp)?.title ?? pendingHandoff.sourceApp
    : '';

  return (
    <div
      className="mrluke-eco-root"
      style={{
        width: '100%',
        maxWidth: '100%',
        backgroundColor: theme.bg,
        color: theme.text,
        borderBottom: `1px solid ${theme.border}`,
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        position: 'relative',
        zIndex: 40,
      }}
    >
      <style id="mrluke-ecosystem-bar-styles">{SCOPED_CSS}</style>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px 12px',
          padding: '8px 14px',
          maxWidth: '100%',
          background: `linear-gradient(90deg, ${theme.surface} 0%, ${theme.bg} 100%)`,
        }}
      >
        {/* Left: Pipeline Badge + Step + Local XP */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            minWidth: 0,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 9px',
              borderRadius: '999px',
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              border: `1px solid ${theme.primary}`,
              color: theme.primary,
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            Pipeline {activePipeline}
            {appMeta ? ` · Step ${appMeta.step}/${pipelineAppsCount}` : ''}
          </span>

          <span
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: theme.text,
              whiteSpace: 'nowrap',
            }}
          >
            {appMeta?.title ?? appId}
          </span>

          <span
            title="Ecosystem XP earned across MrLuke1618 apps"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '999px',
              backgroundColor: theme.surfaceElevated,
              border: `1px solid ${theme.border}`,
              color: theme.secondary,
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            ★ {localXp} XP
          </span>
        </div>

        {/* Center/Right: Dual AI Mode + Sandbox + Dual Handoff + Master Hub */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px',
            minWidth: 0,
          }}
        >
          <button
            type="button"
            className="mrluke-eco-btn"
            onClick={() => {
              setKeyError('');
              setShowByokModal(true);
            }}
            data-testid="ecosystem-byok-trigger"
            style={{
              backgroundColor:
                aiMode === 'byok'
                  ? 'rgba(245, 158, 11, 0.16)'
                  : 'rgba(34, 211, 238, 0.12)',
              border: `1px solid ${aiMode === 'byok' ? theme.primary : theme.secondary}`,
              color: aiMode === 'byok' ? theme.primary : theme.secondary,
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: aiMode === 'byok' ? theme.primary : theme.success,
              }}
            />
            {aiMode === 'byok' ? 'Gemini Live BYOK' : 'Demo Sandbox'}
          </button>

          <button
            type="button"
            className="mrluke-eco-btn"
            onClick={onOpenSandbox}
            data-testid="ecosystem-sandbox-trigger"
            title="Open [P] DEV-00 Quick Sandbox"
            style={{
              backgroundColor: theme.surfaceElevated,
              border: `1px solid ${theme.border}`,
              color: theme.text,
            }}
          >
            [P] Sandbox
          </button>

          <button
            type="button"
            className="mrluke-eco-btn"
            onClick={handleExportCartridge}
            data-testid="ecosystem-export-btn"
            style={{
              backgroundColor: theme.surfaceElevated,
              border: `1px solid ${theme.border}`,
              color: theme.text,
            }}
          >
            Export .mission.json
          </button>

          <button
            type="button"
            className="mrluke-eco-btn"
            onClick={() => fileInputRef.current?.click()}
            data-testid="ecosystem-import-btn"
            style={{
              backgroundColor: theme.surfaceElevated,
              border: `1px solid ${theme.border}`,
              color: theme.text,
            }}
          >
            Import .mission.json
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.mission.json,application/json"
            onChange={handleImportFileChange}
            style={{ display: 'none' }}
            aria-label="Import .mission.json cartridge"
          />

          {nextApp ? (
            <button
              type="button"
              className="mrluke-eco-btn"
              onClick={handleSendToNext}
              data-testid="ecosystem-send-next-btn"
              style={{
                backgroundColor: theme.primary,
                border: `1px solid ${theme.primary}`,
                color: '#090D16',
                fontWeight: 700,
              }}
            >
              Send to {nextApp.title} →
            </button>
          ) : null}

          <a
            href={MASTER_HUB_URLS.github}
            target="_blank"
            rel="noopener noreferrer"
            className="mrluke-eco-btn"
            style={{
              backgroundColor: 'transparent',
              border: `1px solid ${theme.border}`,
              color: theme.textMuted,
            }}
          >
            GitHub Hub
          </a>

          <a
            href={MASTER_HUB_URLS.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="mrluke-eco-btn"
            style={{
              backgroundColor: 'transparent',
              border: `1px solid ${theme.border}`,
              color: theme.secondary,
            }}
          >
            Portfolio v2
          </a>
        </div>
      </div>

      {/* Status Notice Strip */}
      {statusNotice ? (
        <div
          role="status"
          style={{
            padding: '6px 14px',
            backgroundColor: theme.surfaceElevated,
            borderTop: `1px solid ${theme.border}`,
            color: theme.secondary,
            fontSize: '12px',
            fontWeight: 500,
          }}
        >
          {statusNotice}
        </div>
      ) : null}

      {/* Inbound #handoff= Banner */}
      {pendingHandoff ? (
        <div
          data-testid="ecosystem-inbound-banner"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '8px 14px',
            backgroundColor: 'rgba(34, 211, 238, 0.12)',
            borderTop: `1px solid ${theme.secondary}`,
            color: theme.text,
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                padding: '2px 7px',
                borderRadius: '6px',
                backgroundColor: theme.secondary,
                color: '#090D16',
                fontWeight: 700,
                fontSize: '11px',
              }}
            >
              HANDOFF READY
            </span>
            <span>
              Mission Loaded from <strong>{sourceLabel}</strong>: “{pendingHandoff.title}”
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="mrluke-eco-btn"
              onClick={handleApplyInbound}
              data-testid="ecosystem-apply-handoff-btn"
              style={{
                backgroundColor: theme.secondary,
                border: `1px solid ${theme.secondary}`,
                color: '#090D16',
                fontWeight: 700,
              }}
            >
              Apply Mission
            </button>
            <button
              type="button"
              className="mrluke-eco-btn"
              onClick={handleDismissInbound}
              data-testid="ecosystem-dismiss-handoff-btn"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
                color: theme.textMuted,
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {/* Non-blocking BYOK Modal */}
      {showByokModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gemini Live BYOK Settings"
          data-testid="ecosystem-byok-modal"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowByokModal(false);
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(2, 6, 23, 0.78)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
              borderRadius: '14px',
              padding: '20px',
              color: theme.text,
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '10px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: theme.text }}>
                Dual AI Execution Mode
              </h2>
              <button
                type="button"
                className="mrluke-eco-btn"
                onClick={() => setShowByokModal(false)}
                aria-label="Close BYOK modal"
                style={{
                  backgroundColor: theme.surfaceElevated,
                  border: `1px solid ${theme.border}`,
                  color: theme.textMuted,
                }}
              >
                Close
              </button>
            </div>

            <p
              style={{
                margin: '0 0 12px 0',
                fontSize: '13px',
                lineHeight: 1.5,
                color: theme.textMuted,
              }}
            >
              No API key required. <strong style={{ color: theme.text }}>Demo Sandbox</strong> runs
              every workflow immediately using deterministic domain templates. Connect your own
              Gemini API key below to switch to live generation (stored only in your browser).
            </p>

            {storedKey ? (
              <div
                style={{
                  marginBottom: '12px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(245, 158, 11, 0.12)',
                  border: `1px solid ${theme.primary}`,
                  fontSize: '12px',
                  color: theme.text,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span>Connected Key: {maskGeminiKey(storedKey)}</span>
                <button
                  type="button"
                  className="mrluke-eco-btn"
                  onClick={handleClearByok}
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    border: `1px solid ${theme.border}`,
                    color: theme.text,
                  }}
                >
                  Disconnect & Use Demo
                </button>
              </div>
            ) : null}

            <form onSubmit={handleSaveByok}>
              <label
                htmlFor="mrluke-byok-input"
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: theme.text,
                  marginBottom: '6px',
                }}
              >
                Gemini API Key (BYOK)
              </label>
              <input
                id="mrluke-byok-input"
                type="password"
                value={keyInput}
                onChange={(e) => {
                  setKeyInput(e.target.value);
                  if (keyError) setKeyError('');
                }}
                placeholder="AIzaSy..."
                autoComplete="off"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  backgroundColor: theme.bg,
                  border: `1px solid ${keyError ? '#F87171' : theme.border}`,
                  color: theme.text,
                  fontSize: '13px',
                  marginBottom: '8px',
                }}
              />
              {keyError ? (
                <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#FCA5A5' }}>
                  {keyError}
                </p>
              ) : null}

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  gap: '8px',
                  marginTop: '10px',
                }}
              >
                <button
                  type="button"
                  className="mrluke-eco-btn"
                  onClick={() => setShowByokModal(false)}
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    border: `1px solid ${theme.border}`,
                    color: theme.text,
                  }}
                >
                  Continue in Demo Mode
                </button>
                <button
                  type="submit"
                  className="mrluke-eco-btn"
                  style={{
                    backgroundColor: theme.primary,
                    border: `1px solid ${theme.primary}`,
                    color: '#090D16',
                    fontWeight: 700,
                  }}
                >
                  Save Gemini Key
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
