import { BrowserId } from '../components/BrowserLogos';

export interface BrowserStoreWorkflow {
  id: BrowserId;
  name: string;
  buttonLabel: string;
  storeName: string;
  storeUrl: string;
  isListingLive: boolean;
  compatibilityStatus: string;
  note: string;
}

export const BROWSER_STORES: Record<BrowserId, BrowserStoreWorkflow> = {
  edge: {
    id: 'edge',
    name: 'Microsoft Edge',
    buttonLabel: 'Add to Microsoft Edge',
    storeName: 'Microsoft Edge Add-ons',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/detail/bgcclghofegdfifebekhcnnkajoobddf',
    isListingLive: true,
    compatibilityStatus: 'Compatible • Official Edge Add-ons Listing Live',
    note: 'Clicking Add to Microsoft Edge opens the official Edge Add-ons Store listing. Click "Get" in Edge to complete installation.'
  },
  chrome: {
    id: 'chrome',
    name: 'Google Chrome',
    buttonLabel: 'Add to Google Chrome',
    storeName: 'Chrome Web Store',
    storeUrl: 'https://chromewebstore.google.com/',
    isListingLive: false,
    compatibilityStatus: 'Compatible • Chrome Web Store Workflow',
    note: 'Opens the Chrome Web Store distribution portal. Store listing submission is pending; use Custom Build if you need a personalised package today.'
  },
  brave: {
    id: 'brave',
    name: 'Brave',
    buttonLabel: 'Add to Brave',
    storeName: 'Chrome Web Store (Brave Compatible)',
    storeUrl: 'https://chromewebstore.google.com/',
    isListingLive: false,
    compatibilityStatus: 'Compatible • Chromium Store Workflow',
    note: 'Brave installs extensions directly from the Chrome Web Store. Store listing submission is pending; Custom Build is also available.'
  },
  firefox: {
    id: 'firefox',
    name: 'Mozilla Firefox',
    buttonLabel: 'Add to Mozilla Firefox',
    storeName: 'Mozilla Add-ons (AMO)',
    storeUrl: 'https://addons.mozilla.org/',
    isListingLive: false,
    compatibilityStatus: 'Compatible • Signed XPI Distribution',
    note: 'Firefox requires signed XPI packages via addons.mozilla.org (AMO). Use Custom Build for temporary testing via about:debugging.'
  },
  opera: {
    id: 'opera',
    name: 'Opera',
    buttonLabel: 'Add to Opera',
    storeName: 'Opera Add-ons',
    storeUrl: 'https://addons.opera.com/',
    isListingLive: false,
    compatibilityStatus: 'Compatible • Opera Add-ons Workflow',
    note: 'Opens Opera Add-ons distribution. Personalised name/icon builds are available under Custom Build.'
  },
  safari: {
    id: 'safari',
    name: 'Safari',
    buttonLabel: 'Add to Safari',
    storeName: 'Mac App Store & Safari Extensions',
    storeUrl: 'https://apps.apple.com/',
    isListingLive: false,
    compatibilityStatus: 'macOS / iOS • Apple Signing Required',
    note: 'Safari extensions must be signed in an Xcode app bundle and distributed via the App Store. Use Custom Build to export the Safari bundle.'
  }
};
