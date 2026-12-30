import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  X
} from 'lucide-react';
import { BrowserId, BrowserLogo } from './BrowserLogos';
import { ExtensionIconRenderer } from './ExtensionPreview';
import { BROWSER_STORES } from '../data/stores';

export interface CustomBuildResult {
  ok: boolean;
  buildId: string;
  fileName: string;
  downloadUrl: string;
  extensionName: string;
  fileCount: number;
  sizeBytes: number;
  browser: {
    id: BrowserId;
    name: string;
    installSteps: string[];
    signingNotice?: string;
  };
}

type InstallStage = 'ready' | 'store_opened' | 'confirmed';

interface InstallModalProps {
  isOpen: boolean;
  browserId: BrowserId;
  extensionName: string;
  iconId: string;
  iconSvg?: string;
  uploadedIconUrl?: string | null;
  onClose: () => void;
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
  const [mode, setMode] = useState<'quick' | 'custom'>('quick');
  const [installStage, setInstallStage] = useState<InstallStage>('ready');
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [customResult, setCustomResult] = useState<CustomBuildResult | null>(null);

  const store = BROWSER_STORES[browserId];
  const displayName = extensionName.trim() || 'Ad Blocker San';
  const hasCustomIdentity = displayName !== 'Ad Blocker San' || Boolean(uploadedIconUrl);

  // Reset modal state whenever opened or browser changes
  useEffect(() => {
    if (isOpen) {
      setInstallStage('ready');
      setBuildError(null);
      setCustomResult(null);
      setMode('quick');
    }
  }, [isOpen, browserId]);

  const handleQuickInstall = () => {
    if (!store.isListingLive || !store.storeUrl) return;
    window.open(store.storeUrl, '_blank', 'noopener,noreferrer');
    setInstallStage('store_opened');
  };

  const handleCustomBuild = async () => {
    if (isBuilding) return;
    setIsBuilding(true);
    setBuildError(null);
    try {
      const res = await fetch('/api/builder/build', {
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
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to generate custom package.');
      }
      setCustomResult(data as CustomBuildResult);

      const link = document.createElement('a');
      link.href = data.downloadUrl;
      link.download = data.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      setBuildError(err?.message || 'Unable to generate custom package.');
    } finally {
      setIsBuilding(false);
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
              aria-label="Close installation dialog"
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
                  {mode === 'quick' ? 'Ad Blocker San' : displayName}
                </h3>
                <p className="text-xs text-emerald-400 font-medium mt-1">
                  {store.compatibilityStatus}
                </p>
              </div>
            </div>

            {/* Mode Switcher: Quick Install (Default) vs Custom Build (Optional) */}
            <div className="mt-6 p-1 rounded-full bg-white/[0.06] border border-white/10 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setMode('quick')}
                className={`py-2 px-3 rounded-full text-xs font-semibold transition ${
                  mode === 'quick'
                    ? 'bg-white text-black shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Quick Install (Store)
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`py-2 px-3 rounded-full text-xs font-semibold transition ${
                  mode === 'custom'
                    ? 'bg-white text-black shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Custom Build (Personalised)
              </button>
            </div>

            {mode === 'quick' ? (
              <div className="mt-6 space-y-5">
                {hasCustomIdentity && (
                  <div className="rounded-2xl bg-sky-500/10 border border-sky-400/20 px-4 py-3 text-xs text-sky-200 leading-relaxed">
                    Browser stores distribute the approved <strong>Ad Blocker San</strong> release. To package your custom name (<strong>{displayName}</strong>) or icon, switch to <strong>Custom Build</strong>.
                  </div>
                )}

                <p className="text-sm text-zinc-300 leading-relaxed">
                  {store.note}
                </p>

                {/* Primary One-Click Store Install Button (only active when published listing exists) */}
                {!store.isListingLive || !store.storeUrl ? (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-5 space-y-3">
                    <p className="text-sm font-semibold text-amber-200">
                      Store Publication Required for {store.name}
                    </p>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      One-click store installation is currently live for{' '}
                      <strong className="text-white">Microsoft Edge</strong>. {store.name} requires publishing to {store.storeName} first.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMode('custom')}
                      className="w-full py-2.5 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition"
                    >
                      Use Optional Custom Build Instead
                    </button>
                  </div>
                ) : installStage === 'confirmed' ? (
                  <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-5 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                    <p className="text-base font-semibold text-white">
                      Installation Confirmed in {store.name}
                    </p>
                    <p className="text-xs text-zinc-300">
                      Pin the extension from your toolbar and press Shift+Z, Shift+X, or Shift+A on any page.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleQuickInstall}
                    className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-full bg-white text-black font-semibold text-base hover:bg-zinc-200 transition shadow-[0_0_40px_rgba(255,255,255,0.18)]"
                  >
                    <BrowserLogo id={browserId} className="w-5 h-5" />
                    <span>{store.buttonLabel}</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                )}

                {/* Minimal Verification Status */}
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Installation Status</span>
                    <span className="font-medium text-white">
                      {!store.isListingLive && `Publication required (${store.storeName})`}
                      {store.isListingLive && installStage === 'ready' && `Ready for ${store.storeName}`}
                      {store.isListingLive && installStage === 'store_opened' && 'Store opened — confirm in browser'}
                      {store.isListingLive && installStage === 'confirmed' && 'Confirmed'}
                    </span>
                  </div>

                  {store.isListingLive && installStage === 'store_opened' && (
                    <button
                      type="button"
                      onClick={() => setInstallStage('confirmed')}
                      className="w-full py-2.5 px-4 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-xs font-semibold transition"
                    >
                      I&apos;ve Confirmed Installation in {store.name}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl bg-amber-500/10 border border-amber-400/20 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    Personalised builds use your custom name (<strong>{displayName}</strong>) and icon, so they cannot come from a store listing and require manual loading or signing in {store.name}.
                  </span>
                </div>

                {!customResult ? (
                  <button
                    type="button"
                    disabled={isBuilding}
                    onClick={handleCustomBuild}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 disabled:opacity-50 transition"
                  >
                    {isBuilding ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating Personalised Package...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Build &amp; Download Custom Package</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-4">
                    <a
                      href={customResult.downloadUrl}
                      download={customResult.fileName}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition"
                    >
                      <Download className="w-4 h-4" />
                      Download {customResult.fileName} ({(customResult.sizeBytes / 1024).toFixed(1)} KB)
                    </a>

                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                      <p className="text-xs font-semibold text-white mb-2">
                        Load in {customResult.browser.name}:
                      </p>
                      <ol className="space-y-1.5 text-xs text-zinc-300">
                        {customResult.browser.installSteps.map((step, idx) => (
                          <li key={idx}>
                            {idx + 1}. {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

                {buildError && <p className="text-xs text-rose-400">{buildError}</p>}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
