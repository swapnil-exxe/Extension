import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Download, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { BrowserId, BrowserLogo } from './BrowserLogos';
import { ExtensionIconRenderer } from './ExtensionPreview';

export interface BuildResult {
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
    status: string;
    storeUrl?: string;
    storeButtonLabel?: string;
    installSteps: string[];
    signingNotice?: string;
  };
  manifestPreview: {
    name: string;
    version: string;
    manifest_version: number;
    permissions: string[];
  };
}

interface InstallModalProps {
  result: BuildResult | null;
  iconSvg?: string;
  uploadedIconUrl?: string | null;
  onClose: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  result,
  iconSvg,
  uploadedIconUrl,
  onClose
}) => {
  return (
    <AnimatePresence>
      {result && (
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
            className="liquid-glass w-full max-w-xl rounded-3xl p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={onClose}
              aria-label="Close installation dialog"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4">
              <ExtensionIconRenderer
                iconSvg={iconSvg}
                uploadedIconUrl={uploadedIconUrl}
                sizeClass="w-16 h-16"
                roundedClass="rounded-2xl"
              />
              <div>
                <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-medium mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Package Built & Validated
                </div>
                <h3 className="text-2xl font-semibold text-white tracking-tight">
                  {result.extensionName}
                </h3>
                <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1">
                  <BrowserLogo id={result.browser.id} className="w-4 h-4" />
                  <span>
                    {result.browser.name} • {(result.sizeBytes / 1024).toFixed(1)} KB •{' '}
                    {result.fileCount} files
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <a
                href={result.downloadUrl}
                download={result.fileName}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition"
              >
                <Download className="w-4 h-4" />
                Download Custom Package (.zip)
              </a>

              {result.browser.storeUrl && (
                <a
                  href={result.browser.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#0A84FF] text-white font-semibold text-sm hover:bg-[#0070E0] transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  {result.browser.storeButtonLabel || 'Open Official Store'}
                </a>
              )}
            </div>

            {/* Browser Installation Workflow */}
            <div className="mt-6 rounded-2xl bg-white/[0.04] border border-white/10 p-5">
              <h4 className="text-sm font-semibold text-white mb-3">
                How to install in {result.browser.name}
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
                <div className="mt-4 pt-3 border-t border-white/10 flex items-start gap-2.5 text-xs text-amber-300/90">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{result.browser.signingNotice}</span>
                </div>
              )}
            </div>

            {/* Validated Manifest Preview */}
            <div className="mt-4 rounded-2xl bg-black/50 border border-white/10 p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-zinc-500 mb-2">
                Validated manifest.json
              </p>
              <pre className="text-xs text-zinc-300 overflow-x-auto leading-relaxed">
                {JSON.stringify(result.manifestPreview, null, 2)}
              </pre>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
