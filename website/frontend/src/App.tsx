import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  RotateCcw,
  Shuffle,
  Trash2,
  Upload
} from 'lucide-react';
import { getPresetIconSrc, NAME_SUGGESTIONS, PRESET_ICONS } from './data/icons';
import { BrowserId, BrowserLogo } from './components/BrowserLogos';
import { ExtensionIconRenderer, ExtensionPreview } from './components/ExtensionPreview';
import { InstallModal } from './components/InstallModal';
import { PinGate } from './components/PinGate';
import { PublicHomePage } from './components/PublicHomePage';
import { SeoLandingPage } from './components/SeoLandingPage';
import { HOME_SEO_DATA, SEO_PAGES, SITE_URL } from './data/seoPages';
import { ProcessedUploadIcon, processUploadedIconFile } from './utils/imageCropper';

const BROWSER_NAMES: Record<BrowserId, string> = {
  chrome: 'Google Chrome',
  edge: 'Microsoft Edge',
  firefox: 'Mozilla Firefox',
  brave: 'Brave',
  opera: 'Opera',
  safari: 'Safari'
};

function detectCurrentBrowser(): BrowserId {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('edg/')) return 'edge';
  if (ua.includes('opr/') || ua.includes('opera')) return 'opera';
  if (ua.includes('firefox')) return 'firefox';
  if ((navigator as any).brave) return 'brave';
  if (ua.includes('safari') && !ua.includes('chrome') && !ua.includes('chromium')) return 'safari';
  return 'chrome';
}

const SESSION_KEY = 'beyonder_studio_state_v3';

function normalizePathname(raw: string): string {
  const clean = (raw || '/').replace(/\/+$/, '');
  return clean || '/';
}

