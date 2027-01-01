import React from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { SeoPageData } from '../data/seoPages';

interface SeoLandingPageProps {
  page: SeoPageData;
  onNavigate: (path: string) => void;
}

export const SeoLandingPage: React.FC<SeoLandingPageProps> = ({ page, onNavigate }) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <div className="min-h-screen bg-black text-[#F5F5F7] relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-gradient-to-b from-blue-600/20 via-indigo-600/10 to-transparent blur-[140px]" />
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
            <a href="/ocr-text-extraction" onClick={(e) => handleLink(e, '/ocr-text-extraction')} className="hover:text-white transition">
              OCR
            </a>
            <a href="/local-vs-cloud-ai" onClick={(e) => handleLink(e, '/local-vs-cloud-ai')} className="hover:text-white transition">
              Local vs Cloud AI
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

      <main className="relative pt-28 pb-20 px-6 max-w-4xl mx-auto">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-400 mb-6">
          <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-white transition">
            Home
          </a>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-zinc-200">{page.navLabel}</span>
        </nav>

        <p className="text-xs uppercase tracking-[0.2em] text-sky-400 font-semibold">
          {page.eyebrow}
        </p>
        <h1 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.08]">
          {page.h1}
        </h1>
        <p className="mt-5 text-lg text-zinc-300 leading-relaxed">
          {page.intro}
        </p>

        {/* Main Content Sections */}
        <div className="mt-12 space-y-6">
          {page.sections.map((section) => (
            <section key={section.heading} className="liquid-glass rounded-3xl p-6 sm:p-8">
              <h2 className="text-2xl font-semibold text-white tracking-tight">
                {section.heading}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
                {section.body}
              </p>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 space-y-2.5 text-sm text-zinc-200 list-disc pl-5">
                  {section.bullets.map((item) => (
                    <li key={item} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* FAQ Section */}
        {page.faqs.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-semibold text-white tracking-tight mb-5">
              Common Questions
            </h2>
            <div className="space-y-4">
              {page.faqs.map((faq) => (
                <div key={faq.question} className="liquid-glass-subtle rounded-2xl p-5">
                  <h3 className="text-base font-semibold text-white">{faq.question}</h3>
                  <p className="mt-2 text-sm text-zinc-300 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Guides & CTA */}
        <section className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {page.relatedLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLink(e, link.href)}
              className="liquid-glass-subtle rounded-2xl p-5 hover:bg-white/[0.08] transition block"
            >
              <div className="text-sm font-semibold text-white flex items-center justify-between">
                <span>{link.label}</span>
                <ArrowRight className="w-4 h-4 text-zinc-400" />
              </div>
              <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">{link.summary}</p>
            </a>
          ))}
        </section>

        <div className="mt-12 liquid-glass rounded-3xl p-7 text-center">
          <h2 className="text-xl font-semibold text-white">Ready to try Beyonder AI?</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Customise your extension icon and name in the Beyonder AI Studio or install from Microsoft Edge Add-ons.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="/studio"
              onClick={(e) => handleLink(e, '/studio')}
              className="px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-zinc-200 transition inline-flex items-center gap-2"
            >
              <span>Open Customisation Studio</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="https://microsoftedge.microsoft.com/addons/detail/bgcclghofegdfifebekhcnnkajoobddf"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-full liquid-glass-subtle text-white text-sm font-medium hover:bg-white/10 transition"
            >
              Microsoft Edge Add-ons
            </a>
          </div>
        </div>
      </main>
    </div>
  );
};
