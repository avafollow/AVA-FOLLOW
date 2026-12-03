import React, { useState, useMemo, useEffect } from 'react';
import { 
  Rocket, 
  Sparkles, 
  Video, 
  ShoppingCart, 
  FileText, 
  Check, 
  Star, 
  ArrowRight, 
  X, 
  ShieldCheck, 
  Crown,
  Search,
  Filter,
  ArrowLeft,
  CheckCircle2,
  Play,
  Gamepad2,
  GraduationCap,
  Briefcase,
  Layers,
  Flame,
  Volume2,
  Lock,
  Unlock,
  Youtube,
  Link2,
  BookOpen,
  QrCode,
  Copy,
  Smartphone,
  Film,
  Clock,
  Plus,
  Trash2,
  CreditCard
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { MARKETPLACE_APPS, MarketplaceAppItem } from '../../data/appMarketplaceData';
import { Futuristic3DStyles, NeonCircuitHub } from '../common/NeonCircuitEffects';
import { AppExhibition3DCorridor } from '../common/AppExhibition3DCorridor';
import { getUniversalVideoThumbnail, handleVideoThumbnailError } from '../../utils/videoThumbnails';

const generateUniqueOrderCode = (): string => {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `AVAAPP${rand}`;
};

const formatFastVideoUrl = (rawUrl: string, autoPlay = true): string => {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();

  // YouTube Links
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
    let videoId = '';
    const embedMatch = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);

    if (embedMatch) videoId = embedMatch[1];
    else if (shortMatch) videoId = shortMatch[1];
    else if (watchMatch) videoId = watchMatch[1];
    else if (shortsMatch) videoId = shortsMatch[1];

    if (videoId) {
      const apParam = autoPlay ? 'autoplay=1&mute=0&' : '';
      return `https://www.youtube.com/embed/${videoId}?${apParam}rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
    }
  }

  // Google Drive Links
  if (trimmed.includes('drive.google.com/file/d/')) {
    const idMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (idMatch) {
      return `https://drive.google.com/file/d/${idMatch[1]}/preview?autoplay=1`;
    }
  }

  return trimmed;
};

const toYoutubeEmbedUrl = (url: string): string => {
  return formatFastVideoUrl(url, true);
};

