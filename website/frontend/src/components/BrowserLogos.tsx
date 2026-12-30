import React from 'react';

export type BrowserId = 'chrome' | 'firefox' | 'edge' | 'brave' | 'opera' | 'safari';

export function BrowserLogo({ id, className = 'w-10 h-10' }: { id: BrowserId; className?: string }) {
  switch (id) {
    case 'chrome':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#4285F4" />
          <path d="M24 3A21 21 0 0 1 42.2 13.5H24a10.5 10.5 0 0 0-9.1 5.25L6.5 9A21 21 0 0 1 24 3z" fill="#EA4335" />
          <path d="M6.5 9l8.4 9.75A10.5 10.5 0 0 0 24 34.5l-4.5 9.8A21 21 0 0 1 6.5 9z" fill="#34A853" />
          <path d="M24 13.5h18.2A21 21 0 0 1 19.5 44.3l4.5-9.8A10.5 10.5 0 0 0 24 13.5z" fill="#FBBC05" />
          <circle cx="24" cy="24" r="8.5" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="6.5" fill="#4285F4" />
        </svg>
      );
    case 'edge':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="edge-a" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0C59A4" />
              <stop offset="100%" stopColor="#114A8B" />
            </linearGradient>
            <linearGradient id="edge-b" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#35C1F1" />
              <stop offset="100%" stopColor="#42E8B4" />
            </linearGradient>
          </defs>
          <path d="M41.5 31.2c-3.5 7.2-10.9 11.8-19 11.8C10.9 43 3 34.8 3 23.8 3 13 12 4.5 23.8 4.5c11.3 0 20.2 8.2 20.2 19.2 0 1.4-.2 2.8-.5 3.9-.4 1.3-1.6 2.1-3 2.1H21.2c.6 4.4 4.1 7.3 9.1 7.3 3.7 0 7.1-1.3 9.8-3.7l1.4-2.1z" fill="url(#edge-a)" />
          <path d="M23.8 4.5C13 4.5 4.8 12.1 4.2 22.3c2.4-4 7.1-6.5 12.8-6.5 7.6 0 13.7 5.2 14.5 12.2h9c1.4 0 2.6-.8 3-2.1.3-1.1.5-2.5.5-3.9 0-11-8.9-17.5-20.2-17.5z" fill="url(#edge-b)" />
        </svg>
      );
    case 'firefox':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ff-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF980E" />
              <stop offset="50%" stopColor="#FF3750" />
              <stop offset="100%" stopColor="#9059FF" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="21" fill="url(#ff-grad)" />
          <circle cx="24" cy="25" r="10.5" fill="#4A2794" />
          <path d="M39 14c-2.5-4.5-7-7.5-12.5-8 3.5 2.5 5 6 4 9.5-2-2.5-5.5-3.5-8.5-2.5 3 2.5 3.5 6.5 1 9.5-2.5 3-7 3.5-10 1 1.5 6 7 10.5 13.5 10.5 7.7 0 14-6.3 14-14 0-2.1-.5-4.1-1.5-6z" fill="#FFD147" opacity="0.9" />
        </svg>
      );
    case 'brave':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="brave-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FB542B" />
              <stop offset="100%" stopColor="#F50" />
            </linearGradient>
          </defs>
          <path d="M24 4L9 11l3 18 12 15 12-15 3-18L24 4z" fill="url(#brave-grad)" />
          <path d="M24 12l-8 5 2 11 6 7 6-7 2-11-8-5z" fill="#FFFFFF" opacity="0.92" />
          <path d="M24 17l-4 3 1 6 3 3 3-3 1-6-4-3z" fill="#FB542B" />
        </svg>
      );
    case 'opera':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="opera-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FF1B2D" />
              <stop offset="100%" stopColor="#A70014" />
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="24" rx="20" ry="21" fill="url(#opera-grad)" />
          <ellipse cx="25" cy="24" rx="8.5" ry="13.5" fill="#0A0A0C" />
        </svg>
      );
    case 'safari':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="safari-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#26C6FA" />
              <stop offset="100%" stopColor="#1B6EF3" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="21" fill="#F5F5F7" />
          <circle cx="24" cy="24" r="18.5" fill="url(#safari-grad)" />
          <polygon points="34,14 27,27 14,34 21,21" fill="#FFFFFF" />
          <polygon points="34,14 27,27 21,21" fill="#FF3B30" />
        </svg>
      );
  }
}
