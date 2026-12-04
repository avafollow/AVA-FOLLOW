import React, { useState, useEffect, useCallback, startTransition, Suspense, lazy } from 'react';
import { ScreenId } from './types';
import { TikTokAppProvider, useTikTokApp } from './context/TikTokAppContext';
import { SCREEN_LOADERS, preloadScreen, preloadCoreScreensIdle } from './utils/screenPreloader';

// Landing Page Outside (Lazy-loaded to shrink initial bundle)
const LandingPage = lazy(() => import('./components/landing/LandingPage').then(m => ({ default: m.LandingPage })));
const AuthModal = lazy(() => import('./components/modals/AuthModal').then(m => ({ default: m.AuthModal })));

// Layout (Keep lightweight shell eager)
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';

// Dedicated Screens (Code-split + Preloaded via SCREEN_LOADERS -> Chuyển tab 0ms tức thì!)
const HomeScreen = lazy(() => SCREEN_LOADERS.home().then(m => ({ default: m.HomeScreen })));
const TasksScreen = lazy(() => SCREEN_LOADERS.tasks().then(m => ({ default: m.TasksScreen })));
const CreateCampaignScreen = lazy(() => SCREEN_LOADERS.create_campaign().then(m => ({ default: m.CreateCampaignScreen })));
const MarketplaceScreen = lazy(() => SCREEN_LOADERS.marketplace().then(m => ({ default: m.MarketplaceScreen })));
const AffiliateScreen = lazy(() => SCREEN_LOADERS.affiliate().then(m => ({ default: m.AffiliateScreen })));
const CommunityScreen = lazy(() => SCREEN_LOADERS.community().then(m => ({ default: m.CommunityScreen })));
const ProfileWalletScreen = lazy(() => SCREEN_LOADERS.profile_wallet().then(m => ({ default: m.ProfileWalletScreen })));
const AdminScreen = lazy(() => SCREEN_LOADERS.admin().then(m => ({ default: m.AdminScreen })));
const AnalyticsScreen = lazy(() => SCREEN_LOADERS.analytics().then(m => ({ default: m.AnalyticsScreen })));
const TokenomicsScreen = lazy(() => SCREEN_LOADERS.tokenomics().then(m => ({ default: m.TokenomicsScreen })));
const BookingEscrowScreen = lazy(() => SCREEN_LOADERS.booking_escrow().then(m => ({ default: m.BookingEscrowScreen })));
const BusinessPortalScreen = lazy(() => SCREEN_LOADERS.business_portal().then(m => ({ default: m.BusinessPortalScreen })));
const AppMarketplaceScreen = lazy(() => SCREEN_LOADERS.app_marketplace().then(m => ({ default: m.AppMarketplaceScreen })));
const AppDaVuTruScreen = lazy(() => SCREEN_LOADERS.app_da_vu_tru().then(m => ({ default: m.AppDaVuTruScreen })));
const PolicyGuideScreen = lazy(() => SCREEN_LOADERS.policy_guide().then(m => ({ default: m.PolicyGuideScreen })));

