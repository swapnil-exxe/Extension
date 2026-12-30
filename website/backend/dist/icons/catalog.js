const r = (bg1, bg2, inner, id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><defs><linearGradient id="g-${id}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#g-${id})"/>${inner}</svg>`;
export const ICON_CATALOG = [
    {
        id: 'obsidian-shield',
        name: 'Obsidian Shield',
        category: 'Shield',
        style: 'Monochrome Dark',
        svg: r('#1C1C1E', '#0A0A0C', '<path d="M64 22L30 36v28c0 22.5 14.5 42.4 34 48 19.5-5.6 34-25.5 34-48V36L64 22z" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><path d="M52 64l8 8 18-18" fill="none" stroke="#30D158" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', '1')
    },
    {
        id: 'crimson-aegis',
        name: 'Crimson Aegis',
        category: 'Shield',
        style: 'Vibrant Gradient',
        svg: r('#FF3B30', '#C41C13', '<path d="M64 24L32 37v25c0 21 13.7 39.7 32 45 18.3-5.3 32-24 32-45V37L64 24z" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" stroke-width="5"/><rect x="48" y="59" width="32" height="10" rx="5" fill="#FFFFFF"/>', '2')
    },
    {
        id: 'neural-spark',
        name: 'Neural Spark',
        category: 'AI',
        style: 'Indigo Gradient',
        svg: r('#5E5CE6', '#1D1B54', '<path d="M64 22l9 28 28 9-28 9-9 28-9-28-28-9 28-9 9-28z" fill="#FFFFFF"/><circle cx="96" cy="34" r="6" fill="#64D2FF"/>', '3')
    },
    {
        id: 'quantum-orb',
        name: 'Quantum Orb',
        category: 'AI',
        style: 'Cosmic Glass',
        svg: r('#0F172A', '#1E293B', '<circle cx="64" cy="64" r="30" fill="none" stroke="#38BDF8" stroke-width="5"/><ellipse cx="64" cy="64" rx="44" ry="16" transform="rotate(-30 64 64)" fill="none" stroke="#A78BFA" stroke-width="4"/><circle cx="64" cy="64" r="10" fill="#FFFFFF"/>', '4')
    },
    {
        id: 'titanium-lock',
        name: 'Titanium Vault',
        category: 'Security',
        style: 'Silver Monochrome',
        svg: r('#3A3A3C', '#1C1C1E', '<rect x="38" y="56" width="52" height="40" rx="10" fill="#FFFFFF"/><path d="M48 56V44a16 16 0 0 1 32 0v12" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/><circle cx="64" cy="76" r="5" fill="#1C1C1E"/>', '5')
    },
    {
        id: 'emerald-sentinel',
        name: 'Emerald Sentinel',
        category: 'Security',
        style: 'Emerald Gradient',
        svg: r('#34C759', '#0B6E31', '<circle cx="64" cy="64" r="32" fill="none" stroke="#FFFFFF" stroke-width="6"/><path d="M50 65l10 10 20-22" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', '6')
    },
    {
        id: 'prism-hex',
        name: 'Prism Hex',
        category: 'Geometric',
        style: 'Cyan Gradient',
        svg: r('#007AFF', '#00C7BE', '<polygon points="64,22 98,42 98,86 64,106 30,86 30,42" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><polygon points="64,42 82,53 82,75 64,86 46,75 46,53" fill="#FFFFFF"/>', '7')
    },
    {
        id: 'bauhaus-cube',
        name: 'Minimal Cube',
        category: 'Geometric',
        style: 'Pure Monochrome',
        svg: r('#F5F5F7', '#D1D1D6', '<polygon points="64,24 98,44 64,64 30,44" fill="#1D1D1F"/><polygon points="30,44 64,64 64,104 30,84" fill="#48484A"/><polygon points="98,44 64,64 64,104 98,84" fill="#8E8E93"/>', '8')
    },
    {
        id: 'infinity-wave',
        name: 'Aurora Wave',
        category: 'Abstract',
        style: 'Aurora Gradient',
        svg: r('#FF2D55', '#5856D6', '<path d="M24 72c14-26 26-26 40 0s26 26 40 0" fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round"/><path d="M24 52c14-26 26-26 40 0s26 26 40 0" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="6" stroke-linecap="round"/>', '9')
    },
    {
        id: 'eclipse-ring',
        name: 'Solar Eclipse',
        category: 'Abstract',
        style: 'Amber Dark',
        svg: r('#111113', '#27272A', '<circle cx="64" cy="64" r="28" fill="none" stroke="#FF9F0A" stroke-width="8"/><circle cx="72" cy="58" r="20" fill="#111113"/>', '10')
    },
    {
        id: 'bolt-pro',
        name: 'Flash Bolt',
        category: 'Lightning',
        style: 'Electric Gold',
        svg: r('#FF9F0A', '#FF375F', '<polygon points="72,20 34,70 60,70 54,108 94,56 66,56" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>', '11')
    },
    {
        id: 'neon-surge',
        name: 'Neon Surge',
        category: 'Lightning',
        style: 'Cyber Blue',
        svg: r('#0A0E17', '#172554', '<polygon points="70,22 38,68 62,68 56,106 90,58 66,58" fill="#38BDF8"/><circle cx="64" cy="64" r="44" fill="none" stroke="rgba(56,189,248,0.35)" stroke-width="3"/>', '12')
    },
    {
        id: 'zen-reticle',
        name: 'Zen Reticle',
        category: 'Focus',
        style: 'Deep Slate',
        svg: r('#1E293B', '#0F172A', '<circle cx="64" cy="64" r="30" fill="none" stroke="#FFFFFF" stroke-width="5"/><circle cx="64" cy="64" r="10" fill="#38BDF8"/><path d="M64 20v14M64 94v14M20 64h14M94 64h14" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>', '13')
    },
    {
        id: 'iris-focus',
        name: 'Iris Focus',
        category: 'Focus',
        style: 'Teal Gradient',
        svg: r('#0D9488', '#115E59', '<rect x="28" y="28" width="72" height="72" rx="18" fill="none" stroke="#FFFFFF" stroke-width="5"/><circle cx="64" cy="64" r="16" fill="#FFFFFF"/>', '14')
    },
    {
        id: 'compass-pro',
        name: 'Horizon Compass',
        category: 'Browser',
        style: 'Sky Blue',
        svg: r('#007AFF', '#0051D5', '<circle cx="64" cy="64" r="36" fill="none" stroke="#FFFFFF" stroke-width="5"/><polygon points="82,46 68,72 46,82 60,56" fill="#FFFFFF"/>', '15')
    },
    {
        id: 'tab-grid',
        name: 'Window Stack',
        category: 'Browser',
        style: 'Graphite',
        svg: r('#2C2C2E', '#141416', '<rect x="26" y="30" width="76" height="68" rx="12" fill="none" stroke="#FFFFFF" stroke-width="5"/><line x1="26" y1="50" x2="102" y2="50" stroke="#FFFFFF" stroke-width="5"/><circle cx="40" cy="40" r="3.5" fill="#FF453A"/><circle cx="52" cy="40" r="3.5" fill="#FFD60A"/><circle cx="64" cy="40" r="3.5" fill="#30D158"/>', '16')
    },
    {
        id: 'matte-ink',
        name: 'Matte Ink',
        category: 'Monochrome',
        style: 'Black & White',
        svg: r('#000000', '#1C1C1E', '<circle cx="64" cy="64" r="28" fill="#FFFFFF"/><circle cx="64" cy="64" r="12" fill="#000000"/>', '17')
    },
    {
        id: 'frost-mono',
        name: 'Frosted Pearl',
        category: 'Monochrome',
        style: 'Pearl Light',
        svg: r('#FFFFFF', '#E5E5EA', '<path d="M40 44h48v40H40z" fill="none" stroke="#1D1D1F" stroke-width="6" stroke-linejoin="round"/><path d="M52 64h24" stroke="#1D1D1F" stroke-width="6" stroke-linecap="round"/>', '18')
    },
    {
        id: 'sunset-gradient',
        name: 'California Sunset',
        category: 'Gradient',
        style: 'Warm Spectrum',
        svg: r('#FF5E3A', '#FF2A68', '<circle cx="64" cy="64" r="28" fill="rgba(255,255,255,0.22)"/><path d="M44 68l14 14 26-30" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', '19')
    },
    {
        id: 'northern-lights',
        name: 'Northern Lights',
        category: 'Gradient',
        style: 'Iridescent',
        svg: r('#6366F1', '#10B981', '<rect x="34" y="34" width="60" height="60" rx="16" transform="rotate(15 64 64)" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" stroke-width="5"/><circle cx="64" cy="64" r="11" fill="#FFFFFF"/>', '20')
    },
    {
        id: 'neural-lattice',
        name: 'Neural Lattice',
        category: 'AI',
        style: 'Violet Dark',
        svg: r('#3B0764', '#1E1B4B', '<circle cx="64" cy="36" r="8" fill="#FFFFFF"/><circle cx="38" cy="82" r="8" fill="#FFFFFF"/><circle cx="90" cy="82" r="8" fill="#FFFFFF"/><path d="M64 36L38 82h52L64 36z" fill="none" stroke="#C084FC" stroke-width="5" stroke-linejoin="round"/>', '21')
    },
    {
        id: 'stealth-visor',
        name: 'Stealth Visor',
        category: 'Security',
        style: 'Carbon',
        svg: r('#18181B', '#09090B', '<path d="M26 56c0-10 8-18 18-18h40c10 0 18 8 18 18v8c0 14-12 24-26 24H52c-14 0-26-10-26-24v-8z" fill="none" stroke="#FFFFFF" stroke-width="6"/><path d="M44 62h40" stroke="#0A84FF" stroke-width="6" stroke-linecap="round"/>', '22')
    },
    {
        id: 'diamond-core',
        name: 'Diamond Core',
        category: 'Geometric',
        style: 'Sapphire',
        svg: r('#2563EB', '#1E40AF', '<polygon points="64,22 102,64 64,106 26,64" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><polygon points="64,42 82,64 64,86 46,64" fill="#FFFFFF"/>', '23')
    },
    {
        id: 'hyper-pulse',
        name: 'Hyper Pulse',
        category: 'Abstract',
        style: 'Magenta Glow',
        svg: r('#EC4899', '#8B5CF6', '<circle cx="64" cy="64" r="34" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="4"/><circle cx="64" cy="64" r="22" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="5"/><circle cx="64" cy="64" r="10" fill="#FFFFFF"/>', '24')
    }
];
export function findPresetIcon(id) {
    return ICON_CATALOG.find((icon) => icon.id === id);
}
