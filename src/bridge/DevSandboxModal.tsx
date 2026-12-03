import React, { useEffect, useState } from 'react';
import {
  clearStoredGeminiKey,
  getAiExecutionMode,
  getStoredGeminiKey,
  maskGeminiKey,
} from './byok';
import {
  createHandoffEnvelope,
  decodeHandoffHash,
  downloadMissionCartridge,
  encodeHandoffHash,
} from './handoff';
import { getPipelineTheme } from './themes';
import { getEcosystemApp, type HandoffEnvelope, type PipelineId } from './types';
import { emitEcosystemXp, getLocalEcosystemXp } from './xpBridge';

export interface DevSandboxPreset {
  id: string;
  label: string;
  description: string;
  onApply: () => void;
}

export interface DevSandboxModalProps {
  appId: string;
  pipeline?: PipelineId;
  isOpen: boolean;
  onClose: () => void;
  onRestoreState?: () => void;
  presets?: readonly DevSandboxPreset[];
  onBuildSampleHandoff?: () => Record<string, unknown>;
  onInjectHandoff?: (envelope: HandoffEnvelope) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined') return false;
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

export function useDevSandboxHotkey(
  isOpen: boolean,
  onToggle: (nextOpen: boolean) => void
): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target)) return;

      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        onToggle(false);
        return;
      }

      if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        onToggle(!isOpen);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onToggle]);
}

