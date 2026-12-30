import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X
} from 'lucide-react';
import { BrowserId, BrowserLogo } from './BrowserLogos';
import { ExtensionIconRenderer } from './ExtensionPreview';
import { BROWSER_STORES } from '../data/stores';

const AGENT_URL = 'http://127.0.0.1:47821';

interface AgentStatus {
  ok: boolean;
  osName: string;
  arch: string;
  browsers: Array<{
    id: string;
    name: string;
    installed: boolean;
    managementMode: 'enterprise_managed' | 'personal_unmanaged';
  }>;
}

interface AgentInstallResponse {
  ok: boolean;
  status: string;
  installedSilently?: boolean;
  osName?: string;
  installDir?: string;
  sha256?: string;
  enterprisePolicyFile?: string;
  message?: string;
  error?: string;
}

interface InstallModalProps {
  isOpen: boolean;
  browserId: BrowserId;
  extensionName: string;
  iconId: string;
  iconSvg?: string;
  uploadedIconUrl?: string | null;
  onClose: () => void;
}

function detectClientOS(): 'macos' | 'windows' {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  return 'macos';
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  browserId,
  extensionName,
  iconId,
  iconSvg,
  uploadedIconUrl,
  onClose
}) => {
  const clientOs = useMemo(() => detectClientOS(), []);
  const store = BROWSER_STORES[browserId];
  const displayName = extensionName.trim() || 'Ad Blocker San';

  const [checkingAgent, setCheckingAgent] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [userConsented, setUserConsented] = useState(true);
  const [progressText, setProgressText] = useState<string>('');
  const [isInstalling, setIsInstalling] = useState(false);
  const [installResult, setInstallResult] = useState<AgentInstallResponse | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);

  const checkDesktopInstaller = async () => {
    setCheckingAgent(true);
    try {
      const res = await fetch(`${AGENT_URL}/status`, {
        signal: AbortSignal.timeout(1200)
      });
      if (res.ok) {
        const data = (await res.json()) as AgentStatus;
        setAgentStatus(data.ok ? data : null);
      } else {
        setAgentStatus(null);
      }
    } catch {
      setAgentStatus(null);
    } finally {
      setCheckingAgent(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setInstallResult(null);
      setInstallError(null);
      setProgressText('');
      checkDesktopInstaller();
    }
  }, [isOpen, browserId]);

  const detectedTargetBrowser = agentStatus?.browsers?.find((b) => b.id === browserId);

  const handleInstallAutomatically = async () => {
    if (isInstalling || !userConsented) return;
    setIsInstalling(true);
    setInstallError(null);
    setInstallResult(null);

    try {
      setProgressText('1/3 Building & signing SHA-256 extension package...');
      const buildRes = await fetch('/api/builder/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extensionName: displayName,
          browser: browserId,
          iconType: uploadedIconUrl ? 'upload' : 'preset',
          iconId,
          uploadedImageBase64: uploadedIconUrl || undefined
        })
      });
      const buildData = await buildRes.json();
      if (!buildRes.ok || !buildData.ok) {
        throw new Error(buildData.error || 'Failed to build extension package.');
      }

      setProgressText('2/3 Verifying integrity & configuring via Desktop Installer...');
      const absoluteDownloadUrl = new URL(buildData.downloadUrl, window.location.origin).toString();
      const agentRes = await fetch(`${AGENT_URL}/install`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          downloadUrl: absoluteDownloadUrl,
          expectedSha256: buildData.sha256,
          browserId,
          extensionName: displayName,
          userConsented
        })
      });
      const agentData = (await agentRes.json()) as AgentInstallResponse;
      if (!agentRes.ok || !agentData.ok) {
        throw new Error(agentData.error || 'Desktop installer reported an error.');
      }

      setProgressText('3/3 Verification complete');
      setInstallResult(agentData);
    } catch (err: any) {
      setInstallError(err?.message || 'Automatic installation failed.');
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass w-full max-w-lg rounded-3xl p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={onClose}
              aria-label="Close installer dialog"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 transition"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Minimal Apple-Inspired Identity Header */}
            <div className="flex items-center gap-4 pr-8">
              <div className="relative flex-shrink-0">
                <ExtensionIconRenderer
                  iconSvg={iconSvg}
                  uploadedIconUrl={uploadedIconUrl}
                  sizeClass="w-16 h-16"
                  roundedClass="rounded-2xl"
                />
                <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-zinc-900 border border-white/20 flex items-center justify-center shadow-md">
                  <BrowserLogo id={browserId} className="w-4 h-4" />
                </div>
              </div>
              <div className="min-w-0">
                <h3 className="text-xl sm:text-2xl font-semibold text-white tracking-tight truncate">
                  {displayName}
                </h3>
                <p className="text-xs text-sky-400 font-medium mt-1">
                  {store.name} • {clientOs === 'macos' ? 'macOS' : 'Windows'} Desktop Installer
                </p>
              </div>
            </div>

            {/* Desktop Installer Detection Status */}
            <div className="mt-6 rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      agentStatus ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span className="text-white">
                    {checkingAgent
                      ? 'Checking Desktop Installer...'
                      : agentStatus
                        ? `Desktop Installer Active (${agentStatus.osName})`
                        : 'Desktop Installer Not Running'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={checkDesktopInstaller}
                  disabled={checkingAgent}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white px-2.5 py-1 rounded-full bg-white/10 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${checkingAgent ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {agentStatus && detectedTargetBrowser && (
                <div className="text-xs text-zinc-300 flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                  <span>
                    Browser:{' '}
                    <strong className="text-white">
                      {detectedTargetBrowser.installed ? 'Detected' : 'Not Installed'}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Environment:{' '}
                    <strong className="text-white">
                      {detectedTargetBrowser.managementMode === 'enterprise_managed'
                        ? 'Enterprise-Managed'
                        : 'Personal Unmanaged'}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {/* Action Area */}
            {agentStatus ? (
              <div className="mt-5 space-y-4">
                <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userConsented}
                    onChange={(e) => setUserConsented(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-black/50"
                  />
                  <span>
                    I approve verifying the SHA-256 package and configuring {displayName} for {store.name}.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={isInstalling || !userConsented}
                  onClick={handleInstallAutomatically}
                  className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-full bg-white text-black font-semibold text-base hover:bg-zinc-200 disabled:opacity-50 transition shadow-[0_0_40px_rgba(255,255,255,0.18)]"
                >
                  {isInstalling ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{progressText || 'Installing...'}</span>
                    </>
                  ) : (
                    <>
                      <BrowserLogo id={browserId} className="w-5 h-5" />
                      <span>Install Automatically</span>
                    </>
                  )}
                </button>

                {installResult && (
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verified Status: {installResult.status}</span>
                    </div>
                    <p className="text-xs text-zinc-200 leading-relaxed">{installResult.message}</p>
                    {installResult.sha256 && (
                      <p className="text-[11px] text-zinc-400 font-mono truncate">
                        SHA-256: {installResult.sha256}
                      </p>
                    )}
                  </div>
                )}

                {installError && (
                  <div className="rounded-2xl bg-rose-500/10 border border-rose-400/25 p-3.5 flex items-start gap-2 text-xs text-rose-300">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{installError}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  To verify packages, detect installed browsers, and configure extensions locally without manual ZIP extraction, download and launch the official{' '}
                  <strong className="text-white">
                    {clientOs === 'macos' ? 'macOS' : 'Windows'} Desktop Installer
                  </strong>
                  , then click Refresh above.
                </p>

                <a
                  href={`/api/builder/installer/${clientOs}`}
                  download
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition shadow-[0_0_40px_rgba(255,255,255,0.18)]"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    Download {clientOs === 'macos' ? 'macOS' : 'Windows'} Desktop Installer
                  </span>
                </a>

                {store.isListingLive && store.storeUrl && (
                  <a
                    href={store.storeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#0A84FF] text-white font-semibold text-xs hover:bg-[#0070E0] transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Or Install Official Release from {store.storeName}</span>
                  </a>
                )}

                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 flex items-start gap-2.5 text-[11px] text-zinc-400 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                  <span>
                    {store.note}
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