function updateDocumentMeta(pathname: string) {
  const seoPage = SEO_PAGES[pathname];
  const title =
    pathname === '/studio'
      ? 'Beyonder AI Extension Studio | BEYON AI'
      : seoPage
        ? seoPage.title
        : HOME_SEO_DATA.title;
  const desc =
    pathname === '/studio'
      ? 'Customise extension name, icon, and download browser packages.'
      : seoPage
        ? seoPage.description
        : HOME_SEO_DATA.description;

  document.title = title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', desc);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', `${SITE_URL}${pathname === '/' ? '/' : pathname}`);
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => normalizePathname(window.location.pathname));
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);

  useEffect(() => {
    updateDocumentMeta(pathname);
  }, [pathname]);

  useEffect(() => {
    const onPop = () => setPathname(normalizePathname(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (nextPath: string) => {
    const norm = normalizePathname(nextPath);
    if (norm !== pathname) {
      window.history.pushState({}, '', norm);
      setPathname(norm);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleUnlock = () => {
    setIsUnlocked(true);
  };

  if (pathname === '/' || pathname === '/studio') {
    if (!isUnlocked) {
      return <PinGate onUnlock={handleUnlock} />;
    }
    return <UnlockedStudio />;
  }

  if (pathname === '/overview') {
    return <PublicHomePage onNavigate={navigate} />;
  }

  const seoPage = SEO_PAGES[pathname];
  if (seoPage) {
    return <SeoLandingPage page={seoPage} onNavigate={navigate} />;
  }

  return <PinGate onUnlock={handleUnlock} />;
}

function UnlockedStudio() {
  const detectedBrowser = useMemo(() => detectCurrentBrowser(), []);

  const [extensionName, setExtensionName] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) return JSON.parse(saved).extensionName || 'Beyonder';
    } catch {}
    return 'Beyonder';
  });

  const [selectedIconId, setSelectedIconId] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        const id = JSON.parse(saved).selectedIconId;
        if (PRESET_ICONS.some((i) => i.id === id)) return id;
      }
    } catch {}
    return PRESET_ICONS[0].id;
  });

  const [selectedBrowser, setSelectedBrowser] = useState<BrowserId>(detectedBrowser);
  const [uploadedIcon, setUploadedIcon] = useState<ProcessedUploadIcon | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isInstallOpen, setIsInstallOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ extensionName, selectedIconId })
      );
    } catch {}
  }, [extensionName, selectedIconId]);

  const activePresetIcon = useMemo(
    () => PRESET_ICONS.find((i) => i.id === selectedIconId) || PRESET_ICONS[0],
    [selectedIconId]
  );

  const activeBrowserName = BROWSER_NAMES[selectedBrowser];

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
    setExtensionName('Beyonder');
    setSelectedIconId(PRESET_ICONS[0].id);
    setUploadedIcon(null);
    setUploadError(null);
    setSelectedBrowser(detectedBrowser);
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

  const handleOpenInstall = () => {
    if (nameValidationError) return;
    setIsInstallOpen(true);
  };

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] relative overflow-x-hidden">
      {/* Ambient Atmospheric Lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-gradient-to-b from-blue-600/20 via-indigo-600/10 to-transparent blur-[140px]" />
        <div className="absolute bottom-0 -right-48 w-[560px] h-[560px] rounded-full bg-cyan-500/10 blur-[140px]" />
      </div>

      {/* Top Floating Deck with Auto-Detected "Add to Browser" */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-5xl">
        <nav className="liquid-glass rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
          <a href="#" className="flex items-center gap-2.5 font-semibold text-sm tracking-tight text-white">
            <ExtensionIconRenderer
              iconSvg={activePresetIcon.svg}
              iconImageUrl={activePresetIcon.imageUrl}
              uploadedIconUrl={uploadedIcon?.preview128}
              sizeClass="w-7 h-7"
              roundedClass="rounded-lg"
            />
            <span className="truncate max-w-[140px] sm:max-w-none">
              {extensionName.trim() || 'Beyonder'}
            </span>
          </a>

          <div className="flex items-center gap-2.5">
            <a
              href="#studio"
              className="hidden sm:inline-block px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition"
            >
              Customise
            </a>
            <button
              type="button"
              disabled={Boolean(nameValidationError)}
              onClick={handleOpenInstall}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 disabled:opacity-50 transition"
            >
              <BrowserLogo id={selectedBrowser} className="w-4 h-4" />
              <span>Add to {activeBrowserName}</span>
            </button>
          </div>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section className="relative min-h-[82vh] flex flex-col items-center justify-center px-6 pt-28 pb-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-4xl mx-auto"
        >
          <h1 className="text-5xl sm:text-7xl md:text-8xl font-semibold tracking-tight leading-[1.04] text-white">
            Meet Beyonder.
          </h1>

          <p className="mt-6 text-xl sm:text-2xl text-zinc-200 font-normal max-w-2xl mx-auto leading-relaxed">
            Scan on-screen questions, capture answers in seconds, and run 100% offline with local AI models or cloud AI.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs text-zinc-300">
            <span className="px-3.5 py-1.5 rounded-full liquid-glass-subtle">
              Instant Question &amp; Screenshot Scan
            </span>
            <span className="px-3.5 py-1.5 rounded-full liquid-glass-subtle">
              Offline Local AI (Ollama)
            </span>
            <span className="px-3.5 py-1.5 rounded-full liquid-glass-subtle">
              Custom Name &amp; Icon
            </span>
          </div>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              disabled={Boolean(nameValidationError)}
              onClick={handleOpenInstall}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-white text-black font-semibold text-sm sm:text-base hover:bg-zinc-200 disabled:opacity-50 transition shadow-[0_0_40px_rgba(255,255,255,0.22)]"
            >
              <BrowserLogo id={selectedBrowser} className="w-5 h-5" />
              <span>Add to {activeBrowserName}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href="#studio"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-full liquid-glass-subtle text-white font-medium text-sm sm:text-base hover:bg-white/10 transition"
            >
              <span>Customise Name &amp; Icon</span>
            </a>
          </div>
        </motion.div>
      </section>

      {/* COMPACT EXTENSION CUSTOMISATION STUDIO */}
      <section id="studio" className="relative py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.22em] text-sky-400 font-semibold">
            Customisation Studio
          </p>
          <h2 className="mt-2.5 text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Make the extension yours.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-7 space-y-6">
            {/* Extension Name */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">Extension Name</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Appears in your {activeBrowserName} toolbar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15"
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
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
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
                        : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                    }`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Clean Preset Icons */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-lg font-semibold text-white">Choose an Icon</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    6 crisp, high-contrast extension icons.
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

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {PRESET_ICONS.map((icon) => {
                  const isSelected = !uploadedIcon && selectedIconId === icon.id;
                  return (
                    <motion.button
                      key={icon.id}
                      type="button"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setUploadedIcon(null);
                        setUploadError(null);
                        setSelectedIconId(icon.id);
                      }}
                      aria-label={`Select ${icon.name} icon`}
                      className={`p-2.5 rounded-2xl transition flex flex-col items-center gap-2 ${
                        isSelected
                          ? 'bg-white/15 ring-2 ring-white shadow-lg'
                          : 'bg-white/[0.04] hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      <img
                        src={getPresetIconSrc(icon)}
                        alt={icon.name}
                        className="w-12 h-12 rounded-xl object-cover shadow"
                      />
                      <span className="text-[11px] font-medium text-zinc-200 truncate w-full text-center">
                        {icon.name}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Add from File / Storage */}
            <div className="liquid-glass rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">Add Icon from File / Storage</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Pick any photo (PNG, JPG, WEBP) from Desktop, Downloads, or local storage.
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
                className="cursor-pointer rounded-2xl border border-dashed border-white/25 hover:border-white/50 bg-black/35 hover:bg-white/[0.04] p-6 text-center transition"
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
                        {uploadedIcon.width}×{uploadedIcon.height}px • Auto-cropped square • Click to replace
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center">
                      <Upload className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-sm font-medium text-white">
                      Choose Photo from Computer / Storage
                    </p>
                    <p className="text-xs text-zinc-400">PNG, JPG, WEBP up to 5 MB</p>
                  </div>
                )}
              </div>

              {uploadError && <p className="text-xs text-rose-400 mt-2">{uploadError}</p>}
            </div>
          </div>

          {/* Right Sticky Column: Live Preview + Direct Add Button */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <ExtensionPreview
              extensionName={extensionName}
              iconSvg={activePresetIcon.svg}
              iconImageUrl={activePresetIcon.imageUrl}
              uploadedIconUrl={uploadedIcon?.preview128}
              browserId={selectedBrowser}
              browserName={activeBrowserName}
            />

            <div className="liquid-glass rounded-3xl p-6 text-center space-y-4">
              <button
                type="button"
                disabled={Boolean(nameValidationError)}
                onClick={handleOpenInstall}
                className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-full bg-white text-black font-semibold text-base hover:bg-zinc-200 disabled:opacity-50 transition shadow-[0_0_40px_rgba(255,255,255,0.18)]"
              >
                <BrowserLogo id={selectedBrowser} className="w-5 h-5" />
                <span>Add to {activeBrowserName}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-zinc-400">
                <span>Detected browser:</span>
                <select
                  aria-label="Target browser"
                  value={selectedBrowser}
                  onChange={(e) => setSelectedBrowser(e.target.value as BrowserId)}
                  className="bg-white/10 border border-white/15 rounded-full px-3 py-1 text-white text-xs focus:outline-none"
                >
                  {(Object.keys(BROWSER_NAMES) as BrowserId[]).map((id) => (
                    <option key={id} value={id} className="bg-zinc-900 text-white">
                      {BROWSER_NAMES[id]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-10 px-6 text-center border-t border-white/10 mt-10">
        <p className="text-xs text-zinc-500">
          Go Beyond. Think Smarter. • Beyonder AI Studio
        </p>
      </footer>

      <InstallModal
        isOpen={isInstallOpen}
        browserId={selectedBrowser}
        extensionName={extensionName}
        iconId={selectedIconId}
        iconSvg={activePresetIcon.svg}
        iconImageUrl={activePresetIcon.imageUrl}
        uploadedIconUrl={uploadedIcon?.preview128}
        onClose={() => setIsInstallOpen(false)}
      />
    </div>
  );
}