const prewarmVideoUrl = (url: string) => {
  if (!url || typeof document === 'undefined') return;
  try {
    const fastUrl = formatFastVideoUrl(url, true);
    const safeKey = fastUrl.replace(/[^a-zA-Z0-9]/g, '').slice(-16);
    const linkId = `prewarm-${safeKey}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = fastUrl;
      document.head.appendChild(link);
    }
  } catch {
    // ignore
  }
};

export const AppMarketplaceScreen: React.FC<{ darkMode?: boolean; onNavigate?: (screen: any) => void }> = ({ onNavigate }) => {
  const {
    user,
    hiddenPremiumAppIds,
    unlockPremiumAppsForCurrentUser,
    openSepayModal,
    showToast
  } = useTikTokApp();
  const navigateToScreen = (scr: any) => { if (onNavigate) onNavigate(scr); };
  const visibleCatalogApps = useMemo(
    () => MARKETPLACE_APPS.filter(a => !hiddenPremiumAppIds.includes(a.id)),
    [hiddenPremiumAppIds]
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất Cả');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'popular' | 'price_low' | 'price_high' | 'rating'>('popular');
  const [activeModalApp, setActiveModalApp] = useState<MarketplaceAppItem | null>(null);
  const [modalActiveTab, setModalActiveTab] = useState<'sample_video' | 'tutorial_video' | 'article' | 'features'>('sample_video');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isConfirmingSepay, setIsConfirmingSepay] = useState<boolean>(false);

  // Quản lý video mẫu và popup modal xem video 9:16
  const [selectedSampleIndex, setSelectedSampleIndex] = useState<number>(0);
  const [quickSampleModalApp, setQuickSampleModalApp] = useState<MarketplaceAppItem | null>(null);
  const [modalSampleIndex, setModalSampleIndex] = useState<number>(0);

  // Trạng thái nạp video siêu tốc (Instant Loading Feedback)
  const [isPlayingSample, setIsPlayingSample] = useState<boolean>(false);
  const [isPlayingTutorial, setIsPlayingTutorial] = useState<boolean>(false);
  const [isPlayingQuickSample, setIsPlayingQuickSample] = useState<boolean>(false);
  const [isSampleVideoLoading, setIsSampleVideoLoading] = useState<boolean>(true);
  const [isTutorialVideoLoading, setIsTutorialVideoLoading] = useState<boolean>(true);
  const [isQuickVideoLoading, setIsQuickVideoLoading] = useState<boolean>(true);
  const [isSampleFrameLoaded, setIsSampleFrameLoaded] = useState<boolean>(false);
  const [isTutorialFrameLoaded, setIsTutorialFrameLoaded] = useState<boolean>(false);
  const [isQuickFrameLoaded, setIsQuickFrameLoaded] = useState<boolean>(false);

  useEffect(() => {
    setIsPlayingQuickSample(false);
    setIsQuickFrameLoaded(false);
    setIsQuickVideoLoading(true);
  }, [quickSampleModalApp?.id]);

  // Cuộn ngay xuống video hướng dẫn khi bấm nút xem HDSD
  useEffect(() => {
    if (activeModalApp && modalActiveTab === 'tutorial_video') {
      const timer = setTimeout(() => {
        const tutEl = document.getElementById('tutorial-video-container');
        if (tutEl) {
          tutEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [activeModalApp, modalActiveTab]);

  // Yêu cầu nhập Thông tin App và Gmail của khách hàng khi thanh toán
  const [buyerAppInfo, setBuyerAppInfo] = useState<string>('');
  const [buyerGmail, setBuyerGmail] = useState<string>(() => user?.email || '');
  const [directOrderCode, setDirectOrderCode] = useState<string>(() => generateUniqueOrderCode());
  const [directOpenedAt, setDirectOpenedAt] = useState<number>(() => Date.now());
  const [showDirectZaloBill, setShowDirectZaloBill] = useState<boolean>(false);

  // Giỏ hàng đồng bộ toàn trang
  const [cartIds, setCartIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('thienvua_shopping_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  useEffect(() => {
    const syncCartExternal = () => {
      try {
        const saved = localStorage.getItem('thienvua_shopping_cart');
        if (saved) {
          const parsed = JSON.parse(saved);
          setCartIds((prev) => (JSON.stringify(prev) === JSON.stringify(parsed) ? prev : parsed));
        }
      } catch {}
    };
    window.addEventListener('thienvua_cart_updated', syncCartExternal);
    return () => window.removeEventListener('thienvua_cart_updated', syncCartExternal);
  }, []);

  const updateCartAndSync = (nextIds: string[]) => {
    setCartIds(nextIds);
    try {
      localStorage.setItem('thienvua_shopping_cart', JSON.stringify(nextIds));
      window.dispatchEvent(new CustomEvent('thienvua_cart_updated', { detail: { cartIds: nextIds } }));
    } catch {}
  };

  const handleToggleCartItem = (app: MarketplaceAppItem) => {
    const exists = cartIds.includes(app.id);
    const next = exists ? cartIds.filter((id) => id !== app.id) : [...cartIds, app.id];
    updateCartAndSync(next);
    if (!exists) setIsCartOpen(true);
  };

  const cartItemsList = visibleCatalogApps.filter((a) => cartIds.includes(a.id));
  const cartTotalAmount = cartItemsList.reduce((s, a) => s + a.price, 0);
  const cartTotalOriginal = cartItemsList.reduce((s, a) => s + a.originalPrice, 0);

  const handleCheckoutCartApps = () => {
    if (cartItemsList.length === 0) return;
    const combinedTitle =
      cartItemsList.length === 1
        ? cartItemsList[0].name
        : `Giỏ Hàng ${cartItemsList.length} Siêu App (${cartItemsList
            .map((i) => i.name.replace('App ', '').split('–')[0].trim())
            .join(', ')})`;
    setIsCartOpen(false);
    openSepayModal({
      id: generateUniqueOrderCode(),
      title: combinedTitle,
      category: 'software_app',
      amountVnd: cartTotalAmount,
      xuEquivalent: cartTotalAmount,
      badge: 'GIỎ HÀNG APP CAO CẤP',
      metadata: {
        premiumAppIds: cartItemsList.map(i => i.id)
      }
    });
  };

  useEffect(() => {
    if (user?.email && !buyerGmail) {
      setBuyerGmail(user.email);
    }
  }, [user?.email]);

  // Track purchased apps & custom YouTube links in localStorage + user profile
  const [purchasedAppIds, setPurchasedAppIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('thienvua_purchased_apps');
      const localList: string[] = raw ? JSON.parse(raw) : [];
      return Array.from(new Set([...localList, ...(user?.purchasedPremiumAppIds || [])]));
    } catch {
      return user?.purchasedPremiumAppIds || [];
    }
  });

  const [customYoutubeLinks, setCustomYoutubeLinks] = useState<Record<string, { sample?: string; tutorial?: string }>>(() => {
    try {
      const raw = localStorage.getItem('thienvua_app_youtube_links');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [editingLinkType, setEditingLinkType] = useState<'sample' | 'tutorial' | null>(null);
  const [tempYoutubeInput, setTempYoutubeInput] = useState<string>('');

  useEffect(() => {
    const syncPurchases = () => {
      try {
        const raw = localStorage.getItem('thienvua_purchased_apps');
        const localList: string[] = raw ? JSON.parse(raw) : [];
        setPurchasedAppIds(Array.from(new Set([...localList, ...(user?.purchasedPremiumAppIds || [])])));
      } catch {
        setPurchasedAppIds(user?.purchasedPremiumAppIds || []);
      }
    };
    syncPurchases();
    window.addEventListener('thienvua_app_purchased', syncPurchases);
    return () => window.removeEventListener('thienvua_app_purchased', syncPurchases);
  }, [user?.email, user?.purchasedPremiumAppIds]);

  const isAppUnlocked = (appId: string): boolean => {
    if (user?.isAdmin) return true;
    if (user?.multiverseVipTier === 'super_vip') return true;
    const emailLower = (user?.email || '').trim().toLowerCase();
    if (emailLower === 'quocthiencr@gmail.com' || emailLower === 'quocthiencr90@gmail.com') {
      return true;
    }
    return purchasedAppIds.includes(appId) || (user?.purchasedPremiumAppIds || []).includes(appId);
  };

  const getSampleUrl = (app: MarketplaceAppItem, index = 0): string => {
    let raw = '';
    if (app.sampleVideos && app.sampleVideos.length > 0) {
      const idx = Math.min(Math.max(0, index), app.sampleVideos.length - 1);
      raw = app.sampleVideos[idx].previewUrl;
    } else if (customYoutubeLinks[app.id]?.sample) {
      raw = customYoutubeLinks[app.id].sample!;
    } else {
      raw = app.sampleYoutubeUrl || 'https://drive.google.com/file/d/1gJ8QcImxgMkkwjE-hNJ1rX-wka8DBS_y/preview';
    }
    return formatFastVideoUrl(raw, true);
  };

  const getTutorialUrl = (app: MarketplaceAppItem): string => {
    const raw = customYoutubeLinks[app.id]?.tutorial || app.tutorialYoutubeUrl || 'https://www.youtube.com/embed/svK6jsZXUa4';
    return formatFastVideoUrl(raw, true);
  };

  const saveCustomYoutubeLink = (appId: string, type: 'sample' | 'tutorial', url: string) => {
    const embed = toYoutubeEmbedUrl(url);
    const updated = {
      ...customYoutubeLinks,
      [appId]: {
        ...(customYoutubeLinks[appId] || {}),
        [type]: embed,
      },
    };
    setCustomYoutubeLinks(updated);
    try {
      localStorage.setItem('thienvua_app_youtube_links', JSON.stringify(updated));
    } catch {
      // ignore
    }
    setEditingLinkType(null);
    setTempYoutubeInput('');
  };

  const categories: string[] = [
    'Tất Cả', 
    'App Phim', 
    'App Trò Chơi', 
    'App Giáo Viên', 
    'App Chủ Doanh Nghiệp', 
    'App Dịch Vụ', 
    'App Bán Hàng'
  ];

  const filteredApps = useMemo(() => {
    let result = [...visibleCatalogApps];

    if (selectedCategory !== 'Tất Cả') {
      result = result.filter(app => app.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(app => 
        app.name.toLowerCase().includes(q) || 
        app.description.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.tags.some(t => t.toLowerCase().includes(q))
      );
    }

    const getAppPriorityScore = (app: MarketplaceAppItem) => {
      // Ưu tiên hiển thị trên đầu theo đúng yêu cầu:
      if (app.id === 'app-vua-dau-bep') return 1000;
      if (app.id === 'app-gia-dinh-hanh-phuc') return 950;
      if (app.id === 'app-bat-dong-san') return 900;
      if (app.id === 'app-dao-dien-trieu-do') return 850;
      if (app.id === 'app-me-chong-nang-dau') return 800;
      if (app.id === 'app-meo-vat-cuoc-song') return 750;
      if (app.id === 'app-ban-hang-cau-chuyen') return 700;
      if (app.id === 'app-giao-duc-ai') return 650;

      const hasSample = (app.sampleVideos && app.sampleVideos.length > 0) || Boolean(app.sampleYoutubeUrl);
      const hasTutorial = Boolean(app.tutorialYoutubeUrl);
      if (hasSample && hasTutorial) return 500;
      if (hasSample || hasTutorial) return 400;
      return 100;
    };

    if (sortBy === 'popular') {
      result.sort((a, b) => {
        const scoreDiff = getAppPriorityScore(b) - getAppPriorityScore(a);
        if (scoreDiff !== 0) return scoreDiff;
        return b.salesCount - a.salesCount;
      });
    } else if (sortBy === 'price_low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_high') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    }

    return result;
  }, [selectedCategory, searchQuery, sortBy]);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'App Phim': return <Video className="w-4 h-4 text-rose-400" />;
      case 'App Trò Chơi': return <Gamepad2 className="w-4 h-4 text-emerald-400" />;
      case 'App Giáo Viên': return <GraduationCap className="w-4 h-4 text-amber-400" />;
      case 'App Chủ Doanh Nghiệp': return <Briefcase className="w-4 h-4 text-blue-400" />;
      case 'App Dịch Vụ': return <Sparkles className="w-4 h-4 text-teal-400" />;
      case 'App Bán Hàng': return <ShoppingCart className="w-4 h-4 text-purple-400" />;
      default: return <Layers className="w-4 h-4 text-cyan-400" />;
    }
  };

  // KHI BẤM VÀO MUA APP SẼ HIỂN THỊ TRANG THANH TOÁN SEPAY CỦA ĐÚNG APP ĐÓ
  const handleBuyApp = (app: MarketplaceAppItem) => {
    setBuyerAppInfo(app.name);
    setActiveModalApp(app);
    openSepayModal({
      id: generateUniqueOrderCode(),
      title: app.name,
      category: 'software_app',
      amountVnd: app.price,
      xuEquivalent: app.price,
      badge: app.badge || 'APP CAO CẤP',
      metadata: {
        premiumAppIds: [app.id]
      }
    });
  };

  const openAppDetails = (
    app: MarketplaceAppItem,
    tab: 'sample_video' | 'tutorial_video' | 'article' | 'features' = 'sample_video',
    sampleIdx = 0
  ) => {
    const nextCode = generateUniqueOrderCode();
    setDirectOrderCode(nextCode);
    setDirectOpenedAt(Date.now());
    setShowDirectZaloBill(false);
    setIsSampleVideoLoading(true);
    setIsTutorialVideoLoading(true);
    setIsSampleFrameLoaded(false);
    setIsTutorialFrameLoaded(false);
    setIsPlayingSample(false);
    setIsPlayingTutorial(false);
    setActiveModalApp(app);
    setSelectedSampleIndex(sampleIdx);
    setBuyerAppInfo(app.name);
    setModalActiveTab(tab);
    setEditingLinkType(null);

    setTimeout(() => {
      if (tab === 'tutorial_video') {
        const tutEl = document.getElementById('tutorial-video-container');
        if (tutEl) {
          tutEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }
      const el = document.getElementById('app-cao-cap-top-showcase');
      if (el) {
        const yOffset = -70;
        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }, 120);
  };

  // Tự động xác nhận thanh toán SePay theo thời gian thực khi mở QR trên Kho Siêu App Cao Cấp
  useEffect(() => {
    if (!activeModalApp || !directOrderCode) return;
    if (isAppUnlocked(activeModalApp.id)) return;
    const cleanEmail = (buyerGmail || user?.email || '').trim().toLowerCase();
    let unlocked = false;

    const triggerAutoUnlock = async () => {
      if (unlocked) return;
      unlocked = true;
      try {
        unlockPremiumAppsForCurrentUser(
          [activeModalApp.id],
          activeModalApp.name,
          activeModalApp.price,
          'VietQR SePay Tự Động 24/7'
        );
        const updated = Array.from(new Set([...purchasedAppIds, activeModalApp.id, activeModalApp.name]));
        setPurchasedAppIds(updated);
        try { localStorage.setItem('thienvua_purchased_apps', JSON.stringify(updated)); } catch {}
        window.dispatchEvent(new CustomEvent('thienvua_app_purchased', { detail: { appId: activeModalApp.id } }));
        setModalActiveTab('tutorial_video');
        showToast(`🎉 SePay đã tự động xác nhận chuyển khoản cho "${activeModalApp.name}"!`);
      } catch {}
    };

    const poll = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/sepay-check?orderCode=${encodeURIComponent(directOrderCode)}&email=${encodeURIComponent(cleanEmail)}&since=${directOpenedAt}`
        );
        const data = await res.json();
        if (data && data.paid) {
          void triggerAutoUnlock();
        }
      } catch {}
    }, 4000);

    return () => {
      clearInterval(poll);
    };
  }, [activeModalApp?.id, directOrderCode, directOpenedAt, buyerGmail, user?.email, purchasedAppIds]);

  const handleConfirmDirectSepayApp = async (app: MarketplaceAppItem) => {
    if (!buyerGmail.trim() || !buyerGmail.includes('@')) {
      showToast('⚠️ Vui lòng nhập đầy đủ địa chỉ Gmail của bạn trước khi xác nhận thanh toán!');
      return;
    }
    setIsConfirmingSepay(true);
    const cleanEmail = buyerGmail.trim().toLowerCase();

    try {
      const checkRes = await fetch(
        `/api/sepay-check?orderCode=${encodeURIComponent(directOrderCode)}&email=${encodeURIComponent(cleanEmail)}&since=${directOpenedAt}`
      );
      const checkData = await checkRes.json();
      if (checkData && checkData.paid) {
        unlockPremiumAppsForCurrentUser([app.id], app.name, app.price, 'VietQR SePay Tự Động 24/7');
        const updated = Array.from(new Set([...purchasedAppIds, app.id, app.name]));
        setPurchasedAppIds(updated);
        try { localStorage.setItem('thienvua_purchased_apps', JSON.stringify(updated)); } catch {}
        window.dispatchEvent(new CustomEvent('thienvua_app_purchased', { detail: { appId: app.id } }));
        setModalActiveTab('tutorial_video');
        setIsConfirmingSepay(false);
        showToast(`🎉 SePay đã xác nhận thanh toán thành công cho "${app.name}"!`);
        return;
      }
    } catch {}

    setIsConfirmingSepay(false);
    setShowDirectZaloBill(true);
  };

  const copyToClip = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#070B18] text-[#F4F7FF] font-sans selection:bg-[#00C8FF] selection:text-[#070B18] pb-24">
      <Futuristic3DStyles />
      
      {/* Top Banner Navigation Row */}
      {/* TOP NAVIGATION ROW */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => {
            navigateToScreen('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center space-x-2 text-xs font-black text-[#00C8FF] hover:text-white bg-[#101A35] hover:bg-[#192852] border border-[#00C8FF]/40 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-md group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Về Trang Chủ Giới Thiệu</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 relative">
          <div className="inline-flex items-center space-x-2 text-xs font-black text-[#FFC857] bg-[#FFC857]/10 border border-[#FFC857]/40 px-3.5 py-1.5 rounded-xl shadow-inner">
            <Crown className="w-4 h-4 text-[#FFC857]" />
            <span>KHO SIÊU APP CAO CẤP • TỰ ĐỘNG SEPAY 24/7</span>
          </div>

          {/* Nút Giỏ Hàng Chờ Thanh Toán đồng bộ Cloud */}
          <button
            type="button"
            onClick={() => setIsCartOpen((prev) => !prev)}
            className="relative inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFC857] to-amber-400 text-[#070B18] font-black text-xs uppercase shadow-lg cursor-pointer hover:brightness-110 active:scale-95 transition-all"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Giỏ Hàng ({cartItemsList.length})</span>
            {cartTotalAmount > 0 && (
              <span className="font-mono bg-[#070B18]/15 px-1.5 py-0.5 rounded text-[11px]">
                {cartTotalAmount.toLocaleString('vi-VN')}đ
              </span>
            )}
          </button>

          {isCartOpen && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl bg-[#0B1226] border-2 border-[#FFC857]/70 shadow-[0_20px_60px_rgba(0,0,0,0.95)] p-4 z-[90] space-y-3 text-left">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-black text-[#FFC857] uppercase flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4" />
                  <span>Giỏ Hàng Của Bạn ({cartItemsList.length} App)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cartItemsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Giỏ hàng đang trống. Bấm nút <strong>"+ Giỏ Hàng"</strong> trên bất kỳ Siêu App nào để lưu vào giỏ và thanh toán gộp qua SePay!
                </p>
              ) : (
                <>
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                    {cartItemsList.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#070B18] border border-white/10"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{item.name}</div>
                          <div className="text-[11px] font-mono font-black text-[#00C8FF]">{item.formattedPrice}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateCartAndSync(cartIds.filter((id) => id !== item.id))}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer shrink-0"
                          title="Xóa khỏi giỏ hàng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-white/10 pt-2.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-bold">Tổng thanh toán ({cartItemsList.length} App):</span>
                      <strong className="text-sm font-mono font-black text-[#FFC857]">
                        {cartTotalAmount.toLocaleString('vi-VN')}đ
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={handleCheckoutCartApps}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00C8FF] via-[#8B5CFF] to-emerald-400 text-[#070B18] font-black text-xs uppercase flex items-center justify-center gap-1.5 shadow-lg cursor-pointer hover:brightness-110"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Thanh Toán Giỏ Hàng Ngay ({cartItemsList.length} App)</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BANNER ĐỈNH CAO: KHO SIÊU APP ĐA NĂNG ĐA LĨNH VỰC THIỆN VUA APP          */}
      {/* ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-4">
        <div className="relative rounded-3xl sm:rounded-[2.5rem] overflow-hidden border-2 border-[#00C8FF]/60 shadow-[0_20px_70px_rgba(0,200,255,0.3)] group bg-[#070B18]">
          <div className="absolute -inset-1 bg-gradient-to-r from-[#00C8FF] via-[#8B5CFF] to-[#FFC857] rounded-[2.6rem] blur-lg opacity-40 group-hover:opacity-80 transition duration-700 pointer-events-none" />
          <div className="relative rounded-3xl sm:rounded-[2.5rem] overflow-hidden">
            <img
              src="/images/banners/banner-app-cao-cap.png"
              alt="Banner Kho Siêu App Đa Năng Đa Lĩnh Vực - Thiện Vua App"
              className="w-full h-auto max-h-[380px] sm:max-h-[460px] object-cover object-center group-hover:scale-[1.02] transition-transform duration-700"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/banners/banner-truyen-nghe.png';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070B18]/70 via-transparent to-transparent pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Hero Header Area */}
      <section className="relative pt-6 pb-4 px-4 sm:px-6 lg:px-8 text-center overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[360px] cyber-grid-3d opacity-35 pointer-events-none" />
        <div className="hidden lg:block absolute -top-20 -right-20 w-80 h-80 rounded-full border-2 border-dashed border-[#00C8FF]/30 animate-gyro-3d pointer-events-none" />
        <div className="hidden lg:block absolute -top-20 -left-20 w-80 h-80 rounded-full border-2 border-dashed border-[#FFC857]/30 animate-gyro-3d pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[350px] bg-gradient-to-r from-[#00C8FF]/15 via-[#8B5CFF]/15 to-[#FFC857]/15 blur-[180px] pointer-events-none rounded-full" />

        <div className="max-w-5xl mx-auto relative z-10 space-y-3">
          <div className="inline-flex items-center space-x-2 bg-[#101A35] border border-[#00C8FF]/50 px-4 py-1.5 rounded-full text-xs font-black text-[#00C8FF] shadow-[0_0_20px_rgba(0,200,255,0.3)] animate-float-3d">
            <Rocket className="w-4 h-4 text-[#FFC857]" />
            <span className="uppercase tracking-wider">CÔNG NGHỆ TẠO VIDEO AI 1 CHẠM • TẠO HÀNG LOẠT • ĐỒNG NHẤT NHÂN VẬT & SẢN PHẨM</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#F4F7FF] tracking-tight">
            KHO SIÊU APP CAO CẤP <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFC857] via-[#00C8FF] to-[#8B5CFF]">
              THIỆN VUA APP
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Mỗi siêu ứng dụng đều được trang bị đầy đủ <strong>Hình Ảnh Poster Chuẩn, Bài Viết Phân Tích Lợi Ích Chốt Sale, Ô Xem Video Mẫu và Ô Xem Video Hướng Dẫn Sử Dụng (YouTube)</strong>. Bấm vào bất kỳ ứng dụng nào để mở trang thanh toán sở hữu ngay!
          </p>
        </div>
      </section>

      <NeonCircuitHub />

      {/* ========================================================================== */}
      {/* KHI BẤM VÀO APP: HIỂN THỊ NẰM NGAY TRÊN ĐẦU (MÃ QR SEPAY TRƯỚC ->           */}
      {/* KẾ BÊN LÀ Ô XEM VIDEO MẪU 9:16 & Ô XEM VIDEO HƯỚNG DẪN SỬ DỤNG)            */}
      {/* ========================================================================== */}
      {activeModalApp && (() => {
        // Chuẩn hóa nội dung chuyển khoản: Mã đơn TVA + Tên App Mua + Gmail Khách Hàng (Chuẩn SePay Auto)
        const formatTransferMemo = (code: string, app: string, mail: string) => {
          const cleanApp = (app || 'MUA APP')
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[đĐ]/g, "d")
            .replace(/[^a-zA-Z0-9\s]/g, " ")
            .trim()
            .replace(/\s+/g, " ")
            .toUpperCase()
            .slice(0, 20);

          const trimmedMail = mail.trim().toLowerCase();
          if (!trimmedMail) {
            return `${code} ${cleanApp}`;
          }
          return `${code} ${cleanApp} ${trimmedMail}`;
        };

        const memoCode = formatTransferMemo(directOrderCode, buyerAppInfo || activeModalApp.name, buyerGmail);
        const qrImgUrl = `https://img.vietqr.io/image/TCB-19035907828017-compact2.png?amount=${activeModalApp.price}&addInfo=${encodeURIComponent(
          memoCode
        )}&accountName=${encodeURIComponent('NGUYEN QUOC THIEN')}`;

        const hasSample = Boolean(getSampleUrl(activeModalApp) || (activeModalApp.sampleVideos && activeModalApp.sampleVideos.length > 0));
        const hasTutorial = Boolean(getTutorialUrl(activeModalApp));

        return (
          <div
            id="app-cao-cap-top-showcase"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 relative z-40"
          >
            <div className="rounded-[2.2rem] p-5 sm:p-8 bg-gradient-to-br from-[#101A35] via-[#0B1228] to-[#070B18] border-2 border-white/20 shadow-[0_30px_100px_rgba(0,0,0,0.95),0_0_70px_rgba(139,92,255,0.35)] text-left overflow-hidden relative">
              {/* Top Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-white/15">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00C8FF] via-[#8B5CFF] to-[#EF4444] text-white flex items-center justify-center font-black shrink-0 shadow-lg">
                    <Crown className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#101A35] border border-[#00C8FF] text-[#00C8FF]">
                        {activeModalApp.category}
                      </span>
                      <span className="text-[10px] font-bold text-amber-400">
                        Đánh giá 5.0 ({activeModalApp.salesCount}+ Khách Hàng Đã Sở Hữu)
                      </span>
                    </div>
                    <h2 className="text-base sm:text-2xl font-black text-white leading-tight mt-0.5">
                      {activeModalApp.name}
                    </h2>
                  </div>
                </div>

                {/* Nút Quay Lại Trang Trước Đó (Ảnh 2) */}
                <button
                  onClick={() => setActiveModalApp(null)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors active:opacity-90"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  <span>← Quay Lại Trang Trước Đó</span>
                </button>
              </div>

              {/* ========================================================================= */}
              {/* TẦNG 1 (HÀNG TRÊN): [1. MÃ QR THANH TOÁN] + [2. Ô XEM VIDEO MẪU 9:16] */}
              {/* ========================================================================= */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                
                {/* CỘT 1 (BÊN TRÁI): MÃ QR THANH TOÁN & THÔNG TIN SEPAY 24/7 */}
                <div className={`${hasSample ? 'lg:col-span-6' : 'lg:col-span-12 max-w-2xl mx-auto w-full'} rounded-3xl p-5 sm:p-6 bg-[#070B18] border-2 border-[#FFC857]/80 shadow-[0_15px_40px_rgba(255,200,87,0.2)] flex flex-col justify-between space-y-4`}>
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC857]/20 border border-[#FFC857]/60 text-[#FFC857] text-[11px] font-black uppercase tracking-wider">
                        <QrCode className="w-3.5 h-3.5" />
                        <span>1. MÃ QR THANH TOÁN 24/7</span>
                      </span>
                      <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wide bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                        ● Tự động 24/7
                      </span>
                    </div>

                    {/* Ô NHẬP THÔNG TIN APP VÀ GMAIL CỦA KHÁCH HÀNG */}
                    <div className="p-3.5 rounded-2xl bg-[#101A35] border border-[#FFC857]/60 space-y-2">
                      <div className="text-[11px] font-black text-[#FFC857] uppercase tracking-wider flex items-center gap-1">
                        <span>★ Nhập Thông Tin App & Gmail Của Bạn Vào Nội Dung CK:</span>
                      </div>
                      <input
                        type="text"
                        value={buyerAppInfo}
                        onChange={(e) => setBuyerAppInfo(e.target.value)}
                        placeholder="Nhập tên App mua..."
                        className="w-full bg-[#070B18] border border-white/20 focus:border-[#00C8FF] rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none"
                      />
                      <input
                        type="email"
                        value={buyerGmail}
                        onChange={(e) => setBuyerGmail(e.target.value)}
                        placeholder="Nhập Gmail của bạn (Bắt buộc, VD: tenban@gmail.com)..."
                        className="w-full bg-[#070B18] border border-[#FFC857]/60 focus:border-[#FFC857] rounded-xl px-3 py-2 text-xs text-[#FFC857] font-bold placeholder-slate-400 focus:outline-none"
                      />
                    </div>

                    {/* Ảnh Mã QR VietQR */}
                    <div className="bg-white p-3 rounded-2xl w-48 h-48 sm:w-52 sm:h-52 mx-auto flex items-center justify-center shadow-[0_0_35px_rgba(255,200,87,0.35)] border-2 border-[#FFC857]">
                      <img
                        src={qrImgUrl}
                        alt="Mã QR Thanh toán Techcombank"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Chi tiết tài khoản ngân hàng */}
                    <div className="p-3.5 rounded-2xl bg-[#101A35]/90 border border-white/10 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Ngân hàng:</span>
                        <strong className="text-white">Techcombank (24/7)</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Số tài khoản:</span>
                        <div className="flex items-center gap-1.5">
                          <strong className="font-mono text-[#00C8FF] text-sm" data-allow-copy="true">19035907828017</strong>
                          <button
                            onClick={() => copyToClip('19035907828017', 'stk')}
                            className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white cursor-pointer transition-all"
                            title="Sao chép STK"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Chủ tài khoản:</span>
                        <strong className="text-white">NGUYEN QUOC THIEN</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Số tiền thanh toán:</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400 line-through font-mono">
                            {activeModalApp.formattedOriginalPrice}
                          </span>
                          <strong className="text-base sm:text-lg font-black font-mono text-[#FFC857]">
                            {activeModalApp.formattedPrice}
                          </strong>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300 font-bold">Nội dung CK (Tên App + Gmail):</span>
                          <button
                            onClick={() => copyToClip(memoCode, 'memo')}
                            className="text-[#FFC857] hover:text-white cursor-pointer flex items-center gap-1 text-[10px] font-black uppercase bg-[#FFC857]/15 px-2 py-0.5 rounded-md border border-[#FFC857]/30"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Sao chép</span>
                          </button>
                        </div>
                        <div
                          className="font-mono font-black text-emerald-300 bg-[#070B18] px-3 py-2 rounded-xl border border-emerald-400/50 text-center break-all text-xs sm:text-sm"
                          data-allow-copy="true"
                        >
                          {memoCode}
                        </div>
                      </div>
                      {copiedField && (
                        <div className="text-[11px] font-bold text-emerald-400 text-center bg-emerald-500/10 py-1 rounded-lg border border-emerald-500/30">
                          ✓ Đã sao chép vào bộ nhớ tạm thành công!
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    {showDirectZaloBill && (
                      <div className="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 text-left space-y-2 animate-fadeIn">
                        <div className="text-xs font-black text-emerald-300">
                          ✅ Đã ghi nhận đơn chờ mã {directOrderCode} lên hệ thống!
                        </div>
                        <p className="text-[11px] text-slate-200 leading-relaxed">
                          Hệ thống SePay tự động mở khóa ngay khi ngân hàng báo có tiền. Hoặc gửi ảnh chụp Bill qua Zalo Admin để duyệt siêu tốc 30 giây:
                        </p>
                        <a
                          href="https://zalo.me/0968427025"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#0068FF] to-[#00C8FF] text-white font-black text-xs uppercase flex items-center justify-center gap-1.5"
                        >
                          <span>👉 Gửi Bill Qua Zalo Admin (0968.427.025)</span>
                        </a>
                      </div>
                    )}

                    <button
                      onClick={() => handleConfirmDirectSepayApp(activeModalApp)}
                      disabled={isConfirmingSepay}
                      className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#00C8FF] via-[#8B5CFF] to-[#EF4444] text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_10px_25px_rgba(139,92,255,0.45)] transition-colors active:opacity-90 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                      <span>
                        {isConfirmingSepay
                          ? 'Đang kiểm tra giao dịch SePay...'
                          : 'Xác Nhận Đã Chuyển Khoản (Kiểm Tra SePay Tự Động)'}
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveModalApp(null)}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border border-white/10 transition-colors cursor-pointer shadow-sm active:opacity-90"
                    >
                      <ArrowLeft className="w-4 h-4 text-[#00C8FF]" />
                      <span>← Quay Lại Trang Trước Đó</span>
                    </button>
                  </div>
                </div>

                {/* CỘT 2 (BÊN PHẢI): Ô XEM VIDEO MẪU (KHUNG DỌC 9:16 TO RÕ NẰM SÁT MÍ TRÊN) */}
                {hasSample && (
                  <div className="lg:col-span-6 rounded-3xl p-5 sm:p-6 bg-[#070B18] border-2 border-[#00C8FF]/70 shadow-[0_15px_45px_rgba(0,200,255,0.25)] flex flex-col items-center justify-start space-y-4">
                  
                  {/* Header Cột 2 */}
                  <div className="w-full flex items-center justify-between pb-1 border-b border-white/10">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00C8FF]/20 border border-[#00C8FF]/60 text-[#00C8FF] text-[11px] font-black uppercase tracking-wider">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>2. Ô XEM VIDEO MẪU (KHUNG DỌC 9:16)</span>
                    </span>
                    <button
                      onClick={() => {
                        setEditingLinkType(editingLinkType === 'sample' ? null : 'sample');
                        setTempYoutubeInput(getSampleUrl(activeModalApp, selectedSampleIndex));
                      }}
                      className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/5 px-2 py-1 rounded-lg border border-white/10"
                    >
                      <Link2 className="w-3 h-3 text-[#00C8FF]" />
                      <span>Cập nhật link</span>
                    </button>
                  </div>

                  {editingLinkType === 'sample' && (
                    <div className="w-full flex gap-1.5">
                      <input
                        type="text"
                        value={tempYoutubeInput}
                        onChange={(e) => setTempYoutubeInput(e.target.value)}
                        placeholder="Dán link YouTube 9:16 hoặc Google Drive preview..."
                        className="flex-1 bg-[#101A35] border border-[#00C8FF]/40 rounded-lg px-2.5 py-1 text-xs text-white"
                      />
                      <button
                        onClick={() => saveCustomYoutubeLink(activeModalApp.id, 'sample', tempYoutubeInput)}
                        className="px-3 py-1 rounded-lg bg-[#00C8FF] text-[#070B18] font-black text-xs cursor-pointer"
                      >
                        Lưu
                      </button>
                    </div>
                  )}

                  {/* Thanh chọn nếu có nhiều video mẫu trong kho */}
                  {activeModalApp.sampleVideos && activeModalApp.sampleVideos.length > 1 && (
                    <div className="w-full space-y-1.5 bg-[#101A35]/60 p-2.5 rounded-xl border border-white/10">
                      <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
                        <span>Kho Video Mẫu Của App ({activeModalApp.sampleVideos.length} Video):</span>
                        <span className="text-[#00C8FF] font-black">Video #{selectedSampleIndex + 1}/{activeModalApp.sampleVideos.length}</span>
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
                        {activeModalApp.sampleVideos.map((vid, idx) => (
                          <button
                            key={idx}
                            onMouseEnter={() => prewarmVideoUrl(vid.previewUrl)}
                            onClick={() => {
                              setSelectedSampleIndex(idx);
                              setIsSampleVideoLoading(true);
                              setIsSampleFrameLoaded(false);
                              setIsPlayingSample(false);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                              selectedSampleIndex === idx
                                ? 'bg-[#00C8FF] text-[#070B18] font-black shadow-lg scale-105'
                                : 'bg-[#101A35] text-slate-300 hover:text-white border border-[#00C8FF]/30'
                            }`}
                          >
                            {vid.title.replace(/\.(mp4|mov)$/i, '') || `Video ${idx + 1}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* KHUNG VIDEO 9:16 TO RÕ, NẰM SÁT MÍ TRÊN, KHÔNG CẮT XÉN, TỶ LỆ 9:16 CHUẨN XÁC TUYỆT ĐỐI */}
                  <div className="relative w-[320px] sm:w-[350px] md:w-[370px] max-w-full aspect-[9/16] rounded-[2.2rem] p-2 bg-gradient-to-b from-[#00C8FF] via-[#8B5CFF] to-[#FFC857] shadow-[0_20px_60px_rgba(0,200,255,0.35)] shrink-0 my-auto">
                    <div className="relative w-full h-full rounded-[1.8rem] overflow-hidden bg-[#070B18] flex items-center justify-center">
                      {(() => {
                        const sampleUrl = getSampleUrl(activeModalApp, selectedSampleIndex);
                        const currentVid = activeModalApp.sampleVideos?.[selectedSampleIndex];
                        const sampleThumb = getUniversalVideoThumbnail(sampleUrl, currentVid?.driveId, activeModalApp.imageUrl);
                        const isDirectVideo = sampleUrl ? Boolean(sampleUrl.match(/\.(mp4|webm|mov|ogg)(\?|$)/i)) : false;

                        if (!sampleUrl) {
                          return (
                            <div className="p-8 text-center space-y-3">
                              <Film className="w-12 h-12 text-slate-500 mx-auto" />
                              <p className="text-xs font-semibold text-slate-300">Chủ đề này đang cập nhật video mẫu mới nhất...</p>
                            </div>
                          );
                        }

                        return (
                          <>
                            {/* 1. HD THUMBNAIL POSTER (Luôn hiển thị lập tức 0ms - Tuyệt đối không màn hình đen) */}
                            <img
                              src={sampleThumb}
                              alt={activeModalApp.name}
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-cover"
                              onError={(e) => {
                                handleVideoThumbnailError(e.currentTarget, sampleUrl, currentVid?.driveId, activeModalApp.imageUrl);
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/45 pointer-events-none" />

                            {/* Header Badge */}
                            <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between pointer-events-none">
                              <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-black text-[#00C8FF] border border-[#00C8FF]/60 flex items-center gap-1 shadow">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                                VIDEO MẪU 9:16
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#FFC857] text-[#070B18] text-[9px] font-black uppercase shadow">
                                {activeModalApp.category}
                              </span>
                            </div>

                            {/* 2. VIDEO HOẶC IFRAME: Nạp khi isPlayingSample, chỉ hiện khi đã sẵn sàng (onLoad) */}
                            {isPlayingSample && (
                              isDirectVideo ? (
                                <video
                                  key={`sample-vid-${activeModalApp.id}-${selectedSampleIndex}`}
                                  src={sampleUrl}
                                  controls
                                  autoPlay
                                  playsInline
                                  loop
                                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                                    isSampleFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                                  }`}
                                  onLoadedData={() => {
                                    setIsSampleVideoLoading(false);
                                    setIsSampleFrameLoaded(true);
                                  }}
                                />
                              ) : (
                                <iframe
                                  key={`sample-${activeModalApp.id}-${selectedSampleIndex}`}
                                  src={sampleUrl}
                                  title={`Video Mẫu 9:16 - ${activeModalApp.name}`}
                                  className={`absolute inset-0 w-full h-full border-0 transition-opacity duration-300 ${
                                    isSampleFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                                  }`}
                                  loading="eager"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                  allowFullScreen
                                  onLoad={() => {
                                    setIsSampleVideoLoading(false);
                                    setIsSampleFrameLoaded(true);
                                  }}
                                />
                              )
                            )}

                            {/* 3. LỚP ĐIỀU KHIỂN & NÚT BẤM XEM VIDEO */}
                            {(!isPlayingSample || !isSampleFrameLoaded) && (
                              <div
                                onClick={() => {
                                  setIsPlayingSample(true);
                                  setIsSampleFrameLoaded(false);
                                }}
                                className="relative z-10 flex flex-col items-center gap-2.5 cursor-pointer p-4 group/play"
                              >
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-[#00C8FF] via-[#8B5CFF] to-[#FFC857] p-1 shadow-[0_0_35px_rgba(0,200,255,0.8)] flex items-center justify-center animate-pulse group-hover/play:scale-105 transition-transform">
                                  <div className="w-full h-full rounded-full bg-slate-950/85 flex items-center justify-center text-[#FFC857]">
                                    {isPlayingSample && !isSampleFrameLoaded ? (
                                      <div className="w-8 h-8 rounded-full border-3 border-[#00C8FF] border-t-transparent animate-spin" />
                                    ) : (
                                      <Play className="w-8 h-8 fill-current translate-x-0.5" />
                                    )}
                                  </div>
                                </div>
                                <span className="px-3.5 py-1.5 rounded-full bg-black/85 border border-[#00C8FF]/70 text-xs font-black text-[#00C8FF] uppercase tracking-wider backdrop-blur-md shadow-xl text-center">
                                  {isPlayingSample && !isSampleFrameLoaded ? '⚡ Đang nạp video...' : 'BẤM XEM VIDEO MẪU ⚡'}
                                </span>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Tiêu đề video mẫu bên dưới */}
                  <div className="w-full py-2.5 px-4 rounded-xl bg-[#101A35] border border-[#00C8FF]/50 text-xs sm:text-sm font-black text-[#00C8FF] text-center truncate shadow-sm">
                    {activeModalApp.sampleVideos && activeModalApp.sampleVideos.length > 0
                      ? activeModalApp.sampleVideos[selectedSampleIndex]?.title || 'Video Mẫu Thực Tế Chuẩn Khung Dọc 9:16'
                      : getSampleUrl(activeModalApp)
                        ? 'Video Mẫu Thực Tế Chuẩn Khung Dọc 9:16'
                        : 'Đang cập nhật video mẫu mới nhất...'}
                  </div>
                </div>
                )}

              </div>

              {/* ========================================================================= */}
              {/* TẦNG 2 (HÀNG DƯỚI - TRẢI RỘNG TOÀN BỘ HÀNG NGANG):                       */}
              {/* Ô VIDEO HƯỚNG DẪN SỬ DỤNG (KHUNG HÌNH NGANG 16:9 CHUẨN YOUTUBE WIDESCREEN) */}
              {/* ========================================================================= */}
              {hasTutorial && (
                <div id="tutorial-video-container" className="mt-8 pt-8 border-t border-white/15 rounded-3xl p-5 sm:p-8 bg-[#070B18] border-2 border-[#8B5CFF]/70 shadow-[0_20px_50px_rgba(139,92,255,0.25)] space-y-5">
                
                {/* Header Video Hướng Dẫn Sử Dụng Hàng Ngang */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8B5CFF]/20 border border-[#8B5CFF]/60 text-[#8B5CFF] text-[11px] font-black uppercase tracking-wider">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>3. Ô VIDEO HƯỚNG DẪN SỬ DỤNG (KHUNG HÌNH NGANG 16:9 YOUTUBE)</span>
                    </span>
                    <p className="text-xs text-slate-300 font-medium">
                      Hướng dẫn chi tiết từng bước sử dụng phần mềm, cài đặt và khai thác tối đa sức mạnh công nghệ AI.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingLinkType(editingLinkType === 'tutorial' ? null : 'tutorial');
                        setTempYoutubeInput(getTutorialUrl(activeModalApp));
                      }}
                      className="text-[10px] font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/10"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#FFC857]" />
                      <span>Cập nhật link HDSD</span>
                    </button>
                  </div>
                </div>

                {editingLinkType === 'tutorial' && (
                  <div className="w-full flex gap-1.5 max-w-2xl mx-auto">
                    <input
                      type="text"
                      value={tempYoutubeInput}
                      onChange={(e) => setTempYoutubeInput(e.target.value)}
                      placeholder="Dán link YouTube HDSD (16:9)..."
                      className="flex-1 bg-[#101A35] border border-[#FFC857]/40 rounded-lg px-3 py-2 text-xs text-white"
                    />
                    <button
                      onClick={() => saveCustomYoutubeLink(activeModalApp.id, 'tutorial', tempYoutubeInput)}
                      className="px-4 py-2 rounded-lg bg-[#FFC857] text-[#070B18] font-black text-xs cursor-pointer"
                    >
                      Lưu
                    </button>
                  </div>
                )}

                {/* KHUNG VIDEO 16:9 HÀNG NGANG CHUẨN YOUTUBE WIDESCREEN (HIỂN THỊ THUMBNAIL SẮC NÉT TRƯỚC) */}
                <div className="w-full max-w-4xl mx-auto aspect-video rounded-3xl p-1.5 sm:p-2 bg-gradient-to-r from-[#8B5CFF] via-[#00C8FF] to-[#FFC857] shadow-[0_20px_60px_rgba(139,92,255,0.35)]">
                  <div className="relative w-full h-full rounded-[1.4rem] sm:rounded-[1.6rem] overflow-hidden bg-[#070B18] flex items-center justify-center">
                    {(() => {
                      const tutUrl = getTutorialUrl(activeModalApp);
                      const tutThumb = getUniversalVideoThumbnail(tutUrl, undefined, activeModalApp.imageUrl);
                      const isDirectVideo = tutUrl ? Boolean(tutUrl.match(/\.(mp4|webm|mov|ogg)(\?|$)/i)) : false;
                      const formattedTutSrc = tutUrl.includes('youtube.com')
                        ? `${tutUrl}${tutUrl.includes('?') ? '&autoplay=1' : '?autoplay=1'}`
                        : tutUrl;

                      return (
                        <>
                          {/* 1. HD POSTER THUMBNAIL (Luôn hiển thị 0ms - Không bao giờ màn hình đen) */}
                          <img
                            src={tutThumb}
                            alt={activeModalApp.name}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = activeModalApp.imageUrl;
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/45 pointer-events-none" />

                          {/* Top Status */}
                          <div className="absolute top-3 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
                            <span className="px-3 py-1 rounded-full bg-black/80 backdrop-blur-md text-xs font-black text-[#FFC857] border border-[#FFC857]/50 flex items-center gap-1.5 shadow">
                              <Sparkles className="w-3.5 h-3.5 text-[#FFC857]" />
                              VIDEO HƯỚNG DẪN SỬ DỤNG 16:9
                            </span>
                            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-black uppercase border border-emerald-400/40">
                              ĐÃ MỞ KHÓA BẢN QUYỀN
                            </span>
                          </div>

                          {/* 2. VIDEO HOẶC IFRAME: Nạp khi isPlayingTutorial, chỉ hiện khi đã sẵn sàng (onLoad) */}
                          {isPlayingTutorial && tutUrl && (
                            isDirectVideo ? (
                              <video
                                key={`tut-vid-${activeModalApp.id}`}
                                src={tutUrl}
                                controls
                                autoPlay
                                playsInline
                                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                                  isTutorialFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                                }`}
                                onLoadedData={() => {
                                  setIsTutorialVideoLoading(false);
                                  setIsTutorialFrameLoaded(true);
                                }}
                              />
                            ) : (
                              <iframe
                                key={`tut-${activeModalApp.id}`}
                                src={formattedTutSrc}
                                title={`Video Hướng Dẫn Sử Dụng 16:9 - ${activeModalApp.name}`}
                                className={`absolute inset-0 w-full h-full border-0 transition-opacity duration-300 ${
                                  isTutorialFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                                }`}
                                loading="eager"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                onLoad={() => {
                                  setIsTutorialVideoLoading(false);
                                  setIsTutorialFrameLoaded(true);
                                }}
                              />
                            )
                          )}

                          {/* 3. LỚP ĐIỀU KHIỂN & NÚT BẤM XEM VIDEO HDSD */}
                          {(!isPlayingTutorial || !isTutorialFrameLoaded) && (
                            <div
                              onClick={() => {
                                setIsPlayingTutorial(true);
                                setIsTutorialFrameLoaded(false);
                              }}
                              className="relative z-10 flex flex-col items-center gap-3 cursor-pointer p-4 group/play"
                            >
                              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-[#FFC857] via-amber-500 to-[#00C8FF] p-1 shadow-[0_0_35px_rgba(255,200,87,0.8)] flex items-center justify-center animate-pulse group-hover/play:scale-105 transition-transform">
                                <div className="w-full h-full rounded-full bg-slate-950/85 flex items-center justify-center text-[#FFC857]">
                                  {isPlayingTutorial && !isTutorialFrameLoaded ? (
                                    <div className="w-8 h-8 rounded-full border-3 border-[#FFC857] border-t-transparent animate-spin" />
                                  ) : (
                                    <Play className="w-8 h-8 fill-current translate-x-0.5" />
                                  )}
                                </div>
                              </div>
                              <span className="px-4 py-2 rounded-full bg-black/85 border border-[#FFC857]/70 text-xs sm:text-sm font-black text-[#FFC857] uppercase tracking-wider backdrop-blur-md shadow-xl text-center">
                                {isPlayingTutorial && !isTutorialFrameLoaded ? '⚡ Đang nạp video hướng dẫn...' : 'BẤM XEM VIDEO HƯỚNG DẪN CHI TIẾT ⚡'}
                              </span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Trạng thái mở khóa video HDSD - ĐÃ MỞ KHÓA 100% CHO XEM TRỰC TIẾP */}
                <div className="max-w-4xl mx-auto">
                  <div className="w-full py-3 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs sm:text-sm font-black text-emerald-300 text-center flex items-center justify-center gap-2">
                    <Unlock className="w-4 h-4 text-emerald-400" />
                    <span>VIDEO HƯỚNG DẪN SỬ DỤNG ĐÃ MỞ KHÓA – BẤM PHÁT ĐỂ XEM CHI TIẾT TRỰC TIẾP (16:9 CHUẨN XÁC)</span>
                  </div>
                </div>

              </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================================== */}
      {/* PHÒNG TRIỂN LÃM KỸ THUẬT SỐ 3D 2 BÊN TƯỜNG THEO CHIỀU SÂU (GIỐNG ẢNH 2)   */}
      {/* DI CHUYỂN MƯỢT MÀ THEO CHUỘT & ĐIỆN THOẠI – BẤM VÀO MỞ ĐẦY ĐỦ THÔNG TIN    */}
      {/* ========================================================================== */}
      <AppExhibition3DCorridor
        apps={filteredApps}
        onSelectApp={(app) => openAppDetails(app, 'sample_video')}
        onBuyApp={(app) => openAppDetails(app, 'sample_video')}
      />

      {/* Search, Filter & Categories Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 relative z-10 space-y-4">
        
        {/* Search & Sort Controls Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0d1428]/90 p-3 sm:p-4 rounded-2xl border border-[#00C8FF]/30 shadow-xl backdrop-blur-xl">
          
          {/* Search Box */}
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên app: Vua Đầu Bếp, Xuyên Không, Mỹ Phẩm, BĐS..."
              className="w-full bg-[#101A35] border border-[#00C8FF]/30 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#00C8FF] transition-colors"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <Filter className="w-4 h-4 text-[#FFC857] shrink-0" />
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-[#101A35] border border-[#00C8FF]/30 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-[#FFC857] cursor-pointer"
            >
              <option value="popular">Bán Chạy Nhất</option>
              <option value="rating">Đánh Giá Cao Nhất</option>
              <option value="price_low">Giá Thấp Đến Cao</option>
              <option value="price_high">Giá Cao Đến Thấp</option>
            </select>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="overflow-x-auto scrollbar-hide py-1">
          <div className="flex items-center gap-2 min-w-max pb-1">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#00C8FF] to-[#8B5CFF] text-[#070B18] shadow-[0_0_20px_rgba(0,200,255,0.5)] ring-2 ring-[#00C8FF] scale-[1.02]'
                      : 'bg-[#101A35]/90 hover:bg-[#162447] text-slate-300 hover:text-white border border-[#00C8FF]/25 hover:border-[#00C8FF]/60'
                  }`}
                >
                  {getCategoryIcon(cat)}
                  <span>{cat}</span>
                  {cat === 'Tất Cả' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-900/70 text-[#00C8FF]">
                      {MARKETPLACE_APPS.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Counter Info */}
        <div className="text-xs text-slate-400 text-center sm:text-left flex items-center justify-between px-1">
          <span>
            Đang hiển thị <strong className="text-[#00C8FF]">{filteredApps.length}</strong> siêu ứng dụng cao cấp khớp 100% thông tin
          </span>
          <span className="text-[11px] text-[#FFC857] hidden sm:inline">
            Bấm vào App hiển thị ngay Trang Thanh Toán • Mua xong mở khóa Video Hướng Dẫn Sử Dụng
          </span>
        </div>
      </div>

      {/* Main Apps Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {filteredApps.length === 0 ? (
          <div className="text-center py-20 bg-[#101A35]/60 rounded-3xl border border-[#00C8FF]/30 p-8">
            <Layers className="w-12 h-12 text-slate-500 mx-auto mb-3 animate-pulse" />
            <h3 className="text-lg font-bold text-white mb-1">Không tìm thấy ứng dụng phù hợp</h3>
            <p className="text-xs text-slate-400 mb-4">Vui lòng thử lại với từ khóa khác hoặc bấm nút bên dưới.</p>
            <button
              onClick={() => { setSelectedCategory('Tất Cả'); setSearchQuery(''); }}
              className="px-4 py-2 bg-[#00C8FF] hover:bg-[#00C8FF]/80 text-[#070B18] rounded-xl text-xs font-black"
            >
              Xem Tất Cả Ứng Dụng
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredApps.map((app) => {
              const unlocked = isAppUnlocked(app.id);
              return (
                <div
                  key={app.id}
                  className="rounded-3xl bg-gradient-to-b from-[#101A35] via-[#0B1226] to-[#070B18] border border-[#00C8FF]/40 hover:border-[#FFC857] shadow-[0_15px_35px_rgba(0,0,0,0.65)] hover:shadow-[0_20px_50px_rgba(0,200,255,0.3)] transition-colors duration-200 flex flex-col justify-between overflow-hidden relative group"
                >
                  
                  {/* 1. Ô HÌNH ẢNH POSTER CHÍNH XÁC CỦA APP (BẤM VÀO HIỂN THỊ TRANG THANH TOÁN) */}
                  <div
                    onClick={() => handleBuyApp(app)}
                    title="Bấm vào để mở trang thanh toán sở hữu ngay ứng dụng này"
                    className="relative aspect-square w-full overflow-hidden bg-[#050812] cursor-pointer"
                  >
                    <img
                      src={app.imageUrl}
                      alt={app.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-top transition-opacity group-hover:opacity-95"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070B18] via-transparent to-black/20 opacity-80 group-hover:opacity-60 transition-opacity" />

                    {/* Badges Trên Ảnh */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#070B18]/90 border border-[#FFC857]/70 text-[#FFC857] shadow-md">
                        {app.badge}
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#101A35]/90 border border-[#00C8FF]/60 text-[#00C8FF] shadow-md">
                        {app.category}
                      </span>
                    </div>

                    {/* Discount & Quick Checkout Hover Badge */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-10">
                      <span className="text-[11px] font-black text-white bg-gradient-to-r from-[#00C8FF] to-[#8B5CFF] px-3 py-1 rounded-xl shadow-lg flex items-center gap-1.5">
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>BẤM ĐỂ MUA NGAY</span>
                      </span>
                      <span className="bg-red-600 text-white font-black text-xs px-2.5 py-1 rounded-xl shadow-md border border-red-400/50">
                        GIẢM {app.discountPercentage}%
                      </span>
                    </div>
                  </div>

                  {/* 2. HAI Ô VIDEO CHUYÊN BIỆT: Ô XEM VIDEO MẪU & Ô XEM VIDEO HƯỚNG DẪN SỬ DỤNG */}
                  {(() => {
                    const cardHasSample = Boolean((app.sampleVideos && app.sampleVideos.length > 0) || app.sampleYoutubeUrl);
                    const cardHasTutorial = Boolean(app.tutorialYoutubeUrl);

                    if (!cardHasSample && !cardHasTutorial) {
                      return null;
                    }

                    return (
                      <div className={`px-5 pt-4 grid ${cardHasSample && cardHasTutorial ? 'grid-cols-2' : cardHasSample || cardHasTutorial ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5`}>
                        {/* Ô 1: XEM VIDEO MẪU - BẤM VÀO MỞ SHOWCASE TRÊN ĐẦU MÀN HÌNH */}
                        {cardHasSample ? (
                          <button
                            onMouseEnter={() => prewarmVideoUrl(getSampleUrl(app, 0))}
                            onClick={() => {
                              setIsSampleVideoLoading(true);
                              openAppDetails(app, 'sample_video');
                            }}
                            className="p-3 rounded-2xl bg-gradient-to-r from-[#00C8FF]/15 via-[#8B5CFF]/15 to-[#00C8FF]/15 hover:from-[#00C8FF]/25 hover:to-[#8B5CFF]/25 border-2 border-[#00C8FF]/70 hover:border-[#00C8FF] transition-colors cursor-pointer flex flex-col items-center text-center space-y-1 shadow-[0_4px_20px_rgba(0,200,255,0.2)] group/btn active:opacity-90"
                          >
                            <div className="w-9 h-9 rounded-xl bg-[#00C8FF] border border-[#00C8FF] flex items-center justify-center text-[#070B18] shadow-md">
                              <Play className="w-5 h-5 fill-current" />
                            </div>
                            <span className="text-xs font-black text-[#F4F7FF] uppercase tracking-tight">
                              Ô Xem Video Mẫu
                            </span>
                            <span className="text-[10px] text-[#00C8FF] font-black">
                              ▶ Xem thử ({app.sampleVideos?.length || 1} Video)
                            </span>
                          </button>
                        ) : (
                          <div className="p-3 rounded-2xl border border-white/10 bg-black/40 flex flex-col items-center text-center space-y-1 opacity-70">
                            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400">
                              <Film className="w-4 h-4" />
                            </div>
                            <span className="text-xs font-bold text-slate-300 uppercase tracking-tight">
                              Ô Video Mẫu
                            </span>
                            <span className="text-[10px] text-amber-400/90 font-medium">
                              Chờ Cập Nhật
                            </span>
                          </div>
                        )}

                        {/* Ô 2: XEM VIDEO HƯỚNG DẪN SỬ DỤNG (ĐÃ MỞ KHÓA HOÀN TOÀN) */}
                        {cardHasTutorial ? (
                          <button
                            onMouseEnter={() => prewarmVideoUrl(getTutorialUrl(app))}
                            onClick={() => {
                              setIsTutorialVideoLoading(true);
                              openAppDetails(app, 'tutorial_video');
                            }}
                            className="p-2.5 rounded-2xl border transition-colors cursor-pointer flex flex-col items-center text-center space-y-1 group/btn active:opacity-90 bg-[#15112e] hover:bg-[#1f1942] border-[#8B5CFF]/60 hover:border-[#8B5CFF] shadow-[0_4px_15px_rgba(139,92,255,0.2)]"
                          >
                            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#8B5CFF]/20 border border-[#8B5CFF]/50 text-[#8B5CFF]">
                              <Unlock className="w-4 h-4 text-emerald-400" />
                            </div>
                            <span className="text-[11px] font-black text-[#F4F7FF] uppercase tracking-tight">
                              Video Hướng Dẫn
                            </span>
                            <span className="text-[10px] font-bold text-emerald-400">
                              ✓ Xem Ngay (16:9)
                            </span>
                          </button>
                        ) : (
                          <div className="p-2.5 rounded-2xl border border-white/10 bg-black/40 flex flex-col items-center text-center space-y-1 opacity-70">
                            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/5 border border-white/10 text-slate-400">
                              <Clock className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-tight">
                              Video Hướng Dẫn
                            </span>
                            <span className="text-[10px] text-amber-400/90 font-medium">
                              Chờ Cập Nhật
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* 3. NỘI DUNG CHÍNH & Ô BÀI VIẾT CHỐT SALE */}
                  <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                    
                    <div className="space-y-3">
                      {/* Tên App (Bấm vào cũng mở trang thanh toán) */}
                      <h3
                        onClick={() => handleBuyApp(app)}
                        className="text-base sm:text-lg font-black text-white hover:text-[#FFC857] transition-colors leading-snug cursor-pointer"
                      >
                        {app.name}
                      </h3>

                      {/* Ô BÀI VIẾT BÁN HÀNG & LỢI ÍCH SỞ HỮU APP */}
                      <div className="p-3.5 rounded-2xl bg-[#101A35]/80 border border-[#00C8FF]/30 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-black text-[#FFC857] uppercase tracking-wide">
                          <span className="flex items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5 text-[#FFC857] shrink-0" />
                            <span>Lợi Ích Khi Sở Hữu App:</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 line-clamp-3 leading-relaxed">
                          {app.salesArticle.solution}
                        </p>
                        <button
                          onClick={() => openAppDetails(app, 'article')}
                          className="text-[11px] font-black text-[#00C8FF] hover:text-white inline-flex items-center space-x-1 cursor-pointer pt-0.5"
                        >
                          <span>Mở Xem Mã QR & Video Mẫu</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Features list */}
                      <div className="space-y-1.5 pt-1">
                        {app.features.map((feat, idx) => (
                          <div key={idx} className="flex items-start space-x-2 text-xs text-slate-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 4. Ô BẢNG GIÁ & NÚT HÀNH ĐỘNG MUA APP */}
                    <div className="pt-4 border-t border-[#00C8FF]/20 space-y-3">
                      
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-1 text-[#FFC857] font-bold">
                          <Star className="w-3.5 h-3.5 fill-[#FFC857] text-[#FFC857]" />
                          <span>5.0 ({app.salesCount}+ Đã sở hữu)</span>
                        </div>
                        <span className="text-[11px] text-emerald-400 font-bold">Bảo hành theo nền tảng AI</span>
                      </div>

                      {/* Giá bán */}
                      <div className="flex items-baseline justify-between bg-[#070B18]/80 p-3 rounded-2xl border border-[#FFC857]/30">
                        <div>
                          <div className="text-[11px] text-slate-400 line-through">
                            Giá gốc: {app.formattedOriginalPrice}
                          </div>
                          <div className="text-xl sm:text-2xl font-black text-[#FFC857] font-mono tracking-tight">
                            {app.formattedPrice}
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-[#070B18] bg-gradient-to-r from-[#FFC857] to-amber-400 px-2.5 py-1 rounded-lg shadow">
                          ƯU ĐÃI ĐẶC BIỆT
                        </span>
                      </div>

                      {/* Nút Hành Động */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => openAppDetails(app, 'article')}
                          className="w-full py-2.5 rounded-xl bg-[#101A35] hover:bg-[#192852] text-[#00C8FF] hover:text-white font-black text-xs border border-[#00C8FF]/40 hover:border-[#00C8FF] transition-all cursor-pointer flex items-center justify-center space-x-1"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#00C8FF]" />
                          <span>Bài Viết & Video</span>
                        </button>

                        <button
                          onClick={() => handleBuyApp(app)}
                          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFC857] via-amber-400 to-yellow-500 hover:brightness-110 text-[#070B18] font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(255,200,87,0.5)] transition-all cursor-pointer flex items-center justify-center space-x-1"
                        >
                          <ShoppingCart className="w-3.5 h-3.5 text-[#070B18]" />
                          <span>Mua App Ngay</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleCartItem(app)}
                        className={`w-full py-2 rounded-xl font-black text-[11px] uppercase tracking-wide border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          cartIds.includes(app.id)
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200 hover:text-white'
                        }`}
                      >
                        {cartIds.includes(app.id) ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Đã Lưu Vào Giỏ Hàng (Bấm Để Bỏ)</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5 text-[#FFC857]" />
                            <span>+ Thêm Vào Giỏ Hàng Chờ Thanh Toán</span>
                          </>
                        )}
                      </button>

                    </div>

                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* QUICK SAMPLE VIDEO MODAL (9:16) */}
      {quickSampleModalApp && (
        <div className="fixed inset-0 z-[1100] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-sm sm:max-w-md bg-[#0A1024] border-2 border-[#00C8FF]/70 rounded-3xl p-4 sm:p-5 shadow-[0_20px_60px_rgba(0,200,255,0.4)] flex flex-col items-center my-auto">
            {/* Close Button */}
            <button
              onClick={() => setQuickSampleModalApp(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="text-center w-full pr-7 mb-2 shrink-0">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#00C8FF]/20 border border-[#00C8FF]/50 text-[#00C8FF] text-[9px] font-black uppercase mb-1">
                VIDEO MẪU THỰC TẾ (KHUNG DỌC 9:16)
              </span>
              <h3 className="text-sm sm:text-base font-black text-white leading-tight line-clamp-1">
                {quickSampleModalApp.name}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Chủ đề: <strong className="text-[#FFC857]">{quickSampleModalApp.category}</strong>
              </p>
            </div>

            {/* Switcher if multiple sample videos */}
            {quickSampleModalApp.sampleVideos && quickSampleModalApp.sampleVideos.length > 1 && (
              <div className="w-full mb-2 shrink-0 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-300 font-bold">
                  <span>Kho Video Mẫu ({quickSampleModalApp.sampleVideos.length} Video):</span>
                  <span className="text-[#00C8FF]">Video #{modalSampleIndex + 1}</span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                  {quickSampleModalApp.sampleVideos.map((vid, idx) => (
                    <button
                      key={idx}
                      onMouseEnter={() => prewarmVideoUrl(vid.previewUrl)}
                      onClick={() => {
                        setModalSampleIndex(idx);
                        setIsQuickVideoLoading(true);
                        setIsQuickFrameLoaded(false);
                        setIsPlayingQuickSample(false);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                        modalSampleIndex === idx
                          ? 'bg-[#00C8FF] text-[#070B18] font-black shadow-md scale-105'
                          : 'bg-[#101A35] text-slate-300 hover:text-white border border-[#00C8FF]/30'
                      }`}
                    >
                      {vid.title.replace(/\.(mp4|mov)$/i, '') || `Video ${idx + 1}`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 9:16 Player Frame - Kích thước to, rõ, tỷ lệ 9:16 chuẩn xác tuyệt đối, không dải đen */}
            <div className="relative w-[280px] sm:w-[320px] max-w-full aspect-[9/16] rounded-3xl p-1.5 bg-gradient-to-b from-[#00C8FF] via-[#8B5CFF] to-[#FFC857] shadow-[0_15px_45px_rgba(0,200,255,0.4)] my-1 shrink-0">
              <div className="relative w-full h-full rounded-[1.3rem] overflow-hidden bg-[#070B18] flex items-center justify-center">
                {(() => {
                  const quickUrl = getSampleUrl(quickSampleModalApp, modalSampleIndex);
                  const currentVid = quickSampleModalApp.sampleVideos?.[modalSampleIndex];
                  const quickThumb = getUniversalVideoThumbnail(quickUrl, currentVid?.driveId, quickSampleModalApp.imageUrl);
                  const isDirectVideo = quickUrl ? Boolean(quickUrl.match(/\.(mp4|webm|mov|ogg)(\?|$)/i)) : false;

                  if (!quickUrl) {
                    return (
                      <div className="p-6 text-center space-y-2">
                        <Film className="w-10 h-10 text-slate-500 mx-auto" />
                        <p className="text-xs font-semibold text-slate-300">Chủ đề này đang cập nhật video mẫu mới nhất!</p>
                      </div>
                    );
                  }

                  return (
                    <>
                      {/* HD Poster Thumbnail */}
                      <img
                        src={quickThumb}
                        alt={quickSampleModalApp.name}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => {
                          handleVideoThumbnailError(e.currentTarget, quickUrl, currentVid?.driveId, quickSampleModalApp.imageUrl);
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/45 pointer-events-none" />

                      {/* Header Badge */}
                      <div className="absolute top-2.5 inset-x-2.5 z-10 flex items-center justify-between pointer-events-none">
                        <span className="px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-[9px] font-black text-[#00C8FF] border border-[#00C8FF]/60 flex items-center gap-1 shadow">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                          9:16 HD
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FFC857] text-[#070B18] text-[9px] font-black uppercase shadow">
                          {quickSampleModalApp.category}
                        </span>
                      </div>

                      {/* Video Player / Iframe: Chỉ nạp khi người dùng bấm Play (tránh màn hình đen trên mobile) */}
                      {isPlayingQuickSample && (isDirectVideo ? (
                        <video
                          key={`quick-vid-${quickSampleModalApp.id}-${modalSampleIndex}`}
                          src={quickUrl}
                          controls
                          autoPlay
                          playsInline
                          loop
                          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                            isQuickFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                          }`}
                          onLoadedData={() => {
                            setIsQuickVideoLoading(false);
                            setIsQuickFrameLoaded(true);
                          }}
                        />
                      ) : (
                        <iframe
                          key={`quick-${quickSampleModalApp.id}-${modalSampleIndex}`}
                          src={quickUrl}
                          title={`Video Mẫu 9:16 - ${quickSampleModalApp.name}`}
                          className={`absolute inset-0 w-full h-full border-0 transition-opacity duration-300 ${
                            isQuickFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                          }`}
                          loading="eager"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          onLoad={() => {
                            setIsQuickVideoLoading(false);
                            setIsQuickFrameLoaded(true);
                          }}
                        />
                      ))}

                      {/* Nút Bấm Xem Video Mẫu hoặc Loading over Thumbnail */}
                      {(!isPlayingQuickSample || !isQuickFrameLoaded) && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlayingQuickSample(true);
                            setIsQuickVideoLoading(true);
                            setIsQuickFrameLoaded(false);
                          }}
                          className="relative z-10 flex flex-col items-center gap-2.5 cursor-pointer p-4 group/play"
                        >
                          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#00C8FF] via-cyan-400 to-[#FFC857] p-1 shadow-[0_0_30px_rgba(0,200,255,0.8)] flex items-center justify-center animate-pulse group-hover/play:scale-105 transition-transform">
                            <div className="w-full h-full rounded-full bg-slate-950/85 flex items-center justify-center text-[#00C8FF]">
                              {isPlayingQuickSample && !isQuickFrameLoaded ? (
                                <div className="w-7 h-7 rounded-full border-3 border-[#00C8FF] border-t-transparent animate-spin" />
                              ) : (
                                <Play className="w-7 h-7 fill-current translate-x-0.5" />
                              )}
                            </div>
                          </div>
                          <span className="text-[11px] font-black text-[#00C8FF] tracking-wider bg-black/85 px-3.5 py-1.5 rounded-full border border-[#00C8FF]/60 backdrop-blur-md shadow-xl">
                            {isPlayingQuickSample && !isQuickFrameLoaded ? '⚡ Đang mở video mẫu...' : '▶ BẤM PHÁT VIDEO MẪU'}
                          </span>
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Video Title Note - Luôn hiển thị đầy đủ, không bị cắt xén hay che khuất */}
            <div className="w-full py-2 px-3 my-1.5 rounded-xl bg-[#101A35] border border-[#00C8FF]/40 text-xs text-center text-[#00C8FF] font-black shrink-0 truncate">
              {quickSampleModalApp.sampleVideos && quickSampleModalApp.sampleVideos.length > 0
                ? quickSampleModalApp.sampleVideos[modalSampleIndex]?.title
                : 'Video Mẫu Thực Tế Chuẩn Khung Dọc 9:16'}
            </div>

            {/* Actions - Luôn nằm gọn gàng bên dưới không bị che lấp */}
            <div className="w-full grid grid-cols-2 gap-2 mt-1 shrink-0">
              <button
                onClick={() => {
                  const target = quickSampleModalApp;
                  setQuickSampleModalApp(null);
                  openAppDetails(target, 'sample_video');
                }}
                className="py-2.5 px-3 rounded-xl bg-[#101A35] hover:bg-[#192852] text-[#00C8FF] hover:text-white font-black text-xs border border-[#00C8FF]/50 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <QrCode className="w-4 h-4" />
                <span>Xem QR & HDSD</span>
              </button>

              <button
                onClick={() => {
                  const target = quickSampleModalApp;
                  setQuickSampleModalApp(null);
                  handleBuyApp(target);
                }}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FFC857] via-amber-400 to-yellow-500 hover:brightness-110 text-[#070B18] font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(255,200,87,0.5)] transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Mua App Ngay</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