export function DevSandboxModal({
  appId,
  pipeline,
  isOpen,
  onClose,
  onRestoreState,
  presets = [],
  onBuildSampleHandoff,
  onInjectHandoff,
}: DevSandboxModalProps): React.ReactElement | null {
  const appMeta = getEcosystemApp(appId);
  const activePipeline: PipelineId = pipeline ?? appMeta?.pipeline ?? 'A';
  const theme = getPipelineTheme(activePipeline);

  const [diagnosticLog, setDiagnosticLog] = useState<string>(
    'DEV-00 ready. Press [P] or Exit to restore pre-sandbox state cleanly.'
  );
  const [aiMode, setAiMode] = useState(() => getAiExecutionMode());
  const [localXp, setLocalXp] = useState(() => getLocalEcosystemXp(appId));

  useEffect(() => {
    if (isOpen) {
      setAiMode(getAiExecutionMode());
      setLocalXp(getLocalEcosystemXp(appId));
    }
  }, [isOpen, appId]);

  if (!isOpen) return null;

  const handleExitClean = () => {
    onRestoreState?.();
    onClose();
  };

  const handleHandoffRoundTripTest = () => {
    const samplePayload = onBuildSampleHandoff
      ? onBuildSampleHandoff()
      : {
          campaignGoal: 'Avada SEO + Shopify BFCM Launch (Tiếng Việt & English UTF-8 ✓)',
          hook: '3 Speed Fixes That Cut Store Bounce Rate Today',
          summary: 'Verified DEV-00 UTF-8 round-trip envelope.',
        };

    const envelope = createHandoffEnvelope({
      sourceApp: appId,
      targetApp: appMeta?.nextAppId ?? appId,
      pipeline: activePipeline,
      missionType: appMeta?.defaultMissionType ?? 'strategy-brief',
      title: `${appMeta?.title ?? appId} DEV-00 Diagnostic`,
      payload: samplePayload,
      xpEarned: 50,
    });

    const encoded = encodeHandoffHash(envelope);
    const decoded = decodeHandoffHash(encoded);
    if (decoded && decoded.sourceApp === appId && decoded.schemaVersion === 1) {
      setDiagnosticLog(
        `PASS: #handoff round-trip (${encoded.length} chars) decoded cleanly for "${decoded.title}".`
      );
      if (onInjectHandoff) {
        onInjectHandoff(decoded);
      }
    } else {
      setDiagnosticLog('FAIL: #handoff round-trip validation failed.');
    }
  };

  const handleDownloadTestCartridge = () => {
    const samplePayload = onBuildSampleHandoff
      ? onBuildSampleHandoff()
      : { summary: 'DEV-00 sample .mission.json cartridge payload.' };
    const envelope = createHandoffEnvelope({
      sourceApp: appId,
      targetApp: '*',
      pipeline: activePipeline,
      missionType: appMeta?.defaultMissionType ?? 'strategy-brief',
      title: `${appMeta?.title ?? appId} Sample Cartridge`,
      payload: samplePayload,
      xpEarned: 50,
    });
    const filename = downloadMissionCartridge(envelope);
    setDiagnosticLog(`Exported sample cartridge: ${filename}`);
  };

  const handleXpTest = () => {
    const msg = emitEcosystemXp(appId, 50, 'DEV-00 Sandbox XP Ping');
    setLocalXp(getLocalEcosystemXp(appId));
    setDiagnosticLog(`Emitted +${msg.xpDelta} XP to Portfolio v2 & local storage.`);
  };

  const handleForceDemoMode = () => {
    clearStoredGeminiKey();
    setAiMode('demo');
    setDiagnosticLog('Switched to Zero-Key Demo Sandbox mode (localStorage key cleared).');
  };

  const storedKey = getStoredGeminiKey();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="DEV-00 Quick Sandbox"
      data-testid="dev-sandbox-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleExitClean();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2, 6, 23, 0.82)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 1100,
      }}
    >
      <div
        className="mrluke-eco-scroll"
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '88vh',
          overflowY: 'auto',
          backgroundColor: theme.surface,
          border: `1px solid ${theme.primary}`,
          borderRadius: '16px',
          padding: '20px',
          color: theme.text,
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            borderBottom: `1px solid ${theme.border}`,
            paddingBottom: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: theme.primary,
                textTransform: 'uppercase',
              }}
            >
              DEV-00 QA SANDBOX · PIPELINE {activePipeline}
            </span>
            <h2 style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: 700 }}>
              {appMeta?.title ?? appId} — Quick Diagnostic Room
            </h2>
          </div>

          <button
            type="button"
            onClick={handleExitClean}
            data-testid="dev-sandbox-close-btn"
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.surfaceElevated,
              color: theme.text,
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Exit & Restore [P]
          </button>
        </div>

        {/* Status Summary Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: theme.bg,
              border: `1px solid ${theme.border}`,
            }}
          >
            <div style={{ fontSize: '11px', color: theme.textMuted }}>AI Execution Mode</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: theme.secondary }}>
              {aiMode === 'byok' ? `BYOK (${maskGeminiKey(storedKey)})` : 'Zero-Key Demo Sandbox'}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: theme.bg,
              border: `1px solid ${theme.border}`,
            }}
          >
            <div style={{ fontSize: '11px', color: theme.textMuted }}>App XP Stored</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: theme.primary }}>
              {localXp} XP
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: theme.bg,
              border: `1px solid ${theme.border}`,
            }}
          >
            <div style={{ fontSize: '11px', color: theme.textMuted }}>Pipeline Route</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: theme.text }}>
              Step {appMeta?.step ?? 1} → {appMeta?.nextAppId ?? 'Launch Complete'}
            </div>
          </div>
        </div>

        {/* App Presets */}
        {presets.length > 0 ? (
          <div style={{ marginBottom: '16px' }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: theme.textMuted,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '8px',
              }}
            >
              Instant Mission Presets
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    backgroundColor: theme.bg,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: theme.text }}>
                      {preset.label}
                    </div>
                    <div style={{ fontSize: '12px', color: theme.textMuted }}>
                      {preset.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      preset.onApply();
                      setDiagnosticLog(`Applied preset: ${preset.label}`);
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: `1px solid ${theme.secondary}`,
                      backgroundColor: 'rgba(34, 211, 238, 0.14)',
                      color: theme.secondary,
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Load Preset
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Bridge Diagnostic Actions */}
        <div style={{ marginBottom: '14px' }}>
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: theme.textMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '8px',
            }}
          >
            Bridge & Handoff Diagnostics
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={handleHandoffRoundTripTest}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: `1px solid ${theme.secondary}`,
                backgroundColor: theme.surfaceElevated,
                color: theme.secondary,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Test #handoff Round-Trip
            </button>
            <button
              type="button"
              onClick={handleDownloadTestCartridge}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: `1px solid ${theme.border}`,
                backgroundColor: theme.surfaceElevated,
                color: theme.text,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Export Test .mission.json
            </button>
            <button
              type="button"
              onClick={handleXpTest}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: `1px solid ${theme.primary}`,
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                color: theme.primary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Test +50 XP Sync
            </button>
            <button
              type="button"
              onClick={handleForceDemoMode}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: `1px solid ${theme.border}`,
                backgroundColor: theme.surfaceElevated,
                color: theme.textMuted,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reset to Demo Mode
            </button>
          </div>
        </div>

        {/* Diagnostic Output Console */}
        <div
          data-testid="dev-sandbox-log"
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: theme.bg,
            border: `1px solid ${theme.border}`,
            color: theme.success,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '12px',
            lineHeight: 1.45,
          }}
        >
          {diagnosticLog}
        </div>
      </div>
    </div>
  );
}
