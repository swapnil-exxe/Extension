const SITE_URL = 'https://extension-w1ac.onrender.com';

const ROUTE_META = {
  '/': {
    title: 'Beyonder AI – Intelligent AI Quiz & Browser Assistant',
    description:
      'Meet Beyonder AI, an intelligent browser extension for AI-powered question solving, screenshot analysis, OCR text extraction and smarter quiz practice.',
    breadcrumb: null
  },
  '/screenshot-question-solver': {
    title: 'Screenshot Question Solver AI Extension | Beyonder AI',
    description:
      'Use Beyonder AI as a screenshot question solver AI and image question solver AI. Capture math, code, and diagrams with Shift+X, local OCR, and Vision AI.',
    breadcrumb: 'Screenshot Question Solver'
  },
  '/ai-study-assistant': {
    title: 'AI Quiz Assistant & MCQ Solver Extension | Beyonder AI',
    description:
      'Distraction-free AI quiz assistant and AI multiple choice question solver for practice quizzes on Moodle, Canvas, Blackboard, and coding platforms.',
    breadcrumb: 'AI Study Assistant'
  },
  '/ocr-text-extraction': {
    title: 'OCR Question Solver & Text Extraction | Beyonder AI',
    description:
      'In-memory Tesseract 5.5.5 OCR question solver with TSV reading-order reconstruction, dark-mode inversion, and Vision fallback in the Beyonder AI extension.',
    breadcrumb: 'OCR Text Extraction'
  },
  '/supported-browsers': {
    title: 'Supported Browsers for Beyonder AI Extension | BEYON AI',
    description:
      'Check compatibility for the Beyonder AI browser AI extension across Google Chrome, Microsoft Edge, Brave, Opera, Mozilla Firefox, and Apple Safari.',
    breadcrumb: 'Supported Browsers'
  },
  '/installation-guide': {
    title: 'How to Install Beyonder AI Browser Extension | BEYON AI',
    description:
      'Step-by-step installation guide for Beyonder AI on Microsoft Edge, Google Chrome, Brave, Opera, Mozilla Firefox, and Apple Safari.',
    breadcrumb: 'Installation Guide'
  },
  '/local-vs-cloud-ai': {
    title: 'Local Ollama vs Cloud Gemini & OpenAI | Beyonder AI',
    description:
      'Compare offline Ollama models with cloud Gemini and OpenAI in Beyonder AI, including automatic cloud-to-Ollama failover.',
    breadcrumb: 'Local vs Cloud AI'
  },
  '/faq': {
    title: 'Beyonder AI FAQ — Shortcuts, OCR & Providers | BEYON AI',
    description:
      'Answers to common questions about Beyonder AI (BEYON AI), Shift+Z, Shift+X, Shift+A shortcuts, OCR question solving, Ollama offline mode, and setup.',
    breadcrumb: 'FAQ'
  },
  '/studio': {
    title: 'Beyonder AI Extension Studio | BEYON AI',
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
      name: 'Beyonder AI',
      alternateName: 'BEYON AI',
      slogan: 'Go Beyond. Think Smarter.',
      url: SITE_URL,
      logo: `${SITE_URL}/beyonder-icon.png`
    },
    {
      '@type': 'WebSite',
      name: 'Beyonder AI',
      alternateName: 'BEYON AI',
      url: SITE_URL
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Beyonder AI',
      alternateName: 'BEYON AI',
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
