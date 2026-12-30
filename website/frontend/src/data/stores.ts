import { BrowserId } from '../components/BrowserLogos';

export interface BrowserStoreWorkflow {
  id: BrowserId;
  name: string;
  buttonLabel: string;
  storeName: string;
  storeUrl: string | null;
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
    compatibilityStatus: 'Published • Official Edge Add-ons Listing Live',
    note: 'Clicking Add to Microsoft Edge opens the official Ad Blocker San listing on Microsoft Edge Add-ons. Click "Get" in Edge to install.'
  },
  chrome: {
    id: 'chrome',
    name: 'Google Chrome',
    buttonLabel: 'Add to Google Chrome',
    storeName: 'Chrome Web Store',
    storeUrl: null,
    isListingLive: false,
    compatibilityStatus: 'Publication Required • Chrome Web Store',
    note: 'A Chrome Web Store listing for Ad Blocker San has not been published yet. Store publication is required for one-click Chrome Web Store installation, or you can use Custom Build.'
  },
  brave: {
    id: 'brave',
    name: 'Brave',
    buttonLabel: 'Add to Brave',
    storeName: 'Chrome Web Store',
    storeUrl: null,
    isListingLive: false,
    compatibilityStatus: 'Publication Required • Chrome Web Store',
    note: 'Brave installs store extensions via the Chrome Web Store. Publication to the Chrome Web Store is required for one-click store installation, or you can use Custom Build.'
  },
  firefox: {
    id: 'firefox',
    name: 'Mozilla Firefox',
    buttonLabel: 'Add to Mozilla Firefox',
    storeName: 'Mozilla Add-ons (AMO)',
    storeUrl: null,
    isListingLive: false,
    compatibilityStatus: 'Publication Required • Mozilla Add-ons (AMO)',
    note: 'A signed Mozilla Add-ons (AMO) listing for Ad Blocker San has not been published yet. AMO publication and signing are required for one-click Firefox installation.'
  },
  opera: {
    id: 'opera',
    name: 'Opera',
    buttonLabel: 'Add to Opera',
    storeName: 'Opera Add-ons',
    storeUrl: null,
    isListingLive: false,
    compatibilityStatus: 'Publication Required • Opera Add-ons',
    note: 'An Opera Add-ons listing for Ad Blocker San has not been published yet. Store publication is required for one-click Opera installation.'
  },
  safari: {
    id: 'safari',
    name: 'Safari',
    buttonLabel: 'Add to Safari',
    storeName: 'Mac App Store & Safari Extensions',
    storeUrl: null,
    isListingLive: false,
    compatibilityStatus: 'Publication & Signing Required • Apple App Store',
    note: 'Safari extensions require an Apple-signed Xcode app bundle published on the Mac App Store. Store publication is required for one-click Safari installation.'
  }
};
