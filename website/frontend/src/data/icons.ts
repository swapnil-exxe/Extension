export interface PresetIcon {
  id: string;
  name: string;
  svg: string;
}

const makeSvg = (bg1: string, bg2: string, inner: string, id: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><defs><linearGradient id="g${id}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#g${id})"/>${inner}</svg>`;

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PRESET_ICONS: PresetIcon[] = [
  {
    id: 'obsidian-shield',
    name: 'Shield',
    svg: makeSvg('#1E293B', '#0F172A', '<path d="M64 22L30 36v28c0 22.5 14.5 42.4 34 48 19.5-5.6 34-25.5 34-48V36L64 22z" fill="rgba(255,255,255,0.1)" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><path d="M51 64l9 9 18-19" fill="none" stroke="#30D158" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', '1')
  },
  {
    id: 'neural-spark',
    name: 'AI Spark',
    svg: makeSvg('#5E5CE6', '#2B2490', '<path d="M64 22l9 28 28 9-28 9-9 28-9-28-28-9 28-9 9-28z" fill="#FFFFFF"/><circle cx="96" cy="34" r="6" fill="#64D2FF"/>', '2')
  },
  {
    id: 'bolt-pro',
    name: 'Flash Bolt',
    svg: makeSvg('#FF9F0A', '#FF375F', '<polygon points="72,20 34,70 60,70 54,108 94,56 66,56" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>', '3')
  },
  {
    id: 'prism-hex',
    name: 'Prism',
    svg: makeSvg('#007AFF', '#00C7BE', '<polygon points="64,22 98,42 98,86 64,106 30,86 30,42" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><polygon points="64,42 82,53 82,75 64,86 46,75 46,53" fill="#FFFFFF"/>', '4')
  },
  {
    id: 'crimson-aegis',
    name: 'Aegis',
    svg: makeSvg('#FF3B30', '#B91C1C', '<path d="M64 24L32 37v25c0 21 13.7 39.7 32 45 18.3-5.3 32-24 32-45V37L64 24z" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" stroke-width="5"/><rect x="48" y="59" width="32" height="10" rx="5" fill="#FFFFFF"/>', '5')
  },
  {
    id: 'zen-reticle',
    name: 'Focus',
    svg: makeSvg('#0D9488', '#115E59', '<circle cx="64" cy="64" r="30" fill="none" stroke="#FFFFFF" stroke-width="5"/><circle cx="64" cy="64" r="10" fill="#FFFFFF"/><path d="M64 20v14M64 94v14M20 64h14M94 64h14" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>', '6')
  }
];

export const NAME_SUGGESTIONS = [
  'Ad Blocker San',
  'Focus Mode',
  'Smart Assistant',
  'My Browser AI'
];