// Modals (Lazy-loaded & mounted ONLY when open — eliminates 20+ idle modal re-renders!)
const CommandPalette = lazy(() => import('./components/layout/CommandPalette').then(m => ({ default: m.CommandPalette })));
const TikTokTaskRunnerModal = lazy(() => import('./components/modals/TikTokTaskRunnerModal').then(m => ({ default: m.TikTokTaskRunnerModal })));
const TikTokFeedRunnerModal = lazy(() => import('./components/modals/TikTokFeedRunnerModal').then(m => ({ default: m.TikTokFeedRunnerModal })));
const LivestreamRunnerModal = lazy(() => import('./components/modals/LivestreamRunnerModal').then(m => ({ default: m.LivestreamRunnerModal })));
const LuckyWheelModal = lazy(() => import('./components/modals/LuckyWheelModal').then(m => ({ default: m.LuckyWheelModal })));
const TikTokConnectModal = lazy(() => import('./components/modals/TikTokConnectModal').then(m => ({ default: m.TikTokConnectModal })));
import { BankWithdrawModal } from './components/modals/BankWithdrawModal';
const KycVerificationModal = lazy(() => import('./components/modals/KycVerificationModal').then(m => ({ default: m.KycVerificationModal })));
const PolicyGuideModal = lazy(() => import('./components/modals/PolicyGuideModal').then(m => ({ default: m.PolicyGuideModal })));
const PaymentModal = lazy(() => import('./components/common/PaymentModal').then(m => ({ default: m.PaymentModal })));
const SepayUniversalCheckoutModal = lazy(() => import('./components/modals/SepayUniversalCheckoutModal').then(m => ({ default: m.SepayUniversalCheckoutModal })));
import type { SepayCheckoutItem } from './components/modals/SepayUniversalCheckoutModal';
const CreateBookingModal = lazy(() => import('./components/modals/CreateBookingModal').then(m => ({ default: m.CreateBookingModal })));
const SubmitDemoModal = lazy(() => import('./components/modals/SubmitDemoModal').then(m => ({ default: m.SubmitDemoModal })));
const BuyerLiveManagerModal = lazy(() => import('./components/modals/BuyerLiveManagerModal').then(m => ({ default: m.BuyerLiveManagerModal })));
const ShareVideoModal = lazy(() => import('./components/modals/ShareVideoModal').then(m => ({ default: m.ShareVideoModal })));
const MarqueeBoostModal = lazy(() => import('./components/modals/MarqueeBoostModal').then(m => ({ default: m.MarqueeBoostModal })));
const MarqueeHistoryModal = lazy(() => import('./components/modals/MarqueeHistoryModal').then(m => ({ default: m.MarqueeHistoryModal })));
const FireworksCongratulationModal = lazy(() => import('./components/modals/FireworksCongratulationModal').then(m => ({ default: m.FireworksCongratulationModal })));
const PwaInstallGuideModal = lazy(() => import('./components/modals/PwaInstallGuideModal').then(m => ({ default: m.PwaInstallGuideModal })));
const FraudAppealModal = lazy(() => import('./components/modals/FraudAppealModal').then(m => ({ default: m.FraudAppealModal })));
const TaskHistoryDetailModal = lazy(() => import('./components/modals/TaskHistoryDetailModal').then(m => ({ default: m.TaskHistoryDetailModal })));
const LivestreamBannerPopup = lazy(() => import('./components/common/LivestreamBannerPopup').then(m => ({ default: m.LivestreamBannerPopup })));
const RecentUserJoinNotification = lazy(() => import('./components/common/RecentUserJoinNotification').then(m => ({ default: m.RecentUserJoinNotification })));
import { ZaloCommunityFloatingButton } from './components/common/ZaloCommunityFloatingButton';
import { AntiFraudMarqueeTicker } from './components/common/AntiFraudMarqueeTicker';
import { VietnameseLegalPolicyModal } from './components/modals/VietnameseLegalPolicyModal';
const OnboardingTourGuide = lazy(() => import('./components/common/OnboardingTourGuide').then(m => ({ default: m.OnboardingTourGuide })));

import { CheckCircle2, ArrowLeft } from 'lucide-react';

const ScreenFallback = () => (
  <div className="w-full min-h-[55vh] flex flex-col items-center justify-center gap-3 text-slate-400">
    <div className="w-9 h-9 rounded-full border-2 border-rose-500/30 border-t-rose-500 animate-spin" />
    <span className="text-xs font-mono">Đang tải giao diện mượt mà...</span>
  </div>
);

class ScreenErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Screen Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 my-6 mx-auto max-w-xl text-center bg-slate-900/90 border border-rose-500/40 rounded-3xl space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-2xl">
            ⚠️
          </div>
          <h3 className="text-lg font-black text-white">Đã xảy ra sự cố khi tải trang</h3>
          <p className="text-xs text-slate-400">
            Hệ thống đã ghi nhận lỗi. Vui lòng tải lại trang hoặc bấm quay về Trang Chủ.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onReset();
              }}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-lg cursor-pointer"
            >
              Về Trang Chủ
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer"
            >
              Tải Lại Ứng Dụng
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const getScreenFromUrl = (): ScreenId => {
  try {
    if (typeof window === 'undefined') return 'home';
    const params = new URLSearchParams(window.location.search);
    const tabParam = (params.get('tab') || params.get('screen') || '').trim();
    if (tabParam && tabParam in SCREEN_LOADERS) {
      return tabParam as ScreenId;
    }
    const pathSeg = window.location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
    if (pathSeg && pathSeg in SCREEN_LOADERS) {
      return pathSeg as ScreenId;
    }
  } catch {
    // ignore URL parse error
  }
  return 'home';
};

