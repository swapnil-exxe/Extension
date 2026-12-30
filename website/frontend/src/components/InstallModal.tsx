import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  X
} from 'lucide-react';
import { BrowserId, BrowserLogo } from './BrowserLogos';
import { ExtensionIconRenderer } from './ExtensionPreview';

interface BuildResponse {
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
    storeUrl?: string;
    storeButtonLabel?: string;
    installSteps: string[];
    signingNotice?: string;
  };
}

interface InstallModalProps {
  isOpen: boolean;
  browserId: BrowserId;
  extensionName: string;
  iconId: string;
  iconSvg?: string;
  iconImageUrl?: string;
  uploadedIconUrl?: string | null;
  onClose: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  browserId,
  extensionName,
  iconId,
  iconSvg,
  iconImageUrl,
  uploadedIconUrl,
  onClose
}) => {
  const displayName = extensionName.trim() || 'Beyonder';
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [result, setResult] = useState<BuildResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const runBuild = async () => {
      setIsBuilding(true);
      setBuildError(null);
      setResult(null);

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
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Failed to prepare browser package.');
        }

        setResult(data as BuildResponse);

        // Auto-trigger download for the selected browser package
        const link = document.createElement('a');
        link.href = data.downloadUrl;
        link.download = data.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err: any) {
        if (!cancelled) {
          setBuildError(err?.message || 'Unable to build browser package.');
        }
      } finally {
        if (!cancelled) setIsBuilding(false);
      }
    };

    runBuild();
    return () => {
      cancelled = true;
    };
  }, [isOpen, browserId, displayName, iconId, uploadedIconUrl]);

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
              aria-label="Close download dialog"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 transition"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-4 pr-8">
              <div className="relative flex-shrink-0">
                <ExtensionIconRenderer
                  iconSvg={iconSvg}
                  iconImageUrl={iconImageUrl}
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
                {result ? (
                  <p className="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {result.browser.name} Package Ready ({(result.sizeBytes / 1024).toFixed(1)} KB • {result.fileCount} files)
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-zinc-400 mt-1">Preparing essential files...</p>
                )}
              </div>
            </div>

            {isBuilding && (
              <div className="mt-8 py-8 flex flex-col items-center justify-center gap-3 text-zinc-300">
                <Loader2 className="w-7 h-7 animate-spin text-white" />
                <p className="text-sm font-medium">Building &amp; downloading your package...</p>
              </div>
            )}

            {buildError && (
              <div className="mt-6 rounded-2xl bg-rose-500/10 border border-rose-400/25 p-4 flex items-start gap-2.5 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{buildError}</span>
              </div>
            )}

            {result && (
              <div className="mt-6 space-y-5">
                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={result.downloadUrl}
                    download={result.fileName}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {result.fileName}</span>
                  </a>

                  {result.browser.storeUrl && (
                    <a
                      href={result.browser.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0A84FF] text-white font-semibold text-sm hover:bg-[#0070E0] transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{result.browser.storeButtonLabel || 'Open Store'}</span>
                    </a>
                  )}
                </div>

                {/* Browser-Specific Instructions */}
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
                  <h4 className="text-sm font-semibold text-white mb-3">
                    How to add to {result.browser.name}
                  </h4>
                  <ol className="space-y-2.5 text-sm text-zinc-300">
                    {result.browser.installSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="w-5 h-5 rounded-full bg-white/10 text-xs font-semibold text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  {result.browser.signingNotice && (
                    <p className="mt-4 pt-3 border-t border-white/10 text-xs text-amber-300/90">
                      {result.browser.signingNotice}
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
