import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Loader2,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import { ICON_CATEGORIES, NAME_SUGGESTIONS, PRESET_ICONS } from './data/icons';
import { BrowserId, BrowserLogo } from './components/BrowserLogos';
import { ExtensionPreview } from './components/ExtensionPreview';
import { BuildResult, InstallModal } from './components/InstallModal';
import { ProcessedUploadIcon, processUploadedIconFile } from './utils/imageCropper';

interface BrowserOption {
  id: BrowserId;
  name: string;
  tagline: string;
  compatibilityNote: string;
  statusLabel: string;
  storeUrl?: string;
}

const BROWSERS: BrowserOption[] = [
  {
    id: 'chrome',
    name: 'Google Chrome',
    tagline: 'Chromium Manifest V3 Native',
    compatibilityNote: 'Full support via Chrome Developer Mode unpacked package.',
    statusLabel: 'Custom Build Ready'
  },
  {
    id: 'edge',
    name: 'Microsoft Edge',
    tagline: 'Edge Add-ons Store + Custom',
    compatibilityNote: 'Published on Edge Add-ons & supports custom unpacked builds.',
    statusLabel: 'Store + Custom Build',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/detail/bgcclghofegdfifebekhcnnkajoobddf'
  },
  {
    id: 'firefox',
    name: 'Mozilla Firefox',
    tagline: 'Gecko WebExtension',
    compatibilityNote: 'Includes Gecko settings. Permanent release requires AMO signing.',
    statusLabel: 'Temp Load / AMO Sign'
  },
  {
    id: 'brave',
    name: 'Brave',
    tagline: 'Chromium Privacy Build',
    compatibilityNote: '100% compatible via Brave Developer Mode unpacked loading.',
    statusLabel: 'Custom Build Ready'
  },
  {
    id: 'opera',
    name: 'Opera',
    tagline: 'Chromium Extension Engine',
    compatibilityNote: 'Compatible via Opera Extensions Developer Mode.',
    statusLabel: 'Custom Build Ready'
  },
  {
    id: 'safari',
    name: 'Safari',
    tagline: 'Apple Web Extension',
    compatibilityNote: 'Includes Xcode converter instructions for macOS signing.',
    statusLabel: 'Xcode Signing Req.'
  }
];

function detectCurrentBrowser(): BrowserId {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('edg/')) return 'edge';
  if (ua.includes('opr/') || ua.includes('opera')) return 'opera';
  if (ua.includes('firefox')) return 'firefox';
  if ((navigator as any).brave) return 'brave';
  if (ua.includes('safari') && !ua.includes('chrome') && !ua.includes('chromium')) return 'safari';
  return 'chrome';
}

const SESSION_KEY = 'adblockersan_studio_state_v1';