function AppContent() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>(() => getScreenFromUrl());
  // Giữ ấm tối đa 3 tab vừa mở (LRU Keep-Alive) -> Chuyển tab qua lại 0ms tức thì, không đứng hình & tiết kiệm RAM tối đa!
  const [warmScreens, setWarmScreens] = useState<ScreenId[]>(() => [getScreenFromUrl()]);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [showLandingDirectly, setShowLandingDirectly] = useState(false);

  const navigateToScreen = useCallback((scr: ScreenId, options?: { replace?: boolean; skipHistory?: boolean }) => {
    preloadScreen(scr);
    startTransition(() => {
      setCurrentScreen(scr);
      setWarmScreens(prev => {
        // Không giữ Admin quá nặng trong cache ngầm khi thoát ra để giải phóng RAM tức thì
        const filtered = prev.filter(s => s !== scr && s !== 'admin');
        const next = [...filtered, scr];
        return next.length > 3 ? next.slice(next.length - 3) : next;
      });
    });
    if (!options?.skipHistory && typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (scr === 'home') {
          url.searchParams.delete('tab');
          url.searchParams.delete('screen');
        } else {
          url.searchParams.set('tab', scr);
          url.searchParams.delete('screen');
        }
        const nextUrl = `${url.pathname}${url.search}${url.hash}`;
        if (options?.replace) {
          window.history.replaceState({ screen: scr }, '', nextUrl);
        } else if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
          window.history.pushState({ screen: scr }, '', nextUrl);
        }
      } catch {
        // ignore history error
      }
    }
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = 0;
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const targetScreen = getScreenFromUrl();
      navigateToScreen(targetScreen, { skipHistory: true });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [navigateToScreen]);

  const { 
    user,
    toastMessage, 
    showToast,
    deposit, 
    isDepositOpen, 
    closeDeposit, 
    openDeposit,
    openWithdraw,
    openPolicy,
    isAuthenticated,
    isKycModalOpen,
    closeKycModal,
    fireworksData,
    isFireworksOpen,
    closeFireworks,
    isSepayModalOpen,
    sepayCheckoutItem,
    closeSepayModal,
    buySoftwareApp,
    purchaseServicePackage,
    createEscrowBooking,
    isPwaModalOpen,
    closePwaModal,
    isFraudAppealModalOpen,
    closeFraudAppealModal,
    fraudAppealTargetTask,
    selectedTaskDetail,
    isTaskDetailModalOpen,
    closeTaskDetail,
    isAuthModalOpen,
    isRunnerOpen,
    isFeedRunnerOpen,
    isLiveRunnerOpen,
    isBuyerPortalOpen,
    isLuckyWheelOpen,
    isConnectOpen,
    isWithdrawOpen,
    isPolicyOpen,
    isBookingModalOpen,
    isSubmitDemoModalOpen,
    isShareModalOpen,
    isMarqueeBoostModalOpen,
    isMarqueeHistoryModalOpen,
    isGrowthPackagesHidden,
    isKocEscrowKycHidden,
    isAppMarketplaceHidden,
    isAppDaVuTruHidden,
    unlockPremiumAppsForCurrentUser,
    unlockMultiversePlanForCurrentUser
  } = useTikTokApp();

  // Ref tới phần tử nội dung cuộn chính
  const mainContentRef = React.useRef<HTMLElement>(null);
  const [isDashboardLegalModalOpen, setIsDashboardLegalModalOpen] = useState(false);

  useEffect(() => {
    const handleOpenLegal = () => setIsDashboardLegalModalOpen(true);
    window.addEventListener('ava:open-legal-policy', handleOpenLegal);
    return () => window.removeEventListener('ava:open-legal-policy', handleOpenLegal);
  }, []);

  // Xử lý cuộn chuột mượt mà tại BẤT KỲ VỊ TRÍ NÀO trên màn hình máy tính (Header, Sidebar, Lề, Nền, Khung viền, Landing Page)
  useEffect(() => {
    const handleGlobalWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Nếu đang hover bên trong một modal / dialog popup đang mở thì để modal tự cuộn
      const activeModal = target.closest('[role="dialog"], .modal-scroll-container, .sepay-modal-scroll');
      if (activeModal) {
        return;
      }

      // Nếu đang ở Dashboard App thì cuộn mainContentRef
      if (mainContentRef.current) {
        if (!mainContentRef.current.contains(target)) {
          mainContentRef.current.scrollTop += e.deltaY;
        }
      }
    };

    window.addEventListener('wheel', handleGlobalWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleGlobalWheel);
  }, []);

  // Sync dark theme
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Nạp ngầm 5 tab cốt lõi trong lúc CPU rảnh ngay khi vào app -> Chuyển tab 0ms!
  useEffect(() => {
    if (isAuthenticated) {
      preloadCoreScreensIdle();
    }
  }, [isAuthenticated]);

  // Admin routing check: if admin logs in, show Admin screen directly; if non-admin tries to view admin, redirect to home
  useEffect(() => {
    if (isAuthenticated && user?.email === 'quocthiencr90@gmail.com') {
      navigateToScreen('admin');
    } else if (currentScreen === 'admin' && user?.email !== 'quocthiencr90@gmail.com') {
      navigateToScreen('home');
    }
  }, [isAuthenticated, user?.email, navigateToScreen]);

  // Tự động điều hướng về Trang Chủ nếu tab hiện tại đang bị Admin ẩn
  useEffect(() => {
    if (isGrowthPackagesHidden && (currentScreen === 'marketplace' || currentScreen === 'analytics')) {
      navigateToScreen('home');
    } else if (isAppMarketplaceHidden && currentScreen === 'app_marketplace') {
      navigateToScreen('home');
    } else if (isAppDaVuTruHidden && currentScreen === 'app_da_vu_tru') {
      navigateToScreen('home');
    } else if (isKocEscrowKycHidden && currentScreen === 'booking_escrow') {
      navigateToScreen('home');
    }
  }, [isGrowthPackagesHidden, isAppMarketplaceHidden, isAppDaVuTruHidden, isKocEscrowKycHidden, currentScreen, navigateToScreen]);

  // Check SePay Payment return query params (?payment=success / ?payment=cancel)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      showToast('🎉 Giao dịch SePay thành công! Hệ thống đã ghi nhận thanh toán của bạn.');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('payment') === 'cancel') {
      showToast('ℹ️ Bạn đã hủy giao dịch thanh toán.');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleDepositSuccess = (amountVND: number, method: string, _referenceId?: string, bonusCoins?: number) => {
    if (!Number.isFinite(amountVND) || amountVND <= 0) return;
    deposit(amountVND, method, bonusCoins || 0);
  };

  const handleSepaySuccess = (item: SepayCheckoutItem, referenceId: string) => {
    if (item.category === 'topup_xu') {
      const coinsToAdd = item.amountVnd;
      const bonusCross = Math.max(0, (item.xuEquivalent || item.amountVnd) - item.amountVnd);
      deposit(coinsToAdd, `SePay VietQR 24/7 (Techcombank) - ${referenceId}`, bonusCross);
      showToast(`🎉 Nạp thành công +${coinsToAdd.toLocaleString()} Xu qua cổng SePay VietQR (Techcombank)!`);
    } else if (item.category === 'software_app') {
      if (Array.isArray(item.metadata?.premiumAppIds) && item.metadata.premiumAppIds.length > 0) {
        unlockPremiumAppsForCurrentUser(item.metadata.premiumAppIds, item.title, item.amountVnd, `SePay VietQR (${referenceId})`);
      } else if (item.metadata?.multiversePlanId) {
        unlockMultiversePlanForCurrentUser(item.metadata.multiversePlanId, item.title, item.amountVnd, `SePay VietQR (${referenceId})`);
      } else if (item.metadata?.appId) {
        // Đã thanh toán tiền thật qua SePay -> KHÔNG trừ thêm Xu trong ví người dùng!
        buySoftwareApp(item.metadata.appId, 'sepay');
        showToast(`🎉 Thanh toán SePay thành công! Đã cấp bản quyền phần mềm "${item.title}".`);
      }
    } else if (item.category === 'growth_package') {
      if (item.metadata?.pkg) {
        purchaseServicePackage(item.metadata.pkg, item.metadata.targetUrl || '@kenh_tiktok', item.metadata.instructions, 'sepay');
      }
      showToast(`🎉 Thanh toán SePay thành công! Gói "${item.title}" đã kích hoạt vào hàng đợi xử lý.`);
    } else if (item.category === 'escrow_deposit') {
      // Tạo hợp đồng ký quỹ Escrow THẬT ngay sau khi SePay xác nhận tiền cọc (không trừ Xu)
      const meta = item.metadata || {};
      createEscrowBooking(
        {
          clientName: meta.clientName || user.name || 'Chủ nhãn hàng',
          clientAvatar: user.avatar,
          kocName: meta.kocName || 'KOC Đối Tác',
          kocHandle: meta.kocHandle || '@koc_partner',
          kocAvatar: meta.kocAvatar || 'https://ui-avatars.com/api/?name=KOC&background=7c3aed&color=fff',
          title: meta.title || item.title,
          category: meta.category || 'review_video',
          totalEscrowAmount: `${item.amountVnd.toLocaleString()}đ`,
          videoQuantity: Number(meta.videoQuantity) || 1,
          pricePerVideo: meta.pricePerVideo || `${item.amountVnd.toLocaleString()}đ`,
          productName: meta.productName || item.title,
          requirements: meta.requirements || 'Ký quỹ thanh toán qua SePay VietQR',
          deadlineDays: Number(meta.deadlineDays) || 7
        },
        'sepay'
      );
      showToast(`🛡️ Ký quỹ SePay thành công! Hợp đồng & tiền cọc ${item.amountVnd.toLocaleString()}đ đã khóa an toàn vào Smart Vault.`);
    }
  };

  // If NOT authenticated, show the TikTok Pro Landing Page outside
  if (!isAuthenticated || showLandingDirectly) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-100 font-sans overflow-x-hidden">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[99999] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-black/95 border border-rose-500/80 shadow-2xl shadow-rose-500/40 text-white text-xs font-mono animate-in slide-in-from-top-4 duration-200 max-w-md pointer-events-none">
            <CheckCircle2 className="h-4 w-4 text-rose-500 shrink-0" />
            <span className="leading-snug">{toastMessage}</span>
          </div>
        )}

        {/* Back to App button if user is already logged in but viewing Landing */}
        {isAuthenticated && showLandingDirectly && (
          <div className="fixed top-20 left-4 z-50">
            <button
              onClick={() => setShowLandingDirectly(false)}
              className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-xl flex items-center gap-2"
            >
              ← Quay Lại Bảng Điều Khiển
            </button>
          </div>
        )}

        <Suspense fallback={<ScreenFallback />}>
          <LandingPage />
          {isAuthModalOpen && <AuthModal />}
          <RecentUserJoinNotification />
        </Suspense>

        {/* Bottom-Right Floating Zalo Community Button */}
        <ZaloCommunityFloatingButton />
      </div>
    );
  }

  // If AUTHENTICATED: Show Full Dashboard App Inside
  return (
    <div className={`h-screen h-[100dvh] max-w-full flex flex-col font-sans transition-colors overflow-hidden ${
      darkMode ? 'bg-[#07090E] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[99999] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-black/95 border border-rose-500/80 shadow-2xl shadow-rose-500/40 text-white text-xs font-mono animate-in slide-in-from-top-4 duration-200 max-w-md pointer-events-none">
          <CheckCircle2 className="h-4 w-4 text-rose-500 shrink-0" />
          <span className="leading-snug">{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(d => !d)}
        onOpenSearch={() => setIsCommandPaletteOpen(true)}
        onNavigateToProfile={() => navigateToScreen('profile_wallet')}
        onNavigateToAdmin={() => navigateToScreen('admin')}
        onOpenCreateCampaign={() => navigateToScreen('create_campaign')}
        onOpenPolicy={openPolicy}
        onNavigateToLanding={() => setShowLandingDirectly(true)}
        onNavigateToAffiliate={() => navigateToScreen('affiliate')}
        onNavigateToPolicyGuide={() => navigateToScreen('policy_guide')}
      />

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden min-h-0 max-w-full relative">
        {/* Left Sidebar (Desktop) */}
        <Sidebar
          currentScreen={currentScreen}
          onSelectScreen={navigateToScreen}
          darkMode={darkMode}
          onNavigateToLanding={() => setShowLandingDirectly(true)}
        />

        {/* Screen Router */}
        <main ref={mainContentRef} className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 p-2.5 sm:p-6 lg:p-8 pb-32 md:pb-8 space-y-3.5 sm:space-y-6 max-w-full overscroll-y-contain">
          {/* Quick Exit / Back to Home Bar (Hiển thị trên tất cả thiết bị khi đi sâu vào trang con) */}
          {currentScreen !== 'home' && (
            <div className="flex items-center justify-between p-3 px-4 rounded-2xl bg-[#0D111E]/95 border border-rose-500/30 shadow-lg">
              <button
                onClick={() => navigateToScreen('home')}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-200 hover:text-white transition-all active:scale-95 cursor-pointer py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Quay Lại Trang Chủ</span>
              </button>
              {!isGrowthPackagesHidden && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigateToScreen('marketplace')}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-black font-black text-xs font-mono shadow-sm flex items-center gap-1 active:scale-95 transition-transform cursor-pointer"
                  >
                    <span>🔥 MUA GÓI 1+1</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <ScreenErrorBoundary onReset={() => navigateToScreen('home')}>
          <Suspense fallback={<ScreenFallback />}>
            {warmScreens.map((scr) => {
              const isVisible = currentScreen === scr;
              return (
                <div key={scr} className={isVisible ? 'block' : 'hidden'}>
                  {scr === 'home' && (
                    <HomeScreen
                      darkMode={darkMode}
                      onNavigate={navigateToScreen}
                      onOpenDeposit={openDeposit}
                      onOpenWithdraw={openWithdraw}
                      onOpenCreateCampaign={() => navigateToScreen('create_campaign')}
                    />
                  )}
                  {scr === 'business_portal' && (
                    <BusinessPortalScreen darkMode={darkMode} onNavigate={navigateToScreen} />
                  )}
                  {scr === 'app_marketplace' && !isAppMarketplaceHidden && <AppMarketplaceScreen darkMode={darkMode} onNavigate={navigateToScreen} />}
                  {scr === 'app_da_vu_tru' && !isAppDaVuTruHidden && <AppDaVuTruScreen darkMode={darkMode} onNavigate={navigateToScreen} />}
                  {scr === 'booking_escrow' && !isKocEscrowKycHidden && <BookingEscrowScreen />}
                  {scr === 'tasks' && (
                    <TasksScreen
                      darkMode={darkMode}
                      onNavigate={navigateToScreen}
                      onOpenCreateCampaign={() => navigateToScreen('create_campaign')}
                    />
                  )}
                  {scr === 'create_campaign' && (
                    <CreateCampaignScreen darkMode={darkMode} onNavigate={navigateToScreen} />
                  )}
                  {scr === 'marketplace' && !isGrowthPackagesHidden && (
                    <MarketplaceScreen
                      darkMode={darkMode}
                      onOrderService={() => {}}
                      onNavigate={navigateToScreen}
                    />
                  )}
                  {scr === 'analytics' && !isGrowthPackagesHidden && <AnalyticsScreen darkMode={darkMode} onNavigate={navigateToScreen} />}
                  {scr === 'tokenomics' && <TokenomicsScreen darkMode={darkMode} onNavigate={navigateToScreen} />}
                  {scr === 'affiliate' && (
                    <AffiliateScreen
                      darkMode={darkMode}
                      onOpenWithdraw={openWithdraw}
                      onNavigate={navigateToScreen}
                    />
                  )}
                  {scr === 'community' && <CommunityScreen darkMode={darkMode} />}
                  {scr === 'profile_wallet' && <ProfileWalletScreen darkMode={darkMode} onNavigate={navigateToScreen} />}
                  {scr === 'admin' && (
                    user.email === 'quocthiencr90@gmail.com' ? (
                      <AdminScreen darkMode={darkMode} />
                    ) : (
                      <HomeScreen
                        darkMode={darkMode}
                        onNavigate={navigateToScreen}
                        onOpenDeposit={openDeposit}
                        onOpenWithdraw={openWithdraw}
                        onOpenCreateCampaign={() => navigateToScreen('create_campaign')}
                      />
                    )
                  )}
                  {scr === 'policy_guide' && <PolicyGuideScreen darkMode={darkMode} />}
                </div>
              );
            })}
          </Suspense>
          </ScreenErrorBoundary>
        </main>
      </div>

      {/* THANH CHỮ CẢNH BÁO BẢO MẬT & CHẾ TÀI PHÁP CHẾ (CHỈ HIỂN THỊ DESKTOP ĐỂ KHÔNG CHE MOBILE) */}
      <AntiFraudMarqueeTicker className="hidden md:block" onOpenLegalModal={() => setIsDashboardLegalModalOpen(true)} />

      {/* Mobile Bottom Navigation Bar (Phone First) */}
      <MobileNav
        currentScreen={currentScreen}
        onSelectScreen={navigateToScreen}
      />

      {/* Interactive Modals (Chỉ mount vào DOM khi đang mở — tăng tốc giao diện gấp nhiều lần!) */}
      <Suspense fallback={null}>
        {isRunnerOpen && <TikTokTaskRunnerModal />}
        {isFeedRunnerOpen && <TikTokFeedRunnerModal />}
        {isLiveRunnerOpen && <LivestreamRunnerModal />}
        {isBuyerPortalOpen && <BuyerLiveManagerModal />}
        {isLuckyWheelOpen && <LuckyWheelModal />}
        {isConnectOpen && <TikTokConnectModal />}
        {isWithdrawOpen && !isGrowthPackagesHidden && <BankWithdrawModal />}
        {isKycModalOpen && <KycVerificationModal isOpen={isKycModalOpen} onClose={closeKycModal} />}
        {isPolicyOpen && <PolicyGuideModal />}
        {isBookingModalOpen && !isKocEscrowKycHidden && <CreateBookingModal />}
        {isSubmitDemoModalOpen && !isKocEscrowKycHidden && <SubmitDemoModal />}
        {isShareModalOpen && <ShareVideoModal />}
        {isMarqueeBoostModalOpen && <MarqueeBoostModal />}
        {isMarqueeHistoryModalOpen && <MarqueeHistoryModal />}
        {isAuthModalOpen && <AuthModal />}
        {isFireworksOpen && (
          <FireworksCongratulationModal
            data={fireworksData}
            isOpen={isFireworksOpen}
            onClose={closeFireworks}
          />
        )}
        {isPwaModalOpen && (
          <PwaInstallGuideModal
            isOpen={isPwaModalOpen}
            onClose={closePwaModal}
          />
        )}
        {isFraudAppealModalOpen && (
          <FraudAppealModal
            isOpen={isFraudAppealModalOpen}
            onClose={closeFraudAppealModal}
            targetTask={fraudAppealTargetTask}
          />
        )}
        {isTaskDetailModalOpen && (
          <TaskHistoryDetailModal
            isOpen={isTaskDetailModalOpen}
            onClose={closeTaskDetail}
            item={selectedTaskDetail}
          />
        )}
        <LivestreamBannerPopup />

        {/* Global Command Palette (Ctrl + K) */}
        {isCommandPaletteOpen && (
          <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            onNavigate={(screen) => {
              navigateToScreen(screen);
              setIsCommandPaletteOpen(false);
            }}
          />
        )}

        {/* SePay VietQR Deposit Modal */}
        {isDepositOpen && !isGrowthPackagesHidden && (
          <PaymentModal
            isOpen={isDepositOpen}
            onClose={closeDeposit}
            onDepositSuccess={handleDepositSuccess}
            onNavigate={navigateToScreen}
          />
        )}

        {/* SePay Universal Checkout Modal */}
        {isSepayModalOpen && (!isGrowthPackagesHidden || sepayCheckoutItem?.category === 'software_app') && (
          <SepayUniversalCheckoutModal
            isOpen={isSepayModalOpen}
            item={sepayCheckoutItem}
            onClose={closeSepayModal}
            onSuccess={handleSepaySuccess}
            onNavigate={navigateToScreen}
          />
        )}

        {/* Bottom-Left Floating User Join Notification */}
        <RecentUserJoinNotification />

        {/* New User Onboarding Tour Guide */}
        <OnboardingTourGuide onNavigate={navigateToScreen} />
      </Suspense>

      {/* Bottom-Right Floating Zalo Community Button */}
      <ZaloCommunityFloatingButton />

      {/* Toàn văn 9 Chính Sách Pháp Lý (Mở trực tiếp từ bất kỳ trang nào trong Dashboard) */}
      <VietnameseLegalPolicyModal
        isOpen={isDashboardLegalModalOpen}
        onClose={() => setIsDashboardLegalModalOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <TikTokAppProvider>
      <AppContent />
    </TikTokAppProvider>
  );
}
