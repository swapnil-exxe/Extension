const SITE_URL = 'https://extension-w1ac.onrender.com';

const ROUTE_META = {
  '/': {
    title: 'Ad Blocker San (Beyonder) — AI Browser Extension for Screenshot Question Solving',
    description:
      'AI browser extension for screenshot-based question solving, local Tesseract 5.5.5 OCR, and offline Ollama or cloud Gemini/OpenAI reasoning across Chrome, Edge, Brave, Firefox, and Safari.',
    breadcrumb: null
  },
  '/screenshot-question-solver': {
    title: 'Screenshot Question Solver Browser Extension | Ad Blocker San',
    description:
      'Solve on-screen questions, math formulas, and diagrams directly from any webpage using Shift+X stealth snipping, local Tesseract OCR, and multimodal AI.',
    breadcrumb: 'Screenshot Question Solver'
  },
  '/ai-study-assistant': {
    title: 'AI Study Assistant Extension for Practice Quizzes | Ad Blocker San',
    description:
      'Zero-interference AI study assistant for Moodle, Canvas, Blackboard, and coding practice platforms with keyboard shortcuts and single or multiple-answer support.',
    breadcrumb: 'AI Study Assistant'
  },
  '/ocr-text-extraction': {
    title: 'In-Memory Tesseract 5.5.5 OCR Browser Extension | Ad Blocker San',
    description:
      'Extract text from screenshots, dark-mode interfaces, tables, and multi-column layouts using local Tesseract 5.5.5 TSV parsing and Chrome Native Messaging.',
    breadcrumb: 'OCR Text Extraction'
  },
  '/supported-browsers': {
    title: 'Supported Browsers — Chrome, Edge, Brave, Firefox, Opera & Safari | Ad Blocker San',
    description:
      'Check compatibility and distribution status for Ad Blocker San across Google Chrome, Microsoft Edge, Brave, Opera, Mozilla Firefox, and Apple Safari.',
    breadcrumb: 'Supported Browsers'
  },
  '/installation-guide': {
    title: 'How to Install Ad Blocker San on Chrome, Edge, Firefox & Safari',
    description:
      'Clear step-by-step instructions for installing Ad Blocker San via the Microsoft Edge Add-ons Store or custom unpacked packages in Chrome, Brave, Opera, and Firefox.',
    breadcrumb: 'Installation Guide'
  },
  '/local-vs-cloud-ai': {
    title: 'Local AI Models (Ollama) vs Cloud AI (Gemini & OpenAI) | Ad Blocker San',
    description:
      'Compare 100% offline local Ollama models (gemma3, llama3.2, llava) with cloud Gemini and OpenAI APIs, including automatic cloud-to-Ollama failover.',
    breadcrumb: 'Local vs Cloud AI'
  },
  '/faq': {
    title: 'Frequently Asked Questions | Ad Blocker San & Beyonder',
    description:
      'Answers to common questions about Ad Blocker San (Beyonder), Shift+Z/Shift+X/Shift+A shortcuts, Tesseract OCR, Ollama offline mode, and browser installation.',
    breadcrumb: 'FAQ'
  },
  '/studio': {
    title: 'Beyonder Extension Studio | Ad Blocker San',
    description: 'Customise extension name, icon, and download browser packages.',
    noindex: true,
    breadcrumb: 'Studio'
  }
};

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function isKnownSpaRoute(reqPath) {
  const norm = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
  return Boolean(ROUTE_META[norm]);
}

export function injectSeoMetadata(html, reqPath) {
  const norm = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
  const meta = ROUTE_META[norm] || ROUTE_META['/'];
  const canonicalUrl = `${SITE_URL}${norm === '/' ? '/' : norm}`;

  const graph = [
    {
      '@type': 'Organization',
      name: 'Ad Blocker San',
      url: SITE_URL,
      logo: `${SITE_URL}/beyonder-icon.png`
    },
    {
      '@type': 'WebSite',
      name: 'Ad Blocker San',
      url: SITE_URL
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Ad Blocker San (Beyonder)',
      applicationCategory: 'BrowserApplication',
      operatingSystem: 'Windows, macOS, Linux',
      softwareVersion: '1.0.3',
      url: SITE_URL,
      description: meta.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD'
      }
    }
  ];

  if (meta.breadcrumb) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: meta.breadcrumb, item: canonicalUrl }
      ]
    });
  }

  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  const robotsTag = meta.noindex ? 'noindex, nofollow' : 'index, follow';

  const gscId = process.env.GSC_VERIFICATION_ID || '';
  const ga4Id = process.env.GA4_MEASUREMENT_ID || '';

  const headTags = [
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`,
    `<meta name="robots" content="${robotsTag}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`,
    `<meta property="og:image" content="${SITE_URL}/beyonder-icon.png" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/beyonder-icon.png" />`,
    gscId ? `<meta name="google-site-verification" content="${escapeAttr(gscId)}" />` : '',
    ga4Id
      ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${escapeAttr(ga4Id)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escapeAttr(ga4Id)}');</script>`
      : '',
    `<script type="application/ld+json">${jsonLd}</script>`
  ]
    .filter(Boolean)
    .join('\n    ');

  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(meta.title)}</title>`);
  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeAttr(meta.description)}" />`
  );
  out = out.replace('</head>', `    ${headTags}\n  </head>`);
  return out;
}
