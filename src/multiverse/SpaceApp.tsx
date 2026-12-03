import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTikTokApp } from '../context/TikTokAppContext';
import { ErrorModal } from './ErrorModal';
import { ErrorBoundary } from './ErrorBoundary';
import { BlueprintDisplay } from './BlueprintDisplay';
import { ArchitectInput } from './ArchitectInput';
import { UpgradeModal, UserTier } from './UpgradeModal';
import { generateBlueprint } from './geminiService';
import { AppBlueprint } from './types';
import {
  Crown,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Palette,
  Sun,
  LogOut,
  Home,
  Mail,
  Youtube
} from 'lucide-react';
import { supabaseAdmin } from '../services/supabaseClient';

const MemoArchitectInput = React.memo(ArchitectInput);

export interface SpaceAppProps {
  initialTool?: 'APP_CONTENT' | 'APP_IMAGE' | 'APP_WEB';
  onNavigateHome?: () => void;
}

export const SpaceApp: React.FC<SpaceAppProps> = ({ initialTool, onNavigateHome }) => {
  const { user, logout, adminGrantMultiversePackage, showToast, openConnect, openAuthModal, clientIp } = useTikTokApp();
  const [themeMode, setThemeMode] = useState<'cyan' | 'amber' | 'prism'>(() => {
    try {
      const saved = localStorage.getItem('app_themeMode');
      return (saved as 'cyan' | 'amber' | 'prism') || 'prism';
    } catch {
      return 'prism';
    }
  });

  const currentUserEmail = (user?.email || '').trim().toLowerCase();
  const isOwnerAdmin =
    Boolean(user?.isAdmin) ||
    currentUserEmail === 'quocthiencr90@gmail.com' ||
    currentUserEmail === 'quocthiencr@gmail.com';

  // BẮT BUỘC KẾT NỐI TÀI KHOẢN GMAIL HOẶC YOUTUBE MỚI ĐƯỢC SỬ DỤNG APP ĐA VŨ TRỤ
  const hasGmailConnected = Boolean(currentUserEmail && currentUserEmail.includes('@gmail.com'));
  const hasYoutubeConnected = Boolean(
    user?.youtubeConnected &&
    !user.youtubeConnected.toLowerCase().includes('chưa') &&
    user.youtubeConnected.trim().length > 1
  );
  const hasRequiredGmailOrYoutube = isOwnerAdmin || hasGmailConnected || hasYoutubeConnected;
  const activeIdentityKey = currentUserEmail || (user?.youtubeConnected || '').trim().toLowerCase();

  // Đồng bộ hạng gói VIP Đa Vũ Trụ trực tiếp từ hồ sơ AVA FOLLOW (Admin cấp hoặc SePay tự động mở)
  const resolvedTier: UserTier = useMemo(() => {
    if (isOwnerAdmin) return 'super_vip';
    if (user?.multiverseVipTier === 'super_vip') return 'super_vip';
    if (user?.multiverseVipTier === 'pro') return 'pro';
    return 'free';
  }, [isOwnerAdmin, user?.multiverseVipTier]);

  const [userTier, setUserTier] = useState<UserTier>(resolvedTier);

  useEffect(() => {
    setUserTier(resolvedTier);
  }, [resolvedTier]);

  // CHỐNG SPAM TẠO MIỄN PHÍ: TỐI ĐA 2 TÀI KHOẢN GMAIL / YOUTUBE TRÊN 1 THIẾT BỊ & 1 ĐỊA CHỈ IP
  const [ipDeviceGuard, setIpDeviceGuard] = useState<{ allowed: boolean; accounts: string[] }>({
    allowed: true,
    accounts: []
  });

  useEffect(() => {
    if (isOwnerAdmin || resolvedTier !== 'free' || !hasRequiredGmailOrYoutube || !activeIdentityKey) {
      setIpDeviceGuard({ allowed: true, accounts: activeIdentityKey ? [activeIdentityKey] : [] });
      return;
    }

    const safeIp = (clientIp || 'local_ip').replace(/[^a-zA-Z0-9_.-]/g, '_');
    const DEVICE_KEY = 'ava_mv_activated_emails_device_v1';
    const IP_KEY = `ava_mv_activated_emails_ip_${safeIp}_v1`;
    const CLOUD_PATH = `multiverse_ip_guard/${safeIp}.json`;

    const evaluateAndPersist = (cloudList: string[]) => {
      let devList: string[] = [];
      let ipList: string[] = [];
      try {
        devList = JSON.parse(localStorage.getItem(DEVICE_KEY) || '[]');
        ipList = JSON.parse(localStorage.getItem(IP_KEY) || '[]');
      } catch {}

      const combined = Array.from(
        new Set(
          [...devList, ...ipList, ...cloudList]
            .map((e) => String(e || '').trim().toLowerCase())
            .filter(Boolean)
        )
      );

      if (combined.includes(activeIdentityKey)) {
        try {
          localStorage.setItem(DEVICE_KEY, JSON.stringify(combined.slice(0, 2)));
          localStorage.setItem(IP_KEY, JSON.stringify(combined.slice(0, 2)));
        } catch {}
        setIpDeviceGuard({ allowed: true, accounts: combined.slice(0, 2) });
        return;
      }

      if (combined.length < 2) {
        const nextList = [...combined, activeIdentityKey];
        try {
          localStorage.setItem(DEVICE_KEY, JSON.stringify(nextList));
          localStorage.setItem(IP_KEY, JSON.stringify(nextList));
        } catch {}
        setIpDeviceGuard({ allowed: true, accounts: nextList });
        supabaseAdmin.storage
          .from('ava_data_sync')
          .upload(CLOUD_PATH, JSON.stringify({ accounts: nextList, updatedAt: new Date().toISOString() }), {
            contentType: 'application/json',
            upsert: true
          })
          .catch(() => {});
        return;
      }

      // ĐÃ VƯỢT QUÁ 2 TÀI KHOẢN GMAIL / YOUTUBE TRÊN CÙNG THIẾT BỊ HOẶC ĐỊA CHỈ IP -> CHẶN SPAM MIỄN PHÍ!
      setIpDeviceGuard({ allowed: false, accounts: combined.slice(0, 2) });
    };

    evaluateAndPersist([]);

    // Đối soát thêm sổ IP trên Supabase để chống xóa localStorage lách giới hạn 2 Gmail/IP
    supabaseAdmin.storage
      .from('ava_data_sync')
      .download(CLOUD_PATH)
      .then(async (res) => {
        if (res.data) {
          const parsed = JSON.parse(await res.data.text());
          if (Array.isArray(parsed?.accounts)) {
            evaluateAndPersist(parsed.accounts);
          }
        }
      })
      .catch(() => {});
  }, [isOwnerAdmin, resolvedTier, hasRequiredGmailOrYoutube, activeIdentityKey, clientIp]);

  const [tabUsage, setTabUsage] = useState<{ content: number; image: number; website: number }>(() => {
    try {
      const userKey = `app_tab_usage_user_${currentUserEmail}`;
      const saved = localStorage.getItem(userKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { content: 0, image: 0, website: 0 };
  });

  useEffect(() => {
    if (isOwnerAdmin || userTier === 'super_vip') {
      setTabUsage({ content: 0, image: 0, website: 0 });
      return;
    }
    try {
      const userKey = `app_tab_usage_user_${currentUserEmail}`;
      const saved = localStorage.getItem(userKey);
      if (saved) {
        setTabUsage(JSON.parse(saved));
      }
    } catch {}
  }, [currentUserEmail, isOwnerAdmin, userTier]);

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [blockedTabForModal, setBlockedTabForModal] = useState<'content' | 'image' | 'website' | null>(null);
  const [isAntiCaptureBlur, setIsAntiCaptureBlur] = useState(false);

  // Chống chụp màn hình (PrintScreen) & chống sao chép câu lệnh trái phép cho tài khoản MIỄN PHÍ
  useEffect(() => {
    if (userTier === 'super_vip' || userTier === 'pro') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isEditable = tag === 'input' || tag === 'textarea';
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        setIsAntiCaptureBlur(true);
        showToast('🛡️ Bảo mật câu lệnh: Vui lòng bấm nút "BUILD APP TỶ ĐÔ" để sao chép câu lệnh chuẩn!');
        setTimeout(() => setIsAntiCaptureBlur(false), 1800);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !isEditable) {
        const k = e.key.toLowerCase();
        if (k === 'c' || k === 'x' || k === 's' || k === 'u') {
          e.preventDefault();
          showToast('🔒 Câu lệnh đã được khóa chống sao chép! Hãy bấm nút BUILD APP để sao chép & khởi chạy.');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showToast, userTier]);

  const handleOpenUpgradeModal = useCallback((tab?: 'content' | 'image' | 'website') => {
    setBlockedTabForModal(tab || null);
    setIsUpgradeModalOpen(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const getDeviceUsage = () => {
    try {
      const raw = localStorage.getItem('app_tab_usage_device');
      if (raw) return JSON.parse(raw);
    } catch {}
    return { content: 0, image: 0, website: 0 };
  };

  // Tài khoản Miễn Phí: mỗi loại đúng 1 lần (1 App Content, 1 App Ảnh, 1 Website) -> Tạo xong khóa ngay!
  const effectiveTabUsage = useMemo(() => {
    if (isOwnerAdmin || userTier === 'super_vip') {
      return { content: 0, image: 0, website: 0 };
    }
    if (userTier === 'pro') {
      return { ...tabUsage, content: 0, image: 0 };
    }
    const dev = getDeviceUsage();
    return {
      content: Math.max(tabUsage.content || 0, dev.content || 0),
      image: Math.max(tabUsage.image || 0, dev.image || 0),
      website: Math.max(tabUsage.website || 0, dev.website || 0)
    };
  }, [tabUsage, userTier, isOwnerAdmin]);

  const handleIncrementUsage = useCallback((tab: 'content' | 'image' | 'website') => {
    if (isOwnerAdmin || userTier === 'super_vip') return;
    if (userTier === 'pro' && (tab === 'content' || tab === 'image')) return;
    setTabUsage(prev => {
      const next = { ...prev, [tab]: (prev[tab] || 0) + 1 };
      try {
        const storageKey = `app_tab_usage_user_${currentUserEmail}`;
        localStorage.setItem(storageKey, JSON.stringify(next));
        const devRaw = localStorage.getItem('app_tab_usage_device');
        const devUsage = devRaw ? JSON.parse(devRaw) : { content: 0, image: 0, website: 0 };
        devUsage[tab] = Math.max(devUsage[tab] || 0, next[tab]);
        localStorage.setItem('app_tab_usage_device', JSON.stringify(devUsage));
      } catch {}
      return next;
    });
    const tabLabel = tab === 'content' ? 'App Content AI' : tab === 'image' ? 'App Hình Ảnh 8K' : 'App Website 3D';
    showToast(`✅ Đã sao chép câu lệnh ${tabLabel}! Bạn đã hoàn thành 1 lượt trải nghiệm miễn phí — nâng cấp VIP để tạo không giới hạn.`);
  }, [isOwnerAdmin, userTier, currentUserEmail, showToast]);

  const handleUpdateUserTier = useCallback((email: string, tier: UserTier) => {
    setUserTier(tier);
    if (email) {
      adminGrantMultiversePackage(email, tier);
    }
  }, [adminGrantMultiversePackage]);

  // CORE STATE — LƯU TRỮ BẢO LƯU DỮ LIỆU BLUEPRINT ĐÃ TẠO
  const [blueprint, setBlueprint] = useState<AppBlueprint | null>(() => {
    try {
      const saved = localStorage.getItem('app_blueprint');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showInput, setShowInput] = useState<boolean>(true);

  const [activeInputTab, setActiveInputTab] = useState<'content' | 'image' | 'website'>(() => {
    if (initialTool === 'APP_CONTENT') return 'content';
    if (initialTool === 'APP_IMAGE') return 'image';
    if (initialTool === 'APP_WEB') return 'website';
    try {
      const saved = localStorage.getItem('app_input_activeTab');
      return (saved as 'content' | 'image' | 'website') || 'content';
    } catch {
      return 'content';
    }
  });

  useEffect(() => {
    if (initialTool) {
      const mapped = initialTool === 'APP_CONTENT' ? 'content' : initialTool === 'APP_IMAGE' ? 'image' : 'website';
      setActiveInputTab(mapped);
      setShowInput(true);
      setIsUpgradeModalOpen(false);
      try { localStorage.setItem('app_input_activeTab', mapped); } catch {}
    }
  }, [initialTool]);

  useEffect(() => {
    try {
      if (blueprint) {
        localStorage.setItem('app_blueprint', JSON.stringify(blueprint));
      }
    } catch {}
  }, [blueprint]);

  useEffect(() => {
    try { localStorage.setItem('app_themeMode', themeMode); } catch {}
  }, [themeMode]);

  const handleGenerate = useCallback(async (idea: string) => {
    setIsLoading(true);
    try {
      const result = await generateBlueprint(idea);
      setBlueprint(result);
      setShowInput(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      try {
        const mappedType = activeInputTab === 'content' ? 'APP_CONTENT' : activeInputTab === 'image' ? 'APP_IMAGE' : 'APP_WEB';
        const rawLogs = localStorage.getItem('ava_multiverse_app_logs');
        const logs = rawLogs ? JSON.parse(rawLogs) : [];
        logs.unshift({
          id: `LOG_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          userEmail: currentUserEmail,
          toolType: mappedType,
          prompt: idea,
          appTitle: (result as any)?.overview?.title || (result as any)?.title || 'App Vũ Trụ AI',
          createdAt: new Date().toISOString()
        });
        localStorage.setItem('ava_multiverse_app_logs', JSON.stringify(logs.slice(0, 100)));
      } catch {}
    } catch (error) {
      setErrorMessage('Lỗi tạo App: ' + ((error as any)?.message || 'Vui lòng thử lại sau'));
    } finally {
      setIsLoading(false);
    }
  }, [activeInputTab, currentUserEmail]);

  const handlePasteBlueprint = useCallback((p: AppBlueprint) => {
    setBlueprint(p);
    setShowInput(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBackToIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (onNavigateHome) {
      onNavigateHome();
    } else {
      setShowInput(true);
    }
  }, [onNavigateHome]);

  const handleBackFromBlueprint = useCallback(() => {
    setShowInput(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const bgGradient =
    themeMode === 'cyan'
      ? 'radial-gradient(ellipse at 20% 0%, rgba(6,182,212,0.16), transparent 55%), radial-gradient(ellipse at 80% 10%, rgba(59,130,246,0.14), transparent 55%), #070414'
      : themeMode === 'amber'
      ? 'radial-gradient(ellipse at 20% 0%, rgba(245,158,11,0.16), transparent 55%), radial-gradient(ellipse at 80% 10%, rgba(239,68,68,0.14), transparent 55%), #0a0410'
      : 'radial-gradient(ellipse at 20% 0%, rgba(168,85,247,0.18), transparent 55%), radial-gradient(ellipse at 80% 10%, rgba(236,72,153,0.14), transparent 55%), #0a0118';

  return (
    <ErrorBoundary>
      <div
        className={`min-h-screen text-slate-200 overflow-x-hidden relative font-sans rounded-2xl transition-all duration-200 ${isAntiCaptureBlur ? 'blur-lg select-none' : ''}`}
        style={{ background: bgGradient }}
      >
        {/* --- TOP BAR CONTROLS (GỌN NHẸ, 60FPS KHÔNG GIẬT LAG) --- */}
        <div className="relative z-30 px-4 md:px-6 pt-4 md:pt-5 flex flex-wrap items-center justify-between gap-3">
          <div
            onClick={handleBackToIntro}
            title="Quay Về Trang Giới Thiệu App Đa Vũ Trụ"
            className="hover:scale-105 transition-transform duration-200 cursor-pointer flex items-center gap-2.5 group"
          >
            <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-full p-[2px] bg-gradient-to-r from-purple-600 via-fuchsia-400 to-cyan-400 shadow-[0_0_20px_rgba(168,85,247,0.6)] shrink-0">
              <img src="https://lh3.googleusercontent.com/d/18KPPmeaLcWyznHnwSPxzelVCxJJf5mrG" alt="Logo" className="w-full h-full object-contain rounded-full bg-black p-0.5" />
            </div>
            <button
              type="button"
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/85 border border-purple-500/70 shadow-[0_0_16px_rgba(168,85,247,0.45)] text-white font-black text-[11px] md:text-xs uppercase tracking-wider group-hover:bg-purple-950 transition-colors cursor-pointer"
            >
              <Home size={15} className="text-purple-400" />
              <span className="font-mono text-purple-200">VỀ TRANG CHỦ</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleOpenUpgradeModal()}
              className={`px-3.5 py-1.5 rounded-full border text-[10px] md:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-transform shadow-lg hover:scale-105 active:scale-95 cursor-pointer ${
                userTier === 'super_vip'
                  ? 'bg-gradient-to-r from-red-600 via-amber-500 to-purple-600 text-white border-amber-400'
                  : userTier === 'pro'
                  ? 'bg-cyan-500 text-black border-cyan-400'
                  : 'bg-black/90 text-amber-400 border-amber-500/60 hover:border-amber-300'
              }`}
              title="Xem & Kích hoạt gói tài khoản VIP"
            >
              <Crown size={14} className={userTier === 'super_vip' ? 'text-amber-200' : 'text-amber-400'} />
              <span className="hidden sm:inline">{userTier === 'super_vip' ? 'GÓI SIÊU VIP PRO' : userTier === 'pro' ? 'GÓI PRO' : 'GÓI MIỄN PHÍ - NÂNG CẤP'}</span>
              <span className="sm:hidden">{userTier === 'super_vip' ? 'SUPER VIP' : userTier === 'pro' ? 'PRO' : 'NÂNG CẤP'}</span>
            </button>
            <button type="button" onClick={() => setThemeMode('cyan')} className={`p-2 rounded-full border transition-colors cursor-pointer ${themeMode === 'cyan' ? 'bg-cyan-500 text-black border-cyan-400' : 'bg-black/80 text-gray-400 border-white/10'}`} title="Cyan Theme"><Zap size={15} /></button>
            <button type="button" onClick={() => setThemeMode('amber')} className={`p-2 rounded-full border transition-colors cursor-pointer ${themeMode === 'amber' ? 'bg-amber-500 text-black border-amber-400' : 'bg-black/80 text-gray-400 border-white/10'}`} title="Amber Theme"><Sun size={15} /></button>
            <button type="button" onClick={() => setThemeMode('prism')} className={`p-2 rounded-full border transition-colors cursor-pointer ${themeMode === 'prism' ? 'bg-purple-500 text-black border-purple-400' : 'bg-black/80 text-gray-400 border-white/10'}`} title="Prism Theme"><Palette size={15} /></button>
            {user?.email && (
              <button
                type="button"
                onClick={() => logout()}
                className="px-2.5 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-300 hover:text-white text-[10px] md:text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Đăng xuất"
              >
                <LogOut size={13} className="text-rose-400 shrink-0" />
                <span className="hidden sm:inline">Đăng Xuất</span>
              </button>
            )}
          </div>
        </div>

        {/* --- HERO HEADER (+30% TO RÕ, SẮC NÉT, HIỂN THỊ FULL NGAY LẬP TỨC) --- */}
        <header className="relative z-20 pt-3 md:pt-5 pb-5 md:pb-7 flex flex-col items-center justify-center text-center px-4">
          <div className="flex items-center gap-2.5 mb-1.5">
            <Crown className="text-purple-400" size={48} strokeWidth={1.75} />
            <span className="text-sm md:text-base font-extrabold tracking-[0.45em] text-gray-300 uppercase">KIẾN TRÚC SƯ</span>
          </div>

          <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-[6.5rem] font-black text-white uppercase tracking-tight leading-none neon-text-3d-billion">
            ĐA VŨ TRỤ
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <div className="p-[2px] rounded-full bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500 shadow-[0_0_30px_rgba(168,85,247,0.45)]">
              <div className="px-6 py-2 md:px-10 md:py-2.5 bg-black rounded-full flex items-center gap-2.5">
                <Sparkles size={18} className="text-fuchsia-400" />
                <span className="text-sm md:text-xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-amber-300">
                  TẠO 1000 APP VÀ WEB 1 CHẠM
                </span>
              </div>
            </div>
            {userTier === 'free' && hasRequiredGmailOrYoutube && ipDeviceGuard.allowed && (
              <button
                type="button"
                onClick={() => handleOpenUpgradeModal()}
                className="px-4 py-2 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-mono font-bold cursor-pointer transition-colors"
              >
                🎁 Miễn phí (1 lượt/loại): Content ({Math.max(0, 1 - effectiveTabUsage.content)}/1) • Ảnh ({Math.max(0, 1 - effectiveTabUsage.image)}/1) • Web ({Math.max(0, 1 - effectiveTabUsage.website)}/1)
              </button>
            )}
          </div>
        </header>

        {/* --- MAIN CONTENT: KIỂM TRA BẮT BUỘC GMAIL/YOUTUBE & GIỚI HẠN 2 GMAIL/IP/THIẾT BỊ --- */}
        <main className="relative z-10 px-2 md:px-4 pb-20 flex flex-col items-center">
          <div className="w-full">
            {!hasRequiredGmailOrYoutube ? (
              <div className="max-w-xl mx-auto my-6 p-6 sm:p-8 rounded-3xl bg-[#100a24]/95 border-2 border-amber-400/60 shadow-[0_0_50px_rgba(245,158,11,0.2)] text-center space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/50 text-amber-300 flex items-center justify-center mx-auto">
                  <Mail size={32} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg sm:text-xl font-black text-white uppercase">
                    Yêu Cầu Kết Nối Gmail Hoặc YouTube Để Sử Dụng
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Để bảo vệ hệ thống chống spam và lưu trữ bản thiết kế App của bạn an toàn, bạn bắt buộc phải đăng nhập bằng <strong className="text-amber-300">tài khoản Gmail</strong> hoặc liên kết <strong className="text-rose-300">kênh YouTube</strong> trước khi sử dụng <strong>App Đa Vũ Trụ</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openConnect ? openConnect('youtube') : openAuthModal()}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Youtube size={18} />
                    <span>Kết Nối Tài Khoản Gmail / YouTube Ngay</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 font-mono">
                  * Quy định chống spam: Mỗi thiết bị &amp; mỗi địa chỉ IP chỉ được kích hoạt tối đa 2 tài khoản Gmail/YouTube dùng miễn phí.
                </p>
              </div>
            ) : !ipDeviceGuard.allowed && !isUpgradeModalOpen ? (
              <div className="max-w-2xl mx-auto my-6 p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-rose-950/85 via-[#130820] to-black/95 border-2 border-rose-500/70 shadow-[0_0_50px_rgba(244,63,94,0.3)] text-center space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-400/60 text-rose-300 flex items-center justify-center mx-auto">
                  <ShieldAlert size={34} />
                </div>
                <div className="space-y-2">
                  <span className="inline-block px-3 py-1 rounded-full bg-rose-500/25 border border-rose-400/50 text-rose-200 text-[10px] font-mono font-black uppercase tracking-wider">
                    🛡️ CHỐNG SPAM TẠO MIỄN PHÍ — GIỚI HẠN 2 GMAIL / THIẾT BỊ &amp; IP
                  </span>
                  <h3 className="text-lg sm:text-2xl font-black text-white uppercase">
                    Thiết Bị / Địa Chỉ IP Này Đã Kích Hoạt Đủ 2 Tài Khoản Miễn Phí!
                  </h3>
                  <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
                    Mỗi thiết bị và mỗi địa chỉ IP chỉ được kích hoạt tối đa <strong className="text-amber-300">2 tài khoản Gmail / YouTube</strong> để trải nghiệm miễn phí (các tài khoản đã kích hoạt trên máy/IP này: <span className="font-mono text-cyan-300">{ipDeviceGuard.accounts.join(', ')}</span>).
                    <br />
                    Để mở khóa tạo <strong className="text-amber-300">KHÔNG GIỚI HẠN</strong> cho tài khoản <span className="font-mono text-white">{activeIdentityKey}</span>, vui lòng kích hoạt <strong>Gói Pro</strong> hoặc <strong>Siêu VIP Pro</strong> ngay!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenUpgradeModal()}
                  className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-fuchsia-600 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer inline-flex items-center gap-2"
                >
                  <Crown size={18} />
                  <span>XEM CÁC GÓI &amp; KÍCH HOẠT TỰ ĐỘNG SEPAY NGAY</span>
                </button>
              </div>
            ) : isUpgradeModalOpen ? (
              <div className="w-full max-w-6xl mx-auto pt-2 pb-6">
                <UpgradeModal
                  isOpen={isUpgradeModalOpen}
                  onClose={() => setIsUpgradeModalOpen(false)}
                  currentTier={userTier}
                  userEmail={currentUserEmail}
                  onUpdateUser={handleUpdateUserTier}
                  blockedTab={blockedTabForModal}
                  inline={true}
                />
              </div>
            ) : showInput ? (
              <MemoArchitectInput
                onGenerate={handleGenerate}
                onPasteBlueprint={handlePasteBlueprint}
                isLoading={isLoading}
                themeMode={themeMode}
                userTier={userTier}
                tabUsage={effectiveTabUsage}
                onOpenUpgradeModal={handleOpenUpgradeModal}
                onIncrementUsage={handleIncrementUsage}
                defaultTab={activeInputTab}
                onTabChange={setActiveInputTab}
                deviceAllowed={true}
              />
            ) : (
              blueprint && (
                <BlueprintDisplay
                  data={blueprint}
                  onRefresh={handleGenerate}
                  onBack={handleBackFromBlueprint}
                  onRestore={setBlueprint}
                />
              )
            )}
          </div>

          {isLoading && (
            <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center">
              <div className="w-20 h-20 border-4 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
              <h3 className="mt-6 text-xl md:text-2xl font-black text-white uppercase tracking-[0.2em]">ĐANG KHỞI TẠO VŨ TRỤ...</h3>
              <p className="mt-2 text-cyan-400 font-mono text-xs tracking-widest">DỮ LIỆU ĐANG ĐƯỢC TẢI XUỐNG TỪ KHÔNG GIAN SỐ</p>
            </div>
          )}

          {errorMessage && <ErrorModal message={errorMessage} onClose={() => setErrorMessage(null)} />}
        </main>

        <footer className="relative z-10 border-t border-white/5 py-8 text-center text-gray-500 bg-black/80">
          <div className="flex flex-col items-center gap-2 max-w-3xl mx-auto px-4">
            <div className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-cyan-500 via-purple-500 to-amber-500">
              <div className="w-full h-full bg-black rounded-full flex items-center justify-center"><ShieldCheck className="text-white" size={18} /></div>
            </div>
            <p className="text-[10px] font-bold font-mono tracking-[0.25em] text-white/50 uppercase">HỆ THỐNG ĐA VŨ TRỤ OFFICIAL • AVA FOLLOW</p>
          </div>
        </footer>

        <style>{`
          .scrollbar-hide::-webkit-scrollbar { display: none; }
          .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          .neon-text-3d-billion {
            color: #fff;
            text-shadow: 0 0 10px rgba(255,255,255,0.9), 0 0 28px rgba(6,182,212,0.75), 0 0 55px rgba(168,85,247,0.55);
          }
        `}</style>
      </div>
    </ErrorBoundary>
  );
};
