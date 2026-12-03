import { ScreenId } from '../types';

// Bản đồ nạp chunk cho từng màn hình — giữ nguyên kiểu props TypeScript & dùng chung cho lazy() + preload!
export const SCREEN_LOADERS = {
  home: () => import('../components/screens/HomeScreen'),
  tasks: () => import('../components/screens/TasksScreen'),
  create_campaign: () => import('../components/screens/CreateCampaignScreen'),
  marketplace: () => import('../components/screens/MarketplaceScreen'),
  affiliate: () => import('../components/screens/AffiliateScreen'),
  community: () => import('../components/screens/CommunityScreen'),
  profile_wallet: () => import('../components/screens/ProfileWalletScreen'),
  admin: () => import('../components/screens/AdminScreen'),
  analytics: () => import('../components/screens/AnalyticsScreen'),
  tokenomics: () => import('../components/screens/TokenomicsScreen'),
  booking_escrow: () => import('../components/screens/BookingEscrowScreen'),
  business_portal: () => import('../components/screens/BusinessPortalScreen'),
  app_marketplace: () => import('../components/screens/AppMarketplaceScreen'),
  app_da_vu_tru: () => import('../components/screens/AppDaVuTruScreen'),
  policy_guide: () => import('../components/screens/PolicyGuideScreen')
} as const;

const preloadedSet = new Set<ScreenId>();

export function preloadScreen(screenId: ScreenId): void {
  if (preloadedSet.has(screenId)) return;
  const loader = (SCREEN_LOADERS as Partial<Record<ScreenId, () => Promise<unknown>>>)[screenId];
  if (!loader) return;
  preloadedSet.add(screenId);
  loader().catch(() => {
    preloadedSet.delete(screenId);
  });
}

// Tự động nạp sẵn 5 tab cốt lõi + LandingPage trong lúc CPU rảnh -> chuyển tab & đăng xuất 0ms tức thì!
export function preloadCoreScreensIdle(): void {
  if (typeof window === 'undefined') return;
  const coreTabs: ScreenId[] = ['home', 'tasks', 'marketplace', 'affiliate', 'profile_wallet'];
  const schedule = (fn: () => void, delay: number) => {
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(fn, { timeout: delay + 1500 });
    } else {
      setTimeout(fn, delay);
    }
  };
  coreTabs.forEach((tab, idx) => {
    schedule(() => preloadScreen(tab), 600 + idx * 350);
  });
  schedule(() => {
    import('../components/landing/LandingPage').catch(() => {});
  }, 2400);
}
