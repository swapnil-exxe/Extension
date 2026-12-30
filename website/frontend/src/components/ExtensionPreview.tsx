import React from 'react';
import { motion } from 'framer-motion';
import { BrowserId, BrowserLogo } from './BrowserLogos';

interface ExtensionPreviewProps {
  extensionName: string;
  iconSvg?: string;
  uploadedIconUrl?: string | null;
  browserId: BrowserId;
  browserName: string;
}

export function ExtensionIconRenderer({
  iconSvg,
  uploadedIconUrl,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-xl'
}: {
  iconSvg?: string;
  uploadedIconUrl?: string | null;
  sizeClass?: string;
  roundedClass?: string;
}) {
  if (uploadedIconUrl) {
    return (
      <img
        src={uploadedIconUrl}
        alt="Custom extension icon"
        className={`${sizeClass} ${roundedClass} object-cover shadow-lg`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} ${roundedClass} overflow-hidden shadow-lg flex-shrink-0`}
      dangerouslySetInnerHTML={{ __html: iconSvg || '' }}
    />
  );
}

export const ExtensionPreview: React.FC<ExtensionPreviewProps> = ({
  extensionName,
  iconSvg,
  uploadedIconUrl,
  browserId,
  browserName
}) => {
  const displayName = extensionName.trim() || 'Ad Blocker San';

  return (
    <div className="liquid-glass rounded-3xl p-6 sm:p-7 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-medium">
            Live Preview
          </p>
          <h3 className="text-lg font-semibold text-white mt-0.5">
            {browserName} Appearance
          </h3>
        </div>
        <BrowserLogo id={browserId} className="w-8 h-8" />
      </div>

      {/* Realistic Browser Toolbar Mockup */}
      <div className="rounded-2xl bg-[#121216] border border-white/10 overflow-hidden shadow-2xl">
        {/* Window Traffic Lights + Address Bar */}
        <div className="px-4 py-3 bg-[#1A1A1F] border-b border-white/10 flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" />
          </div>
          <div className="flex-1 bg-black/40 border border-white/10 rounded-full px-3.5 py-1 text-xs text-zinc-400 truncate">
            https://moodle.university.edu/quiz/attempt
          </div>
          {/* Pinned Toolbar Icon (16x16 / 20x20) */}
          <motion.div
            key={`${displayName}-${uploadedIconUrl || iconSvg?.slice(0, 40)}`}
            initial={{ scale: 0.85, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            title={displayName}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/10 border border-white/15"
          >
            <ExtensionIconRenderer
              iconSvg={iconSvg}
              uploadedIconUrl={uploadedIconUrl}
              sizeClass="w-4 h-4"
              roundedClass="rounded-[4px]"
            />
            <span className="text-[11px] font-medium text-white max-w-[96px] truncate hidden sm:inline">
              {displayName}
            </span>
          </motion.div>
        </div>

        {/* Extension Management Card Preview */}
        <div className="p-5 bg-gradient-to-b from-[#0E0E12] to-[#08080A]">
          <div className="flex items-start gap-4">
            <motion.div
              key={`card-${uploadedIconUrl || iconSvg?.slice(0, 40)}`}
              initial={{ scale: 0.92, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
            >
              <ExtensionIconRenderer
                iconSvg={iconSvg}
                uploadedIconUrl={uploadedIconUrl}
                sizeClass="w-14 h-14"
                roundedClass="rounded-2xl"
              />
            </motion.div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-base font-semibold text-white truncate">
                  {displayName}
                </h4>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 font-medium">
                  v1.0.3
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Manifest V3 • Shift+Z, Shift+X, Shift+A • Local Tesseract OCR & Multi-AI
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Enabled in {browserName}
                </span>
              </div>
            </div>
          </div>

          {/* Required Icon Resolutions Preview */}
          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-500">Packaged PNG Assets</span>
            <div className="flex items-end gap-3">
              {[
                { label: '16', cls: 'w-4 h-4 rounded-[4px]' },
                { label: '32', cls: 'w-5 h-5 rounded-[5px]' },
                { label: '48', cls: 'w-7 h-7 rounded-lg' },
                { label: '128', cls: 'w-9 h-9 rounded-xl' }
              ].map((sz) => (
                <div key={sz.label} className="flex flex-col items-center gap-1">
                  <ExtensionIconRenderer
                    iconSvg={iconSvg}
                    uploadedIconUrl={uploadedIconUrl}
                    sizeClass={sz.cls}
                    roundedClass=""
                  />
                  <span className="text-[10px] text-zinc-500">{sz.label}px</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
