export interface SeoPageSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface SeoPageFaq {
  question: string;
  answer: string;
}

export interface SeoPageData {
  path: string;
  navLabel: string;
  title: string;
  description: string;
  h1: string;
  eyebrow: string;
  intro: string;
  sections: SeoPageSection[];
  faqs: SeoPageFaq[];
  relatedLinks: Array<{ label: string; href: string; summary: string }>;
}

export const SITE_URL = 'https://extension-w1ac.onrender.com';

export const SEO_PAGES: Record<string, SeoPageData> = {
  '/screenshot-question-solver': {
    path: '/screenshot-question-solver',
    navLabel: 'Screenshot Solver',
    title: 'Screenshot Question Solver Browser Extension | Ad Blocker San',
    description:
      'Solve on-screen questions, math formulas, and diagrams directly from any webpage using Shift+X stealth snipping, local Tesseract OCR, and multimodal AI.',
    h1: 'Screenshot Question Solver for Any Webpage',
    eyebrow: 'Visual Capture & Recognition',
    intro:
      'Capture any quiz question, diagram, PDF snippet, or code block with Shift+X. Ad Blocker San pairs local in-memory Tesseract 5.5.5 OCR with multimodal Vision AI fallback to extract clean text and return structured answers.',
    sections: [
      {
        heading: 'How Screenshot Question Solving Works',
        body: 'Press Shift+X to open a transparent crosshair selector that keeps normal screen brightness without intrusive banners. Cropped regions are processed in memory without writing screenshots to disk.',
        bullets: [
          'Lossless PNG capture up to 2400px for crisp OCR legibility.',
          'In-memory Tesseract 5.5.5 TSV parsing reconstructs reading order across columns and tables.',
          'Automatic color inversion and 2x upscaling recover light text on dark backgrounds and small fonts.',
          'Automatic fallback to Gemini, OpenAI, or Ollama Vision when diagrams or handwritten math require visual reasoning.'
        ]
      },
      {
        heading: 'Built for Multiple-Choice, Code, and STEM Diagrams',
        body: 'Instead of reducing answers to a single letter, the parser preserves all valid options (such as A, B, and D) and displays the result in an isolated Shadow DOM corner badge.'
      }
    ],
    faqs: [
      {
        question: 'Does Shift+X save my screenshots to disk?',
        answer: 'No. Cropped regions are processed in memory as PNG/JPEG buffers and discarded after evaluation.'
      },
      {
        question: 'What happens if local Tesseract OCR is not installed?',
        answer: 'The extension automatically falls back to your selected AI provider’s multimodal vision capabilities or existing DOM extraction.'
      }
    ],
    relatedLinks: [
      { label: 'OCR Text Extraction', href: '/ocr-text-extraction', summary: 'Learn how TSV reading order and contrast enhancement work.' },
      { label: 'Local vs Cloud AI', href: '/local-vs-cloud-ai', summary: 'Compare offline Ollama models against Gemini and OpenAI.' }
    ]
  },
  '/ai-study-assistant': {
    path: '/ai-study-assistant',
    navLabel: 'AI Study Assistant',
    title: 'AI Study Assistant Extension for Practice Quizzes | Ad Blocker San',
    description:
      'Zero-interference AI study assistant for Moodle, Canvas, Blackboard, and coding practice platforms with keyboard shortcuts and single or multiple-answer support.',
    h1: 'Zero-Interference AI Study Assistant',
    eyebrow: 'Practice & Revision Workflow',
    intro:
      'Designed for distraction-free study sessions without permanent sidebars or cluttered overlays. Trigger question analysis with Shift+Z, snip visuals with Shift+X, and recall your last answer with Shift+A.',
    sections: [
      {
        heading: 'Three Shortcuts for Fast Practice',
        body: 'Every interaction stays out of your way until you trigger it, using an isolated Shadow DOM badge that morphs cleanly in-place.',
        bullets: [
          'Shift+Z: Automatically detects the active question container and options on Moodle, GeeksforGeeks, and quiz pages.',
          'Shift+X: Captures any visual region, formula, circuit, or embedded PDF.',
          'Shift+A: Re-displays the previous answer instantly from local storage with zero network requests.'
        ]
      },
      {
        heading: 'Accurate Single & Multiple-Answer Handling',
        body: 'Evaluates every option independently on multi-select questions and preserves every matching label without silently truncating to the first option.'
      }
    ],
    faqs: [
      {
        question: 'Does the extension inject permanent widgets onto study pages?',
        answer: 'No. Pages remain unmodified except for a temporary, dismissible corner notification when you trigger a shortcut.'
      },
      {
        question: 'Which platforms are supported?',
        answer: 'It works across Moodle, Canvas, Blackboard, GeeksforGeeks, Google Search, and generic HTML/image quiz pages.'
      }
    ],
    relatedLinks: [
      { label: 'Screenshot Question Solver', href: '/screenshot-question-solver', summary: 'Capture diagrams and non-selectable text with Shift+X.' },
      { label: 'Installation Guide', href: '/installation-guide', summary: 'Step-by-step setup for Chrome, Edge, Firefox, Brave, and Safari.' }
    ]
  },
  '/ocr-text-extraction': {
    path: '/ocr-text-extraction',
    navLabel: 'OCR Extraction',
    title: 'In-Memory Tesseract 5.5.5 OCR Browser Extension | Ad Blocker San',
    description:
      'Extract text from screenshots, dark-mode interfaces, tables, and multi-column layouts using local Tesseract 5.5.5 TSV parsing and Chrome Native Messaging.',
    h1: 'Local Tesseract 5.5.5 OCR & Reading-Order Reconstruction',
    eyebrow: 'On-Device Text Extraction',
    intro:
      'Ad Blocker San connects to a local Chrome Native Messaging host to run Tesseract 5.5.5 strictly in memory via stdin/stdout—delivering TSV word coordinates, confidence scoring, and multi-column formatting without temporary disk files.',
    sections: [
      {
        heading: 'Adaptive Multi-Pass OCR Pipeline',
        body: 'Clear screenshots run through a fast single pass (PSM 6). When image quality assessment detects dark backgrounds, small text, or low contrast, the pipeline triggers targeted enhancement passes.',
        bullets: [
          'Fast Path (PSM 6): Direct lossless PNG to TSV recognition for clean high-contrast text.',
          'Dark Mode Inversion: Automatically inverts light-on-dark captures with contrast stretching.',
          'Small-Text Upscaling: 2x bilinear upscaling improves recognition on compact UI fonts.',
          'Sparse Diagram Mode (PSM 11): Recovers scattered labels across charts and diagrams.'
        ]
      },
      {
        heading: 'Structured Reading Order Reconstruction',
        body: 'TSV bounding boxes are grouped by visual line overlap, checked for multi-column gutters or tab-separated tables, and validated for confidence before reaching your AI provider.'
      }
    ],
    faqs: [
      {
        question: 'Does OCR work without sending images to external OCR APIs?',
        answer: 'Yes. When the local Native Messaging host and Tesseract 5.5.5 are installed, all OCR runs locally on your machine.'
      },
      {
        question: 'What happens if Tesseract returns low-confidence output?',
        answer: 'The workflow automatically falls back to multimodal Vision AI so visual details are never lost.'
      }
    ],
    relatedLinks: [
      { label: 'Screenshot Question Solver', href: '/screenshot-question-solver', summary: 'See how OCR integrates with Shift+X.' },
      { label: 'Local vs Cloud AI', href: '/local-vs-cloud-ai', summary: 'Pair local OCR with local Ollama for 100% offline use.' }
    ]
  },
  '/supported-browsers': {
    path: '/supported-browsers',
    navLabel: 'Browsers',
    title: 'Supported Browsers — Chrome, Edge, Brave, Firefox, Opera & Safari | Ad Blocker San',
    description:
      'Check compatibility and distribution status for Ad Blocker San across Google Chrome, Microsoft Edge, Brave, Opera, Mozilla Firefox, and Apple Safari.',
    h1: 'Supported Browsers & Compatibility',
    eyebrow: 'Cross-Browser Architecture',
    intro:
      'Built on Manifest V3 standards with modular packaging for Chromium, Gecko, and WebKit browsers. Below is the exact compatibility and distribution status for every supported browser.',
    sections: [
      {
        heading: 'Chromium Browsers (Chrome, Edge, Brave, Opera)',
        body: 'Full Manifest V3 support including declarativeNetRequest local Origin normalization for Ollama, Shadow DOM notifications, and keyboard shortcuts.',
        bullets: [
          'Microsoft Edge: Live on the official Microsoft Edge Add-ons Store and available as a custom unpacked build.',
          'Google Chrome, Brave & Opera: Supported via custom Manifest V3 unpacked builds in Developer Mode.'
        ]
      },
      {
        heading: 'Mozilla Firefox & Apple Safari',
        body: 'Firefox packages include browser_specific_settings.gecko metadata for temporary loading via about:debugging or AMO signing. Safari packages include converter instructions for Xcode signing on macOS.'
      }
    ],
    faqs: [
      {
        question: 'Which browser has an official 1-click store listing right now?',
        answer: 'Microsoft Edge has a live listing on Microsoft Edge Add-ons (Store ID: bgcclghofegdfifebekhcnnkajoobddf). Other browsers use custom unpacked packages.'
      },
      {
        question: 'Can I use custom extension names and icons?',
        answer: 'Yes. In the Extension Studio, custom names and PNG icons (16px–128px) are compiled into your downloadable browser package.'
      }
    ],
    relatedLinks: [
      { label: 'Installation Guide', href: '/installation-guide', summary: 'Exact step-by-step instructions per browser.' },
      { label: 'Open Extension Studio', href: '/studio', summary: 'Customise name and icon (PIN protected).' }
    ]
  },
  '/installation-guide': {
    path: '/installation-guide',
    navLabel: 'Install Guide',
    title: 'How to Install Ad Blocker San on Chrome, Edge, Firefox & Safari',
    description:
      'Clear step-by-step instructions for installing Ad Blocker San via the Microsoft Edge Add-ons Store or custom unpacked packages in Chrome, Brave, Opera, and Firefox.',
    h1: 'Browser Extension Installation Guide',
    eyebrow: 'Setup Instructions',
    intro:
      'Follow the exact steps for your browser below. Chromium browsers load the extracted folder, while Firefox selects the manifest.json file directly.',
    sections: [
      {
        heading: 'Google Chrome, Edge, Brave & Opera',
        body: 'Use Developer Mode to load your customised extension folder in under 30 seconds.',
        bullets: [
          '1. Unzip the downloaded .zip archive to create the extension folder.',
          '2. Open chrome://extensions (or edge://extensions, brave://extensions, opera://extensions).',
          '3. Turn Developer mode ON in the corner.',
          '4. Click Load unpacked and select the extracted FOLDER (containing manifest.json).'
        ]
      },
      {
        heading: 'Mozilla Firefox & Apple Safari',
        body: 'Firefox and Safari follow distinct WebExtension packaging rules.',
        bullets: [
          'Firefox: Unzip the archive, open about:debugging#/runtime/this-firefox, click Load Temporary Add-on, and select the manifest.json FILE inside the folder.',
          'Safari (macOS): Unzip the archive and run xcrun safari-web-extension-converter <extracted-folder> in Terminal to build and sign in Xcode.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Why do I select a folder in Chrome but manifest.json in Firefox?',
        answer: 'Chromium browsers inspect a directory via Load unpacked, whereas Firefox’s about:debugging loader expects you to pick the manifest.json file directly.'
      },
      {
        question: 'How do I enable local Ollama offline inference?',
        answer: 'Start Ollama locally (port 11434) and select Ollama in the extension Settings. The extension’s declarativeNetRequest rules handle Origin headers automatically.'
      }
    ],
    relatedLinks: [
      { label: 'Supported Browsers', href: '/supported-browsers', summary: 'Review browser-specific compatibility details.' },
      { label: 'Frequently Asked Questions', href: '/faq', summary: 'Common setup and troubleshooting answers.' }
    ]
  },
  '/local-vs-cloud-ai': {
    path: '/local-vs-cloud-ai',
    navLabel: 'Local vs Cloud AI',
    title: 'Local AI Models (Ollama) vs Cloud AI (Gemini & OpenAI) | Ad Blocker San',
    description:
      'Compare 100% offline local Ollama models (gemma3, llama3.2, llava) with cloud Gemini and OpenAI APIs, including automatic cloud-to-Ollama failover.',
    h1: 'Local AI Models vs Cloud AI Providers',
    eyebrow: 'Flexible AI Architecture',
    intro:
      'Choose complete offline privacy with local Ollama models, high-speed cloud reasoning with Google Gemini or OpenAI, or combine both with automatic cloud-to-Ollama failover.',
    sections: [
      {
        heading: 'Local Offline AI with Ollama',
        body: 'Connects directly from Chrome to http://127.0.0.1:11434 using Manifest V3 declarativeNetRequest rules—no external backend required.',
        bullets: [
          'Questions, screenshots, and answers never leave your computer.',
          'Supports text models (gemma3:4b, qwen2.5) and vision models (llava, llama3.2-vision, qwen2-vl).',
          'In-memory caching and socket reuse reduce warm inference latency.'
        ]
      },
      {
        heading: 'Cloud Providers & Automatic Failover',
        body: 'Configure your own Gemini, OpenAI, or custom API keys with strict provider isolation. If a cloud request encounters 401, 429 quota limits, 5xx errors, or network timeouts, the extension automatically retries once via local Ollama and badges the actual provider used.'
      }
    ],
    faqs: [
      {
        question: 'Does the extension fall back from Gemini to OpenAI without asking?',
        answer: 'No. Cloud-to-cloud fallback is disabled. Cloud failures only fail over to your local Ollama instance if available.'
      },
      {
        question: 'Are my API keys logged or exposed?',
        answer: 'No. API keys stay in your local browser storage and are masked from diagnostic logs.'
      }
    ],
    relatedLinks: [
      { label: 'OCR Text Extraction', href: '/ocr-text-extraction', summary: 'Combine local Tesseract OCR with local Ollama.' },
      { label: 'FAQ', href: '/faq', summary: 'Read more about privacy, keys, and quotas.' }
    ]
  },
  '/faq': {
    path: '/faq',
    navLabel: 'FAQ',
    title: 'Frequently Asked Questions | Ad Blocker San & Beyonder',
    description:
      'Answers to common questions about Ad Blocker San (Beyonder), Shift+Z/Shift+X/Shift+A shortcuts, Tesseract OCR, Ollama offline mode, and browser installation.',
    h1: 'Frequently Asked Questions',
    eyebrow: 'Documentation & Support',
    intro:
      'Everything you need to know about privacy, shortcuts, local OCR, AI providers, and browser packaging.',
    sections: [
      {
        heading: 'Privacy, Security & Offline Operation',
        body: 'The extension processes DOM questions, local screenshots, and Ollama inference directly on your machine unless you explicitly configure a cloud API provider.'
      },
      {
        heading: 'Shortcuts & Multiple-Answer Support',
        body: 'Press Shift+Z to solve the active question, Shift+X to snip any screen region, and Shift+A to replay the previous answer with its actual provider badge.'
      }
    ],
    faqs: [
      {
        question: 'What is the difference between Ad Blocker San and Beyonder?',
        answer: 'Ad Blocker San is the published extension identity; Beyonder is the customisable default identity available in the Extension Studio.'
      },
      {
        question: 'Does it support multiple-correct questions?',
        answer: 'Yes. Prompts and parsers evaluate each option independently and preserve every correct option label (such as A, B, and D) through display and Shift+A replay.'
      },
      {
        question: 'Why is the Extension Studio behind a 4-digit PIN?',
        answer: 'The public documentation pages are open for everyone to read, while custom package generation in /studio is access-controlled.'
      },
      {
        question: 'Does it work on iframes and modern quiz layouts?',
        answer: 'Yes. The manifest enables all_frames and delegates notifications to the top frame so badges never overlap.'
      }
    ],
    relatedLinks: [
      { label: 'Installation Guide', href: '/installation-guide', summary: 'Step-by-step setup for all 6 browsers.' },
      { label: 'Screenshot Question Solver', href: '/screenshot-question-solver', summary: 'How Shift+X visual snipping works.' }
    ]
  }
};

export const HOME_SEO_DATA = {
  title: 'Ad Blocker San (Beyonder) — AI Browser Extension for Screenshot Question Solving',
  description:
    'AI browser extension for screenshot-based question solving, local Tesseract 5.5.5 OCR, and offline Ollama or cloud Gemini/OpenAI reasoning across Chrome, Edge, Brave, Firefox, and Safari.',
  h1: 'AI Browser Extension for Screenshot-Based Question Solving',
  faqs: [
    {
      question: 'How does screenshot-based question solving work?',
      answer:
        'Press Shift+X to select any question, formula, or diagram on screen. Local Tesseract 5.5.5 OCR extracts structured text in memory, with automatic multimodal Vision AI fallback when needed.'
    },
    {
      question: 'Can I run the extension 100% offline?',
      answer:
        'Yes. Pair local Tesseract OCR with local Ollama models (such as gemma3:4b or llava) to keep all questions and screenshots strictly on your device.'
    },
    {
      question: 'Which browsers are supported?',
      answer:
        'Google Chrome, Microsoft Edge (live on Edge Add-ons Store), Brave, Opera, Mozilla Firefox, and Apple Safari.'
    },
    {
      question: 'Can I customise the extension name and icon?',
      answer:
        'Yes. Authorised users can unlock the Studio (/studio) to set a custom name, pick an icon or upload an image, and download a Manifest V3 package.'
    }
  ]
};