export default function App() {
  const detectedBrowser = useMemo(() => detectCurrentBrowser(), []);

  const [extensionName, setExtensionName] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) return JSON.parse(saved).extensionName || 'Ad Blocker San';
    } catch {}
    return 'Ad Blocker San';
  });

  const [selectedIconId, setSelectedIconId] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) return JSON.parse(saved).selectedIconId || PRESET_ICONS[0].id;
    } catch {}
    return PRESET_ICONS[0].id;
  });

  const [selectedBrowser, setSelectedBrowser] = useState<BrowserId>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved && JSON.parse(saved).selectedBrowser) return JSON.parse(saved).selectedBrowser;
    } catch {}
    return detectedBrowser;
  });

  const [iconCategory, setIconCategory] = useState<string>('All');
  const [uploadedIcon, setUploadedIcon] = useState<ProcessedUploadIcon | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isBuilding, setIsBuilding] = useState(false);
  const [buildStep, setBuildStep] = useState<string>('');
  const [buildError, setBuildError] = useState<string | null>(null);
  const [buildResult, setBuildResult] = useState<BuildResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Persist customisation in current session
  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ extensionName, selectedIconId, selectedBrowser })
      );
    } catch {}
  }, [extensionName, selectedIconId, selectedBrowser]);

  const activePresetIcon = useMemo(
    () => PRESET_ICONS.find((i) => i.id === selectedIconId) || PRESET_ICONS[0],
    [selectedIconId]
  );

  const filteredIcons = useMemo(() => {
    if (iconCategory === 'All') return PRESET_ICONS;
    return PRESET_ICONS.filter((i) => i.category === iconCategory);
  }, [iconCategory]);

  const activeBrowserInfo = useMemo(
    () => BROWSERS.find((b) => b.id === selectedBrowser) || BROWSERS[0],
    [selectedBrowser]
  );

  const nameValidationError = useMemo(() => {
    const trimmed = extensionName.trim();
    if (trimmed.length < 2) return 'Enter at least 2 characters.';
    if (trimmed.length > 45) return 'Maximum 45 characters allowed.';
    return null;
  }, [extensionName]);

  const handleRandomIcon = () => {
    setUploadedIcon(null);
    setUploadError(null);
    const pool = PRESET_ICONS.filter((i) => i.id !== selectedIconId);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) setSelectedIconId(pick.id);
  };

  const handleResetDefault = () => {
    setExtensionName('Ad Blocker San');
    setSelectedIconId(PRESET_ICONS[0].id);
    setUploadedIcon(null);
    setUploadError(null);
    setSelectedBrowser(detectedBrowser);
    setBuildError(null);
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const processed = await processUploadedIconFile(file);
      setUploadedIcon(processed);
    } catch (err: any) {
      setUploadError(err?.message || 'Could not process image.');
    }
  };

  const handleBuildAndInstall = async () => {
    if (nameValidationError || isBuilding) return;
    setIsBuilding(true);
    setBuildError(null);

    try {
      setBuildStep('Validating identity & icon assets...');
      await new Promise((r) => setTimeout(r, 220));

      setBuildStep(`Packaging for ${activeBrowserInfo.name}...`);
      const res = await fetch('/api/builder/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extensionName: extensionName.trim(),
          browser: selectedBrowser,
          iconType: uploadedIcon ? 'upload' : 'preset',
          iconId: selectedIconId,
          uploadedImageBase64: uploadedIcon ? uploadedIcon.originalDataUrl : undefined
        })
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Package build failed.');
      }

      setBuildStep('Verifying manifest & ready to install');
      setBuildResult(data as BuildResult);

      // Trigger clean package download automatically
      const link = document.createElement('a');
      link.href = data.downloadUrl;
      link.download = data.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      setBuildError(err?.message || 'Unable to reach extension builder service.');
    } finally {
      setIsBuilding(false);
      setBuildStep('');
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] relative overflow-x-hidden">
      {/* Ambient Atmospheric Lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-gradient-to-b from-blue-600/20 via-indigo-600/10 to-transparent blur-[140px]" />
        <div className="absolute top-[45%] -left-48 w-[520px] h-[520px] rounded-full bg-purple-600/10 blur-[140px]" />
        <div className="absolute bottom-0 -right-48 w-[560px] h-[560px] rounded-full bg-cyan-500/10 blur-[140px]" />
      </div>

      {/* Minimal Floating Apple-Style Navbar */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-5xl">
        <nav className="liquid-glass rounded-full px-5 py-2.5 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 font-semibold text-sm tracking-tight text-white">
            <span className="w-6 h-6 rounded-lg overflow-hidden inline-block" dangerouslySetInnerHTML={{ __html: activePresetIcon.svg }} />
            <span>Extension Studio</span>
          </a>
          <div className="hidden sm:flex items-center gap-7 text-xs font-medium text-zinc-300">
            <a href="#studio" className="hover:text-white transition">Customise</a>
            <a href="#browsers" className="hover:text-white transition">Browsers</a>
            <a href="#install" className="hover:text-white transition">Install</a>
          </div>
          <a
            href="#studio"
            className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
          >
            Create Yours
          </a>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full liquid-glass-subtle text-xs font-medium text-zinc-300 mb-8">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Multi-Browser Extension Studio • v1.0.3</span>
          </div>

          <h1 className="text-5xl sm:text-7xl md:text-8xl font-semibold tracking-tight leading-[1.03] apple-gradient-text">
            Your Browser.
            <br />
            Your Rules.
          </h1>

          <p className="mt-7 text-xl sm:text-2xl text-zinc-300 font-normal max-w-2xl mx-auto leading-relaxed">
            One powerful extension. Customised by you. Made for your browser.
          </p>

          <p className="mt-3 text-sm sm:text-base text-zinc-500 max-w-xl mx-auto">
            Choose your identity, personalise your experience and get started in seconds.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#studio"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-white text-black font-semibold text-sm sm:text-base hover:bg-zinc-200 transition shadow-[0_0_40px_rgba(255,255,255,0.2)]"
            >
              Create Your Extension
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#browsers"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full liquid-glass-subtle text-white font-medium text-sm sm:text-base hover:bg-white/10 transition"
            >
              Explore Browsers
            </a>
          </div>
        </motion.div>
      </section>

      {/* EXTENSION CUSTOMISATION STUDIO */}
      <section id="studio" className="relative py-24 px-6 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <p className="text-xs uppercase tracking-[0.22em] text-sky-400 font-semibold">
            Step 1 • Customisation Studio
          </p>
          <h2 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight text-white">
            Make the extension yours.
          </h2>
          <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-base">
            Personalise its name and icon. Every asset is compiled and validated in real time.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Controls: Name + Icon Gallery + Upload */}
          <div className="lg:col-span-7 space-y-6">
            {/* A. Custom Extension Name */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">Extension Name</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Appears in your browser toolbar and extension settings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              <div className="relative">
                <input
                  type="text"
                  maxLength={45}
                  value={extensionName}
                  onChange={(e) => setExtensionName(e.target.value)}
                  placeholder="Enter custom extension name..."
                  aria-label="Custom extension name"
                  className="w-full rounded-2xl bg-black/50 border border-white/15 focus:border-sky-400 focus:outline-none px-4 py-3.5 text-base text-white placeholder-zinc-500 transition"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-500">
                  {extensionName.trim().length}/45
                </span>
              </div>

              {nameValidationError && (
                <p className="text-xs text-rose-400 mt-2">{nameValidationError}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {NAME_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setExtensionName(suggestion)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                      extensionName === suggestion
                        ? 'bg-white text-black'
                        : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
                    }`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            {/* B. 24-Icon Gallery */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    Icon Gallery ({PRESET_ICONS.length} Designed Icons)
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Precision-crafted vector icons exported at 16, 32, 48 & 128px.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRandomIcon}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full transition"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Random
                </button>
              </div>

              {/* Category Filter */}
              <div className="flex gap-1.5 overflow-x-auto pb-3 mb-4">
                {ICON_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setIconCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                      iconCategory === cat
                        ? 'bg-white text-black'
                        : 'bg-white/[0.05] text-zinc-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {filteredIcons.map((icon) => {
                  const isSelected = !uploadedIcon && selectedIconId === icon.id;
                  return (
                    <motion.button
                      key={icon.id}
                      type="button"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setUploadedIcon(null);
                        setUploadError(null);
                        setSelectedIconId(icon.id);
                      }}
                      title={`${icon.name} (${icon.category})`}
                      aria-label={`Select ${icon.name} icon`}
                      className={`relative p-2 rounded-2xl transition flex flex-col items-center gap-1.5 ${
                        isSelected
                          ? 'bg-white/15 ring-2 ring-white shadow-lg'
                          : 'bg-white/[0.03] hover:bg-white/[0.08] border border-white/5'
                      }`}
                    >
                      <div
                        className="w-11 h-11 rounded-xl overflow-hidden"
                        dangerouslySetInnerHTML={{ __html: icon.svg }}
                      />
                      <span className="text-[10px] text-zinc-400 truncate w-full text-center">
                        {icon.name}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* C. Upload Personal Icon */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">Upload Personal Icon</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Supports PNG, JPG, JPEG, or WEBP. Auto-cropped square & resized to 16–128px.
                  </p>
                </div>
                {uploadedIcon && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedIcon(null);
                      setUploadError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 bg-rose-500/10 px-3 py-1.5 rounded-full transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileUpload(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className="cursor-pointer rounded-2xl border border-dashed border-white/20 hover:border-white/40 bg-black/30 hover:bg-white/[0.03] p-6 text-center transition"
              >
                {uploadedIcon ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <img
                      src={uploadedIcon.preview128}
                      alt="Uploaded custom icon"
                      className="w-16 h-16 rounded-2xl object-cover shadow-xl ring-2 ring-white/30"
                    />
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">{uploadedIcon.fileName}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Source: {uploadedIcon.width}×{uploadedIcon.height}px • Click to replace
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center">
                      <Upload className="w-5 h-5 text-zinc-200" />
                    </div>
                    <p className="text-sm font-medium text-white">
                      Drop an image here or browse local files
                    </p>
                    <p className="text-xs text-zinc-500">PNG, JPG, WEBP up to 5 MB</p>
                  </div>
                )}
              </div>

              {uploadError && <p className="text-xs text-rose-400 mt-2">{uploadError}</p>}
            </div>
          </div>

          {/* Right Sticky Column: Live Browser Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <ExtensionPreview
              extensionName={extensionName}
              iconSvg={activePresetIcon.svg}
              uploadedIconUrl={uploadedIcon?.preview128}
              browserId={selectedBrowser}
              browserName={activeBrowserInfo.name}
            />
          </div>
        </div>
      </section>

      {/* MULTI-BROWSER SELECTION */}
      <section id="browsers" className="relative py-24 px-6 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <p className="text-xs uppercase tracking-[0.22em] text-sky-400 font-semibold">
            Step 2 • Choose Your Browser
          </p>
          <h2 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight text-white">
            Built for every major browser.
          </h2>
          <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-base">
            Select your browser to generate a compatible, manifest-validated extension build.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {BROWSERS.map((browser) => {
            const isActive = selectedBrowser === browser.id;
            const isDetected = detectedBrowser === browser.id;

            return (
              <motion.button
                key={browser.id}
                type="button"
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedBrowser(browser.id)}
                className={`text-left rounded-3xl p-6 transition relative overflow-hidden ${
                  isActive
                    ? 'liquid-glass ring-2 ring-white shadow-[0_20px_50px_rgba(255,255,255,0.08)]'
                    : 'liquid-glass-subtle hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <BrowserLogo id={browser.id} className="w-11 h-11" />
                  <div className="flex items-center gap-2">
                    {isDetected && (
                      <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-semibold">
                        Detected
                      </span>
                    )}
                    {isActive && (
                      <span className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="mt-4 text-lg font-semibold text-white">{browser.name}</h3>
                <p className="text-xs font-medium text-sky-400 mt-0.5">{browser.tagline}</p>
                <p className="text-xs text-zinc-400 mt-2.5 leading-relaxed">
                  {browser.compatibilityNote}
                </p>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-300">
                    {browser.statusLabel}
                  </span>
                  <span className="text-xs font-semibold text-white">
                    {isActive ? 'Selected' : 'Select →'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* FINAL ADD TO BROWSER CTA */}
      <section id="install" className="relative py-24 px-6 max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="liquid-glass rounded-[36px] p-8 sm:p-14"
        >
          <div className="flex items-center justify-center gap-3 mb-6">
            <BrowserLogo id={selectedBrowser} className="w-10 h-10" />
            <span className="text-zinc-500">+</span>
            <div
              className="w-10 h-10 rounded-xl overflow-hidden"
              dangerouslySetInnerHTML={
                uploadedIcon ? undefined : { __html: activePresetIcon.svg }
              }
            >
              {uploadedIcon ? (
                <img
                  src={uploadedIcon.preview128}
                  alt="Selected icon"
                  className="w-10 h-10 object-cover"
                />
              ) : null}
            </div>
          </div>

          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Ready for {activeBrowserInfo.name}.
          </h2>
          <p className="mt-4 text-zinc-400 max-w-lg mx-auto text-sm sm:text-base">
            We will package <span className="text-white font-medium">{extensionName.trim() || 'Ad Blocker San'}</span>{' '}
            with your custom 16–128px PNG icons and validated Manifest V3 configuration.
          </p>

          <div className="mt-8">
            <button
              type="button"
              disabled={Boolean(nameValidationError) || isBuilding}
              onClick={handleBuildAndInstall}
              className="inline-flex items-center justify-center gap-3 px-10 py-4 rounded-full bg-white text-black font-semibold text-base hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-[0_0_50px_rgba(255,255,255,0.22)]"
            >
              {isBuilding ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{buildStep || 'Building Package...'}</span>
                </>
              ) : (
                <>
                  <span>ADD TO MY BROWSER</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>

          {buildError && (
            <p className="mt-4 text-sm text-rose-400">{buildError}</p>
          )}
        </motion.div>
      </section>

      <footer className="py-12 px-6 text-center border-t border-white/10">
        <p className="text-xs text-zinc-500">
          Make the extension yours. • Ad Blocker San Studio • Zero account required.
        </p>
      </footer>

      <InstallModal
        result={buildResult}
        iconSvg={activePresetIcon.svg}
        uploadedIconUrl={uploadedIcon?.preview128}
        onClose={() => setBuildResult(null)}
      />
    </div>
  );
}
