import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Cpu, Eye, Layers, Shield } from 'lucide-react';
import { HOME_SEO_DATA } from '../data/seoPages';

interface PublicHomePageProps {
  onNavigate: (path: string) => void;
}

export const PublicHomePage: React.FC<PublicHomePageProps> = ({ onNavigate }) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-gradient-to-b from-blue-600/20 via-indigo-600/10 to-transparent blur-[140px]" />
        <div className="absolute bottom-0 -right-48 w-[560px] h-[560px] rounded-full bg-cyan-500/10 blur-[140px]" />
      </div>

      {/* Top Navigation */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-6xl">
        <nav
          aria-label="Primary"
          className="liquid-glass rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4"
        >
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="flex items-center gap-2.5 font-semibold text-sm tracking-tight text-white"
          >
            <img
              src="/beyonder-icon.png"
              alt="Beyonder AI (BEYON AI) browser extension logo"
              className="w-7 h-7 rounded-lg object-cover"
              width={28}
              height={28}
            />
            <span>BEYON AI</span>
          </a>

          <div className="hidden md:flex items-center gap-5 text-xs font-medium text-zinc-300">
            <a href="/screenshot-question-solver" onClick={(e) => handleLink(e, '/screenshot-question-solver')} className="hover:text-white transition">
              Screenshot Solver
            </a>
            <a href="/ai-study-assistant" onClick={(e) => handleLink(e, '/ai-study-assistant')} className="hover:text-white transition">
              Study Assistant
            </a>
            <a href="/ocr-text-extraction" onClick={(e) => handleLink(e, '/ocr-text-extraction')} className="hover:text-white transition">
              OCR
            </a>
            <a href="/supported-browsers" onClick={(e) => handleLink(e, '/supported-browsers')} className="hover:text-white transition">
              Browsers
            </a>
            <a href="/installation-guide" onClick={(e) => handleLink(e, '/installation-guide')} className="hover:text-white transition">
              Install Guide
            </a>
            <a href="/faq" onClick={(e) => handleLink(e, '/faq')} className="hover:text-white transition">
              FAQ
            </a>
          </div>

          <a
            href="/studio"
            onClick={(e) => handleLink(e, '/studio')}
            className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
          >
            Open Studio
          </a>
        </nav>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="relative min-h-[82vh] flex flex-col items-center justify-center px-6 pt-28 pb-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-4xl mx-auto"
          >
            <img
              src="/beyonder-icon.png"
              alt="Beyonder AI intelligent quiz and browser assistant icon"
              className="w-20 h-20 rounded-3xl mx-auto mb-7 shadow-2xl"
              width={80}
              height={80}
            />

            <p className="text-xs uppercase tracking-[0.22em] text-sky-400 font-semibold mb-4">
              BEYONDER AI • GO BEYOND. THINK SMARTER.
            </p>

            <h1 className="text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tight leading-[1.06] text-white">
              {HOME_SEO_DATA.h1}
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-zinc-200 font-normal max-w-2xl mx-auto leading-relaxed">
              Meet Beyonder AI — an intelligent AI quiz assistant and browser extension that captures on-screen questions, extracts text with local Tesseract 5.5.5 OCR, and solves single or multiple-choice problems using offline Ollama models or cloud AI.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs text-zinc-300">
              <span className="px-3.5 py-1.5 rounded-full liquid-glass-subtle">
                Shift+X Screenshot &amp; OCR Scan
              </span>
              <span className="px-3.5 py-1.5 rounded-full liquid-glass-subtle">
                Offline Local AI (Ollama)
              </span>
              <span className="px-3.5 py-1.5 rounded-full liquid-glass-subtle">
                Gemini &amp; OpenAI Support
              </span>
            </div>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="/studio"
                onClick={(e) => handleLink(e, '/studio')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-white text-black font-semibold text-sm sm:text-base hover:bg-zinc-200 transition shadow-[0_0_40px_rgba(255,255,255,0.22)]"
              >
                <span>Open Customisation Studio</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/installation-guide"
                onClick={(e) => handleLink(e, '/installation-guide')}
                className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-full liquid-glass-subtle text-white font-medium text-sm sm:text-base hover:bg-white/10 transition"
              >
                <span>View Installation Guide</span>
              </a>
            </div>
          </motion.div>
        </section>

        {/* CORE CAPABILITIES */}
        <section className="relative py-16 px-6 max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Built for Fast, Private Study &amp; Question Analysis
            </h2>
            <p className="mt-3 text-zinc-400 max-w-2xl mx-auto text-sm sm:text-base">
              Zero sidebars or page clutter. Trigger with keyboard shortcuts and read answers in an isolated Shadow DOM corner badge.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="liquid-glass rounded-3xl p-7">
              <Eye className="w-6 h-6 text-sky-400 mb-4" />
              <h3 className="text-xl font-semibold text-white">
                Screenshot Question Solver &amp; In-Memory OCR
              </h3>
              <p className="mt-2.5 text-sm text-zinc-300 leading-relaxed">
                Press Shift+X to drag-select any question, math formula, PDF, or diagram. Local Tesseract 5.5.5 parses TSV coordinates in memory with dark-mode inversion, 2x upscaling, and multimodal Vision fallback.
              </p>
              <a
                href="/screenshot-question-solver"
                onClick={(e) => handleLink(e, '/screenshot-question-solver')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                <span>Explore Screenshot Solver</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </article>

            <article className="liquid-glass rounded-3xl p-7">
              <Cpu className="w-6 h-6 text-emerald-400 mb-4" />
              <h3 className="text-xl font-semibold text-white">
                Offline Local AI &amp; Cloud Failover
              </h3>
              <p className="mt-2.5 text-sm text-zinc-300 leading-relaxed">
                Run 100% offline with Ollama (gemma3, llama3.2, llava) at 127.0.0.1:11434, or connect Google Gemini, OpenAI, and custom APIs with automatic cloud-to-Ollama failover.
              </p>
              <a
                href="/local-vs-cloud-ai"
                onClick={(e) => handleLink(e, '/local-vs-cloud-ai')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                <span>Compare Local vs Cloud AI</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </article>

            <article className="liquid-glass rounded-3xl p-7">
              <Layers className="w-6 h-6 text-indigo-400 mb-4" />
              <h3 className="text-xl font-semibold text-white">
                Multiple-Answer &amp; LMS Compatibility
              </h3>
              <p className="mt-2.5 text-sm text-zinc-300 leading-relaxed">
                Evaluates every option independently across Moodle, Canvas, Blackboard, and coding platforms, preserving all valid choices and Shift+A replay badges.
              </p>
              <a
                href="/ai-study-assistant"
                onClick={(e) => handleLink(e, '/ai-study-assistant')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                <span>Learn About Study Assistant</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </article>

            <article className="liquid-glass rounded-3xl p-7">
              <Shield className="w-6 h-6 text-amber-400 mb-4" />
              <h3 className="text-xl font-semibold text-white">
                Cross-Browser Manifest V3 Packaging
              </h3>
              <p className="mt-2.5 text-sm text-zinc-300 leading-relaxed">
                Available on the Microsoft Edge Add-ons Store and packaged cleanly for Google Chrome, Brave, Opera, Mozilla Firefox, and Apple Safari.
              </p>
              <a
                href="/supported-browsers"
                onClick={(e) => handleLink(e, '/supported-browsers')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                <span>View Supported Browsers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </article>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="relative py-16 px-6 max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {HOME_SEO_DATA.faqs.map((faq) => (
              <div key={faq.question} className="liquid-glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">{faq.question}</h3>
                <p className="mt-2 text-sm text-zinc-300 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* SEO Internal Link Footer */}
      <footer className="py-12 px-6 border-t border-white/10 max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-400 mb-5">
          <a href="/screenshot-question-solver" onClick={(e) => handleLink(e, '/screenshot-question-solver')} className="hover:text-white transition">Screenshot Question Solver</a>
          <a href="/ai-study-assistant" onClick={(e) => handleLink(e, '/ai-study-assistant')} className="hover:text-white transition">AI Study Assistant</a>
          <a href="/ocr-text-extraction" onClick={(e) => handleLink(e, '/ocr-text-extraction')} className="hover:text-white transition">OCR Text Extraction</a>
          <a href="/local-vs-cloud-ai" onClick={(e) => handleLink(e, '/local-vs-cloud-ai')} className="hover:text-white transition">Local vs Cloud AI</a>
          <a href="/supported-browsers" onClick={(e) => handleLink(e, '/supported-browsers')} className="hover:text-white transition">Supported Browsers</a>
          <a href="/installation-guide" onClick={(e) => handleLink(e, '/installation-guide')} className="hover:text-white transition">Installation Guide</a>
          <a href="/faq" onClick={(e) => handleLink(e, '/faq')} className="hover:text-white transition">FAQ</a>
        </div>
        <p className="text-center text-xs text-zinc-500">
          Beyonder AI (BEYON AI) • Go Beyond. Think Smarter. • Manifest V3 Browser Extension
        </p>
      </footer>
    </div>
  );
};
